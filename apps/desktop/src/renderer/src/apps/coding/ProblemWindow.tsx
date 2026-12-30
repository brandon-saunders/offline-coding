import { useLayoutEffect, useRef, useState } from 'react'
import type { Problem } from './model'

const BATCH = 20
const BUFFER = 8

interface Props {
  rows: Problem[]
  rowHeight: number
  revealIndex?: number
  children: (problem: Problem) => React.JSX.Element
}

// Keep the native scroll range, but only mount whole batches around the viewport.
export function ProblemWindow({
  rows,
  rowHeight,
  revealIndex,
  children
}: Props): React.JSX.Element {
  const body = useRef<HTMLDivElement>(null)
  const [{ start, end }, setRange] = useState({ start: 0, end: 2 * BATCH })
  useLayoutEffect(() => {
    const node = body.current!
    const scroll = node.closest<HTMLElement>('.tracker-scroll') ?? node.parentElement!
    if (revealIndex !== undefined) {
      const top = Math.max(0, revealIndex) * rowHeight
      if (top < scroll.scrollTop) scroll.scrollTop = top
      else if (top + rowHeight > scroll.scrollTop + scroll.clientHeight)
        scroll.scrollTop = top + rowHeight - scroll.clientHeight
    }
    if (rows.length <= 2 * BATCH) return
    function update(): void {
      // The tracker also scrolls the cards and table heading above this window.
      const offset = scroll.getBoundingClientRect().top - node.getBoundingClientRect().top
      const first = Math.floor(offset / rowHeight)
      const last = Math.ceil((offset + scroll.clientHeight) / rowHeight)
      const start = Math.max(0, Math.floor((first - BUFFER) / BATCH)) * BATCH
      const end = Math.max(2, Math.ceil((last + BUFFER) / BATCH)) * BATCH
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroll)
    // Card wrapping or a collapsed filter bar can move the table without resizing the viewport.
    const page = node.closest('.page')
    if (page) observer.observe(page)
    scroll.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      scroll.removeEventListener('scroll', update)
    }
  }, [rows.length, rowHeight, revealIndex])

  const from = rows.length <= 2 * BATCH ? 0 : Math.min(start, rows.length)
  const to = Math.min(end, rows.length)
  return (
    <div
      ref={body}
      className="problem-window"
      style={{
        gridAutoRows: rowHeight,
        paddingTop: from * rowHeight,
        paddingBottom: (rows.length - to) * rowHeight
      }}
    >
      {rows.slice(from, to).map(children)}
    </div>
  )
}
