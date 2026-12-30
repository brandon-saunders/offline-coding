import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fixture, sample } from './composer-fixture.mts'
import { sampleSpec } from './spec-fixture.mts'
import { sampleLesson, sampleSuite } from './generation-fixture.mts'
import { selectorMatches } from '../src/main/composer/context.ts'
import { commandSelector } from '../src/main/composer/route.ts'
import { destination } from '../src/main/composer/destination.ts'
import { generator, verify, type Verified } from '../src/main/composer/generation.ts'
import { Library } from '../src/main/coding/library.ts'
import { readSource } from '../src/main/coding/source.ts'
import { protectedJudge } from '../src/main/coding/isolation.ts'
import { protectedDraft } from '../src/main/coding/provenance.ts'
import type { AppState } from '../src/shared/coding.ts'
import { problemSpec } from '../src/shared/problemSpec.ts'
import { scanRepo } from '../../../modules/leetcode/dashboard/server/repo.ts'

const root = resolve(import.meta.dirname, '../../../modules/leetcode')
const assets = resolve(import.meta.dirname, '../resources')
const signal = new AbortController().signal
const run = (
  spec = sampleSpec(),
  lesson = sampleLesson(),
  suite = sampleSuite()
): Promise<Verified> =>
  verify(assets, root, sample(), spec, destination(sample(), spec), lesson, suite, signal, () => {})

