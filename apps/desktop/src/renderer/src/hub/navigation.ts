import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useNavigationType, type NavigationType } from 'react-router-dom'

export interface HistoryNav {
  canBack: boolean
  canForward: boolean
  back: () => void
  forward: () => void
}

/**
 * Back and forward for the title bar, with real disabled states. The browser history API cannot say
 * whether there is a page ahead, so this keeps its own stack of location keys alongside the router's.
 * Call it once, in the shell.
 */
export function useHistoryNav(): HistoryNav {
  const location = useLocation()
  const type = useNavigationType()
  const navigate = useNavigate()
  const [history, setHistory] = useState<HistoryStack>({ keys: [], pos: -1, at: null })

  // Follow the router during render, not in an effect, so the buttons are right on the first paint.
  if (history.at !== location.key) setHistory(follow(history, location.key, type))

  // A resumed problem has no earlier history entry. Keep Tracker reachable.
  const canBack = history.pos > 0 || location.pathname !== '/coding/tracker' || !!location.search
  const canForward = history.pos < history.keys.length - 1
  return useMemo(
    () => ({
      canBack,
      canForward,
      back: () => (history.pos > 0 ? navigate(-1) : navigate('/coding/tracker', { replace: true })),
      forward: () => navigate(1)
    }),
    [canBack, canForward, history.pos, navigate]
  )
}

interface HistoryStack {
  keys: string[]
  pos: number
  /** The location key this stack was last updated for. */
  at: string | null
}

function follow({ keys, pos }: HistoryStack, key: string, type: NavigationType): HistoryStack {
  if (type === 'PUSH') {
    const next = [...keys.slice(0, pos + 1), key]
    return { keys: next, pos: next.length - 1, at: key }
  }
  if (type === 'REPLACE' && pos >= 0) {
    return { keys: keys.map((k, i) => (i === pos ? key : k)), pos, at: key }
  }
  const i = keys.indexOf(key)
  return i >= 0 ? { keys, pos: i, at: key } : { keys: [key], pos: 0, at: key }
}
