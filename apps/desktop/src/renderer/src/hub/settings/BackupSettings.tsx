import { useEffect, useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, FolderOpen, RotateCcw } from 'lucide-react'
import type { BackupCommand, BackupPreview, BackupResponse } from '../../../../shared/backup'

const date = (ms: number): string =>
  new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const kind = { daily: 'Daily', manual: 'Manual', recovery: 'Before restore' }

function Preview({ value }: { value: BackupPreview }): React.JSX.Element {
  return (
    <>
      <h3>Restore backup from {date(value.created)}?</h3>
      <p>Offline Coding {value.version}</p>
      <dl className="backup-stats">
        {Object.entries({
          'Personal problems': value.problems,
          Completions: value.completions,
          Submissions: value.submissions,
          Drafts: value.drafts,
          Lists: value.lists,
          'Saved chats': value.chats
        }).map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <p>
        This replaces your practice data, saved chats, preferences and agent settings. A recovery
        copy will be saved first. Only restore backups you trust.
      </p>
    </>
  )
}

export function BackupSettings(): React.JSX.Element {
  const [state, setState] = useState<BackupResponse>({})
  const [preview, setPreview] = useState<BackupPreview>()
  const [busy, setBusy] = useState(false)
  const bridge = window.hub?.settings
  useEffect(() => {
    let live = true
    void bridge
      ?.backup({ type: 'status' })
      .then((value) => {
        if (live) setState(value)
      })
      .catch(() => {
        if (live) setState({ error: 'Could not load backups.' })
      })
    return () => {
      live = false
      void bridge?.backup({ type: 'cancel' }).catch(() => {})
    }
  }, [bridge])
  const act = async (command: BackupCommand): Promise<void> => {
    if (!bridge || busy) return
    if (command.type === 'automatic') setState((old) => ({ ...old, automatic: command.enabled }))
    setBusy(true)
    try {
      const result = await bridge.backup(command)
      setState((old) => ({
        ...old,
        message: undefined,
        error: undefined,
        ...result,
        ...(command.type === 'automatic' && result.error ? { automatic: state.automatic } : {})
      }))
      if (result.preview || command.type === 'cancel') setPreview(result.preview)
    } catch {
      setState({ ...state, error: 'Could not complete the backup action. Try again.' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <fieldset className="backup-panel" disabled={busy || !state.entries} aria-busy={busy}>
      {preview ? (
        <div className="settings-block">
          <Preview value={preview} />
          <div className="backup-actions">
            <button className="btn" onClick={() => act({ type: 'cancel' })}>
              Cancel
            </button>
            <button
              className="btn primary"
              onClick={() => act({ type: 'restore', token: preview.token })}
            >
              Restore backup…
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="settings-block">
            <div className="settings-row">
              <div>
                <h3>Local backups</h3>
                <p>Saved in this profile on this device.</p>
              </div>
              <button className="btn primary" onClick={() => act({ type: 'manual' })}>
                Back up now
              </button>
            </div>
            <label className="settings-row backup-toggle">
              <span>
                Back up on the first launch each day<small>Keep the latest 7 daily backups.</small>
              </span>
              <input
                type="checkbox"
                checked={state.automatic ?? false}
                onChange={(e) => act({ type: 'automatic', enabled: e.target.checked })}
              />
            </label>
          </div>
          <div className="settings-block">
            <h3>Export and import</h3>
            <p>
              Includes personal problems, progress, submissions, drafts, lists, saved chats and
              settings. Provider connections stay on this device.
            </p>
            <div className="backup-actions">
              <button className="btn" onClick={() => act({ type: 'export' })}>
                <ArrowUpFromLine size={14} />
                Export backup
              </button>
              <button className="btn" onClick={() => act({ type: 'import' })}>
                <ArrowDownToLine size={14} />
                Import backup
              </button>
            </div>
            <small>Backup files are unencrypted. Keep them somewhere private.</small>
          </div>
        </>
      )}
      <div aria-live="polite">
        {state.error ? (
          <p role="alert">{state.error}</p>
        ) : (
          state.message && <p role="status">{state.message}</p>
        )}
      </div>
      {!preview && (
        <div className="settings-block backup-history">
          <div className="settings-row">
            <h3>Backup history</h3>
            {!!state.entries?.length && (
              <button className="btn ghost" onClick={() => act({ type: 'folder' })}>
                <FolderOpen size={14} />
                Show folder
              </button>
            )}
          </div>
          {state.entries?.length === 0 && <p>No local backups yet.</p>}
          {state.entries?.map((entry) => (
            <div key={entry.id} className="settings-row backup-entry">
              <div>
                {date(entry.created)}
                <small>
                  {kind[entry.kind]} ·{' '}
                  {Math.max(1, Math.round(entry.bytes / 1024)).toLocaleString()} KB
                </small>
              </div>
              <button
                className="btn"
                aria-label={'Review ' + kind[entry.kind] + ' backup from ' + date(entry.created)}
                onClick={() => act({ type: 'preview', id: entry.id })}
              >
                <RotateCcw size={14} />
                Restore…
              </button>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  )
}
