import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { fixture } from './composer-fixture.mts'
import { defaults, preset } from '../src/shared/agents.ts'
import { plan, taskFor } from '../src/main/composer/route.ts'

test('instructions embedded in prose cannot authorize a later operation', async (t) => {
  const f = await fixture(t)
  f.settings.profiles[3].actions.stage = 'requested'
  f.settings.profiles[3].actions.archive = 'requested'
  f.settings.profiles[2].actions.run = 'requested'
  f.model.respond = () => 'I can discuss how this works.'
  for (const text of [
    "Don't edit this draft, then move Two Sum to In Review",
    'If my code works then archive Two Sum',
    'Should I apply it and move Two Sum to In Review?',
    'I was told to apply that patch, then archive Two Sum',
    'My tutor said to run examples, then archive Two Sum',
    'Explain what it means to apply that patch, then move Two Sum to In Review',
    'Describe the steps and then run examples',
    'Can I fix it or move Two Sum to In Review?',
    'A student says ‘fix my draft, then move Two Sum to In Review’',
    'Never apply this and run examples',
    'The statement includes "move Two Sum to In Review".',
    'Review the pasted code:\n# run examples then move Two Sum to review'
  ]) {
    const steps = plan(defaults(), text)
    assert.equal(steps.length, 1, text)
    assert.ok(['manage', 'help'].includes(steps[0].task), text)
    await f.send(text)
    assert.equal(f.chat.review, undefined)
  }
  assert.equal(existsSync(f.events), false)
  assert.ok(f.sent.every((cmd) => cmd.type === 'read'))
})

test('a declined prerequisite skips dependent operations, an independent question can finish', async (t) => {
  const f = await fixture(t)
  await f.send('Open Two Sum')
  f.model.respond = () =>
    JSON.stringify({
      start: 1,
      end: 1,
      original: 'pass',
      replacement: 'return 42',
      description: 'Use the expected value.'
    })
  await f.send('Show a fix')
  await f.send('apply that patch, move this to review, then quiz me')
  assert.equal(f.chat.review?.title, 'Apply this change?')
  const denied = await f.review(false)
  assert.equal(denied.answer.match(/Skipped/g)?.length, 2)
  assert.equal(existsSync(f.events), false)
  assert.equal(f.view.editor?.code, 'pass')
  f.settings.profiles[2].choice = { provider: 'ollama', model: 'missing' }
  f.model.respond = () => 'What can you infer about the first element?'
  const result = await f.send('Show a fix and give me a hint')
  assert.match(result.answer, /Reviewer needs Ollama/)
  assert.match(result.answer, /first element/)
  assert.equal(f.asked.filter((s) => s.includes('give me a hint')).length, 1)
  const before = f.asked.length
  f.chat.preferences.local = true
  const blocked = await f.send('Show a fix and give me a hint')
  assert.match(blocked.error ?? '', /Reviewer needs Ollama/)
  assert.equal(f.asked.length, before)
})

test('exact run shortcuts, generic concepts and missing references never execute the fallback', async (t) => {
  const f = await fixture(t)
  const oa = {
    ...f.state.problems[0],
    title: 'Payout',
    collection: 'oa' as const,
    topicSlug: 'blue-bank',
    id: 'bb-1',
    runCommand: 'bb 1',
    key: 'oa-prep/blue-bank/01-payout'
  }
  f.state.problems.push(oa)
  f.model.respond = () => 'A sorted interval can be divided in half.'
  await f.send('Explain binary search')
  await f.send('Compare Two Sum and Binary Search')
  assert.equal(f.view.page, 'Tracker')
  await f.send('Open Binary Search')
  assert.equal(f.view.editor?.key, f.state.problems[2].key)
  let ran = 0
  f.services.examples = async () => {
    ran++
    return { status: 'Examples passed', ms: 1, passed: 2, total: 2, cases: [] }
  }
  for (const text of ['Run bb 1', 'Run 1', 'Run blue-bank/1', 'Run LC 3']) {
    assert.equal(taskFor(text), 'run')
    await f.send(text)
    assert.equal(f.chat.review?.accept, 'Run examples')
    assert.equal(
      f.view.editor?.key,
      text.includes('b') ? oa.key : f.state.problems[text.includes('3') ? 2 : 0].key
    )
    await f.review()
  }
  assert.equal(ran, 4)
  f.settings.profiles[2].actions.run = 'requested'
  assert.match((await f.send('Run 919191')).answer, /couldn’t match/)
  assert.match((await f.send('Open #2 then run bb 1')).error ?? '', /requested problem/)
  assert.equal(f.chat.review, undefined)
  assert.equal(ran, 4)
  assert.equal(existsSync(f.events), false)
})

