import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { appendAction } from '../../../modules/leetcode/dashboard/server/progress.ts'
import { Archive } from '../src/main/coding/archive.ts'
import { fixture } from './composer-fixture.mts'
import { Notice } from '../src/main/composer/storage.ts'
import {
  buildPracticeProblems as buildProblems,
  dayNumber
} from '../../../modules/leetcode/dashboard/src/lib/model.ts'

test('archive survives a restart and a missing source, keeps history and restores stage progress', async (t) => {
  const { base, state, load, events } = await fixture(t)
  const archive = new Archive(base)
  const keys = state.problems.map((p) => p.key)
  const date = new Date(Date.now() - 604800000)
  appendAction({ type: 'complete', problem: keys[0] }, events, date)
  const before = readFileSync(events)
  const revision = archive.active(state).archiveRevision!
  archive.change(state, { archive: true, keys, revision })
  const stored = new Archive(base)
  assert.equal(stored.active(state).problems.length, 0)
  assert.equal(stored.active(state).archived?.length, keys.length)
  assert.throws(() => archive.change(state, { archive: false, keys, revision }), /changed/)
  const removed = state.problems.shift()!
  const latest = stored.active(state)
  assert.ok(latest.archived?.[0].missing)
  assert.throws(
    () => stored.change(state, { archive: false, keys, revision: latest.archiveRevision! }),
    /missing/
  )
  assert.equal(stored.active(state).problems.length, 0)
  state.problems.unshift(removed)
  stored.change(state, { archive: false, keys, revision: latest.archiveRevision! })
  const problem = buildProblems({ ...load(), ...stored.active(state) }, dayNumber(new Date()))[0]
  assert.equal(problem.stage, 1)
  assert.equal('due' in problem, false)
  assert.deepEqual(readFileSync(events), before)
})
test('archive blocks busy, failed saves and stale changes and never deletes. Explicit references offer Restore', async (t) => {
  const { base, state, services, load, send, chat, review, settings, view } = await fixture(t)
  const archive = new Archive(base)
  const workspace = services.workspace!
  workspace.load = async () => ({ ...load(), ...archive.active(state) })
  services.changeArchive = (c) => {
    archive.change(state, c)
    return { ...load(), ...archive.active(state) }
  }
  view.page = 'Problem'
  view.editor = { key: state.problems[0].key, revision: crypto.randomUUID(), code: 'changed' }
  const real = workspace.send
  settings.profiles[3].actions.archive = 'requested'
  await send('Delete this problem')
  assert.ok(chat.review)
  view.busy = true
  assert.match((await review()).error!, /current run/)
  view.busy = false
  workspace.send = async (cmd) => {
    if (cmd.type === 'save') throw new Notice('Draft not saved')
    return real(cmd)
  }
  assert.match((await send('Archive this')).error!, /not saved/)
  assert.equal(archive.active(state).archived?.length, 0)
  workspace.send = real
  await send('Archive #1 and #2')
  view.editor.revision = crypto.randomUUID()
  assert.match((await review()).error!, /changed/)
  await send('Archive this problem')
  assert.equal(view.page, 'Tracker')
  assert.equal(archive.active(state).archived?.length, 1)
  assert.match((await send('Give me a hint for Two Sum')).answer, /Restore #1/)
  assert.match((await send('Archive #1')).answer, /Already archived/)
  await send('Restore #1')
  assert.ok(chat.review)
  assert.equal((await review()).status, 'done')
  assert.equal(archive.active(state).archived?.length, 0)
})
