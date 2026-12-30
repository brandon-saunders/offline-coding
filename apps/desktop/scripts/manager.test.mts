import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fixture, sample } from './composer-fixture.mts'
import { countsByDay, lastSevenDays, longestStreak } from '../src/shared/practiceStats.ts'
import { search, trends } from '../src/main/composer/practice.ts'
import { appendAction } from '../../../modules/leetcode/dashboard/server/progress.ts'
import { dayNumber } from '../../../modules/leetcode/dashboard/src/lib/model.ts'

test('local filters, active topic gaps and windows distinguish cooldown attempts and counted solves', async (t) => {
  const { state, events, load, send, asked, view } = await fixture(t)
  state.topics[0] = {
    name: 'Arrays and Hashing',
    slug: 'arrays-and-hashing',
    collection: 'leetcode'
  }
  for (const p of state.problems.slice(0, 2)) {
    p.topic = 'Arrays and Hashing'
    p.topicSlug = 'arrays-and-hashing'
  }
  const problem = state.problems[0].key
  const d = new Date()
  d.setDate(d.getDate() - 2)
  d.setHours(23, 59, 30, 0)
  const submit: Parameters<typeof appendAction>[0] = {
    type: 'submit',
    problem,
    submission: {
      code: 'PRIVATE',
      result: { passed: 1, total: 1, status: 'Accepted', ms: 2, cases: [] }
    }
  }
  appendAction(submit, events, d)
  appendAction(submit, events, new Date(+d + 60_000))
  const today = dayNumber(new Date())
  assert.equal(search(load(), 'List easy learning problems in Arrays', today).rows.length, 1)
  assert.equal(search(load(), 'Search #3', today).rows[0].title, 'Binary Search')
  assert.equal(search(load(), 'search for orange', today).rows.length, 1)
  assert.equal(search(load(), 'Similar problems to Two Sum', today).rows[0].title, 'Two Sum II')
  const mixed = sample()
  const oa = {
    ...mixed.problems[0],
    title: 'Payments',
    key: 'oa-prep/bank/01-payments',
    collection: 'oa' as const,
    id: 'bk-1',
    runCommand: 'bk 1'
  }
  mixed.problems.push(oa)
  assert.deepEqual(
    search(mixed, 'List OA questions', today).rows.map((p) => p.key),
    [oa.key]
  )
  assert.match(trends(load(), today), /1 counted solve · 2 submissions/)
  assert.match((await send('What should I practice for 15 minutes?')).answer, /Two Sum II.*15 min/)
  assert.match((await send('show my stats')).answer, /too little/)
  assert.match(
    (await send('How many submissions did I make this week?')).answer,
    /1 counted solve · 2 submissions/
  )
  assert.match((await send('Filter Tracker to easy Arrays problems')).answer, /2 matching/)
  assert.equal(view.filters?.topic, 'arrays-and-hashing')
  assert.match((await send('How many problems are due?')).answer, /Reviews are not scheduled/)
  assert.match((await send('What should I practice for 1.5 hours?')).answer, /90 min/)
  assert.match((await send('Which topics need work?')).answer, /Arrays and Hashing/)
  appendAction({ type: 'complete', problem }, events, new Date())
  assert.match((await send('When is Two Sum due?')).answer, /Reviews are not scheduled/)
  await send('Clear filters')
  assert.equal(view.filters?.topic, '')
  assert.equal(
    asked.some((q) => q.includes('PRIVATE')),
    false
  )
})

test('topic aliases resolve actual practice folders for Tracker and practice queues', () => {
  const state = sample()
  for (const [name, slug] of [
    ['tree', 'trees'],
    ['heap', 'heap-and-priority-queue'],
    ['priority queue', 'heap-and-priority-queue'],
    ['geometry', 'math-and-geometry'],
    ['graph', 'graphs']
  ]) {
    state.topics = [{ slug, name: slug.replaceAll('-', ' '), collection: 'leetcode' }]
    state.problems[0].topicSlug = slug
    const result = search(state, 'Show easy ' + name + ' problems', 0)
    assert.equal(result.filters.topic, slug)
    assert.equal(result.rows.length, 1)
  }
})

