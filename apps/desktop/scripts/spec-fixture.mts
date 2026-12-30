import { problemSpec, type ProblemSpec } from '../src/shared/problemSpec.ts'
export function sampleSpec(source: ProblemSpec['source'] = 'project'): ProblemSpec {
  return problemSpec.parse({
    version: 1,
    source,
    title: 'Temperature Span',
    slug: 'temperature-span',
    difficulty: 'Easy',
    topic: 'math',
    ...(source === 'leetcode'
      ? { number: 1010 }
      : source === 'oa'
        ? { company: 'atlas-bank', acronym: 'ab' }
        : {}),
    summary: 'Find the difference between the highest and lowest recorded temperature.',
    input: 'One nonempty list of integer temperatures.',
    output: 'Return the span as an integer.',
    constraints: '1 <= len(temperatures) <= 1000. Each reading is between -100 and 100.',
    ordering: 'The order of the readings does not matter. Equal readings give zero.',
    invalid: 'Inputs are guaranteed valid.',
    className: 'Solution',
    methods: [
      { name: 'span', params: [{ name: 'temperatures', type: 'list[int]' }], returns: 'int' }
    ],
    comparison: 'exact',
    additions: source === 'oa' ? ['Limit input length to 1000.'] : [],
    examples: [
      { args: [[0, 4, 1]], expected: 4, explanation: 'Four minus zero is four.' },
      { args: [[-2, 4]], expected: 6, explanation: 'Four minus negative two is six.' }
    ]
  })
}
