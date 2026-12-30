import type { AppState, ProblemMeta } from '../../shared/coding.ts'
import type { ProblemSpec } from '../../shared/problemSpec.ts'
import type { Destination } from './destination.ts'
import { py, type PackageCode, type Suite, type Lesson } from './packageCode.ts'
import { Notice } from './storage.ts'

const titles = [
  'Prerequisites & Core Concepts',
  'Problem Reframing',
  'Problem Signals & Pattern Recognition',
  'The Trap: Why the Obvious Approach Fails',
  'Core Intuition & Invariant',
  'Visual Dry Run',
  'Implementation Blueprint',
  'Edge Cases & Common Pitfalls',
  'Related Problems in This Repo',
  'Recall Check'
]
const tick = String.fromCharCode(96)
const fence = tick.repeat(3)
function safeText(text: string): string {
  if (
    /(?:https?:|(?:file|data):(?=\S)|javascript:|!\[|[\u202a-\u202e\u2066-\u2069])/i.test(text) ||
    text.includes(fence)
  )
    throw new Notice(
      'Keep exercise material offline. Remove links and embedded files before trying again.'
    )
  return text
}
function plain(text: string): string {
  return safeText(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/([\\[\]#*_!$~\x60])/g, '\\$1')
}
function description(s: ProblemSpec, n: number): string {
  const examples = s.examples.map((e, i) => {
    const input = e.ops
      ? py(e.ops) + '\n' + py(e.args)
      : s.methods[0].params.map((p, index) => p.name + ' = ' + py(e.args[index])).join(', ')
    if (input.includes(fence) || py(e.expected).includes(fence))
      throw new Notice('Use plain example literals.')
    return [
      '### Example ' + (i + 1),
      '**Input**\n' + fence + 'text\n' + input + '\n' + fence,
      '**Output**\n' + fence + 'text\n' + py(e.expected) + '\n' + fence,
      '**Explanation**  \n' + plain(e.explanation)
    ].join('\n\n')
  })
  return (
    [
      '# ' + n + '. ' + s.title,
      s.difficulty,
      plain(s.summary),
      plain(s.input),
      plain(s.output),
      ...(s.mutates ? ['Update ' + tick + s.mutates + tick + ' in place.'] : []),
      ...(s.mutates && s.methods[0].returns.trim() !== 'None'
        ? [
            'The judge checks both the return value (' +
              tick +
              'returned' +
              tick +
              ') and the changed argument (' +
              tick +
              'mutated' +
              tick +
              '). Return only the method result.'
          ]
        : []),
      plain(s.ordering),
      ...examples,
      '## Constraints',
      plain(s.constraints),
      plain(s.invalid),
      ...s.additions.map(plain)
    ].join('\n\n') + '\n'
  )
}
export function related(state: AppState, s: ProblemSpec): ProblemMeta[] {
  const relevant = state.problems.filter(
    (p) =>
      p.collection === 'leetcode' &&
      p.topicSlug === s.topic &&
      state.problems.filter((x) => x.runCommand === p.runCommand).length === 1
  )
  return relevant
    .sort(
      (a, b) =>
        Number(b.difficulty === s.difficulty) - Number(a.difficulty === s.difficulty) ||
        a.num - b.num
    )
    .slice(0, 3)
}
export function packageFiles(
  state: AppState,
  s: ProblemSpec,
  dest: Destination,
  g: Lesson,
  tests: Suite,
  code: PackageCode
): Record<string, string> {
  if (/[\n\r<>\\[\]#\x60]|https?:|file:|data:/i.test(s.title))
    throw new Notice('Use a plain offline title.')
  const references =
    related(state, s)
      .map((p) => '- ' + plain(p.title) + ' · ' + tick + 'run ' + p.runCommand + tick)
      .join('\n') || 'No active LeetCode problems share this topic yet.'
  const sections = [
    g.prerequisites,
    g.reframing,
    g.signals,
    g.pitfall,
    g.invariant,
    g.trace,
    g.blueprint,
    g.edges,
    '',
    g.recall
  ]
  const preface =
    [
      '> **Topic:** ' +
        plain(s.topic) +
        ' · **Difficulty:** ' +
        s.difficulty +
        ' · **Core Pattern:** ' +
        plain(g.pattern),
      ...sections.map(
        (text, i) =>
          '## ' + (i + 1) + '. ' + titles[i] + '\n\n' + (i === 8 ? references : plain(text))
      )
    ].join('\n\n') + '\n'
  const complexity = (name: string, m: Lesson['reference']): string =>
    name + ' · ' + plain(m.time) + ' time · ' + plain(m.space) + ' space'
  const implementation = (body: string, m: Lesson['reference']): string =>
    fence +
    'python\n' +
    body.trimEnd() +
    '\n\n# Time: ' +
    safeText(m.time).replace(/\s+/g, ' ') +
    '\n# Space: ' +
    safeText(m.space).replace(/\s+/g, ' ') +
    '\n' +
    fence
  const block = (label: string, body: string): string =>
    '<details>\n<summary>' + label + '</summary>\n\n' + body + '\n\n</details>'
  const leet = s.source === 'leetcode'
  const solution =
    [
      '# Solution: ' + s.title,
      ...(!leet ? ['## Hints', plain(g.hints)] : []),
      '## Baseline',
      plain(tests.baseline),
      '## Key Insight & Algorithm',
      plain(g.invariant),
      plain(g.blueprint),
      '## Worked Trace',
      plain(g.trace),
      '## Complexity',
      complexity('Baseline', tests.oracle),
      complexity('Optimized', g.reference),
      '## Code',
      ...(leet
        ? [
            block('Baseline', implementation(code.baseline, tests.oracle)),
            block('Optimized', implementation(code.reference, g.reference))
          ]
        : [implementation(code.reference, g.reference), '## Similar LeetCode Problems', references])
    ].join('\n\n') + '\n'
  const dir = dest.folder + '/'
  return {
    [dir + 'problem-description.md']: description(s, dest.number),
    [dir + 'preface.md']: preface,
    [dir + 'solution.md']: solution,
    [dir + 'problem.py']: code.stub,
    [dir + 'test_problem.py']: code.tests,
    ['.stubs/' + dest.folder + '.py']: code.stub,
    ...(dest.company
      ? {
          ['oa-prep/' + dest.company + '/company.json']:
            JSON.stringify({ acronym: dest.acronym }) + '\n'
        }
      : {})
  }
}