test('manual stage events guard approved day and counter, keep history and reject stale approvals', async (t) => {
  const { state, events, load, send, review, chat } = await fixture(t)
  const problem = state.problems[0].key
  const initial = Date.now() - 86400000
  appendAction({ type: 'complete', problem }, events, new Date(initial))
  appendAction({ type: 'complete', problem }, events, new Date(initial + 3600000))
  const before = load().progress[problem]
  assert.equal(before.stageSolves, 1)
  await send('Move Two Sum to Review')
  assert.match(chat.review!.preview!, /Learn → Review\nStage solves 1 → 0/)
  appendAction({ type: 'stage', problem, stage: 3 }, events)
  assert.match((await review()).error!, /changed/)
  assert.equal(load().progress[problem].stage, 3)
  for (const name of ['Not Started', 'Learn', 'Review', 'Check', 'Cold']) {
    await send('Move #1 to ' + name)
    assert.equal((await review()).status, 'done')
  }
  const after = load().progress[problem]
  assert.equal(after.stage, 4)
  assert.equal(after.stageSolves, 0)
  assert.deepEqual(after.completions, before.completions)
  assert.equal(after.promotedOn, before.promotedOn)
  const log = readFileSync(events, 'utf8')
  assert.match((await send('Move #1 to Cold')).answer, /skipped/)
  assert.equal(readFileSync(events, 'utf8'), log)
})
test('explicit batches require review and record partial outcomes, unknown targets block the full set', async (t) => {
  const { state, events, load, send, review, settings, services, chat } = await fixture(t)
  settings.profiles[3].actions.stage = 'requested'
  assert.match((await send('Move #1, #999 to Review')).error!, /uniquely/)
  assert.equal(existsSync(events), false)
  const move = services.move!
  services.move = (change) => {
    if (change.problem === state.problems[1].key) throw new Error('private failure')
    return move(change)
  }
  await send('Move #1 and #2 to Review')
  assert.ok(chat.review)
  const result = await review()
  assert.match(result.receipts[0], /1 of 2 saved/)
  assert.match(result.receipts[0], /Not verified/)
  assert.equal(load().progress[state.problems[0].key].completions.length, 0)
  assert.equal(load().progress[state.problems[1].key], undefined)
})

test('weekly activity counts repeat completions once per active day and excludes the previous week', () => {
  const days = new Map([
    [93, 10],
    [94, 3],
    [95, 0],
    [98, 1],
    [100, 2],
    [101, 4]
  ])
  assert.deepEqual(lastSevenDays(days, 100), { completions: 6, activeDays: 3 })
  assert.deepEqual(lastSevenDays(days, 110), { completions: 0, activeDays: 0 })
})

test('calendar days, archives and stale timestamps agree with Tracker for streaks and submissions', async (t) => {
  const { state, events, send, load } = await fixture(t)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  yesterday.setHours(23, 59, 0, 0)
  const problem = state.problems.at(-1)!.key
  appendAction({ type: 'complete', problem }, events, yesterday)
  state.archived = [state.problems.pop()!]
  const result = await send('How many problems did I solve yesterday?')
  assert.match(result.answer, /Yesterday · 1 counted solve · 0 submissions/)
  assert.match(result.answer, /Current streak · 1 day/)
  const past = load()
  const today = dayNumber(new Date())
  const days = countsByDay(past, today, 'completions')
  assert.equal(days.get(today - 1), 1)
  assert.equal(longestStreak(days), 1)
  assert.equal(longestStreak(new Map()), 0)
  assert.equal(
    longestStreak(
      new Map([
        [today, 2],
        [today - 100, 1],
        [today - 101, 3],
        [today - 99, 1]
      ])
    ),
    3
  )
  past.progress[problem].completions[0].ts = 'invalid'
  assert.match(trends(past, dayNumber(new Date())), /Current streak · 0 days/)
})

