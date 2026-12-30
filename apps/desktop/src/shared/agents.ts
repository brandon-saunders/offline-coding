import { z } from 'zod'
import { choiceSchema } from './providers.ts'

export const operations = z.enum([
  'edit',
  'run',
  'stage',
  'archive',
  'restore',
  'lookup',
  'install'
])
export type Operation = z.infer<typeof operations>
export const actionNames: Record<Operation, string> = {
  edit: 'Edit draft',
  run: 'Run examples',
  stage: 'Move stage',
  archive: 'Archive',
  restore: 'Restore',
  lookup: 'Look up online',
  install: 'Install verified problems'
}
export const permission = z.enum(['never', 'ask', 'requested'])
export type Permission = z.infer<typeof permission>
export const permissionLabel = {
  never: 'Never',
  ask: 'Ask first',
  requested: 'When requested',
  inherit: 'Specialist setting'
}
export const contexts = z.enum([
  'statement',
  'draft',
  'selection',
  'result',
  'attempt',
  'progress',
  'files',
  'conversation'
])
export type ContextKey = z.infer<typeof contexts>
export const contextNames: Record<ContextKey, string> = {
  statement: 'Statement',
  draft: 'Current draft',
  selection: 'Selected code',
  result: 'Latest result',
  attempt: 'Visible submission',
  progress: 'Practice summary',
  files: 'Attached files',
  conversation: 'Recent conversation'
}
const presetIds = ['orchestrator', 'coach', 'reviewer', 'manager'] as const
export const profileSchema = z.strictObject({
  id: z.union([z.enum(presetIds), z.uuid()]),
  name: z.string().trim().min(1).max(48),
  description: z.string().trim().min(1).max(400),
  instructions: z.string().max(5000),
  exclusions: z.string().max(400),
  priority: z.int().min(0).max(100),
  choice: choiceSchema.optional(),
  context: z.array(contexts).max(contexts.options.length),
  actions: z.record(operations, z.union([permission, z.literal('inherit')]))
})
export type Profile = z.infer<typeof profileSchema>
export const settingsSchema = z
  .strictObject({
    revision: z.int().nonnegative(),
    routing: z.enum(['automatic', 'built-ins', 'confirm']),
    profiles: z.array(profileSchema).min(4).max(24)
  })
  .refine((s) =>
    s.profiles.every((p, i) => {
      if (i < 4 ? p.id !== presetIds[i] : !z.uuid().safeParse(p.id).success) return false
      if (i !== 0 && Object.values(p.actions).includes('inherit')) return false
      return !s.profiles
        .slice(0, i)
        .some((other) => other.id === p.id || other.name.toLowerCase() === p.name.toLowerCase())
    })
  )
export type AgentSettings = z.infer<typeof settingsSchema>

export function preset(id: Profile['id']): Profile {
  const shared = {
    id,
    exclusions: '',
    priority: 50,
    context: ['statement', 'selection', 'files', 'conversation'] as ContextKey[]
  }
  const none: Profile['actions'] = {
    edit: 'never',
    run: 'never',
    stage: 'never',
    archive: 'never',
    restore: 'never',
    lookup: 'never',
    install: 'never'
  }
  const practice: Profile['actions'] = { ...none, edit: 'ask', run: 'ask' }
  switch (id) {
    case 'orchestrator':
      return {
        ...shared,
        name: 'Orchestrator',
        description: 'Answers messages directly and coordinates practice tasks.',
        instructions: 'Keep one conversation. Ask only when ambiguity affects the goal or target.',
        context: [...contexts.options],
        actions: {
          edit: 'inherit',
          run: 'inherit',
          stage: 'inherit',
          archive: 'inherit',
          restore: 'inherit',
          lookup: 'inherit',
          install: 'inherit'
        }
      }
    case 'coach':
      return {
        ...shared,
        name: 'Coach',
        description: 'Hints, explanations, recall and interview practice.',
        instructions:
          'Start with one small hint. Build toward the invariant through questions and worked examples.',
        context: [...shared.context, 'draft', 'result'],
        actions: practice
      }
    case 'reviewer':
      return {
        ...shared,
        name: 'Reviewer',
        description: 'Debugging, edge cases, complexity and focused edits.',
        instructions:
          'Find the smallest failing example. Cite visible lines and distinguish a reasoned trace from a test.',
        context: [...shared.context, 'draft', 'result', 'attempt'],
        actions: practice
      }
    case 'manager':
      return {
        ...shared,
        name: 'Manager',
        description: 'Practice plans, tracker changes and the problem library.',
        instructions:
          'Use real practice data. Explain why a recommendation helps and flag sparse evidence.',
        context: ['statement', 'progress', 'files', 'conversation'],
        actions: {
          ...none,
          stage: 'ask',
          archive: 'ask',
          restore: 'ask',
          lookup: 'ask',
          install: 'ask'
        }
      }
    default:
      return {
        ...shared,
        name: 'New specialist',
        description: '',
        instructions: '',
        context: ['statement', 'selection'],
        actions: none
      }
  }
}
export function defaults(): AgentSettings {
  return { revision: 0, routing: 'automatic', profiles: presetIds.map((id) => preset(id)) }
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? []
}
function match(text: string, phrases: string): number {
  const normalized = ' ' + words(text).join(' ') + ' '
  return Math.max(
    0,
    ...phrases.split(/[,;\n]/).map((value) => {
      const parts = words(value)
      return parts.length && normalized.includes(' ' + parts.join(' ') + ' ') ? parts.length : 0
    })
  )
}

