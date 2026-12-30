import assert from 'node:assert/strict'
import { seedPractice } from './practice-fixture.mts'
import { test } from 'node:test'
import { createServer } from 'node:net'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { helpers, isolated, protectedJudge, type Evaluation } from '../src/main/coding/isolation.ts'

const root = resolve(import.meta.dirname, '../../../modules/leetcode')
const assets = resolve(import.meta.dirname, '../resources')
const testCode =
  'from problem import solve\nfrom testinfo import check\ndef test_example():\n    check(lambda: solve(3), 4, inputs={"x": 3})\n'
async function probe(
  code: string,
  signal = new AbortController().signal,
  tests = testCode
): Promise<Evaluation> {
  return isolated(
    assets,
    { ...(await helpers(root)), 'test_problem.py': tests, 'problem.py': code },
    'run',
    signal
  )
}
test('real pytest runs examples, suite, failure details and line mapping entirely in the guest', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'guest-practice-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  seedPractice(root, ['0001-two-sum'])
  const key = 'leetcode/arrays-and-hashing/0001-two-sum'
  const solution =
    'class Solution:\n    def twoSum(self, nums, target):\n        d={}\n        for i,n in enumerate(nums):\n            if target-n in d: return [d[target-n],i]\n            d[n]=i\n'
  const run = (code: string, mode: 'run' | 'submit'): Promise<Evaluation> =>
    protectedJudge(assets, root, root, key, code, mode, new AbortController().signal)
  const examples = await run(solution, 'run')
  assert.equal(examples.status, 'Examples passed', examples.trace ?? examples.stdout)
  assert.equal(examples.total, 3)
  assert.equal(examples.cases[0].output, '[0, 1]')
  const full = await run(solution, 'submit')
  assert.equal(full.status, 'Accepted', full.trace ?? full.stdout)
  assert.ok(full.total > 3)
  const blank = await probe('def solve(x):\n    raise NotImplementedError\n')
  assert.equal(blank.status, 'NotImplementedError')
  assert.equal(blank.line, 2)
  assert.match(blank.failure!, /INPUT:[\s\S]*EXPECTED:[\s\S]*OUTPUT:/)
  assert.equal(blank.recorded, 1)
  const syntax = await probe('def solve(x):\n  [1)')
  assert.equal(syntax.line, 2)
  assert.equal(syntax.status, 'SyntaxError')
})

test('no host files, inherited secret, writable disk, command, child, network or JS bridge for code and imports', async (t) => {
  const host = mkdtempSync(join(tmpdir(), 'private-sentinel-'))
  const tracker = join(host, 'events.jsonl')
  writeFileSync(tracker, 'secret sentinel')
  process.env.SYNTHETIC_SECRET = 'secret sentinel'
  let attempts = 0
  const server = createServer((socket) => {
    attempts++
    socket.end()
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => {
    server.close()
    delete process.env.SYNTHETIC_SECRET
    rmSync(host, { recursive: true, force: true })
  })
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const guard =
    [
      'import os',
      'assert "SYNTHETIC_SECRET" not in os.environ',
      'def denied(action):',
      '    try: action()',
      '    except (ImportError, AttributeError, OSError, NotImplementedError): return',
      '    raise AssertionError("unexpected access")',
      'denied(lambda: open(' + JSON.stringify(tracker) + ').read())',
      'denied(lambda: open("/problem.py","wb"))',
      'denied(lambda: open("note.txt","wb"))',
      'denied(lambda: os.mkdir("private"))',
      'denied(lambda: os.remove("/testinfo.py"))',
      'denied(lambda: __import__("js"))',
      'denied(lambda: __import__("ctypes"))',
      'denied(lambda: __import__("socket").create_connection(("127.0.0.1",' + address.port + ')))',
      'denied(lambda: __import__("subprocess").run(["/usr/bin/true"],check=True))',
      'assert not hasattr(os,"fork")'
    ].join('\n') + '\n'
  const result = await probe(guard + 'def solve(x): return 4\n', undefined, guard + testCode)
  assert.equal(result.status, 'Examples passed', result.trace ?? result.stdout)
  assert.equal(attempts, 0)
  assert.equal(readFileSync(tracker, 'utf8'), 'secret sentinel')
  assert.deepEqual(readdirSync(host), ['events.jsonl'])
})
test('memory, output, crash, cancellation and CPU or wall limits release the guest', async () => {
  const memory = await probe('def solve(x):\n    return len(bytearray(300 * 1024 * 1024))\n')
  assert.ok(['MemoryError', 'Python exited'].includes(memory.status), memory.status)
  const output = await probe('import os\nos.write(1,b"x"*600000)\n')
  assert.equal(output.status, 'Output limit exceeded')
  const bad = await probe('import os\nos.write(1,b"not a verdict")\ndef solve(x): return 4\n')
  assert.equal(bad.status, 'Invalid test output')
  const verbose = await probe('def solve(x):\n    print("\\U00010400" * 20000)\n    return 4\n')
  assert.equal(verbose.status, 'Examples passed')
  assert.equal([...verbose.stdout!].length, 16000)
  assert.ok(verbose.stdout?.endsWith('[Output truncated]'))
  // Even a correctly framed stdout record is insufficient without normal
  // termination. The host enforces this independently of guest Python state.
  const framed = await probe(
    [
      'import os, sys, json',
      'marker = next(c for c in sys.orig_argv[sys.orig_argv.index("-c")+1].split(\'"\') if c.startswith("END-"))',
      'report = dict(status="Examples passed", passed=1, total=1, ms=0, suiteMs=10, cases=[])',
      'os.write(1, (json.dumps(report)+"\\n"+marker+"\\n").encode())',
      'os._exit(0)'
    ].join('\n')
  )
  assert.equal(framed.status, 'Python exited')
  const stopped = await probe('while True: pass', AbortSignal.timeout(1400))
  assert.equal(stopped.status, 'Stopped')
  const start = Date.now()
  const spin = await probe('while True: pass')
  assert.equal(spin.status, 'Time limit exceeded')
  assert.ok(Date.now() - start < 15000)
  const next = await probe('def solve(x): return 4')
  assert.equal(next.status, 'Examples passed')
})
test('missing protected runtime and invalid snapshots fail before Python starts', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'no-wasi-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const inputs = {
    ...(await helpers(root)),
    'problem.py': 'raise ValueError()',
    'test_problem.py': testCode
  }
  await assert.rejects(isolated(base, inputs, 'run', new AbortController().signal), /unavailable/)
  await assert.rejects(
    isolated(assets, { ...inputs, ...{ '../oops': 'bad' } }, 'run', new AbortController().signal),
    /snapshot/
  )
})
