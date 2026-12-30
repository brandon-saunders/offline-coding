// Inspect the Git index so a partial commit is checked exactly as it will be saved.
import { execFileSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const manifest = 'apps/desktop/scripts/default-problems.txt'
const folders = new Set(
  git('show', ':' + manifest)
    .trim()
    .split(/\r?\n/)
)
const prefix = 'modules/leetcode/'
const files = new Map()
const blocked =
  /(?:^|\/)(?:\.venv|node_modules|\.tracker|\.codex|\.auth|personal-practice|verified-library|backups|\.env(?!\.example$)(?:\..*)?|\.npmrc|(?:chatgpt-host|chatgpt-profile|providers|auth|protected-drafts|archived-problems)\.json|[^/]+\.(?:jsonl|ocbackup|pem|p12|p8|key|db|sqlite\w*))(?:\/|$)/i

for (const entry of git('ls-files', '--stage', '-z').split('\0')) {
  if (!entry) continue
  const tab = entry.indexOf('\t')
  const [mode, hash, stage] = entry.slice(0, tab).split(' ')
  const path = entry.slice(tab + 1)
  if (stage !== '0' || blocked.test(path))
    throw new Error('Unresolved or private file in the index. Review git status.')
  if (mode === '120000') {
    const target = git('cat-file', 'blob', hash)
    if (
      !path.startsWith('.claude/skills/') ||
      target !== '../../.agents/skills/' + path.split('/').pop()
    )
      throw new Error('Review unexpected symbolic link before committing.')
  }
  if (!path.startsWith(prefix)) continue
  const name = path.slice(prefix.length)
  if (!/^(?:leetcode|oa-prep|project-based|\.stubs)\//i.test(name)) continue
  if (mode !== '100644') throw new Error('Unexpected exercise file type.')
  files.set(name, hash)
}

if (
  folders.size !== 50 ||
  [...folders].some(
    (folder, i) => !folder.startsWith('project-based/' + String(i + 1).padStart(2, '0') + '-')
  )
)
  throw new Error('Expected 50 original starters in the desktop catalog.')
for (const folder of folders) {
  const stub = '.stubs/' + folder + '.py'
  const solution = folder + '/problem.py'
  if (!files.has(stub) || files.get(stub) !== files.get(solution))
    throw new Error('A staged solution differs from its blank starter. Keep practice code local.')
  files.delete(stub)
  for (const file of [
    'problem.py',
    'test_problem.py',
    'problem-description.md',
    'preface.md',
    'solution.md'
  ])
    if (!files.delete(folder + '/' + file)) throw new Error('Incomplete starter exercise.')
}
if (files.size) throw new Error('Extra exercise files staged outside the default catalog.')
console.log('Checked staged paths and 50 blank starters.')
