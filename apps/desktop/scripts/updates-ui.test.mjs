/* eslint-disable @typescript-eslint/explicit-function-return-type -- Packaged macOS integration test. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { _electron } from 'playwright-core'
import { seedPractice } from './practice-fixture.mts'
import { prepareRelease } from './local-build.mts'

const base = realpathSync(mkdtempSync(join(tmpdir(), 'mac-update-test-')))
const installed = join(base, 'Offline Coding.app')
const profile = join(base, 'profile')
const keys = join(base, 'keys')
const releases = join(profile, 'updates')
const manifest = join(releases, 'latest.json')
const executablePath = join(installed, 'Contents/MacOS/Offline Coding')
const env = { ...process.env }
for (const name of [
  'ELECTRON_RUN_AS_NODE',
  'ELECTRON_RENDERER_URL',
  'TRACKER_DIR',
  'OFFLINE_CODING_LEETCODE'
])
  delete env[name]

async function launch() {
  const app = await _electron.launch({
    executablePath,
    args: [
      '--user-data-dir=' + profile,
      '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND'
    ],
    env
  })
  assert.equal(realpathSync(await app.evaluate(({ app }) => app.getPath('userData'))), profile)
  const page = await app.firstWindow()
  page.setDefaultTimeout(9000)
  await page.locator('.side-footer').waitFor()
  return { app, page }
}
const version = (path) =>
  execFileSync(
    '/usr/bin/plutil',
    ['-extract', 'CFBundleShortVersionString', 'raw', join(path, 'Contents/Info.plist')],
    { encoding: 'utf8' }
  ).trim()
async function until(test) {
  for (let i = 0; i < 100; i++) {
    if (test()) return
    await wait(150)
  }
  assert.fail('Timed out waiting for the update')
}

async function verifyUpdate(first, next) {
  const signed = readFileSync(manifest)
  const draft = 'coding.draft.leetcode/0001-two-sum'
  writeFileSync(manifest, '{}')
  let { app, page } = await launch()
  try {
    const status = await page.evaluate(() => window.hub.settings.update({ type: 'status' }))
    await page.getByRole('button', { name: /^Open Two Sum/ }).waitFor()
    assert.equal(status.channel, 'local')
    assert.equal(status.version, first)
    assert.ok(status.error && !status.available)
    await page.evaluate((key) => localStorage.setItem(key, 'keep me'), draft)
    writeFileSync(manifest, signed)
    await page.locator('.side-footer [aria-label="Settings"]').click()
    const press = (name) => page.getByRole('button', { name, exact: true }).click()
    await press('Updates')
    await press('Check for updates')
    await page.getByText('Version ' + next + ' is available').waitFor()
    await press('Close Settings')
    const update = page.locator('.side-footer .update-available')
    const left = await page.locator('.side-footer [aria-label="Settings"]').boundingBox()
    assert.ok((await update.boundingBox()).x > left.x + 100)
    await update.click()
    await page.getByRole('heading', { name: 'Updates', exact: true }).waitFor()
    await page.locator('[data-section=Updates] input').click()
    await page.locator('[data-section=Updates] input:enabled:not(:checked)').waitFor()
  } finally {
    await app.close()
  }
  assert.equal(version(installed), first)
  ;({ app, page } = await launch())
  try {
    assert.equal(await page.locator('.update-available').count(), 0)
    await page.locator('.side-footer [aria-label="Settings"]').click()
    await page.getByRole('button', { name: 'Updates', exact: true }).click()
    const toggle = page.locator('[data-section=Updates] input')
    assert.equal(await toggle.isChecked(), false)
    await toggle.click()
    await page.locator('[data-section=Updates] input:enabled:checked').waitFor()
  } finally {
    await app.close()
  }
  assert.equal(version(installed), first)
  const previous = join(releases, next, 'Offline Coding.app')
  ;({ app, page } = await launch())
  const instance = app.process()
  try {
    await page.locator('.update-available').click()
    const button = page.getByRole('button', { name: 'Install and restart' })
    const asset = join(previous, 'Contents/Resources/practice/testinfo.py')
    const original = readFileSync(asset)
    writeFileSync(asset, 'changed')
    await button.click()
    await page.locator('.settings [role=alert]').waitFor()
    assert.equal(version(installed), first)
    writeFileSync(asset, original)
    const closed = new Promise((resolve) => app.once('close', resolve))
    await button.click().catch((error) => {
      if (!page.isClosed()) throw error
    })
    await Promise.race([
      closed,
      wait(20000, undefined, { ref: false }).then(() =>
        assert.fail('App did not quit after approval')
      )
    ])
  } finally {
    if (instance.exitCode === null) await app.close().catch(() => {})
  }
  await until(() => version(installed) === next)
  const restarted = () =>
    execFileSync('/bin/ps', ['-axww', '-o', 'pid=,command='], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024
    })
      .split('\n')
      .find(
        (line) =>
          line
            .trim()
            .replace(/^\d+\s+/, '')
            .startsWith(executablePath + ' ') && line.includes('--user-data-dir=' + profile)
      )
  await until(() => !!restarted())
  // Only stop the relaunched instance with the exact scratch executable and profile.
  await wait(1500)
  const pid = Number.parseInt(restarted(), 10)
  assert.ok(pid > 1)
  process.kill(pid, 'SIGTERM')
  await until(() => !restarted())
  assert.equal(version(previous), first)
  ;({ app, page } = await launch())
  try {
    await page.getByRole('button', { name: /^Open Two Sum/ }).waitFor()
    assert.equal(await app.evaluate(({ app }) => app.getVersion()), next)
    assert.equal(await page.locator('.update-available').count(), 0)
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), draft), 'keep me')
    assert.ok(!existsSync(join(releases, next, 'failed')))
  } finally {
    await app.close()
  }
  console.log(
    'Verified invalid release rejection, sidebar, preference persistence, click-only install and restart, rollback bundle and draft preservation.'
  )
}

try {
  const first = prepareRelease({ profile, keys, installed })
  renameSync(first.path, installed)
  const next = prepareRelease({ profile, keys, installed })
  const personal = join(profile, 'personal-practice')
  mkdirSync(personal)
  seedPractice(personal, ['0001-two-sum'])
  await verifyUpdate(first.version, next.version)
} finally {
  rmSync(base, { recursive: true, force: true, maxRetries: 5 })
}