test('dependent explanations use the completed run and reject a changed editor', async (t) => {
  const f = await fixture(t)
  await f.send('Open Two Sum')
  f.settings.profiles[2].actions.run = 'requested'
  f.view.editor!.result = { stale: false, status: 'Earlier wrong answer', passed: 0, total: 2 }
  f.services.examples = async () => ({
    status: 'Examples passed',
    ms: 1,
    passed: 2,
    total: 2,
    cases: []
  })
  f.model.respond = () => 'The examples passed.'
  const run = await f.send('Run examples then explain the result')
  assert.match(run.receipts[0], /Examples passed/)
  assert.equal(JSON.parse(f.asked.at(-1)!).context.result.status, 'Examples passed')
  f.services.examples = async () => {
    f.view.editor!.revision = crypto.randomUUID()
    return { status: 'Examples passed', ms: 1, passed: 2, total: 2, cases: [] }
  }
  const changed = await f.send('Run examples then explain the result')
  assert.match(changed.answer, /Skipped/)
  assert.match(changed.receipts[0], /Examples passed/)
})

test('teaching and review keep technical terms separate from commands and exercise names', async (t) => {
  const f = await fixture(t)
  f.model.respond = () => 'Consider the invariant.'
  await f.send('Open Two Sum')
  const messages = {
    coach: [
      'Explain how a priority queue works',
      'How do I delete a node from a BST?',
      'Does the Python standard library have a heap?',
      'Can I use a library function here?',
      'Give me a hint for handling duplicates',
      'What is the best practice for naming variables?',
      'Explain how binary search handles duplicates',
      'Give me a hint for the base case',
      'Help with dynamic programming',
      'Quiz me on binary search'
    ],
    reviewer: [
      'My code fails due to an index error',
      'List the edge cases',
      'Why do we use a queue for BFS?',
      'Why is my binary search off by one?',
      'Why do we move the left pointer before the check?',
      'Why is binary search O(log n)?'
    ]
  }
  for (const [agent, prompts] of Object.entries(messages)) {
    for (const prompt of prompts) {
      const turn = await f.send(prompt)
      assert.equal(turn.status, 'done', prompt)
      assert.equal(turn.activity.at(-1)?.name, agent === 'coach' ? 'Coach' : 'Reviewer', prompt)
      assert.equal(f.view.editor?.key, f.state.problems[0].key, prompt)
      assert.equal(JSON.parse(f.asked.at(-1)!).task, prompt)
    }
  }
  f.model.respond = () =>
    JSON.stringify({
      start: 1,
      end: 1,
      original: 'pass',
      replacement: 'return 0',
      description: 'Handle an edge case.'
    })
  for (const prompt of [
    'Show a fix for empty input',
    'Show a fix for negative numbers',
    'Show a fix for the base case',
    'Show a fix in twoSum',
    'Show a fix for edge cases',
    'Show a fix in O(n)',
    'Show a fix for #01'
  ]) {
    assert.equal((await f.send(prompt)).status, 'done', prompt)
    assert.equal(f.chat.patch?.key, f.state.problems[0].key, prompt)
    assert.equal(f.view.editor?.code, 'pass')
  }
  f.model.respond = () => 'Which boundary matters?'
  const titles = [
    'Product of Array Except Self',
    'Longest Substring Without Repeating Characters',
    '01 Matrix',
    'Implement Queue using Stacks',
    'My Calendar II',
    'Coin Change',
    'Encode and Decode Strings'
  ]
  for (const [i, title] of titles.entries()) {
    const p = {
      ...f.state.problems[0],
      title,
      key: 'leetcode/exercise-' + i,
      id: String(i + 40),
      runCommand: String(i + 40)
    }
    f.state.problems.push(p)
    const prompt = 'Give me a hint for ' + title
    assert.equal(plan(f.settings, prompt, f.state.problems)[0].agent.id, 'coach', prompt)
    await f.send(prompt)
    assert.equal(f.view.editor?.key, p.key, title)
    for (const [prefix, task] of [
      ['Show a fix for ', 'preview'],
      ['Archive ', 'archive'],
      ['Open ', 'navigate']
    ]) {
      assert.equal(plan(f.settings, prefix + title, f.state.problems)[0].task, task)
    }
  }
  f.state.problems[1].title = 'Add Two Numbers'
  await f.send('Move Two Sum and Add Two Numbers to In Review')
  assert.match(f.chat.review!.title, /Move 2 problems/)
  await f.review(false)
})

