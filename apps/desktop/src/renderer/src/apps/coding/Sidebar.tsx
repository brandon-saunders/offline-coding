import { ProblemWindow } from './ProblemWindow'
import { ChevronRight, Plus, Settings, CircleArrowDown } from 'lucide-react'
import { Tooltip } from '../../ui/Tooltip'
import { StageIcon } from '../../ui/StageIcon'
import { Menu, MenuOption } from '../../ui/Dropdown'
import { Divider } from './Controls'
import type { Problem } from './model'
import { ProblemFilters } from './ProblemFilters'
import { ListIcon, PinButton } from './ListControls'
import type { Lists, ProblemList } from './lists'
import type { DashboardProps } from './types'

interface SidebarProps extends Pick<DashboardProps, 'state' | 'filters'> {
  current?: Problem
  lists: Lists
  width: number
  setWidth: (width: number) => void
  update?: string
  openSettings: (section?: 'Updates') => void
  shown: boolean
}

export function Sidebar({
  state,
  filters,
  current,
  lists,
  update,
  openSettings,
  shown,
  width,
  setWidth
}: SidebarProps): React.JSX.Element {
  const { pinned, active, selected, openList, openProblem } = lists
  const rest = lists.lists.filter((l) => !pinned.includes(l))
  const pins = pinned.filter((l) => !current || l !== selected)
  function entry(list: ProblemList): React.JSX.Element {
    return (
      <div className={'side-list' + (list === active ? ' on' : '')} key={list.id}>
        <button
          className="list-link"
          title={list.name}
          onClick={() => openList(list.id)}
          aria-current={list === active ? 'page' : undefined}
        >
          <ListIcon list={list} />
          <span className="ellipsis">{list.name}</span>
          <span className="mono muted">{list.rows.length}</span>
          <ChevronRight size={13} />
        </button>
        <PinButton list={list} lists={lists} />
      </div>
    )
  }
  return (
    <aside
      className={'coding-side' + (shown ? '' : ' closed')}
      style={{ width: shown ? width : 0 }}
      inert={!shown}
      aria-label="Problems"
    >
      <div className="side-inner">
        <ProblemFilters state={state} filters={filters} />
        {pins.length > 0 && (
          <div className="side-group pinned-lists">
            <h2>Pinned</h2>
            {pins.map(entry)}
          </div>
        )}
        {!current ? (
          <div className="side-directory">
            <div className="side-group">
              <h2>
                My Lists
                <button
                  className="btn ghost icon"
                  aria-label="New list"
                  title="New list"
                  onClick={() => lists.setDialog({ kind: 'new' })}
                >
                  <Plus size={15} />
                </button>
              </h2>
              {rest.filter((l) => l.custom).map(entry)}
            </div>
            <div className="side-group">{rest.filter((l) => !l.custom).map(entry)}</div>
          </div>
        ) : (
          <>
            <div className="side-switch">
              <Menu label="Switch list" title={selected.name} trigger={selected.name}>
                {[...pinned, ...rest].map((l) => (
                  <MenuOption
                    key={l.id}
                    checked={l === selected}
                    close
                    onClick={() => {
                      if (l !== selected) openList(l.id)
                    }}
                  >
                    <ListIcon list={l} />
                    <span className="ellipsis">{l.name}</span>
                  </MenuOption>
                ))}
              </Menu>
              <PinButton list={selected} lists={lists} />
            </div>
            <div className="plist" key={selected.id}>
              <ProblemWindow
                rows={selected.rows}
                rowHeight={32}
                revealIndex={
                  shown ? selected.rows.findIndex((p) => p.key === current.key) : undefined
                }
              >
                {(p) => {
                  const on = current.key === p.key
                  return (
                    <button
                      key={p.key}
                      className={'plist-row' + (on ? ' on' : '')}
                      aria-current={on ? 'page' : undefined}
                      title={'#' + p.id + ' ' + p.title + ' · ' + p.difficulty + ' · ' + p.topic}
                      onClick={() => {
                        if (!on) openProblem(p)
                      }}
                    >
                      <StageIcon stage={p.stage} />
                      <span className="mono">{p.id}</span>
                      <span className="ellipsis">{p.title}</span>
                    </button>
                  )
                }}
              </ProblemWindow>
              {!selected.rows.length && <div className="plist-empty">No matching problems</div>}
            </div>
          </>
        )}
        <div className="side-footer">
          <Tooltip
            label={window.hub?.platform === 'darwin' ? 'Settings (Cmd+,)' : 'Settings (Ctrl+,)'}
            side="above"
            align="start"
          >
            <button
              type="button"
              className="btn ghost icon"
              aria-label="Settings"
              aria-haspopup="dialog"
              onClick={() => openSettings()}
            >
              <Settings size={18} strokeWidth={1.65} />
            </button>
          </Tooltip>
          {update && (
            <Tooltip label={'Update to ' + update} side="above" align="end">
              <button
                className="btn ghost icon update-available"
                aria-label={'Update to ' + update}
                aria-haspopup="dialog"
                onClick={() => openSettings('Updates')}
              >
                <CircleArrowDown size={18} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      <Divider sidebar value={width} set={setWidth} />
    </aside>
  )
}
