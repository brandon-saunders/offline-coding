import type { Session } from './coordinator.ts'
import type { Step } from './route.ts'
import { archiveTargets } from './targets.ts'
import { stillVisible } from './context.ts'
import { authorize, current } from './permissions.ts'
import { Notice } from './storage.ts'

export async function archiveStep(s: Session, step: Step): Promise<void> {
  const { catalog, services, turn } = s
  const { workspace, changeArchive } = services
  if (!workspace || !catalog || !changeArchive || !catalog.archiveRevision)
    throw new Notice('Refresh the library and try again.')
  const archive = step.task === 'archive'
  const archived = catalog.archived ?? []
  const rows = archiveTargets(s, step)
  turn.explicit = rows.length === 1 ? rows[0].key : null
  const skipped = rows.filter((p) => archived.some((a) => a.key === p.key) === archive)
  const selected = rows.filter((p) => !skipped.includes(p))
  if (!selected.length) {
    turn.answer += archive
      ? 'Already archived. Restore from Tracker → Archived.'
      : 'Already in the active library.'
    return
  }
  const keys = selected.map((p) => p.key)
  if (archived.some((p) => p.missing && keys.includes(p.key)))
    throw new Notice(
      'The source folder is missing. Restore it to its original location before restoring the problem.'
    )
  const open = archive && !!s.view?.editor && keys.includes(s.view.editor.key)
  const verb = archive ? 'Archive' : 'Restore'
  await authorize(
    s,
    step.agent,
    archive ? 'archive' : 'restore',
    step.text,
    {
      title:
        verb +
        ' ' +
        (keys.length > 1
          ? keys.length + ' problems'
          : '#' + selected[0].id + ' ' + selected[0].title) +
        '?',
      detail: archive
        ? 'Hide from active practice lists. Keep every file, draft and submission. Restore from Tracker → Archived.'
        : 'Return to practice at the previous stage. Reviews are recalculated from the last counted solve.',
      preview: rows
        .map(
          (p) =>
            '#' + p.id + ' ' + p.title + ' · ' + p.topic + (skipped.includes(p) ? ' · skipped' : '')
        )
        .join('\n'),
      accept: verb
    },
    rows.length > 1 ||
      !!step.clauses ||
      /^\s*(?:(?:can|could|would) you |please )*(?:delete|remove)\b/i.test(step.text)
  )
  const latest = await stillVisible(s)
  if (latest.busy) throw new Notice('Finish the current run first.')
  if (archive) {
    const saved = await workspace.send({ type: 'save', location: latest.location }, s.signal)
    if (
      saved.busy ||
      saved.location !== latest.location ||
      saved.editor?.revision !== latest.editor?.revision
    )
      throw new Notice('The open draft changed. Try again after saving.')
  }
  current(s)
  const after = changeArchive({ keys, archive, revision: catalog.archiveRevision })
  if (keys.some((key) => !(archive ? after.archived : after.problems)?.some((p) => p.key === key)))
    throw new Notice('Check the archive before retrying. The change could not be verified.')
  s.catalog = after
  turn.receipts.push(
    (archive ? 'Archived' : 'Restored') +
      ' · ' +
      selected.map((p) => '#' + p.id + ' ' + p.title).join(', ') +
      (skipped.length ? ' · ' + skipped.length + ' already in that state' : '')
  )
  s.checkpoint()
  s.view = await workspace.send({ type: 'refresh', tracker: open })
  turn.answer += archive
    ? 'Archived. You can restore from Tracker → Archived.'
    : 'Restored to the active library.'
}
