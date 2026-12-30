/* eslint-disable @typescript-eslint/explicit-function-return-type -- Run this after pnpm build with Node, then Electron. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const prefix = join(tmpdir(), 'offline-coding-settings-')

function run() {
  const dir = mkdtempSync(prefix)
  const practice = join(dir, 'practice')
  const folder = 'leetcode/arrays-and-hashing/0001-fixture'
  const code = 'class Solution:\n    def sample(self):\n        return 42\n'
  const env = {
    ...process.env,
    OFFLINE_CODING_LEETCODE: practice,
    TRACKER_DIR: join(dir, 'tracker')
  }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.ELECTRON_RENDERER_URL
  try {
    const profile = join(dir, 'profile')
    mkdirSync(profile)
    mkdirSync(join(practice, folder), { recursive: true })
    mkdirSync(join(practice, '.stubs', 'leetcode/arrays-and-hashing'), { recursive: true })
    writeFileSync(join(practice, folder, 'problem.py'), code)
    writeFileSync(join(practice, '.stubs', folder + '.py'), code)
    writeFileSync(
      join(practice, folder, 'problem-description.md'),
      '# 1. Fixture\nEasy\n\n' + 'Test data.\n\n'.repeat(120)
    )
    for (const pass of ['initial', 'restart']) {
      const result = spawnSync(
        require('electron'),
        [
          fileURLToPath(import.meta.url),
          profile,
          pass,
          '--user-data-dir=' + profile,
          '--disable-background-networking',
          '--host-resolver-rules=MAP * ~NOTFOUND'
        ],
        { env, timeout: 45000, encoding: 'utf8' }
      )
      if (result.error) throw result.error
      assert.equal(result.status, 0, result.stdout + result.stderr)
      console.log(result.stdout.trim())
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

async function until(check) {
  for (let i = 0; i < 160; i++) {
    if (await check()) return
    await wait(40)
  }
  throw new Error('Timed out waiting for ' + check)
}

async function verify() {
  const { app, BrowserWindow, Menu, nativeTheme } = await import('electron')
  const [, , dir, pass] = process.argv
  assert.ok(dir.startsWith(prefix))
  app.setPath('userData', dir)
  app.setPath('sessionData', dir)
  require('../out/main/index.js')
  await until(() => BrowserWindow.getAllWindows()[0]?.isVisible())
  const win = BrowserWindow.getAllWindows()[0]
  const hub = win.webContents
  const js = (code) => hub.executeJavaScript(code)
  const see = (code) =>
    until(() => js(code)).catch(async () => {
      throw new Error(
        'Missing ' + code + ' in ' + (await js('document.body.innerText.slice(-700)'))
      )
    })
  const press = (web, keyCode, ...modifiers) => {
    web.sendInputEvent({ type: 'keyDown', keyCode, modifiers })
    web.sendInputEvent({ type: 'keyUp', keyCode, modifiers })
  }
  const q = (selector) => 'document.querySelector(' + JSON.stringify(selector) + ')'
  const click = (selector) => js(q(selector) + '.click()')
  const button = (label) =>
    js(
      `Array.from(document.querySelectorAll('.settings button')).find(el => el.textContent.trim() === ${JSON.stringify(label)}).click()`
    )
  const cmd = process.platform === 'darwin' ? 'meta' : 'control'
  const gear = '.side-footer button[aria-label="Settings"]'
  const open = async () => {
    await js(q(gear) + '.focus()')
    await click(gear)
    await see("!!document.querySelector('.settings[open]')")
  }
  const escape = async () => {
    press(hub, 'Escape')
    await see("!document.querySelector('.settings')")
  }
  const layout = async () => {
    await js(
      "Promise.all(document.querySelector('.settings').getAnimations().map(a => a.finished)).then(() => true)"
    )
    const bounds = await js(`(() => {
      const d = document.querySelector('.settings[open]')
      const r = d.getBoundingClientRect()
      return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom, d.scrollWidth - d.clientWidth,
        d.querySelector('.settings-content').scrollWidth - d.querySelector('.settings-content').clientWidth]
    })()`)
    assert.ok(
      bounds.slice(0, 4).every((n) => n >= 0),
      JSON.stringify(bounds)
    )
    assert.ok(
      Math.abs(bounds[0] - bounds[2]) < 2 && Math.abs(bounds[1] - bounds[3]) < 2,
      JSON.stringify(bounds)
    )
    assert.ok(
      bounds.slice(4).every((n) => n <= 0),
      JSON.stringify(bounds)
    )
  }
  const capture = async (name) => {
    if (!process.env.SETTINGS_TEST_SHOTS) return
    await wait(250)
    writeFileSync(
      join(process.env.SETTINGS_TEST_SHOTS, name + '.png'),
      (await hub.capturePage()).toPNG()
    )
  }
  win.unmaximize()
  win.setSize(960, 620)
  win.focus()
  await until(() => win.isFocused())
  await see(
    pass === 'restart'
      ? "location.hash === '#/coding/problem/leetcode/0001-fixture' && !!document.querySelector('.view.is-on .cm-editor')"
      : "location.hash === '#/coding/tracker' && !!document.querySelector('.view.is-on .list-grid')"
  )
  assert.deepEqual(await js('Object.keys(window.hub).sort()'), [
    'coding',
    'composer',
    'platform',
    'settings'
  ])
  assert.equal(await js("document.querySelector('.hub-rail')"), null)
  assert.equal(await js(q(gear) + '.textContent'), '')
  assert.ok(await js(q(gear) + '.getBoundingClientRect().left < 20'))
  assert.ok(await js('innerHeight - ' + q(gear) + '.getBoundingClientRect().bottom < 20'))
  assert.equal(
    Menu.getApplicationMenu().items.some((item) => item.label === 'Go'),
    false
  )
  assert.equal(await js(q('[aria-label="Back"]') + '.disabled'), pass !== 'restart')
  if (pass === 'restart') {
    await see(
      "document.documentElement.dataset.accent === 'teal' && document.documentElement.dataset.theme === 'light'"
    )
    assert.equal(nativeTheme.themeSource, 'light')
    assert.ok(Math.abs(hub.zoomFactor - 1.05) < 0.001)
    await open()
    await see(q('.settings-scale [title]') + ".textContent === '105%'")
    await escape()
    console.log('Restart opened the last problem and kept the theme, scale and accent.')
    return
  }
  await see('innerWidth === 960 && innerHeight === 620')
  await open()
  await layout()
  assert.equal(await js(q('#settings-title') + '.textContent'), 'Appearance')
  assert.equal(await js("document.activeElement.closest('.settings') !== null"), true)
  await capture('appearance-dark')
  await escape()
  assert.equal(await js('document.activeElement === ' + q(gear)), true)
  if (process.platform === 'darwin') {
    for (let i = 0; i < 6; i++) press(hub, '=', cmd)
    await until(() => Math.abs(hub.zoomFactor - 1.3) < 0.001)
  }
  press(hub, ',', cmd)
  await see("!!document.querySelector('.settings[open]')")
  if (process.platform === 'darwin') {
    await see(q('.settings-scale [title]') + ".textContent === '130%'")
    await click('[aria-label="Increase scale"]')
    await until(() => Math.abs(hub.zoomFactor - 1.35) < 0.001)
    await click('[aria-label="Reset scale to 100%"]')
    await until(() => Math.abs(hub.zoomFactor - 1) < 0.001)
  }
  await button('System')
  await until(() => nativeTheme.themeSource === 'system')
  nativeTheme.themeSource = 'light'
  await see("document.documentElement.dataset.theme === 'light'")
  nativeTheme.themeSource = 'dark'
  await see("document.documentElement.dataset.theme === 'dark'")
  await button('Light')
  await click('[aria-label="Teal"]')
  await click('[aria-label="Increase scale"]')
  await see(
    "document.documentElement.dataset.accent === 'teal' && document.documentElement.dataset.theme === 'light'"
  )
  await until(() => Math.abs(hub.zoomFactor - 1.05) < 0.001)
  await layout()
  await capture('appearance-light')
  for (let i = 0; i < 4; i++) await click('[aria-label="Increase scale"]')
  await until(() => Math.abs(hub.zoomFactor - 1.25) < 0.001)
  await see('innerWidth === 768')
  await layout()
  await capture('appearance-125')
  if (process.platform === 'darwin') {
    const checkScale = async (scale) => {
      await until(() => Math.abs(hub.zoomFactor - scale / 100) < 0.001)
      await see(q('.settings-scale [title]') + ".textContent === '" + scale + "%'")
    }
    press(hub, '=', cmd, 'shift')
    await checkScale(130)
    await click('[aria-label="Increase scale"]')
    await checkScale(135)
    press(hub, '-', cmd)
    await checkScale(130)
    for (let i = 0; i < 15; i++) press(hub, '=', cmd)
    await checkScale(200)
    await see(q('[aria-label="Increase scale"]') + '.disabled')
    await layout()
    await capture('appearance-max')
    await click('[aria-label="Decrease scale"]')
    await checkScale(195)
    for (let i = 0; i < 14; i++) press(hub, '-', cmd)
    await checkScale(125)
  }
  await click('[aria-label="Reset scale to 100%"]')
  await until(() => Math.abs(hub.zoomFactor - 1) < 0.001)
  if (process.platform === 'darwin') press(hub, '=', cmd)
  else await click('[aria-label="Increase scale"]')
  await until(() => Math.abs(hub.zoomFactor - 1.05) < 0.001)
  await escape()
  await click('[aria-label="Collapse sidebar"]')
  await see("!!document.querySelector('.coding-side.closed')")
  await click('[aria-label="Expand sidebar"]')
  await click('.problem-row button')
  await see(
    "location.hash === '#/coding/problem/leetcode/0001-fixture' && !!document.querySelector('.view.is-on .cm-editor')"
  )
  await js("window.originalEditor = document.querySelector('.cm-editor')")
  await click('[aria-label="Back"]')
  await see(
    "location.hash === '#/coding/tracker' && !!document.querySelector('.view.is-on .tracker-summary')"
  )
  await click('[aria-label="Forward"]')
  await see("location.hash === '#/coding/problem/leetcode/0001-fixture'")
  assert.equal(await js("window.originalEditor === document.querySelector('.cm-editor')"), true)
  await open()
  press(hub, 'W', cmd)
  await see("!document.querySelector('.settings')")
  assert.equal(await js('location.hash'), '#/coding/problem/leetcode/0001-fixture')
  await js("location.hash='/unknown'")
  await see("location.hash === '#/coding/tracker'")
  console.log('Tracker, editor, history, sidebar, shortcuts and appearance passed.')
}

if (process.versions.electron) {
  const { app } = await import('electron')
  verify()
    .then(() => app.exit(0))
    .catch((error) => {
      console.error(error)
      app.exit(1)
    })
} else run()
