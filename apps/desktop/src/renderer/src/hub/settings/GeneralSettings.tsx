import { Dropdown } from '../../ui/Dropdown'
import type { Layout } from '../layout'

export function GeneralSettings({
  layout,
  archived
}: {
  layout: Layout
  archived: () => void
}): React.JSX.Element {
  return (
    <>
      <div className="settings-block">
        <div className="settings-row">
          <h3>Panel layout</h3>
          <button
            className="btn"
            onClick={() => {
              layout.setWidth(360)
              layout.setLeft(220)
            }}
          >
            Reset widths
          </button>
        </div>
        <label className="settings-row">
          Show problem sidebar when it fits
          <input
            type="checkbox"
            checked={layout.sidebar}
            onChange={(e) => layout.setSidebar(e.target.checked)}
          />
        </label>
      </div>
      <div className="settings-block settings-row">
        <span>New chats</span>
        <Dropdown
          label="New chats"
          value={layout.session ? 'session' : 'local'}
          onChange={(value) => layout.setSession(value === 'session')}
          options={[
            { value: 'local', label: 'Save on this device' },
            { value: 'session', label: 'Session only' }
          ]}
        />
      </div>
      <div className="settings-block settings-row">
        <h3>Problem library</h3>
        <button className="btn" onClick={archived}>
          Archived problems
        </button>
      </div>
    </>
  )
}
