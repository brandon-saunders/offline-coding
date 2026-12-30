/** A 16px line icon in the design system's style: 1.5 stroke, round caps and joins, no fill, currentColor. */
export function Icon({ d, size = 16 }: { d: string; size?: number }): React.JSX.Element {
  return (
    <svg className="hub-ic" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export const ARROW_BACK = 'M10 3.5L5.5 8l4.5 4.5'
export const ARROW_FORWARD = 'M6 3.5L10.5 8 6 12.5'
export const SIDEBAR =
  'M4 2.75h8a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.5a2 2 0 0 1 2-2zM6.25 2.75v10.5'