for (const source of ['leetcode', 'oa', 'project'] as const)
  test(
    source +
      ' · approved spec through isolated verification, publication, restart, reset and later run',
    async (t) => {
      const { base, services, state, load, send, chat, model, review, events } = await fixture(t)
      const practice = join(base, 'separate-practice')
      mkdirSync(practice)
      const library = new Library(base, practice)
      const catalog = (): AppState => ({ ...load(), ...library.scan(state).catalog })
      services.workspace!.load = async () => catalog()
      const spec = sampleSpec(source)
      const dest = destination(catalog(), spec)
      const guide = sampleLesson()
      if (source === 'project') {
        guide.reference.bodies = [
          '# Scan the input once\nopen = max(temperatures)\nreturn open - min(temperatures)'
        ]
      }
      const answers = [spec, guide, sampleSuite()]
      model.respond = () => JSON.stringify(answers.shift())
      services.lookup = async () => ({
        title: spec.title,
        slug: spec.slug,
        number: spec.number!,
        difficulty: 'Easy',
        signature: 'span',
        statement: 'Test only',
        tags: ['math']
      })
      services.generate = generator(assets, root, (value) => library.install(value, catalog))
      await send(
        source === 'leetcode'
          ? 'Add LeetCode #1010'
          : source === 'oa'
            ? 'Turn my notes into an OA problem'
            : 'Create an original exercise about temperatures'
      )
      if (source === 'leetcode') await review()
      const command = { id: chat.intake!.id, revision: 1 }
      await send('Review revision 1', { spec: { ...command, action: 'approve' } })
      if (source === 'oa') await review()
      await review()
      assert.equal(chat.intake?.approved, 1)
      assert.ok(!existsSync(library.directory))
      const result = await send('Generate and verify', { spec: { ...command, action: 'generate' } })
      assert.equal(result.status, 'waiting', result.error)
      assert.match(chat.review!.detail, /7 tests passed/)
      assert.ok(!existsSync(library.directory))
      const installed = await review()
      assert.equal(installed.status, 'done', installed.error)
      assert.ok(installed.receipts[0].includes(dest.folder))
      assert.ok(installed.answer.includes(dest.key))
      assert.equal(chat.intake, undefined)
      assert.equal(scanRepo(practice).problems.length, 0)
      const reopened = new Library(base, practice).scan(state)
      const repo = reopened.roots.get(dest.key)!
      assert.ok(repo)
      assert.ok(protectedDraft(base, dest.key))
      const sourceCode = readSource(repo, dest.folder)
      assert.equal(sourceCode.initial, sourceCode.starter)
      assert.match(sourceCode.starter, /raise NotImplementedError/)
      assert.doesNotMatch(sourceCode.starter, /max\(temperatures\)/)
      const content = (name: string): string => readFileSync(join(repo, dest.folder, name), 'utf8')
      assert.equal(
        content('problem.py'),
        readFileSync(join(repo, '.stubs', dest.folder + '.py'), 'utf8')
      )
      assert.equal(content('preface.md').match(/^## \d+\./gm)?.length, 10)
      assert.match(content('solution.md'), /Worked Trace/)
      assert.ok(content('problem.py').includes('#   rst ' + dest.shortcut))
      assert.doesNotMatch(sourceCode.starter, /Protected exercise|scripts\/run/)
      const installedProblem = catalog().problems.find((p) => p.key === dest.key)!
      for (const selector of dest.selectors) {
        for (const action of ['run', 'rst']) {
          const parsed = commandSelector(action + ' ' + selector)
          assert.ok(parsed && selectorMatches(installedProblem, parsed), selector)
        }
      }
      if (source === 'oa')
        assert.equal(
          JSON.parse(readFileSync(join(repo, 'oa-prep', spec.company!, 'company.json'), 'utf8'))
            .acronym,
          'ab'
        )
      const later = await protectedJudge(
        assets,
        root,
        repo,
        dest.folder,
        sourceCode.starter.replace('raise NotImplementedError', sampleLesson().reference.bodies[0]),
        'run',
        signal
      )
      assert.equal(later.status, 'Examples passed', later.trace)
      assert.ok(!existsSync(events))
      assert.throws(() => destination(catalog(), spec), /already exists/)
      writeFileSync(join(repo, dest.folder, 'test_problem.py'), '# changed')
      assert.throws(() => library.checkedRoot(repo, dest.key), /package changed/)
      assert.equal(library.scan(state).unavailable, 1)
    }
  )
test('faulty reference, wrong oracle, bad constraints, mismatched example and unsafe inputs are never installed', async () => {
  const invalid = sampleSpec()
  invalid.examples[0].expected = 22
  await assert.rejects(run(invalid), /Reference checks failed/)
  const guide = sampleLesson()
  guide.reference.bodies[0] = 'return 0'
  await assert.rejects(run(sampleSpec(), guide), /Reference checks failed/)
  const tests = sampleSuite()
  tests.constraints = 'return len(args[0]) > 1'
  await assert.rejects(run(sampleSpec(), sampleLesson(), tests), /Reference checks failed/)
  const wrong = sampleSuite()
  wrong.oracle.bodies = ['return 99']
  await assert.rejects(run(sampleSpec(), sampleLesson(), wrong), /Reference checks failed/)
  guide.reference.bodies = ['import os\nreturn 1']
  await assert.rejects(run(sampleSpec(), guide), /unsupported/)
  const copied = sampleSuite()
  copied.oracle.bodies = sampleLesson().reference.bodies
  await assert.rejects(run(sampleSpec(), sampleLesson(), copied), /independent/)
})
test('interrupted staging, stale destinations, occupied slots and failed publication readback preserve unrelated assets', async (t) => {
  const { base, state, load } = await fixture(t)
  const lib = new Library(base, root)
  const ready = await run()
  const junk = join(lib.directory, '.staging-9999999-' + crypto.randomUUID())
  mkdirSync(junk, { recursive: true })
  writeFileSync(join(junk, 'partial'), 'ignored')
  const foreign = join(lib.directory, 'unrelated')
  mkdirSync(foreign)
  assert.equal(lib.scan(state).roots.size, 0)
  assert.equal(existsSync(junk), false)
  assert.throws(() => lib.install(ready, load), /readback/)
  assert.equal(lib.scan(state).roots.size, 0)
  assert.deepEqual(readdirSync(lib.directory), ['unrelated'])
  const current = (): AppState => ({ ...load(), ...lib.scan(state).catalog })
  const saved = lib.install(ready, current)
  assert.equal(saved.problems.length, state.problems.length + 1)
  assert.throws(() => lib.install(ready, current), /already exists/)
  assert.throws(() => lib.install(ready, load), /already reserved/)
  assert.ok(existsSync(foreign))
  assert.equal(lib.scan(state).roots.size, 1)
})

test('mutation, unordered answers and design operations exercise the actual installed test templates', async () => {
  const spec = sampleSpec()
  spec.methods = [
    { name: 'sort', params: [{ name: 'values', type: 'list[int]' }], returns: 'None' }
  ]
  spec.mutates = 'values'
  spec.examples.forEach((e) => {
    e.expected = [...(e.args[0] as number[])].sort((a, b) => a - b)
  })
  const guide = sampleLesson()
  guide.reference.bodies = ['values.sort()']
  const suite = sampleSuite()
  suite.oracle.bodies = ['values[:] = sorted(values)']
  suite.boundaries.forEach((e) => {
    e.expected = [...(e.args[0] as number[])].sort((a, b) => a - b)
  })
  suite.large = 'return {"args": [[1,0] * 500], "expected": [0] * 500 + [1] * 500}'
  assert.equal((await run(spec, guide, suite)).count, 7)
  delete spec.mutates
  spec.comparison = 'unordered'
  spec.methods[0].returns = 'list[int]'
  guide.reference.bodies = ['return values[::-1]']
  suite.oracle.bodies = ['return sorted(values)']
  assert.equal((await run(spec, guide, suite)).count, 7)
  const design = problemSpec.parse({
    ...sampleSpec(),
    className: 'Counter',
    methods: [
      { name: '__init__', params: [], returns: 'None' },
      { name: 'bump', params: [{ name: 'n', type: 'int' }], returns: 'int' }
    ],
    constraints: 'Use integers from 1 to 1000 and at most 1000 operations.',
    examples: [1, 2].map((n) => ({
      ops: ['Counter', 'bump'],
      args: [[], [n]],
      expected: [null, n],
      explanation: 'First bump'
    }))
  })
  guide.reference.bodies = ['self.value = 0', 'self.value += n\nreturn self.value']
  suite.oracle.bodies = ['self.values = []', 'self.values.append(n)\nreturn sum(self.values)']
  suite.boundaries = [3, 4, 5].map((n) => ({
    id: 'bump-' + n,
    ops: ['Counter', 'bump', 'bump'],
    args: [[], [n], [1]],
    expected: [null, n, n + 1]
  }))
  suite.constraints = 'return len(ops) <= 1000 and all(1 <= a[0] <= 1000 for a in args[1:])'
  suite.small = 'return {"ops": ["Counter","bump"], "args": [[],[rng.randint(1,1000)]]}'
  suite.large =
    'return {"ops": ["Counter"] + ["bump"]*999, "args":[[]]+[[1]]*999,"expected":[None]+list(range(1,1000))}'
  assert.equal((await run(design, guide, suite)).count, 7)
})

test('multiple valid answers require independent negative controls, not just a passing reference', async () => {
  const spec = sampleSpec(),
    guide = sampleLesson(),
    suite = sampleSuite()
  spec.comparison = 'valid'
  spec.ordering = 'The span can be reported as a positive or negative difference.'
  guide.reference.bodies = ['return min(temperatures)-max(temperatures)']
  suite.valid = 'return isinstance(output, int) and abs(output) == expected'
  suite.invalidOutputs = [-5, 0]
  assert.equal((await run(spec, guide, suite)).count, 7)
  suite.valid = 'return True'
  await assert.rejects(run(spec, guide, suite), /Example or validation checks failed/)
  delete suite.invalidOutputs
  await assert.rejects(run(spec, guide, suite), /rejected output/)
})
test('provided linked list helpers and Example 1 work in the protected template', async () => {
  const spec = sampleSpec(),
    guide = sampleLesson(),
    suite = sampleSuite()
  spec.methods[0].params = [{ name: 'head', type: 'Optional[ListNode]' }]
  spec.input = 'Input data: one linked list.'
  guide.reference.time = 'O(n * log n)'
  guide.reference.bodies = [
    'small = large = head.val\nwhile head:\n    small = min(head.val, small)\n    large = max(head.val, large)\n    head = head.next\nreturn large - small'
  ]
  suite.oracle.bodies = [
    'items = []\nwhile head:\n    items.append(head.val)\n    head = head.next\nreturn max(items)-min(items)'
  ]
  const ready = await run(spec, guide, suite)
  assert.equal(ready.count, 7)
  const stub = ready.files[ready.dest.folder + '/problem.py']
  assert.match(stub, /class ListNode/)
  assert.ok(ready.files[ready.dest.folder + '/solution.md'].includes('# Time: O(n * log n)'))
  assert.match(stub, /# head = build_list\(ListNode, \[0, 4, 1\]\)/)
})

test('when an exercise returns a value and mutates an input the judge checks both', async () => {
  const spec = sampleSpec()
  spec.methods = [
    { name: 'sortAndCount', params: [{ name: 'values', type: 'list[int]' }], returns: 'int' }
  ]
  spec.mutates = 'values'
  spec.output = 'Sort values in place and return the length.'
  const guide = sampleLesson()
  const suite = sampleSuite()
  assert.equal(problemSpec.safeParse(spec).success, false)
  for (const example of [...spec.examples, ...suite.boundaries]) {
    const values = example.args[0] as number[]
    example.expected = { returned: values.length, mutated: [...values].sort((a, b) => a - b) }
  }
  suite.oracle.bodies = ['values[:] = sorted(values)\nreturn sum(1 for _ in values)']
  suite.large =
    'return {"args": [[1, 0] * 500], "expected": {"returned": 1000, "mutated": [0] * 500 + [1] * 500}}'
  guide.reference.bodies = ['values.sort()\nreturn len(values)']
  const verified = await run(problemSpec.parse(spec), guide, suite)
  assert.match(
    verified.files[verified.dest.folder + '/problem.py'],
    /returned.*sortAndCount.*mutated/
  )
  for (const incorrect of ['values.sort()\nreturn 0', 'return len(values)']) {
    guide.reference.bodies = [incorrect]
    await assert.rejects(run(spec, guide, suite), /Reference checks failed · Wrong Answer/)
  }
})
