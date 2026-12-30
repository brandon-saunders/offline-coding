import { lesson, suite, type Lesson, type Suite } from '../src/main/composer/packageCode.ts'
export function sampleLesson(): Lesson {
  return lesson.parse({
    pattern: 'Running extrema',
    prerequisites: 'Read a list and keep two scalar values.',
    reframing: 'The temperature span depends only on the extreme values.',
    signals: 'A final difference between two extremes suggests a scan.',
    pitfall: 'Sorting works but spends time on the order between the extremes.',
    invariant: 'Keep the smallest and largest reading in the prefix.',
    trace: 'Start at 0. The next reading sets the maximum to 4. The final 1 leaves a span of 4.',
    blueprint: 'Scan for the minimum, scan for the maximum, then subtract the two.',
    edges: 'A single reading or a constant list gives zero. Include negative values.',
    recall: 'Which two readings determine the entire answer?',
    hints: 'Focus on the warmest and coldest days.',
    reference: {
      imports: [],
      bodies: ['return max(temperatures) - min(temperatures)'],
      time: 'O(n)',
      space: 'O(1)'
    }
  })
}
export function sampleSuite(): Suite {
  return suite.parse({
    oracle: {
      imports: [],
      bodies: ['ordered = sorted(temperatures)\nreturn ordered[-1] - ordered[0]'],
      time: 'O(n log n)',
      space: 'O(n)'
    },
    baseline: 'Sort and take the difference between the last and first reading.',
    boundaries: [
      { id: 'single', args: [[1]], expected: 0 },
      { id: 'constant', args: [[7, 7]], expected: 0 },
      { id: 'limits', args: [[100, -100]], expected: 200 }
    ],
    constraints: 'return 1 <= len(args[0]) <= 1000 and all(-100 <= x <= 100 for x in args[0])',
    small: 'return {"args": [[rng.randint(-100, 100) for _ in range(rng.randint(1, 12))]]}',
    large: 'return {"args": [[-100, 100] * 500], "expected": 200}',
    largeMin: 1000
  })
}
