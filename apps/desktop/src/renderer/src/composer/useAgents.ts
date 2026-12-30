import { useState, useEffect } from 'react'
import type { AgentSettings } from '../../../shared/agents'
export function useAgents(): AgentSettings | undefined {
  const [agents, setAgents] = useState<AgentSettings>()
  useEffect(() => {
    let live = true
    const bridge = window.hub!.composer
    const off = bridge.onEvent((event) => {
      if (event.type === 'agents') setAgents(event.settings)
    })
    void bridge.agents().then((value) => {
      if (live) setAgents(value)
    })
    return () => {
      live = false
      off()
    }
  }, [])
  return agents
}
