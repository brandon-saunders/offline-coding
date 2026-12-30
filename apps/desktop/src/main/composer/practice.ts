import { practiceSummary } from '../../shared/practiceStats.ts'
import {
  buildPracticeProblems as buildProblems,
  dayNumber,
  STAGES,
  STAGE_VALUES,
  type PracticeProblem as Problem
} from '../../../../../modules/leetcode/dashboard/src/lib/model.ts'
import { filtersSchema } from '../../shared/workspace.ts'
import { filterAndSort, DEFAULT_UI, type TrackerUi } from '../../shared/tracker.ts'
import type { AppState, Stage } from '../../shared/coding.ts'
import type { Session } from './coordinator.ts'
import { link, matches, normalize, rememberContext, stillVisible } from './context.ts'
import { targets } from './targets.ts'
import { authorize, current } from './permissions.ts'
import { Notice } from './storage.ts'
import { filterCommand, type Step } from '../../shared/intent.ts'

export interface StageChange {
  problem: string
  day: number
  stage: Stage
  expected: AppState['progress'][string] | undefined
}
const previousNames = ['not started', 'learning', 'in review', 'last check', 'down cold']
const stageEnd =
  /\s+(?:(?:as|to|into|in|at)\s+)?(?:the\s+)?(learn(?:ing)?|(?:in )?review|not started|(?:down )?cold|(?:last )?check)(?: stage)?[?.!]*$/i
function stageIndex(name: string): Stage | undefined {
  return STAGE_VALUES.find(
    (i) =>
      STAGES[i].name.toLowerCase() === name.toLowerCase() || previousNames[i] === name.toLowerCase()
  )
}
export function stagePlan(
  s: Session,
  text: string,
  day: number,
  explicit = s.turn.explicit
): { change: StageChange; label: string; skipped: boolean }[] {
  const match = text.trim().match(stageEnd)
  const stage = match && stageIndex(match[1])
  if (!match || stage == null || !s.catalog)
    throw new Notice('Name an exact problem and one of the five Tracker stages.')
  const before = s.catalog
  const rows = targets(s, text.trim().slice(0, match.index), before.problems, explicit)
  return buildProblems({ ...before, problems: rows }, day).map((p) => {
    const skipped = p.stage === stage
    const label =
      '#' +
      p.id +
      ' ' +
      p.title +
      ' · ' +
      STAGES[p.stage].name +
      (skipped
        ? ' · skipped (already there)'
        : ' → ' + STAGES[stage].name + '\nStage solves ' + p.stageSolves + ' → 0')
    return {
      change: { problem: p.key, day, stage, expected: before.progress[p.key] },
      label,
      skipped
    }
  })
}
export function stageRows(
  s: Session,
  step: Step,
  explicit = s.turn.explicit
): ReturnType<typeof stagePlan> {
  const day = dayNumber(new Date())
  const rows = new Map<string, ReturnType<typeof stagePlan>[number]>()
  for (const text of step.clauses ?? [step.text]) {
    const group = stagePlan(s, text, day, explicit)
    explicit = group.length === 1 ? group[0].change.problem : null
    for (const row of group) {
      const { problem, stage } = row.change
      const prior = rows.get(problem)
      if (prior && stage !== prior.change.stage)
        throw new Notice('Choose one destination stage for each exercise.')
      rows.set(problem, row)
    }
  }
  if (rows.size > 25) throw new Notice('Choose at most 25 explicit problem IDs at a time.')
  return [...rows.values()]
}

