import type { AppState } from '../../shared/coding.ts'
import type { View } from '../../shared/workspace.ts'
import type { ContextKey, Profile } from '../../shared/agents.ts'
import type { Session } from './coordinator.ts'
import { titleSyntax } from '../../shared/intent.ts'
import { commandSelector, type Step } from './route.ts'
import { Notice } from './storage.ts'

export type Entry = AppState['problems'][number]
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
export function link(p: Entry): string {
  return '[#' + p.id + ' ' + p.title.replace(/[[\]]/g, '') + '](#problem/' + p.key + ')'
}
export function matches(text: string, problems: Entry[]): Entry[] {
  const urls = [
    ...text.matchAll(/(?:^|\s)(?:https?:\/\/)?(?:www\.)?leetcode\.com\/problems\/([a-z0-9-]+)/gi)
  ]
  if (urls.length)
    return problems.filter(
      (p) =>
        p.collection === 'leetcode' &&
        urls.some((m) => p.key.split('/').at(-1)?.replace(/^\d+-/, '') === m[1].toLowerCase())
    )
  const normalized = ' ' + normalize(text) + ' '
  const exactIds = new Set(
    [
      ...text.matchAll(
        /(?:^|\s)(?:#|open\s*#?\s*(?=\d+[.!?]*$)|(?:leetcode|lc|problem)\s*#?\s*)(\d{1,6})\b/gi
      )
    ].map((m) => String(Number(m[1])))
  )
  if (/^\d+$/.test(text.trim())) exactIds.add(String(Number(text.trim())))
  const exact = problems.filter(
    (p) => p.key === text.trim() || p.runCommand.toLowerCase() === text.trim().toLowerCase()
  )
  if (exact.length) return exact
  const hits: { entry: Entry; start: number; end: number }[] = []
  for (const p of problems) {
    if (p.collection === 'leetcode' && exactIds.has(p.id)) {
      hits.push({ entry: p, start: -1, end: -1 })
      continue
    }
    const slug = p.key.split('/').at(-1)!.replace(/^\d+-/, '')
    const aliases = [normalize(p.title), normalize(slug)]
    if (p.collection !== 'leetcode') aliases.push(normalize(p.id), normalize(p.runCommand))
    if (p.collection === 'oa' && text.includes('/'))
      aliases.push(normalize(p.topicSlug + '/' + p.num))
    for (const alias of new Set(aliases)) {
      if (!alias) continue
      const token = ' ' + alias + ' '
      for (
        let start = normalized.indexOf(token);
        start !== -1;
        start = normalized.indexOf(token, start + 1)
      ) {
        const end = start + alias.length
        // An unknown numbered sequel is not a reference to its predecessor.
        if (/^(?:[ivx]+|\d+) /.test(normalized.slice(start + token.length))) continue
        hits.push({ entry: p, start, end })
      }
    }
  }
  const filtered = hits.filter(
    (h) =>
      !hits.some(
        (o) =>
          o.start >= 0 && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start
      )
  )
  return [...new Set(filtered.map((h) => h.entry))]
}
export function selectorMatches(p: Entry, selector: string): boolean {
  return (
    p.runCommand.toLowerCase() === selector ||
    p.runCommand.toLowerCase().replace(' ', '/') === selector ||
    p.key.split('/').at(-1) === selector ||
    (p.collection === 'oa' && p.topicSlug + '/' + p.num === selector) ||
    (p.collection === 'leetcode' && selector.replace(/^(?:lc|leetcode) /, '') === p.id)
  )
}

// Some exercise titles also name techniques. A request to explain a technique
// shouldn't change exercises, even when the user's current draft uses it.
const technique =
  /^(?:binary search|subsets?|permutations?|combinations?|linked lists?|merge sort|quick ?sort|stacks?|queues?|heaps?|hash maps?|trees?|graphs?|recursion|backtracking|two pointers?|sliding window|dynamic programming|union find|topological sort|trie|flood fill|binary search tree|bit manipulation|breadth first search|depth first search)$/
const indirect =
  /\b(?:(?:this|the current|current|my|that|the previous|previous|earlier|active) (?:problem|exercise)|the problem with|(?:the )?(?:problem|exercise) (?:statement|description|requirements?|constraints?|examples?|instructions?|input|output|prompt|details?))\b/gi
const explicitProblem = /#\d+|leetcode\.com\/problems\/|\b(?:leetcode|lc|problem|exercise)\b/i
function references(text: string, entries: Entry[]): Entry[] {
  const found = matches(text, entries)
  if (
    explicitProblem.test(text.replace(indirect, '')) ||
    /\b(?:hint for|stuck on|solution (?:to|for)|working on)\b/i.test(text)
  )
    return found
  return found.filter((p) => {
    const title = normalize(p.title)
    if (!technique.test(title)) return true
    return (
      normalize(text) === title ||
      (text.includes(p.title) &&
        /\b(?:solve|hint|help|solution|draft|approach|review|fix|trace|debug)\b/i.test(text))
    )
  })
}

function technicalPhrase(raw: string): boolean {
  const text = raw.replace(/^(?:the |my |a |an )+/i, '').trim()
  return (
    technique.test(normalize(text)) ||
    /^(?:memoization|tabulation|greedy(?: algorithms?)?|intervals?|arrays?|sorting|sliding windows?|bfs|dfs|dp|graphs?|strings?|stacks?|queues?|linked lists?|binary trees?|two pointers?|bitmasks?|prefix sums?|suffix sums?|hashing|dijkstra|binary heaps?|invariants?|time and space complexity|(?:first|second|third|last|inner|outer|next|nested) (?:loops?|lines?|steps?|examples?|tests?|cases?|conditions?|pointers?|parts?))\b/i.test(
      text
    ) ||
    /^(?:O\s*\(|[a-z]\w*[A-Z]\w*(?:\(\))?$|[a-z]\w*_\w+(?:\(\))?$)/.test(text) ||
    /^(?:how to|where to|first step|next step|failing (?:tests?|examples?|cases?)|problem with|infinite loop|handling|finding|checking|returning|counting|computing|solving|implementing|optimizing|using|python|line|loop|function|method|helper|base cases?|boundary cases?|edge cases?|test cases?|time complexity|space complexity|complexity|duplicates?|(?:invalid|empty|negative|positive|large|small|sorted|duplicate|single|missing|even|odd|zero)(?:[- ](?:element|length))? (?:numbers?|strings?|arrays?|values?|lists?|inputs?|integers?|elements?|cases?|keys?|tests?)|theory|recursion|indices|indexing|pointers?|overflow|performance|readability|off[- ]by[- ]one)\b/i.test(
      text
    )
  )
}

// Imperative navigation and draft operations need the whole supplied name.
export function exactReferences(raw: string, entries: Entry[]): Entry[] {
  const label = raw.trim().replace(/[!.?]+$/, '')
  if (
    /^(?:https?:\/\/)?(?:www\.)?leetcode\.com\/problems\/[a-z0-9-]+(?:\/[a-z0-9-]*)*(?:[?#]\S*)?$/i.test(
      label
    )
  )
    return matches(label, entries)
  const names = new Set([
    normalize(label),
    normalize(
      label
        .replace(/^(?:the\s+)?(?:(?:lc|leetcode|problem|exercise)\s*)?(?=#?\d+\b)/i, '')
        .replace(
          /^(?:the\s+)?(?:problem|exercise|leetcode)\s+|^the\s+|\s+(?:problem|exercise)$/gi,
          ''
        )
        .replace(/^#?0+(?=\d+$)/, '')
    )
  ])
  return entries.filter((p) =>
    [
      p.title,
      p.id,
      p.key,
      p.runCommand,
      p.id + ' ' + p.title,
      p.key.split('/').at(-1)!.replace(/^\d+-/, ''),
      ...(p.collection === 'oa' ? [p.topicSlug + '/' + p.num] : [])
    ].some((alias) => names.has(normalize(alias)))
  )
}
const unknownSequel = /\bx+\s+(?:[ivx]+|\d+)\b/i
const unmatched = 'I couldn’t match that exercise. Try its full title or ID.'
// An unknown exercise must not authorize an edit to a different draft.
export function draftTargets(text: string, entries: Entry[]): Entry[] {
  const syntax = titleSyntax(text, entries)
  const reference = syntax.match(
    /\b(?:for|on|in)\s+(?!(?:the )?(?:my|this|our|that|its|current|line|a|an|python|place|code|draft|editor|loop)\b)(.+?)\s*[.!?]*$/i
  )
  if (reference) {
    const nameSyntax = reference[1]
    const start = reference.index! + reference[0].indexOf(nameSyntax)
    const name = nameSyntax.replace(
      /\s+(?:so that|without|using|to (?:fix|handle|avoid)|and explain)\s+.*$/i,
      ''
    )
    const raw = text.slice(start, start + name.length)
    const targets = exactReferences(raw, entries)
    if (targets.length) return targets
    if (explicitProblem.test(raw.replace(indirect, '')) || !technicalPhrase(raw))
      throw new Notice(unmatched)
  }
  const found = references(text, entries)
  const bare = syntax.match(
    /^(?:(?:can|could|would) you |please )*(?:fix|edit|patch|rewrite|correct|update) (x+(?: x+)*\b.+)$/i
  )
  if (
    bare &&
    !/\b(?:code|method|draft|function|loop|bug|solution|implementation|using|with|so|to|for|in)\b/i.test(
      bare[1]
    ) &&
    !exactReferences(text.slice(-bare[1].length), entries).length
  )
    throw new Notice(unmatched)
  if (
    !found.length &&
    (explicitProblem.test(text.replace(indirect, '')) || unknownSequel.test(syntax))
  )
    throw new Notice(unmatched)
  return found
}

function isList(text: string): boolean {
  return /\b(?:compare|versus|vs|(?:^|please )list|unlike|similar|related|including|such as|for example|recommend|differences? between|differ(?:s|ent)? from|instead of|search for|filter|practice plan|what should i practice)\b/i.test(
    text
  )
}
export async function focus(s: Session, steps: Step[]): Promise<boolean> {
  const workspace = s.services.workspace
  if (!workspace) return true
  const { turn, signal } = s
  // A preceding archive or filter can change the page as part of this turn.
  // Only accept that verified transition. Manual navigation still cancels stale work.
  const expected = s.view
    ? { page: s.view.page, location: s.view.location, key: s.view.editor?.key }
    : turn.page
  const view = await workspace.send({ type: 'read' }, signal)
  if (
    view.page !== expected.page ||
    view.location !== expected.location ||
    view.editor?.key !== expected.key
  )
    throw new Notice('The active page changed. Send your request again.')
  s.view = view
  const catalog = s.catalog ?? (await workspace.load())
  s.catalog = catalog
  const active = catalog.problems.find((p) => p.key === view.editor?.key)
  if (view.editor && !active)
    throw new Notice('The active problem is missing. Refresh the library.')
  turn.page = {
    page: view.page,
    key: active?.key,
    label: active ? active.id + ' · ' + active.title : undefined,
    location: view.location
  }
  const first = steps[0]
  if (['intake', 'archive', 'restore', 'stage', 'manage'].includes(first.task)) return true
  const selector = commandSelector(first.text)
  // Selectors are exact. Unresolved selectors must not run the active exercise.
  const resolve = (entries: Entry[]): Entry[] => {
    if (selector) return entries.filter((p) => selectorMatches(p, selector))
    if (first.task === 'navigate') {
      const target = first.text
        .replace(
          /^(?:(?:can|could|would) you |please )*(?:open|go to|switch to|take me to|navigate to)\s+/i,
          ''
        )
        .replace(/\s+please[.?!]*$/i, '')
      return exactReferences(target, entries)
    }
    return matches(first.text, entries)
  }
  const list = isList(first.text)
  if (
    first.task === 'help' &&
    /\b(?:move|archive|restore|run|apply|edit|fix)\b/i.test(first.text) &&
    /\b(?:said|told|means|should i|do not|don['’]t|instead|never|unless)|^(?:if|can i)\b\b|[\n\r"\x60“”‘]/i.test(
      first.text
    ) &&
    !/\b(?:hint|no spoilers?|don't (?:give|show))\b/i.test(first.text.replace(/\binstead\b.*/i, ''))
  )
    return true
  const generic =
    /^(?:(?:please )?(?:explain|teach me|what is|how (?:does|do i use)|describe|show me how) )?(?:the )?(?:binary search|linked lists?|merge sort|quick ?sort|stacks?|queues?|heaps?|hash maps?|trees?|graphs?|recursion|backtracking|two pointers?|sliding window)(?: algorithm| approach| works?)?[.!?]*$/i.test(
      first.text
    )
  const draftAction = ['edit', 'preview', 'apply', 'undo', 'run'].includes(first.task)
  if (!selector && list && draftAction) {
    turn.answer += 'Choose one problem for the draft change or example run.'
    return false
  }
  if (!selector && (list || (generic && first.task === 'help'))) {
    s.nonFocal = true
    return true
  }
  const all = [...catalog.problems, ...(catalog.archived ?? [])]
  const candidates = ['edit', 'preview'].includes(first.task)
    ? draftTargets(first.text, all)
    : first.task === 'help'
      ? references(first.text, all)
      : resolve(all)
  let found = candidates.filter((p) => catalog.problems.includes(p))
  const inactive = candidates.filter((p) => !catalog.problems.includes(p))
  if (found.length && inactive.length) {
    turn.explicit = null
    turn.answer +=
      'Which problem do you mean? Give the exact ID or shortcut.\n\n' +
      [
        ...found.map((p) => '- ' + link(p)),
        ...inactive.map((p) => '- ' + p.id + ' · ' + p.title + ' (archived)')
      ].join('\n')
    return false
  }
  if (!found.length && inactive.length) {
    turn.explicit = inactive.length === 1 ? inactive[0].key : null
    turn.answer += inactive
      .map(
        (p) =>
          '#' +
          p.id +
          ' ' +
          p.title +
          ' is archived. Use Tracker → Archived or ask “Restore #' +
          p.id +
          '”.'
      )
      .join('\n\n')
    return false
  }
  if (!found.length && /\b(?:that|previous|earlier) (?:problem|exercise)\b/i.test(first.text)) {
    const key = s.chat.turns.findLast((t) => t.explicit !== undefined)?.explicit
    found = catalog.problems.filter((p) => p.key === key)
    if (!found.length) {
      turn.answer += 'Which problem do you mean? Give its exact title or ID.'
      return false
    }
  }
  const direct =
    first.task === 'navigate' ||
    draftAction ||
    !!selector ||
    /(?:https?:\/\/)?(?:www\.)?leetcode\.com\/problems\//i.test(first.text) ||
    /\b(?:hint|why|solve|trace|debug|help|explain|stuck|review|fix|quiz|interview|problem|exercise|leetcode|lc|approach|walk me through|work(?:ing)? on|teach|can we do|how about|solution|wrong|fails?|failing|draft)\b|#\d+/i.test(
      first.text
    )
  if (!direct && found.length === 1 && normalize(first.text) !== normalize(found[0].title))
    return true
  if (found.length > 1) {
    turn.explicit = null
    turn.answer +=
      'Which problem do you mean?\n\n' +
      found.map((p) => '- ' + link(p) + ' · ' + p.topic).join('\n')
    return false
  }
  const target = found[0]
  if (!target) {
    const named = first.text
      .replace(indirect, '')
      .match(
        /\b(?:hint for |help with |(?:solution|draft|code) (?:to|for) |open |problem #?|leetcode |lc #?)(?!this\b|the current\b|my\b|me\b|that\b)(.+?)[.?!]*$/i
      )?.[1]
    if (
      first.task === 'navigate' ||
      !!selector ||
      /#\d+\b|leetcode\.com\/problems\//i.test(first.text) ||
      unknownSequel.test(titleSyntax(first.text, all)) ||
      (named &&
        !technicalPhrase(named) &&
        !/\b(?:this|my|current|that|previous|earlier)\b/i.test(named))
    ) {
      turn.explicit = null
      turn.answer += 'I couldn’t match that exercise. Try its full title or ID, or ask to add it.'
      return false
    }
    if (
      !active &&
      (/\b(?:this|current|that|previous|earlier) (?:problem|exercise|draft|code)\b/i.test(
        first.text
      ) ||
        ['preview', 'edit', 'apply', 'undo', 'run'].includes(first.task))
    ) {
      turn.answer += 'Which problem should I use? Give its title or ID.'
      return false
    }
    return true
  }
  turn.explicit = target.key
  if (target.key !== active?.key) {
    const loaded = await workspace.send(
      { type: 'open', location: view.location, key: target.key },
      signal
    )
    if (loaded.page !== 'Problem' || loaded.editor?.key !== target.key)
      throw new Notice('The selected problem changed before it loaded.')
    s.view = loaded
    turn.page = {
      page: 'Problem',
      location: loaded.location,
      key: target.key,
      label: target.id + ' · ' + target.title
    }
    turn.activity.push({
      name: 'Open problem',
      details: target.id + ' · ' + target.title,
      status: 'done'
    })
    s.notify()
  }
  if (first.task === 'navigate') {
    turn.answer = 'Opened ' + link(target) + '.'
    if (selector) turn.answer += ' Choose Reset to starter in the editor to replace your draft.'
    if (steps.length === 1) return false
    steps.shift()
  }
  return true
}

export async function stillVisible(s: Session, allowChangedCode = false): Promise<View> {
  const view = s.view
  if (!view || !s.services.workspace) throw new Notice('Open a problem first.')
  const latest = await s.services.workspace.send({ type: 'read' }, s.signal)
  if (
    latest.location !== view.location ||
    latest.page !== view.page ||
    latest.editor?.key !== view.editor?.key ||
    latest.editor?.preview !== view.editor?.preview ||
    (!allowChangedCode && latest.editor?.revision !== view.editor?.revision)
  )
    throw new Notice('The page or draft changed. Send the request again for the visible version.')
  return latest
}

export function rememberContext(s: Session, ...keys: ContextKey[]): void {
  const used = (s.turn.contextKeys ??= [])
  for (const key of keys) if (!used.includes(key)) used.push(key)
}

export async function contextFor(
  s: Session,
  agent: Profile,
  task = s.turn.prompt
): Promise<Record<string, unknown>> {
  if (!s.view || !s.services.workspace) return {}
  const view = await stillVisible(s)
  const editor = view.editor
  const result: Record<string, unknown> = {}
  const include = (key: ContextKey, field: string, value: unknown): void => {
    if (value === undefined) return
    result[field] = value
    rememberContext(s, key)
  }
  if (view.page === 'Tracker' && s.allowed(agent, 'progress'))
    include('progress', 'filters', view.filters)
  if (editor) {
    const fresh = s.view.editor!
    result.problem = s.turn.page.label
    if (s.allowed(agent, 'statement'))
      include('statement', 'statement', await s.services.workspace.statement(editor.key))
    const allowed = s.allowed(agent, editor.preview ? 'attempt' : 'draft')
    if (allowed)
      include(
        editor.preview ? 'attempt' : 'draft',
        editor.preview ? 'readOnlySubmission' : 'editableDraft',
        fresh.code
      )
    if (
      editor.preview &&
      allowed &&
      fresh.comparisonDraft !== undefined &&
      s.allowed(agent, 'draft') &&
      /\b(?:compare|comparison|differences?|diff|versus|vs|changed)\b/i.test(task) &&
      /\b(?:draft|current code|working code)\b/i.test(task)
    )
      include('draft', 'editableDraft', fresh.comparisonDraft)
    if (fresh.selection && s.allowed(agent, 'selection') && (!editor.preview || allowed)) {
      const { from, to } = fresh.selection
      include('selection', 'selection', {
        line: fresh.code.slice(0, from).split('\n').length,
        text: fresh.code.slice(from, to)
      })
    }
    if (fresh.result && s.allowed(agent, 'result') && (!editor.preview || allowed))
      include(
        'result',
        'result',
        fresh.result.stale
          ? { stale: true, status: 'Earlier version. Do not infer the result of this draft.' }
          : fresh.result
      )
  }
  s.turn.included = [...new Set([...s.turn.included, ...Object.keys(result)])]
  return result
}
