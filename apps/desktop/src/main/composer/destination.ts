import type { AppState, ProblemMeta } from '../../shared/coding.ts'
import type { ProblemSpec } from '../../shared/problemSpec.ts'
import { normalize } from './context.ts'
import { Notice } from './storage.ts'

export interface Destination {
  folder: string
  key: string
  number: number
  shortcut: string
  selectors: string[]
  company?: string
  acronym?: string
  createdCompany: boolean
}
export function allEntries(state: AppState): ProblemMeta[] {
  return [...state.problems, ...(state.archived ?? [])]
}
export function duplicate(
  state: AppState,
  source: ProblemSpec['source'],
  id: string,
  company?: string
): ProblemMeta | undefined {
  const title = normalize(id)
  return allEntries(state).find(
    (p) =>
      p.collection === source &&
      (!company || p.topicSlug === company) &&
      ((source === 'leetcode' && p.num === Number(id.replace(/^#/, ''))) ||
        normalize(p.title) === title ||
        normalize(p.key.split('/').at(-1)!.replace(/^\d+-/, '')) === title)
  )
}
function companies(state: AppState): Map<string, string> {
  const map = new Map(Object.entries(state.companies ?? {}))
  for (const p of allEntries(state))
    if (p.collection === 'oa' && /^[a-z]+ \d+$/.test(p.runCommand))
      map.set(p.topicSlug, p.runCommand.split(' ')[0])
  return map
}
export function shortcut(state: AppState, company: string): string {
  const used = companies(state)
  const current = used.get(company)
  if (current) return current
  const base = company.replace(/[^a-z]/g, '').slice(0, 3) || 'oa'
  const taken = new Set(['pb', ...used.values()])
  const initials = company
    .split('-')
    .map((word) => word[0])
    .join('')
  if (/^[a-z]{2,6}$/.test(initials) && !taken.has(initials)) return initials
  if (!taken.has(base)) return base
  for (const c of 'abcdefghijklmnopqrstuvwxyz') if (!taken.has(base + c)) return base + c
  throw new Notice('Choose a unique company shortcut.')
}
export function leetTopics(state: AppState): string[] {
  return [
    ...new Set([
      ...(state.leetTopics ?? []),
      ...state.topics.filter((t) => t.collection === 'leetcode').map((t) => t.slug),
      ...allEntries(state)
        .filter((p) => p.collection === 'leetcode')
        .map((p) => p.topicSlug)
    ])
  ]
}
export function destination(state: AppState, spec: ProblemSpec): Destination {
  const all = allEntries(state)
  const leet = spec.source === 'leetcode'
  const oa = spec.source === 'oa'
  const company = spec.company
  if (leet && !leetTopics(state).includes(spec.topic))
    throw new Notice('Select an existing LeetCode topic.')
  const used = companies(state)
  const acronym = company ? (spec.acronym ?? shortcut(state, company)) : undefined
  if (
    company &&
    acronym &&
    (acronym === 'pb' ||
      [...used].some(([name, current]) =>
        name === company ? current !== acronym : current === acronym
      ))
  )
    throw new Notice(
      'Use the existing company shortcut or choose an unused lowercase shortcut other than pb.'
    )
  const duplicateProblem =
    duplicate(state, spec.source, spec.title, company) ??
    duplicate(state, spec.source, spec.slug, company) ??
    (leet ? duplicate(state, 'leetcode', String(spec.number)) : undefined)
  if (duplicateProblem)
    throw new Notice(
      '#' + duplicateProblem.id + ' already exists. Open it or restore it from Tracker → Archived.'
    )
  const siblings = all.filter(
    (p) => p.collection === spec.source && (!company || p.topicSlug === company)
  )
  const number = leet ? spec.number! : Math.max(0, ...siblings.map((p) => p.num)) + 1
  if (!leet && number > 99)
    throw new Notice('No free two-digit number is available in this collection.')
  const leaf = String(number).padStart(leet ? 4 : 2, '0') + '-' + spec.slug
  const folder = leet
    ? 'leetcode/' + spec.topic + '/' + leaf
    : oa
      ? 'oa-prep/' + company + '/' + leaf
      : 'project-based/' + leaf
  const key = leet ? 'leetcode/' + leaf : folder
  const command = leet ? String(number) : (oa ? acronym : 'pb') + ' ' + number
  const selectors = [command, ...(company ? [company + '/' + number] : []), leaf]
  if (
    all.some(
      (p) => p.folder.split('/').at(-1) === leaf || p.key === key || p.runCommand === command
    ) ||
    state.progress[key]
  )
    throw new Notice(
      'That folder, shortcut or history key is already reserved. Choose a different slug.'
    )
  return {
    folder,
    key,
    number,
    shortcut: command,
    selectors,
    company,
    acronym,
    createdCompany: !!company && !used.has(company)
  }
}
