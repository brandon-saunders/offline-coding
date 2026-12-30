import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { samePolicy, type Patch } from '../../shared/composer.ts'
import type { EditorSnapshot } from '../../shared/workspace.ts'
import { contextFor, draftTargets, selectorMatches, stillVisible } from './context.ts'
import { type Session, infer, historyFor } from './coordinator.ts'
import { authorize, current, effective } from './permissions.ts'
import { boundaries, commandSelector, structured, type Step } from './route.ts'
import { Notice } from './storage.ts'

const replacement = z.strictObject({
  start: z.int().positive(),
  end: z.int().positive(),
  original: z.string().max(30000),
  replacement: z.string().max(30000),
  description: z.string().min(1).max(600)
})

export function makeEdit(
  code: string,
  proposal: string
): Pick<Patch, 'start' | 'before' | 'after' | 'diff'> & { description: string } {
  const data = structured(proposal, replacement)
  const lines = code.split('\n')
  if (
    data.start > data.end ||
    data.end > lines.length ||
    data.end - data.start >= 150 ||
    lines.slice(data.start - 1, data.end).join('\n') !== data.original ||
    data.replacement === data.original ||
    /[\r\0]/.test(data.replacement)
  )
    throw new Notice('The proposed edit does not match these visible lines. Ask for a smaller fix.')
  const rendered = (text: string, sign: string): string =>
    text
      .split('\n')
      .map((line, i) => sign + ' ' + (data.start + i) + '  ' + line)
      .join('\n')
  const diff = rendered(data.original, '−') + '\n' + rendered(data.replacement, '+')
  const next = data.replacement ? data.replacement.split('\n') : []
  lines.splice(data.start - 1, data.end - data.start + 1, ...next)
  const after = lines.join('\n')
  if (!after.trim() || after.length > 500000)
    throw new Notice('This edit would remove the entire draft or exceed its size limit.')
  return { start: data.start, before: code, after, diff, description: data.description }
}

function editable(s: Session): EditorSnapshot {
  if (!s.view?.editor || s.view.editor.preview)
    throw new Notice('Open an editable draft. Saved submissions are read-only.')
  if (s.view.busy) throw new Notice('Wait for the current run to finish.')
  return s.view.editor
}

