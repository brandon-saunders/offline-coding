import { memo, useState } from 'react'
import { CalendarCheck } from 'lucide-react'
import {
  countsByDay,
  currentStreak,
  lastSevenDays,
  longestStreak
} from '../../../../shared/practiceStats'
import type { Difficulty } from '../../../../shared/coding'
import { Flame } from './Icons'
import type { DashboardProps } from './types'
import { dateFromDay, DIFFICULTIES, MONTHS } from './model'

const DAYS = 90
const CIRCUMFERENCE = 2 * Math.PI * 54
const DIFF_NAMES = Object.keys(DIFFICULTIES) as Difficulty[]
const pct = (n: number, of: number): number => (of ? Math.round((n / of) * 100) : 0)

interface DiffRow {
  name: Difficulty
  color: string
  solved: number
  total: number
  len: number
  offset: number
}

function DifficultyCard({
  diffs,
  solved
}: {
  diffs: DiffRow[]
  solved: number
}): React.JSX.Element {
  const [hoverDiff, setHoverDiff] = useState<Difficulty | null>(null)
  const hovered = diffs.find((d) => d.name === hoverDiff)
  const activeArcs = diffs.filter((x) => x.len > 0).length
  const gap = activeArcs > 1 ? 3 : 0

  return (
    <section className="card donut-wrap" aria-label="By difficulty">
      <div className="donut">
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 136 136"
          role="img"
          aria-label="Solved problems split by difficulty"
        >
          <circle cx="68" cy="68" r="54" fill="none" stroke="var(--surface-3)" strokeWidth="14" />
          {diffs.map(
            (d) =>
              d.len > 0 && (
                <circle
                  key={d.name}
                  className="arc"
                  cx="68"
                  cy="68"
                  r="54"
                  fill="none"
                  stroke={d.color}
                  strokeWidth={hoverDiff === d.name ? 18 : 14}
                  opacity={hoverDiff && hoverDiff !== d.name ? 0.25 : 1}
                  strokeDasharray={`${Math.max(0, d.len - gap).toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`}
                  strokeDashoffset={(-d.offset).toFixed(1)}
                  transform="rotate(-90 68 68)"
                />
              )
          )}
        </svg>
        <div className="donut-center">
          <div className="v">{hovered ? `${pct(hovered.solved, hovered.total)}%` : solved}</div>
          <div className="muted">{hovered ? `${hovered.name} done` : 'solved'}</div>
        </div>
      </div>
      <div className="drows">
        {diffs.map((d) => (
          <div
            key={d.name}
            className="drow"
            onMouseEnter={() => setHoverDiff(d.name)}
            onMouseLeave={() => setHoverDiff(null)}
          >
            <div className="row-split">
              <span className="label-with-mark">
                <span className="diff-square" style={{ background: d.color }} />
                {d.name}
              </span>
              <span className="frac">
                {d.solved}
                <span className="of">/{d.total}</span>
              </span>
            </div>
            <div className="track" style={{ height: 4 }}>
              <div
                className="fill"
                style={{ width: `${pct(d.solved, d.total)}%`, background: d.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function ActivityHeatmap({
  perDay,
  today
}: {
  perDay: Map<number, number>
  today: number
}): React.JSX.Element {
  const first = today - DAYS + 1
  const start = dateFromDay(first)
  const offset = start.getDay()
  const weeks = Math.ceil((DAYS + offset) / 7)
  return (
    <div
      className="card heat-grid"
      role="img"
      aria-label="Practice activity over the last 90 days"
      style={{ gridTemplateColumns: `25px repeat(${weeks}, minmax(0, 11px))` }}
    >
      {['Mon', 'Wed', 'Fri'].map((name, i) => (
        <span key={name} style={{ gridColumn: 1, gridRow: 3 + i * 2 }}>
          {name}
        </span>
      ))}
      {Array.from({ length: weeks }, (_, i) => {
        const date = dateFromDay(first + Math.max(0, i * 7 - offset))
        // Label a month on its first Sunday. Skip fragments too short to fit a label.
        if (
          i === weeks - 1 ||
          (i ? date.getDate() > 7 || date.getMonth() === start.getMonth() : date.getDate() > 14)
        )
          return null
        return (
          <span key={i} style={{ gridColumn: i + 2 + ' / span 2', gridRow: 1 }}>
            {MONTHS[date.getMonth()]}
          </span>
        )
      })}
      {Array.from({ length: DAYS }, (_, i) => {
        const day = first + i
        const n = perDay.get(day) ?? 0
        const level = n <= 2 ? n : n <= 4 ? 3 : 4
        return (
          <div
            key={day}
            className="cell"
            style={{
              gridColumn: 2 + Math.floor((i + offset) / 7),
              gridRow: 2 + ((i + offset) % 7),
              background: 'var(--heat-' + level + ')'
            }}
          />
        )
      })}
    </div>
  )
}

export const TrackerSummary = memo(function TrackerSummary({
  state,
  today
}: Pick<DashboardProps, 'state' | 'today'>): React.JSX.Element {
  const perDay = countsByDay(state, today, 'completions')
  const streak = currentStreak(perDay, today)
  const longest = longestStreak(perDay)
  const { completions, activeDays } = lastSevenDays(perDay, today)
  const totals: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 }
  const done = { ...totals }
  let solved = 0
  for (const { key, difficulty } of state.problems) {
    totals[difficulty]++
    if ((state.progress[key]?.stage ?? 0) > 0) {
      done[difficulty]++
      solved++
    }
  }
  let offset = 0
  const diffs: DiffRow[] = []
  for (const name of DIFF_NAMES) {
    const len = solved ? (done[name] / solved) * CIRCUMFERENCE : 0
    diffs.push({
      name,
      color: DIFFICULTIES[name].color,
      total: totals[name],
      solved: done[name],
      len,
      offset
    })
    offset += len
  }
  return (
    <div className="tracker-summary">
      <DifficultyCard diffs={diffs} solved={solved} />
      <section className="card kpi" aria-label="Current streak">
        <div className="kpi-label">Current streak</div>
        <div className="kpi-value">
          <Flame size={24} color="var(--due)" />
          <span className="big">{streak}</span>
          <span className="unit">{streak === 1 ? 'day' : 'days'}</span>
        </div>
        <div className="card-note">
          Longest <span className="streak-word">streak </span>
          {longest} {longest === 1 ? 'day' : 'days'}
        </div>
      </section>
      <section className="card kpi weekly" aria-label="Last 7 days">
        <div className="kpi-label">Last 7 days</div>
        <div className="kpi-value">
          <CalendarCheck size={24} color="var(--stage-cold)" aria-hidden="true" />
          <span className="big">{completions}</span>
          <span className="unit">{completions === 1 ? 'completion' : 'completions'}</span>
        </div>
        <div className="card-note">
          {activeDays} active {activeDays === 1 ? 'day' : 'days'}
        </div>
      </section>
      <ActivityHeatmap perDay={perDay} today={today} />
    </div>
  )
})
