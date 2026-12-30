import type { ReactNode } from 'react'
import { cx } from './cx'

/**
 * Names an icon-only control on hover and on keyboard focus (ui.css, .tt). It shows below the control
 * unless `side` is "above", and centred on it unless `align` pins it to one edge.
 * The control inside carries the same text as its aria-label, so the tip itself is hidden from
 * screen readers.
 */
export function Tooltip({
  label,
  side = 'below',
  align = 'center',
  className,
  children
}: {
  label: string
  side?: 'below' | 'above'
  align?: 'center' | 'start' | 'end'
  className?: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <span
      className={cx(
        'tt',
        side === 'above' && 'tt-up',
        align === 'start' && 'tt-start',
        align === 'end' && 'tt-end',
        className
      )}
    >
      {children}
      <span className="tt-tip" aria-hidden="true">
        {label}
      </span>
    </span>
  )
}
