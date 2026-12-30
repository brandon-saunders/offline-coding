import { ArrowDownWideNarrow, ChartPie, Tags } from 'lucide-react'
import type { Difficulty, Stage } from '../../../../shared/coding'
import { SearchField } from '../../ui/SearchField'
import { Menu, MenuOption } from '../../ui/Dropdown'
import { DEFAULT_UI, hasFilters, type SortKey } from './filters'
import { DIFFICULTIES, STAGES, STAGE_VALUES } from './model'
import type { DashboardProps } from './types'

const DIFF_OPTIONS: (Difficulty | 'All')[] = ['All', 'Easy', 'Medium', 'Hard']
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'id', label: 'Problem #' },
  { value: 'last', label: 'Last completed' },
  { value: 'times', label: 'Times completed' },
  { value: 'diff', label: 'Difficulty' }
]
const STAGE_OPTIONS: { value: Stage | null; label: string }[] = [
  { value: null, label: 'All stages' },
  ...STAGE_VALUES.map((stage) => ({ value: stage, label: STAGES[stage].name }))
]
export function ProblemFilters({
  state,
  filters: [ui, setUi]
}: Pick<DashboardProps, 'state' | 'filters'>): React.JSX.Element {
  const topics = new Map(
    state.topics.map((t) => [t.slug, t.collection === 'oa' ? 'OA · ' + t.name : t.name])
  )
  for (const p of state.archived ?? [])
    if (!topics.has(p.topicSlug)) topics.set(p.topicSlug, p.topic)
  const topicOptions = [
    { value: '', label: 'All topics' },
    ...Array.from(topics, ([value, label]) => ({ value, label }))
  ]
  function menu<T extends string | number | null>(
    label: string,
    icon: React.ReactNode,
    options: { value: T; label: string }[],
    value: T,
    onChange: (value: T) => void
  ): React.JSX.Element {
    const text = options.find((o) => o.value === value)?.label
    return (
      <div className="filter-slot">
        <Menu
          label={label}
          title={label + ' · ' + text}
          className={'filter-menu' + (value !== options[0].value ? ' on' : '')}
          trigger={
            <>
              <span className="filter-icon">{icon}</span>
              <span className="filter-text">{text}</span>
            </>
          }
        >
          {options.map((o) => (
            <MenuOption
              key={String(o.value)}
              checked={o.value === value}
              close
              onClick={() => onChange(o.value)}
            >
              {o.label}
            </MenuOption>
          ))}
        </Menu>
      </div>
    )
  }
  return (
    <section aria-label="Problem filters" className="filters">
      <SearchField
        label="Search by title or #"
        value={ui.q}
        onChange={(q) => setUi({ ...ui, q })}
      />
      <div role="group" aria-label="Difficulty" className="seg-group">
        {DIFF_OPTIONS.map((d) => (
          <button
            key={d}
            type="button"
            className={ui.diff === d ? 'seg on' : 'seg'}
            aria-pressed={ui.diff === d}
            onClick={() => setUi({ ...ui, diff: d })}
          >
            {d !== 'All' && <span className="dot" style={{ background: DIFFICULTIES[d].color }} />}
            {d}
          </button>
        ))}
      </div>
      {menu('Topic', <Tags size={15} />, topicOptions, ui.topic, (topic) =>
        setUi({ ...ui, topic })
      )}
      {menu('Stage filter', <ChartPie size={15} />, STAGE_OPTIONS, ui.stage, (stage) =>
        setUi({ ...ui, stage })
      )}
      {menu('Sort', <ArrowDownWideNarrow size={15} />, SORT_OPTIONS, ui.sort, (sort) =>
        setUi({ ...ui, sort })
      )}
      <button
        type="button"
        className="btn ghost"
        disabled={!hasFilters(ui)}
        onClick={() => setUi(DEFAULT_UI)}
      >
        Clear
      </button>
    </section>
  )
}
