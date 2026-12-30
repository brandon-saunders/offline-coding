import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './assets/main.css'
import './ui/ui.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'

document.documentElement.dataset.platform = window.hub?.platform ?? 'browser'

async function start(): Promise<void> {
  await window.hub?.settings?.initialize?.()
  const { router } = await import('./hub/router')
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  )
}
void start().catch(() => {
  document.getElementById('root')!.textContent =
    'Could not open the profile. Close and reopen Offline Coding to retry.'
})
