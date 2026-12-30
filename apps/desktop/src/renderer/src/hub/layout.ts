import { problemPath } from '../apps/coding/model'
import { useState, useSyncExternalStore } from 'react'
import { usePreference } from '../apps/coding/preferences'

const subscribe = (update: () => void): (() => void) => {
  window.addEventListener('resize', update)
  return () => window.removeEventListener('resize', update)
}

export function startupPage(): string {
  try {
    const key = localStorage.getItem('coding.last')
    if (key) return problemPath(key, localStorage.getItem('coding.lastList') ?? 'all')
  } catch {
    // A damaged preference should never prevent practice.
  }
  return '/coding/tracker'
}

export function useLayout(): Layout {
  const viewport = useSyncExternalStore(subscribe, () => window.innerWidth)
  const [sidebar, setSidebar] = usePreference('sidebar', true)
  const [left, setLeft] = usePreference('width', 220)
  const [preferred, setWidth] = usePreference('composerWidth', 360)
  const [session, setSession] = usePreference('session', false)
  const [open, setOpen] = useState(false)
  const [visited, setVisited] = useState(false)
  // At high zoom keep the editor controls reachable by scrolling inside each panel.
  const max = Math.floor(Math.min(520, Math.max(212, viewport - Math.min(400, viewport * 0.47))))
  const min = Math.min(300, max)
  const width = Math.round(Math.max(min, Math.min(max, Number(preferred) || 360)))
  const leftWidth = Math.max(220, Math.min(420, Number(left) || 220))
  const fits = viewport - width - leftWidth >= 456
  const shown = sidebar && (!open || fits)
  function toggleLeft(): void {
    if (!shown && !fits) setOpen(false)
    setSidebar(!shown)
  }
  function toggleComposer(): void {
    setVisited(true)
    setOpen(!open)
  }
  return {
    shown,
    toggleLeft,
    leftWidth,
    setLeft,
    width,
    setWidth,
    min,
    max,
    open,
    visited,
    toggleComposer,
    session,
    setSession,
    sidebar,
    setSidebar
  }
}

export interface Layout {
  shown: boolean
  toggleLeft(): void
  leftWidth: number
  setLeft(width: number): void
  width: number
  setWidth(width: number): void
  min: number
  max: number
  open: boolean
  visited: boolean
  toggleComposer(): void
  session: boolean
  setSession(session: boolean): void
  sidebar: boolean
  setSidebar(show: boolean): void
}
export type Section = 'General' | 'Appearance' | 'Providers' | 'Agents' | 'Backups' | 'Updates'
