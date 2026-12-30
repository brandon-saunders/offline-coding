import { useEffect, useState } from 'react'
import type { UpdateStatus, UpdateCommand } from '../../../../shared/updates'

export interface Updates {
  status?: UpdateStatus
  busy: boolean
  error?: string
  run(command: UpdateCommand): void
}

export function useUpdates(): Updates {
  const [status, setStatus] = useState<UpdateStatus>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const bridge = window.hub?.settings

  useEffect(() => {
    if (!bridge?.onUpdate) return
    let live = true
    const unsubscribe = bridge.onUpdate(setStatus)
    void bridge
      .update({ type: 'status' })
      .then((value) => {
        if (live) setStatus(value)
      })
      .catch(() => {
        if (live) setError('Could not load update settings.')
      })
    return () => {
      live = false
      unsubscribe()
    }
  }, [bridge])

  async function run(command: UpdateCommand): Promise<void> {
    if (!bridge || busy) return
    setBusy(true)
    setError(undefined)
    try {
      setStatus(await bridge.update(command))
    } catch {
      setError(
        command.type === 'install'
          ? 'Could not restart safely. Save your work and try again.'
          : 'Could not check update settings. Try again.'
      )
    } finally {
      setBusy(false)
    }
  }
  return { status, busy, run, error: error || status?.error }
}
