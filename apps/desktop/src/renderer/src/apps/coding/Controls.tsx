import { useRef } from 'react'
import { DEFAULT_PROBLEM_WIDTH } from './preferences'
export { Dropdown } from '../../ui/Dropdown'

export function Divider({
  sidebar = false,
  value,
  set
}: {
  sidebar?: boolean
  value: number
  set: (n: number) => void
}): React.JSX.Element {
  const dragRect = useRef<DOMRect | null>(null)
  const [min, max, step, reset] = sidebar ? [220, 420, 16, 220] : [25, 75, 2, DEFAULT_PROBLEM_WIDTH]
  const change = (n: number): void => set(Math.min(max, Math.max(min, Math.round(n))))
  return (
    <div
      className={sidebar ? 'sidebar-divider' : 'editor-divider'}
      role="separator"
      tabIndex={0}
      aria-label={sidebar ? 'Sidebar width' : 'Problem panel width'}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onDoubleClick={() => set(reset)}
      onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
        e.preventDefault()
        change(e.key === 'Home' ? reset : value + (e.key === 'ArrowLeft' ? -step : step))
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        const parent = e.currentTarget.parentElement!
        dragRect.current = parent.getBoundingClientRect()
        parent.classList.add('dragging')
      }}
      onLostPointerCapture={(e) => {
        dragRect.current = null
        e.currentTarget.parentElement?.classList.remove('dragging')
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        const rect = dragRect.current ?? e.currentTarget.parentElement!.getBoundingClientRect()
        change((e.clientX - rect.left) * (sidebar ? 1 : 100 / rect.width))
      }}
    />
  )
}
