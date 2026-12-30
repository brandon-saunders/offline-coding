import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { scanRepo } from '../../../modules/leetcode/dashboard/server/repo.ts'
import { readSource } from '../src/main/coding/source.ts'
import { defaultPractice } from './default-practice.mts'

test('the default catalog copies only shared helpers and 50 blank exercises', () => {
  const root = mkdtempSync(join(tmpdir(), 'practice-catalog-'))
  try {
    defaultPractice(resolve(import.meta.dirname, '..'), (source, target) => {
      assert.doesNotMatch(source, /[/\\]problem\.py$/)
      const path = join(root, target)
      mkdirSync(dirname(path), { recursive: true })
      copyFileSync(source, path)
    })
    assert.deepEqual(readdirSync(root).sort(), [
      '.stubs',
      'conftest.py',
      'debug_helpers.py',
      'project-based',
      'testinfo.py'
    ])
    const { problems } = scanRepo(root)
    assert.equal(problems.length, 50)
    assert.equal(new Set(problems.map((p) => p.runCommand)).size, 50)
    assert.equal(problems.filter((p) => p.collection === 'leetcode').length, 0)
    assert.equal(problems.filter((p) => p.collection === 'project').length, 50)
    assert.equal(new Set(problems.map((p) => p.topicSlug)).size, 19)
    for (const p of problems) {
      const { initial, starter } = readSource(root, p.folder)
      assert.equal(initial, starter, p.key)
      assert.deepEqual(readdirSync(join(root, p.folder)).sort(), [
        'preface.md',
        'problem-description.md',
        'problem.py',
        'solution.md',
        'test_problem.py'
      ])
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
