import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test, type TestContext } from 'node:test'
import { appendAction, readProgress } from '../../../modules/leetcode/dashboard/server/progress.ts'
import {
  buildPracticeProblems as buildProblems,
  dayNumber,
  progressHint,
  type PracticeProblem as Problem
} from '../../../modules/leetcode/dashboard/src/lib/model.ts'
import type { Stage, ProblemProgress } from '../../../modules/leetcode/dashboard/shared/types.ts'

process.env.TZ = 'America/Los_Angeles'
const problem = 'leetcode/0001-sample'
const submission = {
  code: 'pass',
  result: { status: 'Accepted', total: 2, passed: 2, cases: [], ms: 1 }
}
const complete = { type: 'complete', problem } as const
const submit = { type: 'submit', problem, submission } as const

interface Tracker {
  file: string
  state: () => ProblemProgress
  act: (ts: string, action?: Parameters<typeof appendAction>[0]) => ReturnType<typeof appendAction>
  cli: (ts: string) => string
  check: (stage: Stage, solves: number, lifetime: number) => void
  view: (ts: string) => Problem
}

function tracker(t: TestContext): Tracker {
  const dir = mkdtempSync(join(tmpdir(), 'practice-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'events.jsonl')
  const state = (): ProblemProgress => readProgress(file)[problem]
  const act = (
    ts: string,
    action: Parameters<typeof appendAction>[0] = complete
  ): ReturnType<typeof appendAction> => appendAction(action, file, new Date(ts))
  const cli = (ts: string): string =>
    execFileSync(
      process.env.OFFLINE_CODING_PYTHON || 'python3',
      [
        '-B',
        '-c',
        `
import progress, sys
from datetime import datetime
from pathlib import Path
progress.REPO_ROOT = Path(sys.argv[1]).resolve()
print(progress.record_completion(progress.REPO_ROOT / 'leetcode/topic/0001-sample', now=datetime.fromisoformat(sys.argv[2])))
`,
        dir,
        ts
      ],
      {
        cwd: resolve(import.meta.dirname, '../../../modules/leetcode/scripts'),
        env: { ...process.env, TRACKER_DIR: dir },
        encoding: 'utf8'
      }
    )
  function check(stage: Stage, solves: number, lifetime: number): void {
    const p = state()
    assert.deepEqual([p.stage, p.stageSolves, p.completions.length], [stage, solves, lifetime])
  }
  const view = (ts: string): Problem =>
    buildProblems(
      {
        repoPath: '',
        topics: [],
        progress: readProgress(file),
        problems: [
          {
            key: problem,
            id: '1',
            num: 1,
            title: 'Sample',
            difficulty: 'Easy',
            collection: 'leetcode',
            topic: '',
            topicSlug: '',
            folder: '',
            runCommand: '1'
          }
        ]
      },
      dayNumber(new Date(ts))
    )[0]
  return { file, state, act, cli, check, view }
}

test('four days of practice, capped progress and repeated Cold solves', (t) => {
  const { act, check, state, cli, view } = tracker(t)
  act('2026-06-01T09:00', submit)
  check(1, 0, 1)
  assert.equal('dueIn' in view('2026-06-01T09:00'), false)
  act('2026-06-01T10:00')
  assert.match(cli('2026-06-01T11:00'), /Learn 2\/3/)
  assert.match(cli('2026-06-01T12:00'), /#4 .*Daily promotion limit/)
  check(1, 2, 4)
  const overnight = view('2026-06-02T00:00')
  assert.equal(overnight.stage, 1)
  assert.equal(overnight.lastAgo, 1)
  assert.equal(progressHint(overnight), '1 more solve to reach Review')
  act('2026-06-02T09:00')
  check(2, 0, 5)
  assert.equal(view('2026-06-02T09:00').stage, 2)
  for (const day of ['02', '03']) {
    for (const hour of [10, 11, 12]) act(`2026-06-${day}T${hour}:00`, submit)
    assert.equal(state().attempts.at(-1)?.dailyLimit, true)
    act(day === '02' ? '2026-06-03T09:00' : '2026-06-04T09:00')
    if (day === '02') {
      check(3, 0, 9)
      assert.equal(view('2026-06-03T09:00').stage, 3)
    }
  }
  check(4, 0, 13)
  act('2026-06-04T10:00')
  act('2026-06-08T09:00')
  check(4, 0, 15)
  const cold = view('2026-06-08T09:00')
  assert.equal('dueIn' in cold, false)
  assert.equal(progressHint(cold), '')
})

test('cooldown spans sources and midnight. Retries keep snapshots but never delay credit', (t) => {
  const { act, cli, check, state, view } = tracker(t)
  assert.match(cli('2026-06-01T23:30'), /#1 .*Learn 0\/3/)
  assert.equal(act('2026-06-02T00:01').eventId, null)
  const retry = act('2026-06-02T00:29:59', submit)
  assert.equal(Date.parse(retry.retryAt!), Date.parse('2026-06-02T00:30'))
  check(1, 0, 1)
  assert.equal(view('2026-06-02T00:29').lastAgo, 1)
  assert.equal(state().attempts[0].counted, false)
  assert.deepEqual(state().attempts[0].submission, submission)
  act('2026-06-02T00:30', submit)
  check(1, 1, 2)
  assert.match(cli('2026-06-02T01:29:59'), /60-minute cooldown/)
  act('2026-06-02T01:30')
  check(1, 2, 3)
  assert.match(cli('2026-06-02T02:29:59'), /60-minute cooldown/)
  assert.match(cli('2026-06-02T02:30'), /Review 0\/3/)
  check(2, 0, 4)
  assert.ok(act('2026-06-02T02:31', { ...complete, problem: 'other' }).eventId)
})

test('elapsed hours survive both DST changes', (t) => {
  const { cli, act, check } = tracker(t)
  act('2026-03-08T01:30:00-08:00')
  assert.match(cli('2026-03-08T03:29:59-07:00'), /cooldown/)
  assert.match(cli('2026-03-08T03:30:00-07:00'), /#2 /)
  cli('2026-11-01T01:30:00-07:00')
  assert.equal(act('2026-11-01T01:29:59-08:00').eventId, null)
  assert.ok(act('2026-11-01T01:30:00-08:00').eventId)
  check(2, 0, 4)
})

test('manual jumps preserve the cooldown and daily limit. Undo recomputes both', (t) => {
  const { act, check, file, state } = tracker(t)
  const move = (stage: Stage) => ({ type: 'stage', stage, problem }) as const
  act('2026-05-01T07:00', move(3))
  act('2026-05-01T08:00')
  check(3, 1, 1)
  const before = readFileSync(file, 'utf8')
  act('2026-05-01T08:05', move(3))
  assert.equal(readFileSync(file, 'utf8'), before)
  act('2026-05-01T08:10', move(0))
  check(0, 0, 1)
  assert.equal(act('2026-05-01T08:59').eventId, null)
  const promoted = act('2026-05-01T09:00', submit).eventId!
  check(1, 0, 2)
  act('2026-05-01T09:15', move(4))
  act('2026-05-01T09:16', move(0))
  const capped = act('2026-05-01T10:00').eventId!
  check(0, 0, 3)
  act('2026-05-01T10:01', { type: 'remove', problem, completion: capped })
  act('2026-05-01T10:02', { type: 'remove', problem, completion: promoted })
  check(0, 0, 1)
  assert.equal(state().promotedOn, undefined)
  act('2026-05-01T10:03')
  check(1, 0, 2)
})

test('legacy replay preserves overrides, close solves, unset dates and undone entries', (t) => {
  const { act, state, check, file, view } = tracker(t)
  const events =
    [
      { type: 'stage', stage: 4 },
      { type: 'complete', submission, source: 'app' },
      { type: 'stage', stage: 0 },
      { type: 'complete' },
      { type: 'complete' },
      { type: 'complete' },
      { type: 'remove', target: '5' },
      { type: 'stage', stage: 1 },
      { type: 'stage', stage: 3, problem: 'unsolved' }
    ]
      .map((e, i) =>
        JSON.stringify({ id: String(i), ts: `2026-05-01T09:0${i}:00-07:00`, problem, ...e })
      )
      .join('\n') + '\n'
  writeFileSync(file, events)
  const initial = readProgress(file)
  check(1, 0, 3)
  assert.deepEqual(state().attempts[0].submission, submission)
  assert.equal(initial.unsolved.stage, 3)
  assert.equal(initial.unsolved.completions.length, 0)
  assert.equal('dueIn' in view('2026-05-01T12:00'), false)
  assert.deepEqual(readProgress(file), initial)
  assert.equal(readFileSync(file, 'utf8'), events)
  assert.equal(act('2026-05-01T10:03:59').eventId, null)
  act('2026-05-01T10:04')
  check(1, 1, 4)
})

test('removing an earlier solve replays later promotions and never upgrades a saved retry', (t) => {
  const { act, check, state } = tracker(t)
  act('2026-05-01T09:00')
  const first = act('2026-05-02T09:00').eventId!
  act('2026-05-02T09:30', submit)
  act('2026-05-02T10:00')
  act('2026-05-02T11:00', submit)
  check(2, 0, 4)
  act('2026-05-02T11:01', { type: 'remove', problem, completion: first })
  check(1, 2, 3)
  assert.equal(state().attempts[0].counted, false)
  assert.equal(state().attempts[1].stage, 1)
  assert.equal(act('2026-05-02T11:59:59').eventId, null)
  act('2026-05-02T12:00')
  check(2, 0, 4)
})

test(
  'both writers recover a dead process lock before checking the cooldown',
  { skip: process.platform === 'win32' },
  (t) => {
    const { file, act, cli, check } = tracker(t)
    const abandoned = file + '.lock/2147483647'
    mkdirSync(abandoned, { recursive: true })
    act('2026-06-01T09:00')
    mkdirSync(abandoned, { recursive: true })
    assert.match(cli('2026-06-01T09:30'), /cooldown/)
    check(1, 0, 1)
  }
)

test('the CLI counts a full pass without the cache plugin and rejects narrowed discovery', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'practice-cli-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = resolve(import.meta.dirname, '../../../modules/leetcode')
  const scripts = join(dir, 'repo/scripts')
  const folder = join(dir, 'repo/leetcode/topic/0001-sample')
  mkdirSync(scripts, { recursive: true })
  mkdirSync(folder, { recursive: true })
  for (const name of ['run', 'progress.py']) {
    copyFileSync(join(root, 'scripts', name), join(scripts, name))
  }
  writeFileSync(join(folder, 'problem.py'), '')
  const tests = join(folder, 'test_problem.py')
  writeFileSync(tests, 'def test_example(): pass\ndef test_other(): assert False\n')
  const python =
    process.env.OFFLINE_CODING_PYTHON ||
    join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
  const run = (...args: string[]): string =>
    execFileSync(python, [join(scripts, 'run'), '1', ...args], {
      cwd: dir,
      env: {
        ...process.env,
        TRACKER_DIR: 'scratch',
        PYTEST_ADDOPTS: '',
        PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1'
      },
      encoding: 'utf8'
    })
  const file = join(dir, 'scratch/events.jsonl')
  assert.match(run('-o', 'python_functions=test_example*'), /partial run/)
  assert.equal(existsSync(file), false)
  writeFileSync(tests, 'def test_example(): pass\ndef test_other(): pass\n')
  run('--no-track')
  assert.equal(existsSync(file), false)
  assert.match(run('-p', 'no:cacheprovider', '--quiet', '--tb', 'long'), /Completion #1/)
  assert.equal(readProgress(file)[problem].completions.length, 1)
})

test('both writers preserve unterminated records and Unicode separators in saved output', (t) => {
  const { act, check, cli, file, state } = tracker(t)
  const stdout = 'first\u2028second\u2029third'
  act('2026-06-01T09:00', {
    ...submit,
    submission: { ...submission, result: { ...submission.result, stdout } }
  })
  assert.match(cli('2026-06-01T09:01'), /cooldown/)
  writeFileSync(file, readFileSync(file, 'utf8').trimEnd())
  assert.match(cli('2026-06-01T10:00'), /Completion #2/)
  writeFileSync(file, readFileSync(file, 'utf8').trimEnd())
  act('2026-06-01T11:00')
  check(1, 2, 3)
  assert.equal(state().attempts[0].submission.result.stdout, stdout)
})
