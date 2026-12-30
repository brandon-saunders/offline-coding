import { parser } from '@lezer/python'
import { z } from 'zod'
import type { Destination } from './destination.ts'
import { literal, type ProblemSpec, type Example } from '../../shared/problemSpec.ts'
import { Notice } from './storage.ts'

const prose = z.string().trim().min(8).max(4000)
const body = z.string().trim().min(1).max(16000)
const implementation = z.strictObject({
  imports: z.array(z.string().max(180)).max(12),
  bodies: z.array(body).min(1).max(24),
  time: z.string().min(1).max(200),
  space: z.string().min(1).max(200)
})
export const lesson = z.strictObject({
  pattern: z.string().trim().min(1).max(150),
  prerequisites: prose,
  reframing: prose,
  signals: prose,
  pitfall: prose,
  invariant: prose,
  trace: prose,
  blueprint: prose,
  edges: prose,
  recall: prose,
  hints: prose,
  reference: implementation
})
export type Lesson = z.infer<typeof lesson>
export const suite = z.strictObject({
  oracle: implementation,
  baseline: prose,
  boundaries: z
    .array(
      z.strictObject({
        id: z
          .string()
          .max(64)
          .regex(/^(?!example)[a-z0-9]+(?:-[a-z0-9]+)*$/),
        args: z.array(literal).max(200),
        ops: z
          .array(z.string().regex(/^[A-Za-z]\w*$/))
          .max(200)
          .optional(),
        expected: literal
      })
    )
    .min(3)
    .max(20),
  constraints: body,
  small: body,
  large: body,
  largeMin: z.int().min(2).max(1000000000),
  valid: body.optional(),
  invalidOutputs: z.array(literal).max(3).optional()
})
export type Suite = z.infer<typeof suite>
type Implementation = z.infer<typeof implementation>
export function py(value: unknown): string {
  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'string' || typeof value === 'number') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(py).join(', ') + ']'
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .map(([k, v]) => py(k) + ': ' + py(v))
        .join(', ') +
      '}'
    )
  throw new Notice('Invalid example data.')
}
const supported =
  'bisect|collections|copy|dataclasses|decimal|fractions|functools|heapq|itertools|math|operator|random|re|statistics|string|typing'
