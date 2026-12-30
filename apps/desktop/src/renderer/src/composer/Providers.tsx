import { Dropdown } from '../ui/Dropdown'
import { useState } from 'react'
import {
  canRequest,
  providerNames,
  type Connection,
  type ProviderCommand
} from '../../../shared/providers'
import { ProviderIcon } from './ProviderIcon'
import { useConnections } from './useConnections'

const setup = {
  claude: (
    <>
      Configure authentication in Claude Code. Requests use the CLI’s billing settings and may incur
      charges. Disabling this connection keeps you signed in.
    </>
  ),
  chatgpt: 'Continue in your browser and allow ChatGPT plan usage. A Codex sign-in is separate.',
  ollama: (
    <>
      Start Ollama on <code>127.0.0.1:11434</code>. Run <code>ollama pull &lt;model&gt;</code> to
      install a local model, then refresh.
    </>
  )
}

function ProviderRow({ connection: c }: { connection: Connection }): React.JSX.Element {
  const [model, setModel] = useState('')
  const [error, setError] = useState('')
  const { id, enabled, state } = c
  const busy = state === 'checking'
  const title = providerNames[id]
  const call = async (cmd: ProviderCommand): Promise<void> => {
    setError('')
    const result = await window
      .hub!.composer.provider(cmd)
      .catch(() => ({ ok: false as const, error: 'Provider unavailable.' }))
    if (!result.ok) setError(result.error)
  }
  const testModel = c.models.find((m) => m.id === model) ?? c.models[0]
  return (
    <section className="settings-block provider-row" aria-label={title}>
      <div className="settings-row">
        <h3>
          <ProviderIcon provider={id} />
          {title} <small>{id === 'ollama' ? 'Local' : 'Cloud'}</small>
        </h3>
        <button
          className="btn"
          disabled={busy && !enabled}
          aria-label={(enabled ? 'Disable ' : 'Enable ') + title}
          onClick={() => call({ type: enabled ? 'disable' : 'enable', id })}
        >
          {enabled ? 'Disable' : 'Enable'}
        </button>
      </div>
      <p role="status">{c.detail}</p>
      {c.identity && (
        <p>
          {c.identity} · {c.plan ? 'Plan access granted' : 'Identity only'}
        </p>
      )}
      <p className="provider-setup">{setup[id]}</p>
      <div className="settings-row">
        {busy ? (
          <button className="btn" onClick={() => call({ type: 'cancel', id })}>
            Cancel
          </button>
        ) : (
          <>
            {enabled && (
              <button className="btn" onClick={() => call({ type: 'refresh', id })}>
                Refresh
              </button>
            )}
            {id === 'chatgpt' && (
              <>
                <button className="btn" onClick={() => call({ type: 'connect', id })}>
                  {c.identity ? 'Reconnect' : 'Continue with ChatGPT'}
                </button>
                {enabled && (
                  <button className="btn ghost" onClick={() => call({ type: 'usage', id })}>
                    Manage usage
                  </button>
                )}
                <button className="btn ghost" onClick={() => call({ type: 'disconnect', id })}>
                  Disconnect
                </button>
              </>
            )}
          </>
        )}
      </div>
      {!!c.models.length && enabled && (
        <div className="provider-test">
          <Dropdown
            label={title + ' test model'}
            value={testModel.id}
            onChange={setModel}
            options={c.models.map((m) => ({ value: m.id, label: m.id }))}
          />
          <button
            className="btn"
            disabled={busy || !testModel || !canRequest(state)}
            onClick={() => testModel && call({ type: 'test', model: testModel.id, id })}
          >
            {id === 'ollama'
              ? 'Test locally'
              : id === 'claude'
                ? 'Test · uses CLI billing'
                : 'Test · uses plan'}
          </button>
          {testModel && (
            <p>
              {[
                'Text',
                testModel.vision ? 'images' : '',
                testModel.structured ? 'structured actions' : '',
                testModel.context ? testModel.context.toLocaleString() + ' tokens' : '',
                testModel.efforts.length ? 'effort ' + testModel.efforts.join(', ') : ''
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
      )}
      {error && error !== c.detail && <p role="alert">{error}</p>}
    </section>
  )
}
export default function Providers(): React.JSX.Element {
  const list = useConnections()
  return (
    <>
      {list.map((c) => (
        <ProviderRow key={c.id} connection={c} />
      ))}
    </>
  )
}
