import { actionNames, type Operation, type Permission, type Profile } from '../../shared/agents.ts'
import { describe, providerNames, type ProviderId } from '../../shared/providers.ts'
import { samePolicy, type Review } from '../../shared/composer.ts'
import type { Session } from './coordinator.ts'
import { Notice } from './storage.ts'
import { directEdit, taskFor } from './route.ts'

export type Card = Omit<Review, 'id' | 'expires'>

export function limit(
  global: Permission | 'inherit',
  agent: Permission | 'inherit',
  chat: Session['preferences']['limits'],
  operation?: Operation
): Permission {
  if (global === 'never' || agent === 'never' || agent === 'inherit' || chat === 'Read only')
    return 'never'
  if (chat === 'Full access') return 'requested'
  if (chat === 'Auto-accept edits') return operation === 'edit' ? 'requested' : 'ask'
  if (global === 'ask' || agent === 'ask' || chat === 'Ask first') return 'ask'
  return 'requested'
}

export function effective(s: Session, agent: Profile, op: Operation): Permission {
  if (s.preferences.local && op === 'lookup') return 'never'
  if (s.preferences.style === 'Hints only' && op === 'edit') return 'never'
  const result = limit(
    s.settings.profiles[0].actions[op],
    agent.actions[op],
    s.preferences.limits,
    op
  )
  return s.preferences.limits === 'Agents' &&
    result === 'requested' &&
    op === 'edit' &&
    s.preferences.style === 'Review edits'
    ? 'ask'
    : result
}

export function current(s: Session): void {
  s.signal.throwIfAborted()
  if (
    s.services.agents().revision !== s.settings.revision ||
    !samePolicy(s.chat.preferences, s.preferences)
  )
    throw new Notice('Settings changed. Review this request again.')
}

export async function authorize(
  s: Session,
  agent: Profile,
  operation: Operation,
  text: string,
  card: Card,
  force = false
): Promise<void> {
  current(s)
  // Clicking Undo restores the saved text locally. It discloses no draft
  // and makes no new suggestion, even in Hints only. Explicit write bans hold.
  const restoring =
    operation === 'edit' &&
    s.chat.patch?.status === 'applied' &&
    s.request.patch === s.chat.patch.id &&
    taskFor(text) === 'undo'
  const permission = restoring
    ? limit(s.settings.profiles[0].actions.edit, agent.actions.edit, s.preferences.limits, 'edit')
    : effective(s, agent, operation)
  if (permission === 'never')
    throw new Notice(actionNames[operation] + ' is disabled for this request. Check permissions.')
  if (
    operation === 'edit' &&
    s.request.patch &&
    s.request.patch === s.chat.patch?.id &&
    !s.request.retry
  )
    return
  const intent = taskFor(text)
  const direct =
    operation === 'edit'
      ? ['apply', 'undo'].includes(intent) || (intent === 'edit' && directEdit(text))
      : intent === operation
  if (
    force ||
    s.reviewActions ||
    /\b(?:ask|permission|approv(?:al|e)|confirm|before (?:doing|applying|changing|saving)|(?:preview|review) (?:it |the changes? )?first|let me (?:check|see|review))\b/i.test(
      s.turn.prompt
    ) ||
    s.request.retry ||
    permission === 'ask' ||
    !direct ||
    operation === 'install' ||
    operation === 'lookup'
  )
    await s.review({
      ...card,
      detail: card.detail + '\n' + agent.name + ' · ' + describe(s.choice(agent))
    })
  current(s)
  s.choice(agent)
}

export async function share(
  s: Session,
  agent: Profile,
  provider: ProviderId,
  preview: () => string,
  files: string[],
  content: 'message' | 'context'
): Promise<void> {
  if (s.preferences.local && provider !== 'ollama')
    throw new Notice('Local only blocks this provider.')
  current(s)
  const selected = s.preferences.override ?? s.settings.profiles[0].choice
  const transfer = selected && provider !== selected.provider
  if (
    !transfer &&
    !files.length &&
    s.settings.routing !== 'confirm' &&
    (provider === 'ollama' || (content === 'message' && provider === selected?.provider))
  )
    return
  await s.review({
    title: 'Share with ' + providerNames[provider] + '?',
    accept: 'Share once',
    detail: [
      (agent.id === 'orchestrator' ? 'Chat' : agent.name) + ' · ' + describe(s.choice(agent)),
      ...files
    ].join('\n'),
    preview: preview()
  })
  current(s)
}
