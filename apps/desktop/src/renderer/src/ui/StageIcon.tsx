import { STAGES } from './stages'

/** A coding problem's practice stage: 0 new to 4 down cold. */
export type Stage = 0 | 1 | 2 | 3 | 4

const PIE = 2 * Math.PI * 2.5

/** Status circle: a dashed ring for Not Started, a growing pie, and a check for Cold. */
export function StageIcon({ stage, label }: { stage: Stage; label?: boolean }): React.JSX.Element {
  const { color, frac, name } = STAGES[stage]
  const a11y = label ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true }
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" style={{ flex: 'none' }} {...a11y}>
      <circle
        cx="7"
        cy="7"
        r="6"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray={frac === 0 ? '2 2' : undefined}
      />
      {frac > 0 && (
        <circle
          cx="7"
          cy="7"
          r="2.5"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${(PIE * frac).toFixed(2)} ${PIE.toFixed(2)}`}
          transform="rotate(-90 7 7)"
        />
      )}
      {frac === 1 && (
        <path
          d="M4.6 7.1l1.6 1.6 3.3-3.4"
          stroke="var(--surface-1)"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}
