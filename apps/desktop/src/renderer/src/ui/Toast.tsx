/** What a toast says. `undo`, when given, adds an Undo button that puts things back as they were. */
export interface ToastContent {
  message: string
  detail?: string
  undo?: () => void
}

/** The toast itself (main.css, .toast). The app places it and decides how long it stays. */
export function Toast({ message, detail, undo }: ToastContent): React.JSX.Element {
  return (
    <div className="toast">
      <span className="toast-icon">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ flex: 'none' }}>
          <path
            d="M3 7.2l2.6 2.6L11 4.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="toast-text">
        <span className="toast-message">{message}</span>
        {detail && <span className="toast-detail ellipsis">{detail}</span>}
      </span>
      {undo && (
        <button type="button" className="btn toast-undo" onClick={undo}>
          Undo
        </button>
      )}
    </div>
  )
}
