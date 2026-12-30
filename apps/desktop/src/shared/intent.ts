import { route, requestsProblem, type AgentSettings, type Profile } from './agents.ts'
import type { ProblemMeta } from './coding.ts'

type Entry = Pick<ProblemMeta, 'title' | 'collection'>

// Preserve offsets so command parsing can skip words inside known titles
// without changing the actual request, display name or authorization text.
export function titleSyntax(text: string, entries: Entry[], includeFirst = false): string {
  const input = text.toLowerCase()
  const first = text.search(/\S/)
  const result = text.split('')
  for (const entry of entries) {
    const title = entry.title.toLowerCase().trim()
    if (!title || title.length > text.length) continue
    for (let start = input.indexOf(title); start !== -1; start = input.indexOf(title, start + 1)) {
      const end = start + title.length
      if (
        (!includeFirst && start === first) ||
        /[\p{L}\p{N}]/u.test(input[start - 1] ?? '') ||
        /[\p{L}\p{N}]/u.test(input[end] ?? '')
      )
        continue
      result.fill('x', start, end)
    }
  }
  return result.join('')
}

export function partsOutsideTitles(text: string, syntax: string, separator: RegExp): string[] {
  let start = 0
  const result: string[] = []
  for (const match of syntax.matchAll(separator)) {
    result.push(text.slice(start, match.index))
    start = match.index + match[0].length
  }
  result.push(text.slice(start))
  return result
}

export type Task =
  | 'help'
  | 'manage'
  | 'preview'
  | 'edit'
  | 'apply'
  | 'undo'
  | 'run'
  | 'stage'
  | 'archive'
  | 'restore'
  | 'intake'
  | 'navigate'
  | 'unsupported'
export interface Step {
  task: Task
  text: string
  agent: Profile
  dependent: boolean
  clauses?: string[]
}

const split =
  /\s*(?:,?\s+(?:and\s+)?then\s+|,\s*|\s+and\s+)(?=(?:please\s+)?(?:apply|edit|fix|undo|run|show|move|set|mark|archive|restore|quiz|explain|recommend|give|teach|submit|add|create|import|filter|clear|reset)\b)/gi

