#!/usr/bin/env node
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const repo = resolve(import.meta.dirname, '../../../..')
const file = resolve(repo, 'modules/leetcode/dashboard/server/progress.ts')
const { readProgress } = await import(pathToFileURL(file))
const work = mkdtempSync(join(tmpdir(), 'offline-coding-replay-'))
const log = join(work, 'events.jsonl')
const problem = 'leetcode/0001-two-sum'
let checked = 0
try {
  for (let n = 0; n <= 5; n++) {
    const entries = Array.from({ length: n }, (_, i) => ({
      id: 'c' + i,
      type: 'complete',
      problem
    }))
    for (let mask = 0; mask < 2 ** n; mask++) {
      const live = entries.filter((_, i) => !(mask & (1 << i)))
      const removals = entries
        .filter((_, i) => mask & (1 << i))
        .map((e) => ({ type: 'remove', problem, id: 'undo-' + e.id, target: e.id }))
      const records = [...entries, ...removals].map((e, i) =>
        JSON.stringify({ ...e, ts: new Date(i * 1000).toISOString() })
      )
      writeFileSync(log, records.join('\n') + '\n')
      const actual = readProgress(log)[problem]
      const context = 'completions=' + n + ', removed mask=' + mask
      assert.equal(actual?.stage ?? 0, Math.min(live.length, 4), context)
      assert.deepEqual(
        actual?.completions.map((c) => c.id) ?? [],
        live.map((e) => e.id),
        context
      )
      checked++
    }
  }
  console.log('PASS', checked, 'completion and undo histories')
} finally {
  rmSync(work, { recursive: true, force: true })
}
