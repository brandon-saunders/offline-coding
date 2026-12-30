import { House, PanelRight } from 'lucide-react'
import { Tooltip } from '../ui/Tooltip'
import { ARROW_BACK, ARROW_FORWARD, Icon, SIDEBAR } from './Icon'
import { useHistoryNav } from './navigation'

export function TitleBar({
  sidebar,
  toggle,
  onHome,
  composer,
  toggleComposer
}: {
  sidebar: boolean
  toggle: () => void
  onHome: () => void
  composer: boolean
  toggleComposer: () => void
}): React.JSX.Element {
  const nav = useHistoryNav()
  const sidebarLabel = sidebar ? 'Collapse sidebar' : 'Expand sidebar'
  return (
    <header className="hub-titlebar">
      <div className="hub-tb-left">
        <Tooltip label={sidebarLabel} align="start">
          <button
            type="button"
            className="btn ghost icon"
            aria-label={sidebarLabel}
            onClick={toggle}
          >
            <Icon d={SIDEBAR} />
          </button>
        </Tooltip>
        <Tooltip label="Back">
          <button
            type="button"
            className="btn ghost icon"
            aria-label="Back"
            disabled={!nav.canBack}
            onClick={nav.back}
          >
            <Icon d={ARROW_BACK} />
          </button>
        </Tooltip>
        <Tooltip label="Forward">
          <button
            type="button"
            className="btn ghost icon"
            aria-label="Forward"
            disabled={!nav.canForward}
            onClick={nav.forward}
          >
            <Icon d={ARROW_FORWARD} />
          </button>
        </Tooltip>
        <Tooltip label="Home">
          <button type="button" className="btn ghost icon" aria-label="Home" onClick={onHome}>
            <House size={17} strokeWidth={1.65} />
          </button>
        </Tooltip>
      </div>
      <div className="hub-tb-right">
        <Tooltip label={composer ? 'Close Composer' : 'Open Composer'} align="end">
          <button
            type="button"
            id="composer-toggle"
            className="btn ghost icon"
            aria-label={composer ? 'Close Composer' : 'Open Composer'}
            aria-expanded={composer}
            aria-controls="composer"
            onClick={toggleComposer}
          >
            <PanelRight size={17} strokeWidth={1.65} />
          </button>
        </Tooltip>
      </div>
    </header>
  )
}
