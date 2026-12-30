import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Build from an explicit list. A checkout may also contain private exercises,
// saved solutions, a virtual environment and a live tracker.
export function defaultPractice(
  desktop: string,
  include: (source: string, target: string) => void
): void {
  const root = join(desktop, '../../modules/leetcode')
  const folders = readFileSync(join(desktop, 'scripts/default-problems.txt'), 'utf8')
    .trim()
    .split(/\r?\n/)
  const allowed = /^project-based\/\d{2}-[a-z0-9-]+$/
  if (
    folders.length !== 50 ||
    new Set(folders).size !== 50 ||
    folders.some(
      (f, i) =>
        !allowed.test(f) || !f.startsWith('project-based/' + String(i + 1).padStart(2, '0') + '-')
    )
  )
    throw new Error('Expected 50 unique starter folders in default-problems.txt')

  for (const helper of ['testinfo.py', 'conftest.py', 'debug_helpers.py'])
    include(join(root, helper), helper)
  for (const folder of folders) {
    const stub = '.stubs/' + folder + '.py'
    include(join(root, stub), stub)
    include(join(root, stub), folder + '/problem.py')
    for (const name of ['problem-description.md', 'preface.md', 'solution.md', 'test_problem.py'])
      include(join(root, folder, name), folder + '/' + name)
  }
}
