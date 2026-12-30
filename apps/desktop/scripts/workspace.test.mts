import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { attachWorkspace } from '../src/main/composer/workspace.ts'
import type { View, ViewRequest } from '../src/shared/workspace.ts'

const key = 'leetcode/0001-two-sum'
const list = randomUUID()
const tracker: View = { page: 'Tracker', location: 'visit', busy: false }
const problem: View = {
  ...tracker,
  page: 'Problem',
  editor: { key, revision: randomUUID(), code: '' }
}

function read(route: string, view: View): Promise<View> {
  let reply: (event: unknown, id: string, value: View) => void
  const hub = {
    on: () => undefined,
    once: () => undefined,
    ipc: {
      handle(_channel: string, handler: typeof reply) {
        reply = handler
      }
    },
    isDestroyed: () => false,
    getURL: () => 'file:///index.html#/coding/' + route,
    send(_channel: string, { id }: ViewRequest) {
      reply({}, id, view)
    }
  }
  const send = attachWorkspace(hub as unknown as Electron.WebContents, () => {})
  return send({ type: 'read' })
}

test('Composer can read the same editor and Tracker through list navigation', async () => {
  for (const suffix of ['', '?list=' + list, '?list=stage-0', '?list=all']) {
    assert.deepEqual(await read('problem/' + key + suffix, problem), problem)
    assert.deepEqual(await read('tracker' + suffix, tracker), tracker)
  }
  assert.deepEqual(await read('tracker?archived', tracker), tracker)
})

test('a list cannot hide a changed problem, page or unrelated query from Composer', async () => {
  for (const route of [
    'problem/leetcode/0036-valid-sudoku?list=' + list,
    'tracker?list=' + list,
    'problem/' + key + '?list=' + list + '&other=1',
    'problem/' + key + '?archived'
  ]) {
    await assert.rejects(read(route, problem), /The visible page changed/)
  }
  await assert.rejects(
    read('problem/' + key + '?list=' + list, tracker),
    /The visible page changed/
  )
})
