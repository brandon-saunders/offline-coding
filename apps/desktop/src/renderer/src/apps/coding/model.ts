export * from '../../../../../../../modules/leetcode/dashboard/src/lib/model'
export {
  buildPracticeProblems as buildProblems,
  type PracticeProblem as Problem
} from '../../../../../../../modules/leetcode/dashboard/src/lib/model'

export function problemPath(key: string, list = 'all'): string {
  return '/coding/problem/' + key + (list === 'all' ? '' : '?list=' + encodeURIComponent(list))
}
