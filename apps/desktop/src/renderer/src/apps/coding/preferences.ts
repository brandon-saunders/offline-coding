import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

export const DEFAULT_PROBLEM_WIDTH = 40

export function usePreference<T>(key: string, fallback: T): [T, Dispatch<SetStateAction<T>>] {
  const name = 'coding.' + key
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(name) ?? 'null') ?? fallback
    } catch {
      return fallback
    }
  })
  const mounted = useRef(false)
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(name, JSON.stringify(latest.current))
      } catch {
        /* ignore storage quota errors */
      }
    }, 150)
    return () => window.clearTimeout(timer)
  }, [name, value])
  useEffect(
    () => () => {
      if (!mounted.current) return
      try {
        localStorage.setItem(name, JSON.stringify(latest.current))
      } catch {
        /* ignore storage quota errors */
      }
    },
    [name]
  )
  return [value, set]
}

export function viewClass(page: number, current: number): string {
  return 'view ' + (page === current ? 'is-on' : page < current ? 'is-l' : 'is-r')
}
