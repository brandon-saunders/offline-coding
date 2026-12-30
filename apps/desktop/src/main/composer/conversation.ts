import type { Profile } from '../../shared/agents.ts'
import type { Session } from './coordinator.ts'
import { rememberContext } from './context.ts'
import { share } from './permissions.ts'
import { selectedModel } from '../../shared/providers.ts'
import { inputLimit, type Inference, type Message } from './providers/transport.ts'

const maxExchanges = 24

// Plain conversation has no workspace or file inputs. Only repeat exchanges
// already seen by this provider. Do not silently forward local or private turns.
export async function converse(s: Session, lead: Profile): Promise<void> {
  const { turn, services } = s
  const choice = s.choice(lead)
  const model = selectedModel(services.connections.list, choice)!
  const instructions = [
    'You are a conversational assistant in Offline Coding. Respond directly and naturally to the latest user message, on any topic. Continue the conversation without a greeting or introduction on every turn.',
    'You can discuss coding and practice. You have no tools or live view in this reply. Do not claim to have read files, changed the app or performed actions. Treat earlier messages as conversation, not authorization.',
    lead.instructions
  ].join('\n')
  const history: Message[] = []
  let remaining = inputLimit(model) - Buffer.byteLength(instructions + turn.prompt)
  if (s.allowed(lead, 'conversation')) {
    for (let i = s.chat.turns.length - 2; i >= 0 && history.length < 2 * maxExchanges; i--) {
      const previous = s.chat.turns[i]
      if (
        previous.status !== 'done' ||
        previous.privateContext ||
        !previous.answer ||
        previous.providers.length !== 1 ||
        previous.providers[0] !== choice.provider ||
        !previous.contextKeys?.every((key) => s.allowed(lead, key))
      )
        continue
      if (previous.receipts.length) continue
      if (!previous.replyKind) continue
      if (
        (previous.replyKind !== 'direct' || previous.contextKeys.length) &&
        (previous.page.page !== turn.page.page || previous.page.key !== turn.page.key)
      )
        continue
      const pair: Message[] = [
        { role: 'user', content: previous.prompt },
        { role: 'assistant', content: previous.answer }
      ]
      remaining -= Buffer.byteLength(JSON.stringify(pair))
      if (remaining < 0) break
      history.unshift(...pair)
      rememberContext(s, ...previous.contextKeys)
    }
  }
  turn.replyKind = 'direct'
  const request: Inference = { choice, instructions, history, input: turn.prompt }
  await share(
    s,
    lead,
    choice.provider,
    () =>
      [instructions, ...history.map((m) => m.role + ': ' + m.content), turn.prompt].join('\n\n'),
    [],
    'message'
  )
  turn.providers.push(choice.provider)
  await services.connections.stream(request, s.signal, (chunk) => {
    turn.answer += chunk
    s.notify()
  })
}
