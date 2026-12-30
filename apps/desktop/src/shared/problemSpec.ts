import { z } from 'zod'

export const slug = z
  .string()
  .max(92)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
export const publicProblem = z.strictObject({
  number: z.int().positive().max(9999),
  title: z.string().max(148),
  slug,
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  tags: z.array(z.string().max(160)).max(100),
  signature: z.string().max(8000),
  statement: z.string().max(80000)
})
export type PublicProblem = z.infer<typeof publicProblem>
const identifier = z
  .string()
  .max(60)
  .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/)
  .refine(
    (name) =>
      ![
        'self',
        'class',
        'return',
        'for',
        'if',
        'in',
        'is',
        'import',
        'None',
        'True',
        'False',
        'pass',
        'lambda',
        'def',
        'yield',
        'raise',
        'async',
        'await'
      ].includes(name)
  )
const annotation = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z][a-zA-Z0-9_ ,[\]|.]*$/)
const method = z
  .strictObject({
    name: z.union([identifier, z.literal('__init__')]),
    params: z.array(z.strictObject({ name: identifier, type: annotation })).max(20),
    returns: annotation
  })
  .refine((item) => new Set(item.params.map((p) => p.name)).size === item.params.length)
function bounded(value: unknown, depth = 0): boolean {
  if (depth > 12) return false
  if (typeof value === 'number')
    return Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER
  if (typeof value === 'string' || typeof value === 'boolean' || value === null) return true
  if (typeof value !== 'object') return false
  return Object.entries(value).every(
    ([key, v]) => !['__proto__', 'constructor', 'prototype'].includes(key) && bounded(v, depth + 1)
  )
}
export const literal = z.custom<z.core.util.JSONType>((v) => bounded(v))
const mutationResult = z.strictObject({ returned: literal, mutated: literal })
export const exampleSchema = z.strictObject({
  args: z.array(literal).max(200),
  ops: z.array(identifier).max(200).optional(),
  expected: literal,
  explanation: z.string().trim().min(1).max(1500)
})
const detail = z.string().trim().min(1).max(4500)
export const collection = z.enum(['leetcode', 'oa', 'project'])
export const problemSpec = z
  .strictObject({
    version: z.literal(1),
    source: collection,
    number: z.int().min(1).max(9999).optional(),
    company: slug.optional(),
    acronym: z
      .string()
      .regex(/^[a-z]{1,12}$/)
      .optional(),
    topic: slug,
    title: z
      .string()
      .trim()
      .min(1)
      .max(148)
      .regex(/^[^\n\r<>]+$/),
    slug,
    difficulty: z.enum(['Easy', 'Medium', 'Hard']),
    summary: detail,
    input: detail,
    output: detail,
    constraints: detail,
    ordering: detail,
    invalid: detail,
    additions: z.array(z.string().trim().min(1).max(750)).max(20),
    className: identifier,
    methods: z.array(method).min(1).max(24),
    comparison: z.enum(['exact', 'unordered', 'valid']),
    mutates: identifier.optional(),
    examples: z.array(exampleSchema).min(2).max(3)
  })
  .superRefine((s, ctx) => {
    const fail = (message: string): void => ctx.addIssue({ code: 'custom', message })
    if (s.source === 'leetcode' ? !s.number || s.additions.length : !!s.number)
      fail(
        'LeetCode requires its published ID and supplied constraints. Other sources get automatic numbering.'
      )
    if (s.source === 'oa' ? !s.company : !!s.company || !!s.acronym)
      fail('Only OA problems use a company and shortcut.')
    if (new Set(s.methods.map((m) => m.name)).size !== s.methods.length)
      fail('Method names must be unique.')
    const design = s.className !== 'Solution'
    const first = s.methods[0]
    if (!first) return
    if (
      design
        ? first.name !== '__init__' ||
          s.methods.length < 2 ||
          !!s.mutates ||
          s.comparison !== 'exact'
        : s.methods.length !== 1 || first.name === '__init__'
    )
      fail('Provide one Solution method or a design class with a constructor and its methods.')
    if (s.mutates && !first.params.some((p) => p.name === s.mutates))
      fail('The mutated argument must be a method parameter.')
    const dualOutput = s.mutates && first.returns.trim() !== 'None'
    if (dualOutput && s.comparison === 'unordered')
      fail('Use exact or valid comparison for both a return value and an in-place update.')
    for (const e of s.examples) {
      if (!design) {
        if (dualOutput && !mutationResult.safeParse(e.expected).success)
          fail(
            'For a return value and an in-place update, give expected as {"returned": value, "mutated": final argument}.'
          )
        if (e.ops || e.args.length !== first.params.length)
          fail('Check the example arguments against the method signature.')
      } else if (
        e.ops?.[0] !== s.className ||
        e.ops.length < 2 ||
        e.ops.length !== e.args.length ||
        !Array.isArray(e.expected) ||
        e.expected.length !== e.ops.length ||
        e.expected[0] !== null ||
        e.ops.some(
          (op, i) =>
            !Array.isArray(e.args[i]) ||
            e.args[i].length !==
              s.methods.find((m) => m.name === (i ? op : '__init__'))?.params.length
        )
      )
        fail(
          'Design examples require matching operations, argument lists and results starting with the constructor.'
        )
    }
    if (new Set(s.examples.map((e) => JSON.stringify([e.ops, e.args]))).size !== s.examples.length)
      fail('Give distinct examples.')
    if (JSON.stringify(s).length > 40000) fail('Use smaller examples and concise explanations.')
  })
export type ProblemSpec = z.infer<typeof problemSpec>
export type Example = z.infer<typeof exampleSchema>
export const intakeSchema = z.strictObject({
  id: z.uuid(),
  revisions: z.array(problemSpec).min(1).max(30),
  published: publicProblem.optional(),
  approved: z.int().positive().optional(),
  shortcut: z.string().optional(),
  createdCompany: z.boolean().optional()
})
export type Intake = z.infer<typeof intakeSchema>
export function matchesPublished(spec: ProblemSpec, published: PublicProblem): boolean {
  return (
    spec.source === 'leetcode' &&
    spec.number === published.number &&
    spec.slug === published.slug &&
    spec.title === published.title &&
    spec.difficulty === published.difficulty
  )
}
export const specAction = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  action: z.enum(['refine', 'approve', 'generate'])
})
export function signature(s: ProblemSpec): string {
  return (
    'class ' +
    s.className +
    ':\n' +
    s.methods
      .map(
        (m) =>
          '    def ' +
          m.name +
          '(' +
          ['self', ...m.params.map((p) => p.name + ': ' + p.type)].join(', ') +
          ') -> ' +
          m.returns +
          ':'
      )
      .join('\n')
  )
}
