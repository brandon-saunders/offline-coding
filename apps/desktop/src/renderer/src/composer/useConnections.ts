import { useState, useEffect } from 'react'
import type { Connection } from '../../../shared/providers'

export function useConnections(): Connection[] {
  const [connections, setConnections] = useState<Connection[]>([])
  useEffect(() => {
    let live = true
    const bridge = window.hub!.composer
    const unsubscribe = bridge.onEvent((event) => {
      if (event.type === 'connections') setConnections(event.connections)
    })
    void bridge
      .connections()
      .then((data) => {
        if (live) setConnections(data)
      })
      .catch(() => {})
    return () => {
      live = false
      unsubscribe()
    }
  }, [])
  return connections
}
