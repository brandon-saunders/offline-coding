import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  problemSpec,
  matchesPublished,
  signature,
  type ProblemSpec,
  type PublicProblem
} from '../../shared/problemSpec.ts'
import type { ProblemMeta } from '../../shared/coding.ts'
import { infer, type Session } from './coordinator.ts'
import { link } from './context.ts'
import { destination, duplicate, leetTopics, shortcut } from './destination.ts'
import { effective, authorize, current } from './permissions.ts'
import { boundaries, structured, type Step } from './route.ts'
import { Notice } from './storage.ts'
import { offline } from './lookup.ts'

const proposal = z.union([
  z.strictObject({ question: z.string().trim().min(1).max(600) }),
  problemSpec
])
type Source = ProblemSpec['source']
export function sourceOf(raw: string): Source {
  const text = raw.trim().replace(/^(?:(?:can|could|would) you |please )*/i, '')
  if (/\b(?:oa|assessment|online assessment|company)\b/i.test(text)) return 'oa'
  if (/\bleetcode[- ]style\b/i.test(text)) return 'project'
  if (/\b(?:leetcode|lc)\b|^add (?:(?:lc\s*)?#?\d+|https?:)/i.test(text)) return 'leetcode'
  if (
    /^add (?:the )?(?:(?:problem|exercise) (?!about|from|based|using)|[a-z0-9]+(?: [a-z0-9]+)* (?:problem|exercise)$)/i.test(
      text
    ) &&
    !/\b(?:an?|this|my|new|original|custom|project|about|idea|from|for)\b/i.test(text)
  )
    return 'leetcode'
  if (
    /^add (?!an? |this |my |the ).+/i.test(text) &&
    !/\b(?:problem|exercise|idea|original|project|coding challenge)\b/i.test(text)
  )
    return 'leetcode'
  return 'project'
}
export function leetQuery(text: string): string | undefined {
  if (/[\r\n]/.test(text)) return
  const cleaned = text
    .trim()
    .replace(/^(?:(?:can|could|would) you |please )*/i, '')
    .replace(/^(?:add|import|create|generate|make)\s+/i, '')
    .replace(/^(?:(?:a |an |the |new )?(?:leetcode|lc|problem|exercise)\s+)+/i, '')
    .replace(/^(?:lc|leetcode)(?=\d)|^(?:title|called|named) /i, '')
    .replace(/\s+to (?:my |the )?library$/i, '')
    .replace(/^(?:the )?(.+) (?:problem|exercise)[.?!]*$/i, '$1')
    .replace(/[.?!]+$/, '')
    .replace(/^#/, '')
    .trim()
  const url = cleaned.match(
    /^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([a-z0-9-]+)(?:\/[a-z0-9-]*)*\/?(?:[?#]\S*)?$/i
  )
  if (url) return url[1].toLowerCase()
  return /^[\p{L}\p{N}][\p{L}\p{N} '’(),-]{0,110}$/u.test(cleaned) ? cleaned : undefined
}
function ask(
  s: Session,
  source: Source,
  question: string,
  phase: 'lookup' | 'paste' | 'model' = 'paste',
  published?: PublicProblem
): void {
  const pending = s.chat.clarification
  const answers = pending
    ? [...(pending.answers ?? []), { question: pending.question, answer: s.turn.prompt }]
    : []
  if (s.chat.intake) delete s.chat.intake.approved
  s.chat.clarification = {
    source,
    question,
    phase,
    prompt: pending?.prompt ?? s.turn.prompt,
    answers,
    published,
    usedFiles: !!s.files.length
  }
  s.turn.answer += question
  s.checkpoint()
}
function exists(s: Session, p: ProblemMeta): void {
  delete s.chat.clarification
  s.turn.explicit = p.key
  s.turn.answer += s.catalog!.archived?.some((a) => a.key === p.key)
    ? '#' +
      p.id +
      ' ' +
      p.title +
      ' is archived. Ask “Restore #' +
      p.id +
      '” or use Tracker → Archived.'
    : 'Already in your library. Open ' + link(p) + '.'
}
export function knownIntake(s: Session): boolean {
  if (
    s.request.spec ||
    !s.catalog ||
    (s.chat.clarification && s.chat.clarification.phase !== 'lookup')
  )
    return false
  const text = s.turn.prompt
  if ((s.chat.clarification?.source ?? sourceOf(text)) !== 'leetcode') return false
  const query = leetQuery(text)
  if (!query) return false
  const known = duplicate(s.catalog, 'leetcode', query)
  if (!known) return false
  exists(s, known)
  return true
}
async function approve(s: Session, step: Step): Promise<void> {
  const intake = s.chat.intake!
  const spec = intake.revisions.at(-1)!
  const dest = destination(s.catalog!, spec)
  if (dest.createdCompany)
    await s.review({
      title: 'Use “' + dest.acronym + '” for ' + dest.company + '?',
      detail:
        'New company shortcut · run ' +
        dest.shortcut +
        '. Nothing will be created until installation.',
      accept: 'Confirm shortcut'
    })
  current(s)
  const revision = intake.revisions.length
  await s.review({
    title: 'Approve revision ' + revision + '?',
    detail:
      (spec.number ? spec.number + '. ' : '') +
      spec.title +
      ' · ' +
      spec.difficulty +
      ' · ' +
      spec.topic +
      '\n' +
      spec.summary +
      (spec.additions.length ? '\nProposed additions\n' + spec.additions.join('\n') : ''),
    preview: [
      signature(spec),
      spec.input,
      spec.output,
      spec.constraints,
      spec.ordering,
      spec.invalid,
      spec.comparison,
      ...spec.examples.map((e) => JSON.stringify(e)),
      dest.folder
    ].join('\n\n'),
    accept: spec.additions.length ? 'Approve including additions' : 'Approve specification'
  })
  current(s)
  if (s.chat.intake !== intake || s.request.spec?.revision !== revision)
    throw new Notice('Review the new revision.')
  delete s.chat.clarification
  intake.approved = revision
  intake.shortcut = dest.shortcut
  intake.createdCompany = dest.createdCompany
  s.turn.receipts.push(
    'Approved revision ' + revision + ' · ' + step.agent.name + ' · ' + dest.shortcut
  )
  s.turn.answer =
    'Specification approved. Generation and isolated checks are separate. Nothing has been installed.'
  s.checkpoint()
}

const instructions = [
  boundaries,
  'Refine one offline practice problem. Only ask about material gaps. Output JSON, either {"question":"one concise clarification"} or the specification below. Never include executable code. Use plain text, no HTML or external links. Rephrase statements in your own words.',
  'Required shape: {version:1, source:"leetcode"|"oa"|"project", title, slug, topic, difficulty:"Easy"|"Medium"|"Hard", summary, input, output, constraints, ordering, invalid, additions:string[], className, methods:[{name,params:[{name,type}],returns}], comparison:"exact"|"unordered"|"valid", examples:[{args:JSON[],expected:JSON,explanation:string}]}. All unspecified fields are plain strings. Slugs use lowercase kebab-case. Give 2 or 3 distinct worked examples. Include exact input/output formats, limits and ties. For in-place changes add mutates with the argument name. When the method returns None, expected is the final mutated value. If it also returns a value, expected must be {"returned":value,"mutated":final argument}, using comparison exact or valid. For a variable-length prefix, specify which elements matter and use valid.',
  'Use className "Solution" and one method, or a design class with __init__ first. Parameters exclude self. Modern Python annotations e.g. list[int]. For design examples supply ops:string[] starting with the class name, args is the list of argument lists and expected is the aligned output list starting with null.',
  'LeetCode only: include integer number, choose topic from the provided slugs, use the true signature and supplied constraints. Do not invent missing facts. Ask to paste missing material. OA only: include company (lowercase kebab-case), separate any inferred rules in additions for explicit approval. For original ideas draft reasonable rules and label inferred assumptions in additions. Never include null fields unless a literal example value.'
].join('\n')

export async function intakeStep(s: Session, step: Step): Promise<void> {
  const { catalog, chat, services } = s
  if (!catalog) throw new Notice('Refresh the library to add a problem.')
  const action = s.request.spec?.action
  if (action === 'approve') return approve(s, step)
  if (action === 'generate') {
    const intake = chat.intake!
    if (intake.approved !== intake.revisions.length)
      throw new Notice('Approve this revision before generating.')
    const spec = intake.revisions.at(-1)!
    const dest = destination(catalog, spec)
    if (intake.shortcut !== dest.shortcut || intake.createdCompany !== dest.createdCompany)
      throw new Notice('The destination changed. Review the specification again.')
    if (!services.generate)
      throw new Notice('Protected execution is unavailable. The approved specification was kept.')
    return services.generate(s, step, spec, dest)
  }
  const prior = action === 'refine' || chat.clarification ? chat.intake : undefined
  if (chat.intake && !prior)
    throw new Notice('Finish or cancel the current specification before starting another.')
  const previous = prior?.revisions.at(-1)
  if ((previous || chat.clarification) && !s.allowed(step.agent, 'statement'))
    throw new Notice(
      'Allow Statement in Settings → Agents to continue this specification, or cancel it and start a new one.'
    )
  if (chat.clarification && !s.allowed(step.agent, 'conversation'))
    throw new Notice(
      'Allow Recent conversation in Settings → Agents to answer this clarification, or cancel it and start again.'
    )
  if (previous || chat.clarification) s.turn.included.push('Statement')
  if (chat.clarification) s.turn.included.push('Recent conversation')
  const source = previous?.source ?? chat.clarification?.source ?? sourceOf(step.text)
  const pending = chat.clarification
  if (pending?.usedFiles && !s.files.length)
    throw new Notice(
      'Reattach the material for this clarification, or cancel the specification to start again.'
    )
  let published = pending?.published ?? prior?.published
  if (
    source === 'leetcode' &&
    !prior &&
    !s.files.length &&
    (!pending || pending.phase === 'lookup')
  ) {
    const query = leetQuery(step.text)
    if (query) {
      if (!services.lookup || effective(s, step.agent, 'lookup') === 'never')
        return ask(s, source, offline)
      await authorize(s, step.agent, 'lookup', step.text, {
        title: 'Check public LeetCode details?',
        detail: 'Send only “' + query + '” to leetcode.com. No sign-in or attached materials.',
        accept: 'Look up'
      })
      const result = await services.lookup(query, s.signal)
      if ('question' in result)
        return ask(
          s,
          source,
          result.question,
          result.question.includes(offline) ? 'paste' : 'lookup'
        )
      const found = duplicate(catalog, source, String(result.number))
      if (found) return exists(s, found)
      published = result
    } else if (/https?:\/\//i.test(step.text) && !step.text.includes('\n'))
      return ask(s, source, offline)
  }
  const input = {
    source,
    request: step.text,
    previous,
    clarification: pending && {
      prompt: pending.prompt,
      answers: pending.answers,
      question: pending.question
    },
    published,
    topics: source === 'leetcode' ? leetTopics(catalog) : undefined
  }
  const answer = await infer(s, step.agent, {
    instructions: instructions + '\n' + step.agent.instructions,
    input: JSON.stringify(input),
    structured: true
  })
  const draft = structured(answer, proposal)
  if ('question' in draft) return ask(s, source, draft.question, 'model', published)
  if (source !== draft.source)
    throw new Notice('The source changed. Ask again with the intended collection.')
  if (published && !matchesPublished(draft, published))
    throw new Notice(
      'The proposed identity disagrees with the public entry. Paste the specification to correct it.'
    )
  if (draft.company) {
    const saved = previous?.company === draft.company ? previous.acronym : undefined
    draft.acronym = saved ?? shortcut(catalog, draft.company)
  }
  const known =
    duplicate(catalog, source, draft.title, draft.company) ??
    duplicate(catalog, source, draft.slug, draft.company) ??
    (source === 'leetcode' ? duplicate(catalog, source, String(draft.number)) : undefined)
  if (known) return exists(s, known)
  const dest = destination(catalog, draft)
  if (prior && prior.revisions.length >= 30)
    throw new Notice('This specification has 30 revisions. Start a new specification.')
  current(s)
  delete chat.clarification
  chat.intake = {
    id: prior?.id ?? randomUUID(),
    published,
    revisions: [...(prior?.revisions ?? []), draft]
  }
  s.turn.answer +=
    'Review ' +
    draft.title +
    ' · ' +
    draft.difficulty +
    ' · ' +
    draft.topic +
    '.\n\nProposed location · ' +
    dest.folder
  s.checkpoint()
}
