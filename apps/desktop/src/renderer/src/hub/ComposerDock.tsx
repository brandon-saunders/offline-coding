import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Layout } from './layout'

export function ComposerDock({
  layout,
  children
}: {
  layout: Layout
  children: ReactNode
}): React.JSX.Element {
  const { open, width, min, max, setWidth } = layout
  const panel = useRef<HTMLElement>(null)
  const change = (next: number): void => setWidth(Math.round(Math.min(max, Math.max(min, next))))
  useEffect(() => {
    if (!open) {
      document.getElementById('composer-toggle')?.focus()
      return
    }
    panel.current?.querySelector('textarea')?.focus()
  }, [open])
  return (
    <aside
      id="composer"
      className="composer-dock"
      aria-label="Composer"
      ref={panel}
      inert={!open}
      hidden={!open}
      style={{ '--composer-width': width + 'px' } as CSSProperties}
    >
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Composer width"
        className="composer-resize"
        aria-valuenow={width}
        aria-valuemin={min}
        aria-valuemax={Math.floor(max)}
        title="Drag to resize · Double-click to reset"
        onDoubleClick={() => setWidth(360)}
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          event.preventDefault()
          if (event.key === 'Home') setWidth(360)
          else change(event.key === 'End' ? max : width + (event.key === 'ArrowLeft' ? 16 : -16))
        }}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            change(window.innerWidth - event.clientX)
        }}
      />
      {children}
    </aside>
  )
}
