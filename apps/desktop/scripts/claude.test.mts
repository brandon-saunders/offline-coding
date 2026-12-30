import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { claudeProvider } from '../src/main/composer/providers/claude.ts'
import type { Inference } from '../src/main/composer/providers/transport.ts'

test(
  'the installed CLI must support all restrictions and refuse tool output',
  { skip: process.platform === 'win32' },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'cli-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const path = join(dir, 'claude')
    const setup = (mode: string): void =>
      writeFileSync(
        path,
        `#!${process.execPath}
    const args=process.argv.slice(2)
    const mode='${mode}'
    const emit=data=>console.log(JSON.stringify(data))
    if(args.includes('--version'))console.log('2.1.358 (Claude Code)')
    else if(args.includes('--help'))console.log(mode==='old'?'--print':'--safe-mode --restricted --setting-sources --settings --verbose --print --input-format --output-format --include-partial-messages --tools --strict-mcp-config --mcp-config --disable-slash-commands --no-session-persistence --permission-mode --permission-prompts --system-prompt-snapshot --system-prompt --effort --model')
    else if(args.includes('status'))emit({loggedIn:mode!=='out',authMethod:mode==='api'?'api_key':'claude.ai',apiProvider:mode==='cloud'?'bedrock':'firstParty'})
    else {
      const prompt=JSON.parse(require('node:fs').readFileSync(0,'utf8')).message.content[0].text
      if(!prompt.includes('Previous conversation (JSON)')||!prompt.includes('earlier answer')||!prompt.endsWith('text'))process.exit(8)
      const get=flag=>args[args.indexOf(flag)+1]
      if(get('--tools')!==''||get('--effort')!=='high'||get('--permission-mode')!=='dontAsk'||get('--permission-prompts')!=='none'||get('--model')!=='claude-sonnet-5-6'||!args.includes('--no-session-persistence')||!args.includes('--restricted')||!args.includes('--safe-mode')||!args.includes('--strict-mcp-config')||process.env.ANTHROPIC_API_KEY||!JSON.parse(get('--settings')).disableAllHooks)process.exit(9)
      emit({type:'system',model:mode==='changed'?'claude-other-20261210':'claude-sonnet-5-6-20261210'})
      if(mode==='tool')emit({type:'assistant',message:{content:[{type:'tool_use'}]}})
      emit({type:'stream_event',event:{delta:{type:'text_delta',text:'partial'}}})
      if(mode==='hang')setTimeout(()=>{},30000)
      else if(mode!=='partial')emit({type:'result',subtype:'success',result:'partial'})
    }`,
        { mode: 0o700 }
      )
    const cli = claudeProvider(() => path)
    const signal = AbortSignal.timeout(15000)
    assert.equal((await claudeProvider(() => undefined).discover(signal)).state, 'missing')
    for (const [mode, state] of [
      ['out', 'signed-out'],
      ['api', 'ready'],
      ['cloud', 'ready'],
      ['old', 'outdated'],
      ['ok', 'ready']
    ]) {
      setup(mode)
      assert.equal((await cli.discover(signal)).state, state)
    }
    const request: Inference = {
      choice: { provider: 'claude', model: 'claude-sonnet-5-6', effort: 'high' },
      input: 'text',
      history: [
        { role: 'user', content: 'previous question' },
        { role: 'assistant', content: 'earlier answer' }
      ],
      instructions: 'teach'
    }
    for (const mode of ['ok', 'api', 'cloud']) {
      setup(mode)
      const chunks: string[] = []
      await cli.stream(request, signal, (s) => chunks.push(s))
      assert.deepEqual(chunks, ['partial'])
    }
    await assert.rejects(
      cli.stream(
        { ...request, choice: { ...request.choice, effort: 'unknown' } },
        signal,
        () => {}
      ),
      /effort/
    )
    setup('changed')
    await assert.rejects(
      cli.stream(request, signal, () => {}),
      /changed the requested model/
    )
    for (const mode of ['partial', 'tool']) {
      setup(mode)
      await assert.rejects(
        cli.stream(request, signal, () => {}),
        mode === 'partial' ? /incomplete/ : /tool/
      )
    }
    setup('hang')
    const stop = new AbortController()
    await assert.rejects(
      cli.stream(request, stop.signal, () => stop.abort()),
      /abort/i
    )
  }
)
