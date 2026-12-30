import type { Patch } from '../../../shared/composer'

export function PatchCard({
  patch,
  accept,
  discard,
  disabled
}: {
  patch: Patch
  accept: () => void
  discard: () => void
  disabled: boolean
}): React.JSX.Element {
  const preview = patch.status === 'preview'
  const diff = (
    <pre aria-label="Draft diff" tabIndex={0}>
      {patch.diff.split('\n').map((line, i) => (
        <span className={line.startsWith('+') ? 'diff-added' : 'diff-removed'} key={i}>
          {line + '\n'}
        </span>
      ))}
    </pre>
  )
  return (
    <section className="chat-review chat-patch" aria-label="Draft change">
      {preview ? (
        <>
          <strong>{patch.title}</strong>
          <p>Proposed change · Line {patch.start}</p>
          {diff}
        </>
      ) : (
        <details>
          <summary>Saved draft · Line {patch.start}</summary>
          {diff}
        </details>
      )}
      <div>
        <button disabled={disabled} className="btn" onClick={discard}>
          {preview ? 'Cancel' : 'Dismiss'}
        </button>
        <button disabled={disabled} className="btn primary" onClick={accept}>
          {preview ? 'Apply' : 'Undo'}
        </button>
      </div>
    </section>
  )
}