function imports(list: string[]): string {
  const line = new RegExp(
    '^(?:import (' +
      supported +
      ')|from (' +
      supported +
      ') import [a-zA-Z][a-zA-Z0-9_]*(?:, [a-zA-Z][a-zA-Z0-9_]*)*)$'
  )
  if (list.some((v) => !line.test(v)))
    throw new Notice(
      'Unsupported import in generated code. Try again with standard data structures.'
    )
  return [...new Set(list)].join('\n')
}
// A quality gate only. All code, including every helper, is still untrusted inside WASM.
function indent(body: string, n = 4): string {
  let invalid = /[\0\r]|\x60\x60\x60/.test(body)
  parser.parse(body).iterate({
    enter(node) {
      if (node.name === 'ImportStatement') invalid = true
      if (node.name !== 'VariableName' && node.name !== 'PropertyName') return
      const name = body.slice(node.from, node.to)
      if (/^(?:__\w+__|pytest|testinfo|NotImplementedError)$/.test(name)) invalid = true
      if (node.name !== 'VariableName') return
      const parent = node.node.parent
      if (
        parent?.name === 'CallExpression' &&
        parent.from === node.from &&
        /^(?:exec|eval|compile|globals|locals|vars|open|input|exit|quit|setattr|delattr|breakpoint)$/.test(
          name
        )
      )
        invalid = true
      if (parent?.name === 'MemberExpression' && /^(?:os|sys|ctypes|subprocess|socket)$/.test(name))
        invalid = true
    }
  })
  if (invalid)
    throw new Notice('The generated code used an unsupported operation. No package was installed.')
  return body
    .split('\n')
    .map((line) => ' '.repeat(n) + line)
    .join('\n')
}
const provided = {
  ListNode:
    'class ListNode:\n    """Provided node type for a singly linked list."""\n\n    def __init__(self, val: int = 0, next: ListNode | None = None):\n        self.val = val\n        self.next = next',
  TreeNode:
    'class TreeNode:\n    """Provided binary-tree node type."""\n\n    def __init__(self, val: int = 0, left: TreeNode | None = None, right: TreeNode | None = None):\n        self.val = val\n        self.left = left\n        self.right = right',
  Node: 'class Node:\n    """Provided graph node. Each instance owns its neighbor list."""\n\n    def __init__(self, val: int = 0, neighbors: list[Node] | None = None):\n        self.val = val\n        self.neighbors = neighbors if neighbors is not None else []'
}
const builders = { ListNode: 'build_list', TreeNode: 'build_tree', Node: 'build_graph' }
type Helper = keyof typeof provided
function helpers(spec: ProblemSpec): Helper[] {
  const types = spec.methods.flatMap((m) => [m.returns, ...m.params.map((p) => p.type)]).join(' ')
  const names = (Object.keys(provided) as Helper[]).filter((name) =>
    new RegExp('\\b' + name + '\\b').test(types)
  )
  if (names.includes('Node') && !/graph/.test(spec.topic))
    throw new Notice(
      'This Node definition needs a graph layout. Use a plain list representation or specify the graph topic.'
    )
  return names
}
function definition(spec: ProblemSpec, name: string, impl?: Implementation): string {
  if (impl && spec.methods.length !== impl.bodies.length)
    throw new Notice('A generated implementation is missing a method.')
  const lines = ['class ' + name + ':']
  for (const [i, m] of spec.methods.entries()) {
    const params = ['self', ...m.params.map((p) => p.name + ': ' + p.type)].join(', ')
    lines.push(
      '    def ' + m.name + '(' + params + ') -> ' + m.returns + ':',
      impl ? indent(impl.bodies[i], 8) : '        raise NotImplementedError',
      ''
    )
  }
  return lines.join('\n')
}
function header(dest: Destination): string {
  const { selectors } = dest
  return [
    '# Protected exercise in Offline Coding. Run examples in Composer with any of these shortcuts.',
    ...selectors.map((s) => '#   run ' + s),
    '# Open this problem for reset in Composer, then choose Reset to starter in the editor.',
    '#   rst ' + selectors[0],
    '# Use the desktop Run and Submit controls for protected Python.'
  ].join('\n')
}
// The starter keeps the published annotations. Both sets of executable
// examples convert JSON fixtures using this normalized container shape.
function inputShape(annotation: string): string {
  const type = annotation
    .replaceAll(' ', '')
    .replaceAll('typing.', '')
    .replaceAll('List[', 'list[')
    .replace(/\|None$/, '')
    .replace(/^None\|/, '')
  if (type.startsWith('Optional[') && type.endsWith(']')) return inputShape(type.slice(9, -1))
  if (type.startsWith('list[') && type.endsWith(']'))
    return 'list[' + inputShape(type.slice(5, -1)) + ']'
  return type
}
function nodeExample(shape: string, node: Helper, expr: string, depth = 0): string {
  if (shape.startsWith('list[')) {
    const name = depth ? 'item' + depth : 'item'
    const child = nodeExample(shape.slice(5, -1), node, name, depth + 1)
    return '[' + child + ' if ' + name + ' is not None else None for ' + name + ' in ' + expr + ']'
  }
  return expr === 'None' ? 'None' : builders[node] + '(' + node + ', ' + expr + ')'
}
function debugBlock(spec: ProblemSpec): { lines: string[]; check: string } {
  const ex = spec.examples[0]
  const nodes = helpers(spec)
  const lines: string[] = []
  const output = (call: string, expected: unknown): void => {
    lines.push(
      'print(' + call + ')',
      '# expected: ' +
        py(expected) +
        (spec.comparison === 'exact'
          ? ''
          : spec.comparison === 'unordered'
            ? ' (any order)'
            : ' (any valid order)')
    )
  }
  if (ex.ops) {
    const args = ex.args as unknown[][]
    lines.push('instance = ' + spec.className + '(' + args[0].map(py).join(', ') + ')')
    for (let i = 1; i < ex.ops.length; i++)
      output(
        'instance.' + ex.ops[i] + '(' + args[i].map(py).join(', ') + ')',
        (ex.expected as unknown[])[i]
      )
  } else {
    const method = spec.methods[0]
    if (nodes.length)
      lines.push(
        'from debug_helpers import ' + nodes.map((h) => builders[h]).join(', '),
        'from testinfo import to_plain'
      )
    const args = method.params.map((p, i) => {
      const node = nodes.find((n) => p.type.includes(n))
      if (node) {
        const expr = nodeExample(inputShape(p.type), node, py(ex.args[i]))
        lines.push(p.name + ' = ' + expr)
        return p.name
      }
      if (spec.mutates === p.name) {
        lines.push(p.name + ' = ' + py(ex.args[i]))
        return p.name
      }
      return py(ex.args[i])
    })
    let call = 'Solution().' + method.name + '(' + args.join(', ') + ')'
    if (spec.mutates) {
      if (method.returns.trim() === 'None') {
        lines.push(call)
        call = spec.mutates
      } else {
        // Python evaluates dict values in order, so the call runs before the changed input is observed.
        call = '{"returned": ' + call + ', "mutated": ' + spec.mutates + '}'
      }
    }
    if (nodes.length) call = 'to_plain(' + call + ')'
    output(call, ex.expected)
  }
  const assertions = ex.ops
    ? 'assert observed == ' + py((ex.expected as unknown[]).slice(1))
    : 'assert len(observed) == 1 and _matches(' +
      py(ex.args) +
      ', ' +
      py(ex.expected) +
      ', observed[0])'
  const callLines = lines
    .filter((l) => !l.startsWith('#'))
    .map((l) => l.replace(/^print\(/, 'observed.append('))
  const check = [
    'def test_example_debug():',
    '    """Exercises the starter debug block using the reference implementation."""',
    '    observed = []',
    ...callLines.map((l) => '    ' + l),
    '    ' + assertions
  ].join('\n')
  return { lines, check }
}

export interface PackageCode {
  stub: string
  reference: string
  baseline: string
  tests: string
  debug: string
  total: number
}
function literalId(e: Pick<Example, 'args' | 'ops'>): string {
  return JSON.stringify([e.args, e.ops ?? []])
}
export function packageCode(
  spec: ProblemSpec,
  dest: Destination,
  guide: Lesson,
  checks: Suite,
  template: string
): PackageCode {
  const { oracle, boundaries } = checks
  if (
    JSON.stringify(oracle.bodies).replaceAll(/\s/g, '') ===
      JSON.stringify(guide.reference.bodies).replaceAll(/\s/g, '') ||
    oracle.bodies.some((b) => new RegExp('\\b' + spec.className + '\\b').test(b))
  )
    throw new Notice('The oracle must be an independent implementation.')
  if (
    spec.comparison === 'valid' &&
    (!checks.valid || checks.invalidOutputs?.length !== spec.examples.length)
  )
    throw new Notice(
      'Multiple-answer problems need a validator and a rejected output for every example.'
    )
  if (
    new Set(boundaries.map((b) => b.id)).size !== boundaries.length ||
    new Set([...spec.examples, ...boundaries].map(literalId)).size !==
      spec.examples.length + boundaries.length
  )
    throw new Notice('Give distinct examples and boundary cases.')
  const methods = spec.methods
  const first = methods[0]
  const nodes = helpers(spec)
  const prelude =
    'from __future__ import annotations\n\n' + nodes.map((n) => provided[n] + '\n\n\n').join('')
  const example = debugBlock(spec)
  const stub =
    header(dest) +
    '\n\n' +
    prelude +
    definition(spec, spec.className) +
    '\n\nif __name__ == "__main__":\n' +
    example.lines.map((l) => '    # ' + l).join('\n') +
    '\n    pass\n'
  const source = (impl: Implementation): string =>
    prelude + imports(impl.imports) + '\n\n' + definition(spec, spec.className, impl)
  const reference = source(guide.reference)
  const baseline = source(oracle)
  const design = spec.className !== 'Solution'
  const sizes = [
    ...spec.constraints.matchAll(
      /(?:length|size|len\([^)]+\)|\.length)\s*(?:is at most|<=|≤)\s*(10\^\d+|[\d,]+)/gi
    )
  ].map((m) =>
    m[1].includes('^') ? 10 ** Number(m[1].split('^')[1]) : Number(m[1].replaceAll(',', ''))
  )
  const minimum = Math.max(checks.largeMin, Math.floor(Math.max(0, ...sizes) * 0.9))
  if (!Number.isFinite(minimum) || minimum > 1e9) throw new Notice('Choose a feasible large case.')
  const literalRows = [
    ...spec.examples.map((ex, i) => ({ ...ex, id: 'example-' + (i + 1) })),
    ...boundaries
  ]
  const tests = [
    'from __future__ import annotations',
    'import random',
    'from copy import deepcopy',
    'import pytest',
    'from pytest import param',
    'from testinfo import check, run_ops, same, to_plain',
    'from problem import ' + [spec.className, ...nodes].join(', '),
    ...(nodes.length
      ? ['from debug_helpers import ' + nodes.map((h) => builders[h]).join(', ')]
      : []),
    imports(oracle.imports),
    '',
    'LEARNER = ' + spec.className,
    'DESIGN = ' + py(design),
    'METHOD = ' + py(first.name),
    'PARAMS = ' + py(first.params.map((p) => p.name)),
    'TYPES = ' + py(first.params.map((p) => inputShape(p.type))),
    'NODE_TYPES = {' + nodes.map((n) => n + ': ' + builders[n]).join(', ') + '}',
    'ARITY = ' +
      py(
        Object.fromEntries(
          methods.map((m) => [m.name === '__init__' ? spec.className : m.name, m.params.length])
        )
      ),
    'MUTATED = ' + py(spec.mutates ? first.params.findIndex((p) => p.name === spec.mutates) : null),
    'DUAL_OUTPUT = ' + py(!!spec.mutates && first.returns.trim() !== 'None'),
    'SEED = ' + dest.number,
    'LARGE_MIN = ' + minimum,
    'COMPARISON = ' + py(spec.comparison),
    'NOTE = ' + py(spec.comparison === 'exact' ? null : spec.ordering),
    'LITERALS = [',
    ...literalRows.map(
      (e) =>
        '    param(' +
        py(e.args) +
        ', ' +
        py(e.ops ?? []) +
        ', ' +
        py(e.expected) +
        ', id=' +
        py(e.id) +
        '),'
    ),
    ']',
    '',
    definition(spec, 'Oracle', oracle),
    'def in_bounds(args, ops):',
    indent(checks.constraints),
    '',
    'def small_case(rng):',
    indent(checks.small),
    '',
    'def large_case():',
    indent(checks.large),
    '',
    'def valid_answer(args, expected, output):',
    indent(checks.valid ?? 'return False'),
    '',
    template
  ].join('\n')
  const controls =
    spec.comparison === 'valid'
      ? [
          'def test_example_rejections():',
          '    """Check that invalid alternative answers fail."""',
          ...spec.examples.map(
            (e, i) =>
              '    assert not _matches(' +
              py(e.args) +
              ', ' +
              py(e.expected) +
              ', ' +
              py(checks.invalidOutputs![i]) +
              ')'
          )
        ].join('\n')
      : ''
  return {
    stub,
    reference,
    baseline,
    tests,
    debug: example.check + '\n\n' + controls,
    total: literalRows.length + 2
  }
}
