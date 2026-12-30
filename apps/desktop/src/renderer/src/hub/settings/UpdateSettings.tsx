import { RefreshCw } from 'lucide-react'
import type { Updates } from './useUpdates'

export function UpdateSettings({ updates }: { updates: Updates }): React.JSX.Element {
  const { status, error, busy, run } = updates
  if (!status) return <p role="status">{error || 'Loading version…'}</p>
  const { version, channel, automatic, available, checked } = status
  return (
    <>
      <div className="settings-block settings-row">
        <div>
          <h3>Offline Coding</h3>
          <p>
            Version {version} ·{' '}
            {channel === 'development'
              ? 'Development'
              : channel === 'local'
                ? 'Local Mac releases'
                : 'Manual installation'}
          </p>
        </div>
        {channel === 'local' && (
          <button className="btn" disabled={busy} onClick={() => run({ type: 'check' })}>
            <RefreshCw size={14} /> Check for updates
          </button>
        )}
      </div>
      {channel === 'local' ? (
        <>
          <div className="settings-block settings-row" aria-live="polite">
            <div>
              <h3>
                {available
                  ? 'Version ' + available + ' is available'
                  : error
                    ? 'Update check failed'
                    : checked
                      ? 'You’re up to date'
                      : 'Check for a local release'}
              </h3>
              {available && (
                <p>Your profile stays on this Mac. Session-only chats close on restart.</p>
              )}
              {!available && !error && checked && (
                <p>
                  Last checked{' '}
                  {new Date(checked).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'medium'
                  })}
                </p>
              )}
            </div>
            {available && (
              <button
                className="btn primary"
                disabled={busy}
                onClick={() => run({ type: 'install', version: available })}
              >
                {busy ? 'Please wait…' : 'Install and restart'}
              </button>
            )}
          </div>
          <label className="settings-block settings-row">
            <span>
              Automatically check for updates
              <small>Show new local releases in the sidebar. You choose when to install.</small>
            </span>
            <input
              type="checkbox"
              disabled={busy}
              checked={automatic}
              onChange={(event) => run({ type: 'automatic', enabled: event.target.checked })}
            />
          </label>
        </>
      ) : (
        <p className="settings-block">
          {channel === 'development'
            ? 'Run pnpm release:local to prepare an update for the installed Mac app. Your development build stays separate.'
            : 'This build uses manual updates.'}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