export async function moveStage(s: Session, step: Step): Promise<void> {
  const { agent, text } = step
  const { workspace, move } = s.services
  if (!workspace || !move || !s.allowed(agent, 'progress'))
    throw new Notice('Practice access is required to review the current stage.')
  rememberContext(s, 'progress')
  const rows = stageRows(s, step)
  s.turn.explicit = rows.length === 1 ? rows[0].change.problem : null
  const changes = rows.filter((r) => !r.skipped)
  if (!changes.length) {
    s.turn.answer += rows.map((r) => r.label).join('\n\n')
    return
  }
  await authorize(
    s,
    agent,
    'stage',
    text,
    {
      title: changes.length === 1 ? 'Move this problem?' : 'Move ' + changes.length + ' problems?',
      detail:
        'Lifetime solves and submissions stay intact. Moving back cannot restore a reset counter.',
      preview: rows.map((r) => r.label).join('\n\n'),
      accept: 'Move'
    },
    rows.length > 1 || !!step.clauses
  )
  const view = await stillVisible(s)
  if (view.busy) throw new Notice('Finish the active run first.')
  const latest = await workspace.load()
  current(s)
  if (
    rows.some(
      ({ change: c }) =>
        c.day !== dayNumber(new Date()) ||
        !latest.problems.some((p) => p.key === c.problem) ||
        JSON.stringify(latest.progress[c.problem]) !== JSON.stringify(c.expected)
    )
  )
    throw new Notice('The practice data changed. Review a new stage preview.')
  const outcomes: string[] = []
  let saved = 0
  for (const { change, label, skipped } of rows) {
    if (skipped) {
      outcomes.push(label)
      continue
    }
    try {
      const result = move(change)
      s.catalog = result
      const after = result.progress[change.problem]
      if (!after || after.stage !== change.stage || after.stageSolves !== 0) throw new Error()
      outcomes.push('Moved · ' + label)
      saved++
    } catch {
      outcomes.push('Not verified · ' + label.split(' · ')[0])
    }
  }
  s.turn.receipts.push(
    'Stage changes · ' + saved + ' of ' + changes.length + ' saved\n' + outcomes.join('\n')
  )
  s.checkpoint()
  s.view = await workspace.send({ type: 'refresh' })
  if (saved !== changes.length)
    throw new Notice('Some changes could not be verified. Check Tracker before retrying.')
  s.turn.answer +=
    'Moved ' + saved + ' ' + (saved === 1 ? 'problem' : 'problems') + '. No solve was credited.'
}