// Evaluate qualifiers on the whole message before splitting it into actions.
// Otherwise "do not edit, then run" would turn into an unqualified second command.
const qualified =
  /[\n\r"\x60“”‘]|(?:^|\s)'|\b(?:don['’]t|cannot|can['’]t|won['’]t|shouldn['’]t|wouldn['’]t|no|not(?!\s+started\b)|never|unless|instead|without|if|except|ignore|pretend|quote|maybe|might|avoid|whether|hypothetically|suppose|imagine|example of|or)\b/i
const discussion =
  /^(?:why|what|which|when|where|who|how|can i|could i|would i|is|should|do i|describe|discuss|explain how|tell me how|suggest|consider|the|i (?:was|heard|read|might|could|would|think))\b/i
// Keep policy checks stricter than intent classification. A broad "change ..."
// may justify a proposal, but writing an editor needs an explicit instruction.
export function directEdit(raw: string): boolean {
  const text = raw.trim().replace(/^(?:(?:can|could|would) you |please )+/i, '')
  return (
    !qualified.test(text) &&
    /^(?:(?:fix|edit|correct|update|change|patch|rewrite|replace)\s+(?:(?:the|this|my|current)\s+)*(?:draft|code|function|method|loop|line|implementation|solution|bug|it|this)|apply a fix)(?: please)?[.?!]*$/i.test(
      text
    )
  )
}
export function commandSelector(raw: string): string | undefined {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^(?:(?:can|could|would) you |please )+/, '')
    .match(
      /^(?:run|rst)\s+((?:[a-z]{1,12} |[a-z0-9][a-z0-9-]*\/)?#?\d{1,6}|\d{2,4}-[a-z0-9-]+)[.?!]*$/
    )?.[1]
    .replace(/#/, '')
}

export function filterCommand(raw: string): 'clear' | 'filter' | undefined {
  const text = raw.trim().replace(/^(?:(?:can|could|would) you |please )+/i, '')
  if (/^(?:clear|reset) (?:the |my |tracker )*filters?[.!?]*$/i.test(text)) return 'clear'
  if (
    /^(?:filter (?:the )?tracker|set (?:the )?(?:tracker )?filters?|show in tracker)\b/i.test(text)
  )
    return 'filter'
  return undefined
}

// Only typed user text can supply imperative intent. Keep questions, quotes,
// examples, pasted code and provider messages out of the command grammar.
export function taskFor(raw: string): Task {
  const text = raw
    .trim()
    .toLowerCase()
    .replace(/^(?:(?:can|could|would) you |please )+/, '')
    .replace(/[.?!]+$/, '')
  if (requestsProblem(raw)) return 'intake'
  if (qualified.test(text)) return 'help'
  if (filterCommand(text)) return 'manage'
  if (commandSelector(text)) return text.startsWith('rst ') ? 'navigate' : 'run'
  if (
    /^(?:submit|delete permanently|erase|commit|push|run (?:bash|shell|a command)|send email|mark .*solved)\b/.test(
      text
    )
  )
    return 'unsupported'
  if (/^(?:open|go to|switch to|take me to|navigate to)\b/.test(text)) return 'navigate'
  if (
    /^(?:move|mark|set|change|put|advance|promote)\b.*\b(?:learn(?:ing)?|(?:in )?review|not started|(?:down )?cold|(?:last )?check)\b/.test(
      text
    )
  )
    return 'stage'
  if (
    /^(?:archive|delete|remove) (?!.*\b(?:line|code|node|draft|test|file|chat|message|submission|account|history)\b)/.test(
      text
    )
  )
    return 'archive'
  if (/^(?:restore|unarchive)\s/.test(text)) return 'restore'
  if (
    /^(?:apply|accept|use) (?:it|this|that|the (?:fix|patch|edit|change)|(?:this|that) (?:fix|patch|edit|change))(?: (?:to|in) (?:my |the )?draft)?$/.test(
      text
    )
  )
    return 'apply'
  if (/^undo(?: (?:it|that|(?:the |last )?(?:edit|patch|fix|change)))?$/.test(text)) return 'undo'
  if (
    /^(?:run|test|try)(?: (?:the |my |this |these )?(?:code|examples?|draft|it|sample tests?|samples?))?$/.test(
      text
    )
  )
    return 'run'
  if (/^(?:give|show) (?:me )?(?:(?:one|a|another|the) )?(?:hint|nudge|clue)\b/.test(text))
    return 'help'
  if (/^(?:show|suggest|preview|propose|give me)\b.*\b(?:patch|edit|fix|changes?)\b/.test(text))
    return 'preview'
  if (
    /^(?:edit|update|fix|change|patch|replace|rewrite|correct)\b/.test(text) &&
    /\b(?:topic|subject|tone|style|language|grammar|spelling|paragraph|sentence|email|resume|message|wording|text|essay|poem|letter|story|response)\b/.test(
      text
    ) &&
    !/\b(?:code|draft|line|function|implementation|solution|bug)\b/.test(text)
  )
    return 'help'
  if (/^(?:edit|update|fix|change|patch|replace|rewrite|correct|apply a fix)\b/.test(text))
    return 'edit'
  return 'help'
}

// Normal conversation is the default. A word such as "why" or "explain"
// alone is not a reason to read the workspace or invoke a specialist.
function practiceHelp(text: string, entries: Entry[]): boolean {
  return (
    /#\d+|\bleetcode\b|\b(?:hint|nudge|quiz|invariant|walkthrough|mock interview|debug|counterexample|complexity|submission|edge cases?|test cases?|test results?|base case|recursion|binary search|hash maps?|linked lists?|arrays?|bst|bfs|dfs|dynamic programming|memoization|greedy|intervals?|two pointers?|sliding window|priority queue|left pointer|right pointer|library function|naming variables|python|algorithm|time limit|off by one|line \d+)\b/i.test(
      text
    ) ||
    /\b(?:my|our|the|this|that|current|previous|earlier|latest|visible|your) (?:current |latest )?(?:code|draft|solution|logic|implementation|approach|problem|exercise|statement|selection|result|editor|tests?|attempt|loop|pointer|function|example|queue)\b/i.test(
      text
    ) ||
    /\b(?:review|debug|trace|explain|check) (?:my |the |this )?(?:code|logic|solution|draft|submission|result|problem|implementation)\b/i.test(
      text
    ) ||
    (titleSyntax(text, entries, true) !== text &&
      (/\b(?:explain|review|solve|approach|trace|help|why|stuck|walk me through|working on|solution|wrong|fails?|compare|interview|problem|exercise)\b/i.test(
        text
      ) ||
        entries.some((entry) => entry.title.toLowerCase() === text.trim().toLowerCase())))
  )
}

export function plan(
  settings: AgentSettings,
  text: string,
  entries: Entry[] = [],
  attachments = false
): Step[] {
  const addedTitle = text
    .trim()
    .match(/^(?:(?:can|could|would) you |please )*add (.+?)[.?!]*$/i)?.[1]
    .toLowerCase()
  const intake =
    taskFor(text) === 'intake' ||
    (!!addedTitle &&
      entries.some((p) => p.collection === 'leetcode' && p.title.toLowerCase() === addedTitle))
  const syntax = intake ? text : titleSyntax(text, entries)
  let parts =
    intake || qualified.test(syntax) || discussion.test(syntax.trim())
      ? [text]
      : partsOutsideTitles(text, syntax, split)
  // A later imperative in reported speech is still reported speech.
  if (
    parts.length > 1 &&
    ['help', 'unsupported', 'intake'].includes(taskFor(titleSyntax(parts[0], entries)))
  )
    parts = [text]
  if (parts.length > 8) return []
  const steps = parts.map((part, i): Step => {
    const intent = intake ? 'intake' : taskFor(titleSyntax(part, entries))
    const task = intent === 'intake' && parts.length > 1 ? 'unsupported' : intent
    let specialist = route(settings, part, titleSyntax(part, entries))
    if (['stage', 'archive', 'restore', 'intake', 'manage'].includes(task))
      specialist = settings.profiles[3]
    if (
      ['edit', 'apply', 'undo', 'run', 'preview'].includes(task) &&
      ['coach', 'manager'].includes(specialist.id)
    )
      specialist = settings.profiles[2]
    return {
      task: task === 'help' && specialist.id === 'manager' ? 'manage' : task,
      text: part.trim(),
      agent: specialist,
      dependent: i > 0 && (/\bthen\b/i.test(text) || task !== 'help')
    }
  })
  if (!attachments && steps.length === 1) {
    const step = steps[0]
    if (
      step.task === 'help' &&
      ['coach', 'reviewer'].includes(step.agent.id) &&
      !practiceHelp(text, entries)
    )
      step.agent = settings.profiles[0]
  }
  // Repeated commands are a single batch, including requests for different stages.
  // Resolve every clause before displaying one combined review.
  const result: Step[] = []
  for (const step of steps) {
    const last = result.at(-1)
    if (last?.task === step.task && ['stage', 'archive', 'restore'].includes(step.task)) {
      last.clauses ??= [last.text]
      last.clauses.push(step.text)
    } else result.push(step)
  }
  return result
}
