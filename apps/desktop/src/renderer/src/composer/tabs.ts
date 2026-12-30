import type { Chat } from '../../../shared/composer'
export interface Tabs {
  ids: string[]
  active: string
}
const tabKey = 'coding.composerTabs'

export function restoreTabs(chats: Chat[], session: boolean): Tabs {
  const saved = new Set(chats.filter((c) => !c.session).map((c) => c.id))
  try {
    const tabs: Tabs = JSON.parse(localStorage.getItem(tabKey) ?? 'null')
    const ids = [...new Set(tabs.ids.filter((id) => saved.has(id)))]
    return { ids, active: ids.includes(tabs.active) ? tabs.active : (ids[0] ?? '') }
  } catch {
    // First launch, or an unreadable layout. History is independent of the tab strip.
  }
  const recent = chats.filter((c) => c.session === session).sort((a, b) => b.updated - a.updated)[0]
  return { ids: recent ? [recent.id] : [], active: recent?.id ?? '' }
}

export function saveTabs(tabs: Tabs, chats: Chat[]): void {
  const saved = new Set(chats.filter((c) => !c.session).map((c) => c.id))
  const ids = tabs.ids.filter((id) => saved.has(id))
  try {
    localStorage.setItem(
      tabKey,
      JSON.stringify({ ids, active: ids.includes(tabs.active) ? tabs.active : ids[0] })
    )
  } catch {
    // Tabs still work in memory when storage is unavailable.
  }
}

export function removeTabs(tabs: Tabs, closed: string[]): Tabs {
  const ids = tabs.ids.filter((id) => !closed.includes(id))
  const index = tabs.ids.indexOf(tabs.active)
  return { ids, active: ids.includes(tabs.active) ? tabs.active : (ids[index] ?? ids.at(-1) ?? '') }
}