// The object being requested must be an exercise. "Make a hint for this
// problem" and "Add a helper to this problem" are requests for tutoring.
export function requestsProblem(raw: string): boolean {
  const request = raw
    .trim()
    .replace(/^(?:(?:can|could|would) you |please )+/i, '')
    .replace(/[.?!]+$/, '')
  const parts = request.match(/^(add|create|generate|import|make|turn|build|convert)\s+([\s\S]+)$/i)
  if (!parts) return false
  const command = parts[1].toLowerCase()
  const content = parts[2]
  if (
    /^(?:import|add|make|create|convert|turn)$/.test(command) &&
    /\s(?:as|into) (?:an? |the )?(?:new |original |custom |practice |coding |interview |project-based |oa |leetcode[- ]style )*(?:problem|exercise|assessment|oa|coding challenge)(?:$|[.,:?!\n]|\s+(?:for|on|about|with|using|from|based)\b)/i.test(
      content
    )
  )
    return true
  if (/^(?:turn|convert)$/.test(command) || (command === 'make' && /\binto\b/i.test(content))) {
    const into = content.split(/\s+(?:into|to|as)\s+/i)[1]
    return (
      !!into &&
      /\b(?:problem|exercise|oa|assessment|leetcode)\b/i.test(
        into.split(/\s+(?:for|from|on|with|in)\b/i)[0]
      )
    )
  }
  if (command === 'add' && /^(?:(?:lc\s*)?#?\d+\b|https?:|[a-z0-9]+-[a-z0-9-]+$)/i.test(content))
    return true
  if (
    command === 'make' &&
    /^(?:sure|(?:this|that|my|the|current) (?:problem|exercise)\s+\w+)/i.test(content)
  )
    return false
  const object = content.split(
    /\s+(?:to|for|from|on|of|with|in|into|about|using|based|like|as)\b|[\r\n:]/i,
    1
  )[0]
  if (
    /\b(?:problem|exercise) (?:statement|description|requirements?|easier|clearer|simpler|more|less)\b/i.test(
      object
    )
  )
    return false
  if (
    /\b(?:problem|exercise|oa|assessment|leetcode|project-based|coding challenge)\b/i.test(object)
  )
    return true
  if (/^(?:me )?(?:an? )?(?:new )?original$/i.test(object)) return true
  return (
    command === 'add' &&
    /^[A-Z][\w'’-]+(?:(?: (?:[A-Z0-9][\w'’-]*|[a-z]|of|to|with|on|in|and|or|from|the))*|\([a-zA-Z]+(?:,\s*[a-zA-Z]+)*\))$/.test(
      content
    ) &&
    !/^(?:a|an|the|my|this|two nodes?|more|another)\b/i.test(content)
  )
}

export function route(settings: AgentSettings, text: string, syntax = text): Profile {
  const [, coach, reviewer, manager] = settings.profiles
  // Queue, deletion, filters and stages also occur in algorithm questions.
  // Reserve deterministic practice replies for requests about the app.
  const practice =
    /\b(?:tracker|due(?! to\b)|practice (?:plan|queue|schedule|library|stats)|(?:my|problem|exercise|the practice) library|stats|cooldown|promotion|overdue|streak|review schedule|how am i doing|progress report|topic gaps?|similar (?:exercises?|problems?)|related (?:exercises?|problems?)|problems? like)\b/i
  const commands =
    /^(?:please )?(?:archive|unarchive|restore|search(?! (?:a sorted|the array|a tree|the tree|an array|in a |in an ))|find (?:me |all )?(?:problems?|exercises?|easy|hard|medium|#\d+)|(?:list|show|find|recommend|suggest)(?: me)? (?:the )?(?:easy|medium|hard|my (?:queue|reviews|stats|progress)|(?:all |more )?(?:problems?|exercises?|oa|assessments?)|.{0,32}\b(?:problems|exercises))|plan (?:my |a |today.{0,3} )?(?:practice|study|reviews?)|recommend (?:me |a |some )?(?:problems?|exercises?|practice|reviews?)|(?:clear|reset|set|show|what are) (?:my |the )?filters?|what (?:should|can|could|do) i (?:work on|review|practice|solve)|how (?:do|does|can).{0,25}(?:credit|solves? count|counted solves?|stages?|reviews? work|(?:add|archive|restore) (?:an? |this )?(?:problem|exercise)))\b/i
  const summary =
    /\b(?:what|which) (?:problems?|exercises?|topics?) (?:need|needs|should|am i|can i|could i|do i)|\bhow many .{0,30}(?:solve|attempt|submission)|\b(?:my|practice|recent|weekly) (?:trends?|gaps?|queue|stage)|\b(?:count|show).{0,12}(?:my )?(?:solved problems|submissions|counted solves)|\b(?:how|explain).{0,18}(?:stages? work|review intervals?)|^(?:any|more) (?:easy|medium|hard) .*(?:problems?|exercises?)\b/i
  if (
    practice.test(syntax) ||
    commands.test(syntax) ||
    summary.test(syntax) ||
    requestsProblem(text)
  )
    return manager
  if (settings.routing !== 'built-ins') {
    const custom = settings.profiles
      .slice(4)
      .filter((p) => !match(text, p.exclusions))
      .map((p) => ({ p, score: Math.max(match(text, p.description), match(text, p.name)) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.p.priority - a.p.priority || b.score - a.score)[0]
    if (custom) return custom.p
  }
  if (/\b(?:hint|teach|quiz|invariant|explain how|interview)\b/i.test(text)) return coach
  if (
    /\b(?:review|check my logic|debug|fix|patch|apply|edit|run|trace|why|wrong|fail\w*|error|counterexample|edge cases?|test cases?|complexity|submission|undo)\b/i.test(
      text
    )
  )
    return reviewer
  return coach
}
