import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { ArchiveRestore, Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react'
import { StageIcon } from '../../ui/StageIcon'
import { Menu } from '../../ui/Dropdown'
import { TrackerSummary } from './TrackerSummary'
import { ProblemWindow } from './ProblemWindow'
import { ProblemFilters } from './ProblemFilters'
import { AddToList, ListIcon, PinButton } from './ListControls'
import type { Lists, ProblemList } from './lists'
import type { DashboardProps } from './types'
import { DIFFICULTIES, meterProps, trackerLabel, relativeDays, type Problem } from './model'

interface Props extends Pick<DashboardProps, 'state' | 'filters' | 'today'> {
  lists: Lists
  sidebarOpen: boolean
  busy: boolean
  restore: (key: string) => void
}

function Collection({ lists }: { lists: Lists }): React.JSX.Element {
  const defaults = lists.lists.filter((l) => l.stage !== undefined || l.id === 'archived')
  function tile(list: ProblemList): React.JSX.Element {
    const count = list.rows.length
    const solved = list.custom ? list.rows.filter((p) => p.times > 0).length : 0
    return (
      <button
        type="button"
        key={list.id}
        className={!list.custom && list.stage !== 0 ? 'tile tinted' : 'tile'}
        style={{ '--list-color': list.color } as CSSProperties}
        onClick={() => lists.openList(list.id)}
        title={list.name}
      >
        <span className="tile-name">
          <ListIcon list={list} />
          <span>{list.name}</span>
        </span>
        <span className="tile-mid">
          <span className="tile-count">{count}</span>
          {list.custom && <span className="muted">{solved} solved</span>}
        </span>
        {list.custom && (
          <span className="track">
            <span style={{ width: (count ? (solved / count) * 100 : 0) + '%' }} />
          </span>
        )}
      </button>
    )
  }
  return (
    <>
      <section className="list-grid" aria-label="Default lists">
        {defaults.map(tile)}
      </section>
      <section className="list-grid" aria-label="My lists">
        {lists.lists.filter((l) => l.custom).map(tile)}
        <button
          type="button"
          className="tile new-list"
          onClick={() => lists.setDialog({ kind: 'new' })}
        >
          <Plus size={23} />
          New list
        </button>
      </section>
    </>
  )
}

function ProblemRow({ p, lists }: { p: Problem; lists: Lists }): React.JSX.Element {
  return (
    <div className="problem-row">
      <button
        type="button"
        className="problem-cols"
        onClick={() => lists.openProblem(p)}
        aria-label={trackerLabel(p)}
        title={p.title}
      >
        <span className="row-stage">
          <StageIcon stage={p.stage} />
          {p.stage !== 4 && <span {...meterProps(p)} />}
        </span>
        <span className="mono muted ellipsis">{p.id}</span>
        <span className="ellipsis">{p.title}</span>
        <span className="chip ellipsis row-topic" title={p.topic}>
          {p.topic}
        </span>
        <span className="row-difficulty">
          <span className="dot" style={{ background: DIFFICULTIES[p.difficulty].color }} />
          {p.difficulty}
        </span>
        <span className="mono right">{p.times ? '×' + p.times : '—'}</span>
        <span className="right muted">{relativeDays(p.lastAgo)}</span>
      </button>
      <AddToList problem={p} open={() => lists.setDialog({ kind: 'membership', problem: p })} />
    </div>
  )
}

export function TrackerPage({
  state,
  today,
  filters,
  lists,
  sidebarOpen,
  busy,
  restore
}: Props): React.JSX.Element {
  const { active, selected: list, setDialog } = lists
  const [ui] = filters
  const total = state.problems.length
  const custom = list.custom
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    root.current?.parentElement?.scrollTo(0, 0)
  }, [active?.id, ui])
  return (
    <div className={active ? 'page tight' : 'page tight tracker-home'} ref={root}>
      {!!state.unavailablePackages && (
        <p role="status" className="card-note">
          Some verified problems are unavailable. Check for changed files or conflicting shortcuts
          in the desktop library.
        </p>
      )}
      {lists.unreadable && (
        <p role="alert">Could not read saved lists. Changes are disabled to protect your data.</p>
      )}
      {!active && <TrackerSummary state={state} today={today} />}
      <div className="tracker-filters" inert={sidebarOpen}>
        <ProblemFilters state={state} filters={filters} />
      </div>
      {!active && !ui.q.trim() && <Collection lists={lists} />}
      {!active ? (
        <h2 className="all-problems-title">
          {list.name}
          <span className="muted">
            {list.rows.length !== total && list.rows.length + ' of '}
            {total}
          </span>
        </h2>
      ) : (
        <header className="list-title">
          <h1 className="page-title">{list.name}</h1>
          <PinButton list={list} lists={lists} />
          {custom && (
            <>
              <button
                className="btn primary"
                onClick={() => setDialog({ kind: 'edit', list: custom })}
              >
                <Plus size={15} />
                Add problems
              </button>
              <Menu
                label="Manage list"
                className="icon-only ghost"
                trigger={<Ellipsis size={17} />}
              >
                <button
                  role="menuitem"
                  data-close
                  onClick={() => setDialog({ kind: 'edit', list: custom })}
                >
                  <Pencil size={14} />
                  Edit list
                </button>
                <button
                  role="menuitem"
                  data-close
                  onClick={() => setDialog({ kind: 'delete', list: custom })}
                >
                  <Trash2 size={14} />
                  Delete list
                </button>
              </Menu>
            </>
          )}
        </header>
      )}
      {list.id === 'archived' ? (
        <section className="card archive-list" aria-label="Archived problems">
          <ProblemWindow rows={list.rows} rowHeight={76}>
            {(p) => {
              const missing = 'missing' in p && p.missing === true
              const note = missing
                ? 'Source missing. Return the original folder to ' + p.folder + ' to restore.'
                : p.topic + ' · ' + p.difficulty
              return (
                <div className="archive-item" key={p.key}>
                  <StageIcon stage={p.stage} label />
                  <div>
                    <strong className="ellipsis" title={p.title}>
                      {p.id}. {p.title}
                    </strong>
                    <div className="card-note ellipsis" title={note}>
                      {note}
                    </div>
                  </div>
                  <button
                    className="btn"
                    disabled={busy || missing}
                    aria-label={'Restore ' + p.title}
                    onClick={() => restore(p.key)}
                  >
                    <ArchiveRestore size={14} />
                    Restore
                  </button>
                </div>
              )
            }}
          </ProblemWindow>
          {!list.rows.length && (
            <div className="empty-note">
              {state.archived?.length ? 'No matching problems' : 'No archived problems.'}
            </div>
          )}
        </section>
      ) : (
        <section className="problem-table" aria-label={list.name}>
          <div className="problem-cols list-head">
            <span />
            <span>#</span>
            <span>Problem</span>
            <span className="row-topic">Topic</span>
            <span>Difficulty</span>
            <span className="right">Done</span>
            <span className="right">Last</span>
          </div>
          <ProblemWindow rows={list.rows} rowHeight={47}>
            {(p) => <ProblemRow key={p.key} p={p} lists={lists} />}
          </ProblemWindow>
          {!list.rows.length && (
            <div className="empty-note">
              {custom && !custom.keys.length ? 'No problems yet' : 'No matching problems'}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