export async function draftStep(s: Session, step: Step): Promise<void> {
  const { chat, turn, services } = s
  const editor = editable(s)
  const { agent, task } = step
  if (!services.workspace) throw new Notice('Open an editable problem first.')
  if ((task === 'preview' || task === 'edit') && s.catalog) {
    const targets = draftTargets(step.text, [...s.catalog.problems, ...(s.catalog.archived ?? [])])
    if (targets.length > 1 || (targets.length === 1 && targets[0].key !== editor.key))
      throw new Notice('Name one visible problem for this draft change.')
  }
  if (task === 'run') {
    const selector = commandSelector(step.text)
    const applicable = selector
      ? s.catalog?.problems.filter((p) => selectorMatches(p, selector))
      : undefined
    if (selector && (applicable?.length !== 1 || applicable[0].key !== editor.key))
      throw new Notice('Open the requested problem first. No examples ran.')
    if (!s.allowed(agent, 'draft')) throw new Notice('Current draft access is off.')
    if (!services.examples) throw new Notice('Protected execution is unavailable. No examples ran.')
    await authorize(s, agent, 'run', step.text, {
      title: 'Run examples?',
      detail: turn.page.label + ' · No submission or progress event.',
      accept: 'Run examples'
    })
    const latest = await stillVisible(s)
    if (latest.busy) throw new Notice('Finish the current run first.')
    current(s)
    const action =
      turn.activity.push({
        name: 'Run examples',
        details: 'Isolated Python · ' + editor.key,
        status: 'working'
      }) - 1
    s.notify()
    const result = await services.examples(editor.key, editor.code, s.signal)
    turn.activity[action].status = result.status === 'Stopped' ? 'stopped' : 'done'
    if (result.status === 'Stopped' || s.signal.aborted)
      throw new Notice('The example run stopped.')
    turn.receipts.push(
      'Examples · ' +
        result.status +
        '\n' +
        result.passed +
        ' / ' +
        result.total +
        ' passed. No progress recorded.'
    )
    s.checkpoint()
    const updated = await services.workspace.send({
      type: 'result',
      key: editor.key,
      code: editor.code,
      result
    })
    if (
      updated.location !== s.view?.location ||
      updated.editor?.key !== editor.key ||
      updated.editor.revision !== editor.revision ||
      updated.editor.preview ||
      updated.editor.code !== editor.code
    )
      throw new Notice(
        'The page or draft changed during the run. The receipt describes the original draft.'
      )
    s.view = updated
    turn.answer += 'Examples: ' + result.status + '.'
    if (result.status !== 'Examples passed')
      throw new Notice('The example run did not pass. See Output.')
    return
  }
  const undo = task === 'undo'
  const restoring = undo && !!s.request.patch
  if (!restoring && (!s.allowed(agent, 'draft') || effective(s, agent, 'edit') === 'never'))
    throw new Notice('Draft editing or draft access is disabled for this request.')
  if (task === 'preview' || task === 'edit') {
    const response = await infer(s, agent, {
      structured: true,
      instructions: [
        boundaries,
        agent.instructions,
        'Propose one small contiguous replacement. Return ONLY JSON with keys start and end (1-based inclusive integers in the visible editableDraft), original (these exact lines joined with newline, no trailing newline), replacement (same convention), description (brief explanation). Preserve all unrelated work, comments, supplied helpers, class and signature. Do not add imports for provided helpers, tests, side effects or a main block.'
      ].join('\n'),
      input: JSON.stringify({
        task: step.text,
        context: await contextFor(s, agent),
        history: historyFor(s, agent)
      })
    })
    const { description, ...changes } = makeEdit(editor.code, response)
    current(s)
    await stillVisible(s)
    chat.patch = {
      ...changes,
      id: randomUUID(),
      agent: agent.id,
      settings: s.settings.revision,
      preferences: s.preferences,
      at: Date.now(),
      key: editor.key,
      location: s.view!.location,
      title: turn.page.label ?? editor.key,
      revision: editor.revision,
      status: 'preview'
    }
    turn.answer += description
    s.checkpoint()
    if (task === 'preview') return
  }
  const patch = chat.patch
  if (
    !patch ||
    (s.request.patch && patch.id !== s.request.patch) ||
    patch.status !== (undo ? 'applied' : 'preview')
  )
    throw new Notice('There is no matching draft change. Ask to preview a fix first.')
  if (
    patch.key !== editor.key ||
    patch.location !== s.view!.location ||
    patch.revision !== editor.revision ||
    (undo ? patch.after : patch.before) !== editor.code
  )
    throw new Notice('The draft or page changed. This edit cannot overwrite newer work.')
  if (
    !undo &&
    (patch.agent !== agent.id ||
      patch.settings !== s.settings.revision ||
      Date.now() - patch.at > 900000 ||
      !samePolicy(patch.preferences, s.preferences))
  )
    throw new Notice('The proposal expired or settings changed. Ask for a new preview.')
  if (!undo) {
    s.choice(s.settings.profiles[0])
    s.choice(agent)
  }
  await authorize(s, agent, 'edit', step.text, {
    title: undo ? 'Undo this draft change?' : 'Apply this change?',
    detail: patch.title,
    preview: patch.diff,
    accept: undo ? 'Undo' : 'Apply'
  })
  const latest = await stillVisible(s)
  current(s)
  if (chat.patch?.id !== patch.id || latest.busy || !services.protect?.(editor.key))
    throw new Notice('Could not protect this draft. Nothing was changed.')
  const after = undo ? patch.before : patch.after
  // Do not suppress the readback if Stop arrives while the synchronous save is committing.
  const next = await services.workspace.send({
    type: 'replace',
    key: editor.key,
    location: latest.location,
    revision: editor.revision,
    before: editor.code,
    after
  })
  if (
    next.editor?.key !== editor.key ||
    next.editor.code !== after ||
    next.editor.revision === editor.revision
  )
    throw new Notice('Could not verify the saved draft. Inspect the editor before trying again.')
  s.view = next
  if (undo) delete chat.patch
  else chat.patch = { ...patch, status: 'applied', revision: next.editor.revision }
  turn.receipts.push(
    (undo ? 'Undid edit' : 'Saved draft') +
      ' · ' +
      patch.title +
      '\nChanged visible code starting at line ' +
      patch.start +
      '. Original solution and progress unchanged.'
  )
  s.checkpoint()
  turn.answer +=
    (turn.answer ? '\n\n' : '') +
    (undo ? 'Restored your previous draft.' : 'Applied to your draft.')
}