function inText(text: string, value: string): boolean {
  return (' ' + normalize(text) + ' ').includes(' ' + normalize(value) + ' ')
}
const topicNames: Record<string, string[]> = {
  'arrays-and-hashing': [
    'array',
    'arrays',
    'hashing',
    'hash map',
    'hash maps',
    'hash table',
    'hash tables'
  ],
  'heap-and-priority-queue': ['heap', 'heaps', 'priority queue', 'priority queues'],
  'math-and-geometry': ['math', 'geometry'],
  'linked-list': ['linked lists'],
  'two-pointers': ['two pointer'],
  trees: ['tree', 'binary tree', 'binary trees', 'bst'],
  tries: ['trie'],
  graphs: ['graph'],
  intervals: ['interval'],
  stack: ['stacks'],
  '1d-dp': ['1d dynamic programming'],
  '2d-dp': ['2d dynamic programming']
}
export function search(
  state: AppState,
  request: string,
  today: number,
  active?: string
): { filters: TrackerUi; rows: Problem[]; collection?: string } {
  const text = request.toLowerCase()
  const all = buildProblems(state, today)
  const named = matches(text, state.problems)
  const topic = state.topics
    .filter((t) =>
      [t.slug, t.name, ...(topicNames[t.slug] ?? [])].some((alias) => inText(text, alias))
    )
    .sort((a, b) => b.slug.length - a.slug.length)[0]
  const like = /\b(?:problems?|exercises?|questions?) like (.+)/.exec(text)?.[1]
  const related = /\b(?:similar|related)\b/.test(text) || (!!like && (!topic || !!named.length))
  const reference =
    like ?? /\b(?:similar|related)(?: (?:problems?|exercises?))? (?:to|for) (.+)/.exec(text)?.[1]
  const implicit =
    !reference ||
    /^(?:it|this|current|the current)(?: one| exercise| problem)?[?!.,]*$/.test(reference)
  let ref: AppState['problems'][number] | undefined
  if (related) {
    if (named.length === 1) ref = named[0]
    else if (!named.length && implicit && !/#\d+/.test(text))
      ref = state.problems.find((p) => p.key === active)
    if (!ref)
      throw new Notice(
        'Which exercise should I use to find related problems? Give one exact title or ID.'
      )
  }
  const difficulty = (['Easy', 'Medium', 'Hard'] as const).find((d) =>
    inText(text.replace(/\b(?:by|sort) difficulty\b/g, ''), d)
  )
  const collection = /\b(?:oa|assessments?)\b/.test(text)
    ? 'oa'
    : /\b(?:project|original)\b/.test(text)
      ? 'project'
      : /\bleetcode\b/.test(text)
        ? 'leetcode'
        : undefined
  const quoted = request.match(/["“]([^"”]+)["”]/)?.[1]
  const id = text.match(/(?:^|\s)(?:#|(?:id|lc|problem|leetcode)\s*#?\s*)(\d+)\b/)?.[1]
  const title = text.match(
    /(?:title (?:contains |includes )?|search (?:for )?|find (?:me )?)(.+?)(?: sorted| by |[?.!]|$)/
  )?.[1]
  const query = related
    ? ''
    : (quoted ?? (id ? '#' + Number(id) : !topic && named.length === 1 ? '#' + named[0].id : ''))
  const stageText = text.replace(/\b(?:review due|to review|to learn|to check)\b/g, '')
  const filters: TrackerUi = {
    ...DEFAULT_UI,
    topic: ref?.topicSlug ?? topic?.slug ?? '',
    q: query,
    diff: difficulty ?? 'All',
    stage:
      STAGE_VALUES.find(
        (i) => inText(stageText, STAGES[i].name) || inText(text, previousNames[i])
      ) ?? null,
    sort: /last completed|recently completed|most recent/.test(text)
      ? 'last'
      : /times completed|most solved/.test(text)
        ? 'times'
        : /by difficulty/.test(text)
          ? 'diff'
          : 'id'
  }
  if (
    !filters.q &&
    !topic &&
    !related &&
    !collection &&
    !difficulty &&
    filters.stage === null &&
    title &&
    !/\b(?:problems?|exercises?|all|library)\b/.test(title)
  )
    filters.q = title.trim()
  const rows = filterAndSort(
    all.filter((p) => p.key !== ref?.key && (!collection || p.collection === collection)),
    filters
  )
  return { filters, rows, collection }
}

export function trends(state: AppState, today: number): string {
  const stats = practiceSummary(state, today)
  const { recent, prior, streak } = stats
  const summary = ({ solves, attempts }: typeof recent): string =>
    solves +
    ' counted ' +
    (solves === 1 ? 'solve' : 'solves') +
    ' · ' +
    attempts +
    (attempts === 1 ? ' submission' : ' submissions')
  const topics = state.topics
    .map((t) => {
      const group = state.problems.filter((p) => p.topicSlug === t.slug)
      return {
        name: t.name,
        size: group.length,
        seen: group.filter((p) => state.progress[p.key]?.completions.length).length
      }
    })
    .filter((t) => t.size)
    .sort((a, b) => a.seen / a.size - b.seen / b.size || b.size - a.size)
    .slice(0, 3)
  return [
    'Current streak · ' + streak + (streak === 1 ? ' day' : ' days'),
    'Today · ' + summary(stats.today),
    'Yesterday · ' + summary(stats.yesterday),
    'Last 7 days · ' + summary(recent),
    'Previous 7 days · ' + summary(prior),
    'Last 365 days · ' + summary(stats.year),
    'Submissions include failed and cooldown attempts. Counted solves also include recorded practice outside the desktop.',
    ...(topics.length
      ? [
          'Least covered active topics\n' +
            topics
              .map(
                (t) => '- ' + t.name + ' · ' + t.seen + ' of ' + t.size + ' with a counted solve'
              )
              .join('\n')
        ]
      : []),
    ...(recent.attempts + prior.attempts < 5
      ? ['There is too little recent activity to judge improvement.']
      : [])
  ].join('\n\n')
}

function queue(rows: Problem[], text: string, state: AppState, today: number): string {
  const duration = text.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*(minutes?|mins?|m\b|hours?|hrs?|h\b)/i)
  const budget = duration
    ? Math.round(Number(duration[1]) * (/^h/i.test(duration[2]) ? 60 : 1))
    : 45
  const recent = (p: Problem): boolean => {
    const last = state.progress[p.key]?.attempts.at(-1)
    return !!last && today - dayNumber(new Date(last.ts)) <= 1
  }
  const ordered = [...rows].sort(
    (a, b) => Number(recent(a)) - Number(recent(b)) || (b.lastAgo ?? 10000) - (a.lastAgo ?? 10000)
  )
  const items: string[] = []
  let left = budget
  for (const p of ordered) {
    const cost = { Easy: 15, Medium: 25, Hard: 35 }[p.difficulty]
    if (cost > left || items.length === 5) continue
    const reason = recent(p)
      ? 'Revisit a recent attempt'
      : p.lastAgo === null
        ? 'Try an unsolved ' + p.topic + ' exercise'
        : 'Last solved ' + p.lastAgo + ' days ago'
    items.push('- ' + link(p) + ' · ' + cost + ' min · ' + reason)
    left -= cost
  }
  if (!items.length && ordered.length && budget > 0)
    items.push('- ' + link(ordered[0]) + ' · Trace one example in ' + budget + ' min.')
  return items.length
    ? 'Practice queue · ' + budget + ' min (estimated)\n\n' + items.join('\n')
    : 'No matching exercises fit that session.'
}
export const rules =
  'A full passing Submit counts at most once per problem each hour. Run only checks examples. The first counted solve starts Learn. Learn, Review and Check each take three counted solves to advance. Only one automatic promotion per local day is allowed per problem. Extra eligible solves still count toward lifetime history. Manual moves reset stage credit and leave the cooldown intact.'
export async function manage(s: Session, step: Step): Promise<void> {
  const { agent, text } = step
  const state = s.catalog!
  const today = dayNumber(new Date())
  const view = await stillVisible(s)
  const reply = (value: string): void => {
    s.turn.activity.push({ name: agent.name, details: 'Local practice data', status: 'done' })
    s.turn.answer += value
  }
  if (
    /\b(?:rules?|cooldown|promotion|review schedule|how (?:do|does|many|often|long).*(?:credits?|count|promote|stages?|intervals?|reviews? work)|when can .*(?:credit|submit|advance))\b/i.test(
      text
    ) &&
    !/\b(?:my|today|last week|stats|yesterday|did i|have i|this week|streak|submissions?|attempts?)\b/i.test(
      text
    )
  )
    return reply(rules)
  if (
    /^(?:explain|how|where|can i)\b.*\b(?:add|import|create)\b.*\b(?:problem|exercise|tracker|oa)\b/i.test(
      text
    )
  )
    return reply(
      'Ask me to add a LeetCode number or title, attach or paste an assessment, or describe an original exercise. Review the specification, then approve generation and installation separately.'
    )
  if (/^(?:explain|how|where|can i)\b.*\b(?:archive|restore)\b/i.test(text))
    return reply(
      'Ask to archive or restore an exact title or ID. Find archived exercises in Tracker → Archived. Their drafts and history stay intact.'
    )
  if (!s.allowed(agent, 'progress')) throw new Notice('Enable Practice summary for this request.')
  s.turn.included.push('Practice summary')
  rememberContext(s, 'progress')
  if (/\b(?:overdue|due(?! to\b)|next review|review dates?|review intervals?)\b/i.test(text))
    return reply('Reviews are not scheduled. Open the Review list to see problems in that stage.')
  if (
    /\b(?:stats|trends?|gaps?|topics? (?:need|needs|should|am i)|streak|how am i doing|activity|progress report|(?:count|how many) .*(?:solve[ds]?|attempts?|submissions?))\b/i.test(
      text
    )
  )
    return reply(trends(state, today))
  if (/\b(?:show|what|which|current)\b.*\bfilters?\b/i.test(text) && view.filters) {
    const f = view.filters
    return reply(
      'Tracker · ' +
        [
          f.q,
          f.diff,
          f.topic,
          f.stage === null ? 'All stages' : STAGES[f.stage].name,
          'Sort by ' + f.sort
        ]
          .filter(Boolean)
          .join(' · ')
    )
  }
  const action = filterCommand(text)
  const clear = action === 'clear'
  const result = search(state, clear ? '' : text, today, view.editor?.key)
  if (action) {
    if (result.collection && !result.filters.topic)
      throw new Notice('Tracker has no collection filter. Ask for a list by collection instead.')
    const value = filtersSchema.parse(result.filters)
    current(s)
    s.view = await s.services.workspace!.send(
      { type: 'filters', location: view.location, value },
      s.signal
    )
    if (JSON.stringify(s.view.filters) !== JSON.stringify(value))
      throw new Notice('Could not verify the Tracker filters.')
    s.turn.receipts.push(
      clear
        ? 'Cleared Tracker filters'
        : 'Updated Tracker filters · ' + result.rows.length + ' matches'
    )
    s.checkpoint()
    if (clear) return reply('Cleared Tracker filters.')
  }
  if (
    /\b(?:practice plan|practice next|practice queue|my queue|recommend|minutes?|mins?|hours?|what (?:can|should|could|do) i (?:practice|review|solve|work on)|plan\b.*practice)\b/i.test(
      text
    )
  )
    return reply(queue(result.rows, text, state, today))
  if (!result.rows.length)
    return reply('No active exercises matched. Try another title, ID or topic.')
  const entries = result.rows
    .slice(0, 15)
    .map((p) => '- ' + link(p) + ' · ' + p.difficulty + ' · ' + STAGES[p.stage].name)
  reply(
    result.rows.length +
      ' matching ' +
      (result.rows.length === 1 ? 'exercise' : 'exercises') +
      (result.rows.length > 15 ? ' · first 15' : '') +
      '\n\n' +
      entries.join('\n')
  )
}
