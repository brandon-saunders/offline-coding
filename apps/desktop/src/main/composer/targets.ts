import type { Step } from './route.ts'
import type { Session } from './coordinator.ts'
import { type Entry, exactReferences } from './context.ts'
import { partsOutsideTitles, titleSyntax } from '../../shared/intent.ts'
import { Notice } from './storage.ts'

// Narrower than conversational matching. No fuzzy titles, filtered sets or incidental names can authorize writes.
export function targets(
  s: Session,
  text: string,
  entries: Entry[],
  explicit = s.turn.explicit
): Entry[] {
  const query = text
    .trim()
    .replace(/^(?:(?:can|could|would) you |please )*/i, '')
    .replace(
      /^(?:move|mark|set|change|put|advance|promote|unarchive|archive|restore|delete|remove)\s+(?:the stage (?:of|for) )?/i,
      ''
    )
    .replace(/[?.!]+$/, '')
    .trim()
  const resolve = (label: string): Entry[] => {
    const cleaned = label.replace(/^(?:and |problem |exercise )+/i, '').trim()
    if (/^it$/i.test(cleaned) && explicit !== undefined)
      return entries.filter((p) => p.key === explicit)
    if (
      /^(?:this|it|this problem|this exercise|the current problem|current problem|this one)$/i.test(
        cleaned
      )
    ) {
      return entries.filter((p) => p.key === s.view?.editor?.key)
    }
    if (
      /^(?:that (?:one|problem|exercise)|(?:the )?(?:previous|earlier) (?:problem|exercise))$/i.test(
        cleaned
      )
    ) {
      // A current-turn match, even an ambiguous one, takes precedence over history.
      // Never silently pick a different exercise after opening an explicit target.
      if (explicit !== undefined) {
        if (!/^that /i.test(cleaned)) return []
        return entries.filter((p) => p.key === explicit)
      }
      const key = s.chat.turns.slice(0, -1).findLast((t) => t.explicit !== undefined)?.explicit
      return entries.filter((p) => p.key === key)
    }
    return exactReferences(cleaned, entries)
  }
  const single = resolve(query)
  if (single.length === 1) return single
  const items = partsOutsideTitles(query, titleSyntax(query, entries, true), /\s*,\s*|\s+and\s+/gi)
  if (items.length > 25) throw new Notice('Choose at most 25 explicit problem IDs at a time.')
  const found = new Set<Entry>()
  for (const item of items) {
    const possible = resolve(item)
    if (possible.length !== 1)
      throw new Notice(
        'Specify one exact title or ID for each target. I could not uniquely match “' +
          item.slice(0, 100) +
          '”.'
      )
    found.add(possible[0])
  }
  return [...found]
}

export function archiveTargets(s: Session, step: Step, explicit = s.turn.explicit): Entry[] {
  if (!s.catalog) throw new Notice('Refresh the library and try again.')
  const all = [...s.catalog.problems, ...(s.catalog.archived ?? [])]
  const rows = new Set<Entry>()
  for (const text of step.clauses ?? [step.text]) {
    const found = targets(s, text, all, explicit)
    for (const item of found) rows.add(item)
    explicit = found.length === 1 ? found[0].key : null
  }
  if (rows.size > 25) throw new Notice('Choose at most 25 explicit problem IDs at a time.')
  return [...rows]
}