test('multiple commands form one reviewed batch and invalidate ambiguous follow-up references', async (t) => {
  const f = await fixture(t)
  const [a, b] = f.state.problems
  f.settings.profiles[3].actions.stage = 'requested'
  f.settings.profiles[3].actions.archive = 'requested'
  f.state.archiveRevision = 'fixture'
  const archived: string[] = []
  f.services.changeArchive = ({ keys }) => {
    archived.push(...keys)
    return {
      ...f.load(),
      archived: f.state.problems.filter((p) => keys.includes(p.key)),
      problems: f.state.problems.filter((p) => !keys.includes(p.key))
    }
  }
  await f.send('Open Binary Search')
  Object.assign(f.view, { location: 'tracker', page: 'Tracker', editor: undefined })
  for (const request of [
    'Move #1 to Learn and move #404 to Review',
    'Move #1 to Learn and archive #404',
    'Move #1 to Learn, then move #1 to Review',
    'Archive #1 then archive #404'
  ]) {
    assert.equal((await f.send(request)).status, 'failed')
    assert.equal(existsSync(f.events), false)
    assert.deepEqual(archived, [])
  }
  await f.send('Archive #1 and archive #2')
  assert.equal(f.chat.review?.title, 'Archive 2 problems?')
  await f.review(false)
  assert.deepEqual(archived, [])
  await f.send('Move #1 to Learn and move #2 to Review')
  assert.match(f.chat.review!.preview!, /Two Sum · Not Started → Learn/)
  assert.match(f.chat.review!.preview!, /Two Sum II · Not Started → Review/)
  assert.equal(existsSync(f.events), false)
  const result = await f.review()
  assert.equal(result.status, 'done')
  assert.equal(f.load().progress[a.key].stage, 1)
  assert.equal(f.load().progress[b.key].stage, 2)
  assert.equal((await f.send('Archive that problem')).status, 'failed')
  assert.deepEqual(archived, [])
  await f.send('Move Two Sum to Review')
  await f.send('Archive that problem')
  assert.deepEqual(archived, [a.key])
})

test('review dates are disabled and related exercises respect the visible problem', async (t) => {
  const f = await fixture(t)
  for (const request of ['When is this problem due?', 'When is Nonexistent due?'])
    assert.match((await f.send(request)).answer, /Reviews are not scheduled/)
  await f.send('Open Binary Search')
  const data = f.load()
  const searchHere = (q: string): ReturnType<typeof search> =>
    search(data, q, 0, f.view.editor!.key)
  assert.throws(() => searchHere('Find related problems to Nonexistent'), /Which exercise/)
  assert.equal(searchHere('Recommend easy problems like arrays').filters.topic, 'arrays')
  assert.equal(searchHere("Find easy problems I'd like to review").filters.topic, '')
  assert.equal(searchHere('Find similar problems to this').filters.topic, 'math')
  data.problems.push({ ...data.problems[0], key: 'example/duplicate' })
  assert.throws(() => searchHere('Find similar problems to Two Sum'), /Which exercise/)
})

test('an explicit target in the current request wins over earlier problems, including after a page change', async (t) => {
  const f = await fixture(t)
  const [two, , binary] = f.state.problems
  f.settings.profiles[3].actions.stage = 'requested'
  f.settings.profiles[3].actions.archive = 'requested'
  f.state.archiveRevision = 'before'
  f.services.changeArchive = ({ keys }) => {
    f.state.archived = f.state.problems.filter((p) => keys.includes(p.key))
    f.state.problems = f.state.problems.filter((p) => !keys.includes(p.key))
    return f.load()
  }
  await f.send('Open Two Sum')
  f.model.respond = () => 'Which half still contains the target?'
  const filtered = await f.send(
    'Filter Tracker to easy Arrays problems then give me a hint for Binary Search'
  )
  assert.match(filtered.answer, /Which half/)
  assert.equal(f.view.filters?.topic, 'arrays')
  assert.equal(f.view.editor?.key, binary.key)
  await f.send('Open Two Sum then move that problem to Review')
  assert.equal(f.load().progress[two.key]?.stage, 2)
  assert.equal(f.load().progress[binary.key], undefined)
  await f.send('Open Binary Search')
  const r = await f.send(
    'Open Two Sum then archive that problem then give me a hint for Binary Search'
  )
  assert.deepEqual(
    f.state.archived?.map((p) => p.key),
    [two.key]
  )
  assert.match(r.answer, /Which half/)
  assert.equal(f.view.editor?.key, binary.key)
})

test('history cannot carry practice details into a restricted specialist or turn', async (t) => {
  const f = await fixture(t)
  f.model.respond = () => 'Consider a smaller input.'
  const history = (): { question: string; response: string }[] =>
    JSON.parse(f.asked.at(-1)!).history
  await f.send('Show my stats')
  await f.send('Explain recursion')
  assert.deepEqual(history(), [])
  f.settings.profiles[1].context.push('progress')
  await f.send('Explain the base case')
  assert.ok(history().some((item) => item.response.includes('Current streak')))
  await f.send('Walk through that example', { omit: ['progress'] })
  assert.deepEqual(
    history().map((h) => h.question),
    ['Explain recursion']
  )
})
