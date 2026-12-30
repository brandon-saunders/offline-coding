import type { Chat, Command } from '../../../shared/composer'
export function ReviewCard({
  chat,
  call
}: {
  chat: Chat
  call: (command: Command) => void
}): React.JSX.Element | null {
  const item = chat.review
  if (!item) return null
  const decide = (accept: boolean): void =>
    call({ type: 'review', id: chat.id, review: item.id, accept })
  return (
    <section className="chat-review" aria-label="Approval required" role="group">
      <strong>{item.title}</strong>
      <p>{item.detail}</p>
      {item.preview && (
        <details>
          <summary>Review content</summary>
          <pre tabIndex={0}>{item.preview}</pre>
        </details>
      )}
      <div>
        <button className="btn" onClick={() => decide(false)}>
          Cancel
        </button>
        <button className="btn primary" onClick={() => decide(true)}>
          {item.accept}
        </button>
      </div>
    </section>
  )
}