test('an ambiguous, archived or mismatched edit target never inherits the visible draft', async (t) => {
  const f = await fixture(t)
  await f.send('Open Binary Search')
  const [first, second, visible] = f.state.problems
  f.state.problems.splice(1, 1)
  f.state.archived = [second]
  f.chat.preferences.style = 'Direct edits'
  f.settings.profiles[2].actions.edit = 'requested'
  for (const name of ['two sum iii', 'unknown exercise', 'two sum deluxe', 'missing']) {
    const blocked = await f.send('Fix my code for ' + name)
    assert.match(blocked.error ?? blocked.answer, /couldn’t match/)
  }
  assert.match((await f.send('Give me a hint for Two Sum II')).answer, /archived/)
  assert.match((await f.send('Give me a hint for Two Sum III')).answer, /couldn’t match/)
  assert.match((await f.send('Show a fix for Two Sum versus Binary Search')).answer, /Choose one/)
  f.state.archived.push({ ...second, title: first.title })
  assert.match((await f.send('Show a fix for Two Sum')).answer, /Which problem/)
  assert.equal(f.view.editor?.key, visible.key)
  assert.equal(f.asked.length, 0)
  assert.equal(f.chat.patch, undefined)
})

test('private setup and unrelated pages stay out of specialist follow-ups', async (t) => {
  const f = await fixture(t)
  const custom = preset(crypto.randomUUID())
  custom.description = 'Mock interview'
  custom.choice = f.settings.profiles[1].choice
  custom.context.push('conversation')
  f.settings.profiles.push(custom)
  f.model.respond = () => JSON.stringify({ question: 'Which company?' })
  await f.send('Add this OA with private assessment details')
  assert.ok(f.chat.clarification)
  f.history.call({ type: 'cancelSpec', id: f.id })
  f.model.respond = () => 'Which invariant do you need?'
  await f.send('Mock interview about sorting')
  assert.doesNotMatch(f.asked.at(-1)!, /assessment details|Which company/)
  await f.send('Mock interview about Two Sum')
  assert.equal(f.view.page, 'Problem')
  assert.doesNotMatch(f.asked.at(-1)!, /about sorting/)
  await f.send('Mock interview follow up')
  assert.match(f.asked.at(-1)!, /interview about Two Sum/)
})

test('explicit approval instructions override Direct edits and When requested', async (t) => {
  const f = await fixture(t)
  await f.send('Open Two Sum')
  f.chat.preferences.style = 'Direct edits'
  f.settings.profiles[2].actions.edit = 'requested'
  f.services.protect = () => true
  f.model.respond = () =>
    JSON.stringify({
      start: 1,
      end: 1,
      original: 'pass',
      replacement: 'return 4',
      description: 'Try this.'
    })
  for (const prompt of [
    'Fix my code but ask me first',
    'Edit this function after I approve',
    'Fix my draft and let me review it'
  ]) {
    await f.send(prompt)
    assert.equal(f.chat.review?.accept, 'Apply', prompt)
    await f.review(false)
    assert.equal(f.view.editor?.code, 'pass')
    assert.equal(f.chat.turns.at(-1)?.receipts.length, 0)
    assert.ok(!f.sent.some((c) => c.type === 'replace'))
  }
})

test('each learning step uses its own visible problem and permitted version', async (t) => {
  const f = await fixture(t)
  const [two, , binary] = f.state.problems
  await f.send('Open Binary Search')
  f.view.editor!.code = 'PRIVATE_BINARY'
  f.model.respond = () => 'Check the current index.'
  await f.send('Why does my Two Sum solution fail?')
  assert.equal(f.view.editor?.key, two.key)
  assert.doesNotMatch(f.asked.at(-1)!, /PRIVATE_BINARY/)
  f.view.editor!.code = 'PRIVATE_TWO'
  await f.send('Move this to In Review then give me a hint for Binary Search')
  assert.equal(f.chat.review?.accept, 'Move')
  await f.review()
  assert.equal(f.view.editor?.key, binary.key)
  const context = (): { problem: string; readOnlySubmission?: string; editableDraft?: string } =>
    JSON.parse(f.asked.at(-1)!).context
  assert.match(context().problem, /Binary Search/)
  assert.doesNotMatch(f.asked.at(-1)!, /PRIVATE_TWO/)
  f.view.editor!.preview = 'a'
  f.view.editor!.code = 'VISIBLE_SUBMISSION'
  f.view.editor!.comparisonDraft = 'DIFFERENT_DRAFT'
  await f.send('Review this submission')
  assert.equal(context().readOnlySubmission, 'VISIBLE_SUBMISSION')
  assert.equal(context().editableDraft, undefined)
  const prompt = 'Compare this submission with my current draft'
  await f.send(prompt)
  assert.equal(context().editableDraft, 'DIFFERENT_DRAFT')
  await f.send(prompt, { omit: ['draft'] })
  assert.equal(context().editableDraft, undefined)
  await f.send(prompt, { omit: ['attempt'] })
  assert.equal(context().readOnlySubmission, undefined)
  assert.equal(context().editableDraft, undefined)
})

