import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X, SlidersHorizontal, Palette, Plug, Bot, HardDrive, RefreshCw } from 'lucide-react'
import { defaultAppearance, type Appearance } from '../../../../shared/appearance'
import type { Layout, Section } from '../layout'
import { GeneralSettings } from './GeneralSettings'
import { AppearanceSettings } from './AppearanceSettings'
import { BackupSettings } from './BackupSettings'
import { UpdateSettings } from './UpdateSettings'
import type { Updates } from './useUpdates'
import './settings.css'

const sections = {
  General: SlidersHorizontal,
  Appearance: Palette,
  Providers: Plug,
  Agents: Bot,
  Backups: HardDrive,
  Updates: RefreshCw
}

export function Settings({
  open,
  setOpen,
  layout,
  updates,
  section,
  setSection,
  archived,
  providers,
  agents
}: {
  updates: Updates
  layout: Layout
  section: Section
  setSection: (section: Section) => void
  archived: () => void
  providers: React.ReactNode
  agents: React.ReactNode
  open: boolean
  setOpen: (open: boolean) => void
}): React.JSX.Element | null {
  const [appearance, setAppearance] = useState<Appearance>(() =>
    window.hub?.settings ? { ...defaultAppearance, theme: 'system' } : defaultAppearance
  )
  const [error, setError] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const dismiss = (): void => dialog.current?.close()

  useEffect(() => {
    const bridge = window.hub?.settings
    const offRequest = bridge?.onRequest((show) => {
      if (show) setOpen(true)
      else dismiss()
    })
    const shortcut = (event: KeyboardEvent): void => {
      if (event.key !== ',' || event.shiftKey || event.altKey || !(event.metaKey || event.ctrlKey))
        return
      event.preventDefault()
      event.stopPropagation()
      setOpen(true)
    }
    window.addEventListener('keydown', shortcut, true)
    const unsubscribe = bridge?.onScale((scale) => setAppearance((value) => ({ ...value, scale })))
    void bridge
      ?.appearance()
      .then(setAppearance)
      .catch(() => setError(true))
    return () => {
      unsubscribe?.()
      offRequest?.()
      window.removeEventListener('keydown', shortcut, true)
    }
  }, [setOpen])

  useLayoutEffect(() => {
    const root = document.documentElement
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = (): void => {
      root.dataset.theme =
        appearance.theme === 'system' ? (system.matches ? 'dark' : 'light') : appearance.theme
      root.dataset.accent = appearance.accent
    }
    sync()
    system.addEventListener('change', sync)
    return () => system.removeEventListener('change', sync)
  }, [appearance])

  useLayoutEffect(() => {
    const el = dialog.current
    if (!el || el.open) return
    el.showModal()
    window.hub?.settings?.visible(true)
  }, [open])

  const change = async (next: Appearance): Promise<void> => {
    setAppearance(next)
    setError(false)
    try {
      await window.hub?.settings?.appearance(next)
    } catch {
      setError(true)
      setAppearance((value) => (value === next ? appearance : value))
    }
  }

  if (!open) return null
  return (
    <dialog
      ref={dialog}
      className="settings"
      aria-labelledby="settings-title"
      onKeyDown={(event) => event.stopPropagation()}
      onClose={() => {
        setOpen(false)
        window.hub?.settings?.visible(false)
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dismiss()
      }}
    >
      <nav aria-label="Settings sections" className="settings-sections">
        <strong>Settings</strong>
        {(Object.keys(sections) as Section[]).map((name) => {
          const Icon = sections[name]
          return (
            <button
              className="btn ghost"
              aria-label={name}
              title={name}
              aria-current={section === name ? 'page' : undefined}
              key={name}
              onClick={() => setSection(name)}
            >
              <Icon size={16} />
              <span>{name}</span>
            </button>
          )
        })}
      </nav>
      <header>
        <h1 id="settings-title">{section}</h1>
        <button className="btn ghost icon" aria-label="Close Settings" onClick={dismiss}>
          <X size={18} />
        </button>
      </header>
      <div key={section} className="settings-content" data-section={section}>
        {section === 'General' && (
          <GeneralSettings
            layout={layout}
            archived={() => {
              dismiss()
              archived()
            }}
          />
        )}
        {section === 'Appearance' && <AppearanceSettings value={appearance} change={change} />}
        {section === 'Providers' && providers}
        {section === 'Agents' && agents}
        {section === 'Updates' && <UpdateSettings updates={updates} />}
        {section === 'Backups' && <BackupSettings />}
        {section === 'Appearance' && error && (
          <p role="alert">Could not save your appearance. Try again.</p>
        )}
      </div>
    </dialog>
  )
}