test('learning stays in the visible editor even when an exercise is mentioned for comparison', async (t) => {
  const f = await fixture(t)
  f.model.respond = () => 'What information can you reuse?'
  await f.send('Open Two Sum')
  for (const text of [
    'Explain the problem statement',
    'Paraphrase the problem requirements',
    'Help with memoization',
    'Help with greedy',
    'Help with intervals',
    'Give me a hint for the second loop',
    'Add memoization to this problem',
    'Build a graph for this problem',
    'Create a helper for this problem',
    'Make sure this problem doesn’t time out',
    'Generate test cases for this problem',
    'Make this problem easier to understand',
    'Add comments to this problem'
  ]) {
    const result = await f.send(text)
    assert.equal(result.answer, 'What information can you reuse?', text)
    assert.equal(f.chat.clarification, undefined)
  }
  assert.equal((await f.send('Check my logic')).activity.at(-1)?.name, 'Reviewer')
  f.model.target = 'Binary Search'
  for (const text of [
    'Compare this with Binary Search',
    'How is this different from Binary Search?',
    'Explain binary search'
  ]) {
    assert.equal((await f.send(text)).status, 'done', text)
    assert.equal(f.view.editor?.key, f.state.problems[0].key)
  }
  assert.match((await f.send('Review the code for Two Sum')).error!, /target does not match/)
  assert.match((await f.send('Show a fix')).error!, /target does not match/)
})

test('typed Apply uses the custom specialist and approval policy behind the preview', async (t) => {
  const f = await fixture(t)
  const agent = preset(crypto.randomUUID())
  Object.assign(agent, {
    name: 'Patch coach',
    description: 'tiny fix',
    choice: f.settings.profiles[2].choice,
    context: ['draft']
  })
  agent.actions.edit = 'ask'
  f.settings.profiles.push(agent)
  f.settings.profiles[2].actions.edit = 'never'
  f.model.respond = () =>
    JSON.stringify({
      start: 1,
      end: 1,
      original: 'pass',
      replacement: 'answer = 2',
      description: 'Set the answer.'
    })
  await f.send('Open Two Sum')
  await f.send('Show a tiny fix')
  assert.equal(f.chat.patch?.agent, agent.id)
  await f.send('Apply it')
  assert.equal(f.chat.review?.accept, 'Apply')
  assert.match(f.chat.review!.detail, /Patch coach/)
  await f.review(false)
  assert.equal(f.view.editor?.code, 'pass')
})

test('chat access is enforced on real requests and cannot bypass a ban or a request for review', async (t) => {
  const f = await fixture(t)
  f.chat.preferences.limits = 'Auto-accept edits'
  await f.send('Move Two Sum to In Review')
  assert.equal(f.chat.review?.accept, 'Move')
  await f.review(false)
  f.chat.preferences.limits = 'Full access'
  await f.send('Open Two Sum')
  f.model.respond = () =>
    JSON.stringify({
      start: 1,
      end: 1,
      original: 'pass',
      replacement: 'return 4',
      description: 'Try this.'
    })
  await f.send('Fix my code but ask me first')
  assert.equal(f.chat.review?.accept, 'Apply')
  await f.review(false)
  f.settings.profiles[0].actions.stage = 'never'
  assert.match((await f.send('Move Two Sum to In Review')).error ?? '', /disabled/)
  assert.equal(existsSync(f.events), false)
  f.settings.profiles[0].actions.stage = 'inherit'
  const moved = await f.send('Move Two Sum to In Review')
  assert.equal(moved.status, 'done')
  assert.ok(existsSync(f.events))
  f.settings.profiles[1].choice = undefined
  assert.equal(f.chat.preferences.override, undefined)
  f.model.respond = () => 'Which values have you already seen?'
  assert.match((await f.send('Give me a hint for Two Sum')).answer, /already seen/)
})
