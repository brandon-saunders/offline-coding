#!/usr/bin/env node
import { seedPractice } from '../../../../apps/desktop/scripts/practice-fixture.mts'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  mkdtempSync,
  mkdirSync,
  existsSync,
  readFileSync,
  rmSync,
  realpathSync,
  writeFileSync
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = resolve(import.meta.dirname, '../../../..')
const desktop = join(repo, 'apps/desktop')
const source = join(repo, 'modules/leetcode')
const python = process.env.OFFLINE_CODING_PYTHON || join(source, '.venv/bin/python')
const executablePath = createRequire(join(desktop, 'package.json'))('electron')
const tools =
  process.env.OFFLINE_CODING_VERIFY_TOOLS ||
  join(homedir(), '.local/share/pstack/verify-offline-coding')
const { _electron } = createRequire(join(tools, 'package.json'))('playwright-core')
const mode = process.argv[2] || 'all'
assert(
  ['all', 'navigation', 'filters', 'submissions'].includes(mode),
  'Expected all, navigation, filters or submissions'
)
const renderer = join(desktop, 'out/renderer/index.html')
assert(existsSync(renderer), 'Build Offline Coding with pnpm build first')
assert(existsSync(python), 'Set OFFLINE_CODING_PYTHON to a Python with pytest')
const proof = mkdtempSync(join(tmpdir(), 'offline-coding-proof-'))
const work = realpathSync(mkdtempSync(join(tmpdir(), 'offline-coding-session-')))
const practice = join(work, 'practice')
const profile = join(work, 'profile')
const tracker = join(work, 'tracker')
const log = join(tracker, 'events.jsonl')
const checks = []
const errors = []
let app
let page
const button = (name, scope = page) =>
  scope.getByRole('button', { name, exact: typeof name === 'string' })
const visible = (locator) => locator.waitFor({ state: 'visible' })
const events = () =>
  existsSync(log)
    ? readFileSync(log, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : []
const record = async (label, action) => {
  const image = label + '.png'
  await page.screenshot({ path: join(proof, image), scale: 'css', animations: 'disabled' })
  checks.push({
    action,
    image,
    route: new URL(page.url()).hash,
    events: events().map((e) => e.type)
  })
  console.log('PASS', label)
}
function seed() {
  for (const dir of [practice, profile, tracker]) mkdirSync(dir)
  seedPractice(practice, ['0001-two-sum', '0036-valid-sudoku'])
}
async function launch() {
  const env = {
    ...process.env,
    OFFLINE_CODING_LEETCODE: practice,
    OFFLINE_CODING_PYTHON: python,
    TRACKER_DIR: tracker
  }
  delete env.ELECTRON_RENDERER_URL
  delete env.ELECTRON_RUN_AS_NODE
  app = await _electron.launch({
    executablePath,
    args: ['--user-data-dir=' + profile, desktop],
    env,
    cwd: desktop,
    timeout: 20000
  })
  const details = await app.evaluate(({ app }) => [
    app.getPath('userData'),
    process.env.TRACKER_DIR,
    process.env.OFFLINE_CODING_LEETCODE
  ])
  assert.deepEqual(
    details.map((p) => realpathSync(p)),
    [profile, tracker, practice]
  )
  page = await app.firstWindow({ timeout: 15000 })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.waitForURL((url) => url.protocol === 'file:' && fileURLToPath(url) === renderer)
  if (events().length) {
    await visible(page.getByLabel('Python editor'))
    assert.equal(await button('Switch list').getAttribute('title'), 'Practice')
    await visible(page.locator('.plist-row.on').filter({ hasText: 'Two Sum' }))
  } else {
    await visible(page.getByRole('heading', { name: 'All Problems 2' }))
    assert.deepEqual(
      await page.locator('[aria-label="Default lists"] .tile-name').allTextContents(),
      ['Not Started', 'Learn', 'Review', 'Check', 'Cold', 'Archived']
    )
    assert.equal(await page.locator('[aria-label="My lists"] .tile').count(), 1)
    assert.deepEqual(await page.locator('.problem-row .mono.muted').allTextContents(), ['1', '36'])
  }
}
const mainButton = (name) => button(name, page.locator('.view.is-on .tracker-scroll'))
const back = async () => {
  const previous = page.url()
  await button('Back').click()
  await page.waitForURL((url) => url.href !== previous)
}
const dialog = () => page.getByRole('dialog')
const save = async (label = 'Save') => {
  await button(label, dialog()).click()
  await dialog().waitFor({ state: 'hidden' })
}
async function checkTrackerLayout() {
  const dimensions = await page.locator('.tracker-home').evaluate((home) => {
    const table = home.querySelector('.problem-table')
    const header = table.querySelector('.list-head').children
    const row = table.querySelector('.problem-cols:not(.list-head)').children
    const rect = (element) => element.getBoundingClientRect()
    return {
      width: rect(table).width,
      summary: rect(home.querySelector('.tracker-summary')).width,
      square: [...home.querySelectorAll('.list-grid .tile, .heat-grid .cell')].every((el) => {
        const { width, height } = rect(el)
        return width > 0 && Math.abs(width - height) < 1
      }),
      aligned: [...header].every((el, i) => Math.abs(rect(el).left - rect(row[i]).left) < 1)
    }
  })
  assert.ok(dimensions.width <= 984 && dimensions.summary === dimensions.width)
  assert.ok(dimensions.square)
  assert.ok(dimensions.aligned)
}
async function navigation() {
  await checkTrackerLayout()
  assert.equal(await page.locator('[aria-label="Default lists"] .track').count(), 0)
  assert.equal(await page.locator('.hub-rail').count(), 0)
  await visible(button('Settings', page.locator('.side-footer')))
  assert.equal(await page.locator('.tracker-summary > .card').count(), 4)
  assert.equal(await page.locator('.heat-grid .cell').count(), 90)
  assert.equal(
    await page.locator('.heat-grid [title], .heat-grid [data-tip], .heat-grid button').count(),
    0
  )
  assert.equal(
    await page.locator('.heat-grid').evaluate((el) => getComputedStyle(el).pointerEvents),
    'none'
  )
  await button('Collapse sidebar').click()
  await visible(page.locator('.tracker-summary + .tracker-filters:not([inert]) + .list-grid'))
  await page.waitForFunction(() => document.querySelector('.tracker-filters').clientHeight >= 32)
  await record('collapsed-home', 'Place filters between the summary and lists')
  await checkTrackerLayout()
  await button('Expand sidebar').click()
  await mainButton(/^Not Started/).click()
  await visible(mainButton(/^Open Valid Sudoku\./))
  assert.equal(await page.locator('.list-title').innerText(), 'Not Started')
  assert.deepEqual(await page.locator('.problem-row .mono.muted').allTextContents(), ['1', '36'])
  await button('Home').click()
  await visible(mainButton('New list'))
  await button('Home').click()
  await back()
  await visible(page.getByRole('heading', { name: 'Not Started' }))
  await mainButton(/^Open Two Sum/).click()
  await visible(page.getByLabel('Python editor'))
  await button('Home').click()
  await visible(mainButton('New list'))
  await visible(page.getByRole('heading', { name: 'All Problems 2' }))
  assert.equal(
    await page
      .locator('.tracker-scroll')
      .getByText(/^(Board|List|Review queue|Due only|Lifecycle)$/)
      .count(),
    0
  )
  await record('tracker', 'Home returns to the list collection')
  await mainButton('New list').click()
  await dialog().getByLabel('List name').fill('Temporary')
  await dialog().getByRole('searchbox').fill('#36')
  await dialog().getByRole('checkbox').check()
  await save('Create list')
  await visible(mainButton(/^Open Valid Sudoku/))
  await mainButton('Pin Temporary').click()
  await visible(page.locator('.pinned-lists').getByText('Temporary'))
  await mainButton('Add problems').click()
  await dialog().getByLabel('List name').fill('Warm up')
  await dialog()
    .getByRole('checkbox', { name: /Two Sum/ })
    .check()
  await save()
  await record('custom', 'Rename a pinned list and add a second problem')
  await mainButton('Add Two Sum to list').click()
  await button('New list', dialog()).click()
  await dialog().getByLabel('List name').fill('Second list')
  await save('Create list')
  await mainButton('Add Two Sum to list').click()
  assert.equal(await dialog().getByRole('checkbox', { checked: true }).count(), 2)
  await button('Cancel', dialog()).click()
  await mainButton(/^Open Two Sum/).click()
  await visible(page.getByLabel('Python editor'))
  await button('Add Two Sum to list', page.locator('.problem-header')).click()
  assert.equal(await dialog().getByRole('checkbox', { checked: true }).count(), 2)
  await button('Cancel', dialog()).click()
  await button('Switch list').click()
  await page.getByRole('menuitemradio', { name: 'Second list' }).click()
  await visible(page.locator('.side-switch button[title="Second list"]'))
  assert.equal(await page.locator('.plist-row').count(), 1)
  await back()
  await back()
  await back()
  for (const name of ['Warm up', 'Second list']) {
    const list = mainButton(new RegExp('^' + name))
    await visible(list.locator('.track'))
    await list.click()
    await mainButton('Manage list').click()
    await page.getByRole('menuitem', { name: 'Delete list' }).click()
    await save('Delete')
  }
  await visible(page.getByRole('heading', { name: 'All Problems 2' }))
  assert.equal(await page.locator('.pinned-lists').count(), 0)
  assert.deepEqual(events(), [])
}
async function filters() {
  const sidebar = page.getByRole('complementary', { name: 'Problems' })
  const search = (scope) => scope.getByRole('searchbox', { name: 'Search by title or #' })
  const clear = button('Clear', sidebar)
  const choose = async (label) => {
    await button(label, sidebar).click()
    await sidebar.getByRole('menuitemradio', { checked: false }).first().click()
  }
  assert.ok(await clear.isDisabled())
  await choose('Sort')
  assert.ok(await clear.isEnabled())
  await clear.click()
  await search(sidebar).fill('Two Sum')
  await visible(mainButton(/^Open Two Sum/))
  await visible(page.getByRole('heading', { name: 'All Problems 1 of 2' }))
  assert.equal(await mainButton(/^Open Valid Sudoku/).count(), 0)
  await button('Collapse sidebar').click()
  const main = page.getByRole('main')
  await visible(search(main))
  assert.equal(await search(main).inputValue(), 'Two Sum')
  await record('collapsed', 'Search survives sidebar collapse')
  await button('Home').click()
  await visible(mainButton('New list'))
  assert.equal(await search(main).inputValue(), '')
  await search(main).fill('no-such-fixture')
  await button('Expand sidebar').click()
  await visible(main.getByText('No matching problems'))
  await choose('Sort')
  await choose('Topic')
  await choose('Stage filter')
  await button('Hard', sidebar).click()
  await clear.click()
  assert.equal(await search(sidebar).inputValue(), '')
  assert.equal(await button('Sort', sidebar).getAttribute('title'), 'Sort · Problem #')
  assert.equal(await button('All', sidebar).getAttribute('aria-pressed'), 'true')
  assert.ok(await clear.isDisabled())
  await visible(page.getByRole('heading', { name: 'All Problems 2' }))
  await record('cleared', 'Clear the query and recover the list collection')
}
async function openProblem() {
  await mainButton('New list').click()
  await dialog().getByLabel('List name').fill('Practice')
  await dialog()
    .getByRole('checkbox', { name: /Two Sum/ })
    .check()
  await save('Create list')
  await mainButton('Pin Practice').click()
  await mainButton(/^Open Two Sum/).click()
  await visible(page.getByLabel('Python editor'))
}
async function submissions() {
  await openProblem()
  const editor = page.getByLabel('Python editor')
  await editor.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText(
    'class Solution:\n    def twoSum(self, nums, target):\n        seen = {}\n        for i, n in enumerate(nums):\n            if target - n in seen:\n                return [seen[target - n], i]\n            seen[n] = i'
  )
  await button('Run').click()
  await visible(page.getByText('Examples passed', { exact: true }))
  assert.deepEqual(events(), [])
  await record('examples', 'Run the fixture examples without recording progress')
  await button('Submit').click()
  await visible(page.getByText('Accepted', { exact: true }))
  const [event] = events()
  assert.equal(events().length, 1)
  assert.equal(event.type, 'complete')
  assert.equal(event.problem, 'leetcode/0001-two-sum')
  await record('accepted', 'Submit the draft and verify one persisted completion')
  await app.close()
  app = null
  await launch()
  assert.equal(await button('Unpin Practice').getAttribute('aria-pressed'), 'true')
  assert.equal(await button('Stage').innerText(), 'Learn')
  await back()
  await visible(page.locator('.view.is-on .tracker-summary'))
  assert.equal(await page.locator('.donut-center .v').innerText(), '1')
  assert.equal(await page.locator('[aria-label="Current streak"] .big').innerText(), '1')
  assert.equal(await page.locator('.weekly .big').innerText(), '1')
  assert.equal(await page.locator('.weekly .unit').innerText(), 'completion')
  assert.equal(await page.locator('.weekly .card-note').innerText(), '1 active day')
  assert.equal(
    await page
      .locator('.heat-grid .cell')
      .last()
      .evaluate((el) => el.style.background),
    'var(--heat-1)'
  )
  await button(/^All Problems/, page.locator('.side-inner')).click()
  await visible(page.getByRole('heading', { name: 'All Problems', exact: true }))
  await visible(mainButton(/^Open Valid Sudoku/))
  assert.deepEqual(await page.locator('.problem-row .mono.muted').allTextContents(), ['1', '36'])
  await back()
  await mainButton(/^Practice 1/).click()
  await mainButton(/^Open Two Sum/).click()
  await visible(page.locator('.side-switch button[title="Practice"]'))
  await button('Submissions').click()
  await visible(button('Remove submission'))
  await visible(page.getByText('Accepted', { exact: true }))
  await record('restored', 'Relaunch the same private profile and reopen the accepted submission')
  await button('Remove submission').click()
  await button('Remove').click()
  await visible(page.getByText(/No submissions yet/))
  assert.deepEqual(
    events().map((e) => e.type),
    ['complete', 'remove']
  )
  assert.equal(events()[1].target, event.id)
  await back()
  await back()
  await visible(page.locator('.pinned-lists').getByText('Practice'))
  await visible(mainButton(/^Not Started 2/))
  await record('removed', 'Remove the submission and verify the matching undo event')
  assert.equal(await page.locator('.donut-center .v').innerText(), '0')
  assert.equal(await page.locator('[aria-label="Current streak"] .big').innerText(), '0')
  assert.equal(await page.locator('.weekly .big').innerText(), '0')
  assert.equal(await page.locator('.weekly .unit').innerText(), 'completions')
  assert.equal(await page.locator('.weekly .card-note').innerText(), '0 active days')
  await mainButton(/^Practice 1/).click()
  await mainButton(/^Open Two Sum/).click()
  await button('Description').click()
  page.once('dialog', (dialog) => dialog.accept())
  await button('Archive').click()
  await visible(mainButton(/^Practice 0/))
  await mainButton(/^Archived 1/).click()
  await mainButton('Restore Two Sum').click()
  await visible(page.locator('.archive-list').getByText('No archived problems.'))
  await back()
  await mainButton(/^Practice 1/).click()
  await visible(mainButton(/^Open Two Sum/))
  assert.equal(events().length, 2)
  await record('unarchived', 'Archive and restore preserve custom list membership and history')
}
async function scrolling() {
  if (!page.url().endsWith('/coding/tracker')) await back()
  await visible(page.getByRole('heading', { name: 'All Problems 2' }))
  for (let id = 2; id <= 1000; id++) {
    if (id === 36) continue
    const folder = join(
      practice,
      'leetcode/arrays-and-hashing',
      String(id).padStart(4, '0') + '-fixture'
    )
    mkdirSync(folder)
    writeFileSync(join(folder, 'problem.py'), '')
    writeFileSync(
      join(folder, 'problem-description.md'),
      '# ' + id + '. Fixture ' + id + '\n\nEasy'
    )
  }
  await page.reload()
  await visible(page.getByRole('heading', { name: 'All Problems 1000' }))
  const scroll = page.locator('.tracker-scroll')
  const rows = scroll.locator('.problem-row')
  assert.equal(await rows.count(), 40)
  const height = await scroll.evaluate((el) => el.scrollHeight)
  for (const [fraction, id] of [
    [0.5, 500],
    [1, 1000]
  ]) {
    await scroll.evaluate(
      (el, f) => (el.scrollTop = (el.scrollHeight - el.clientHeight) * f),
      fraction
    )
    await visible(mainButton(new RegExp('^Open Fixture ' + id + '\\.')))
    assert.ok((await rows.count()) <= 80)
    assert.equal(await mainButton(/^Open Two Sum/).count(), 0)
    assert.equal(await scroll.evaluate((el) => el.scrollHeight), height)
  }
  await record('scroll', 'Reach the final row with a bounded number of rendered problems')
  await button('Home').click()
  await visible(mainButton(/^Open Two Sum/))
  assert.equal(await scroll.evaluate((el) => el.scrollTop), 0)
}
console.log('Evidence:', proof)
try {
  seed()
  await launch()
  assert.ok(
    await page.locator('.side-inner .filters').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)
  )
  await record('ready', 'Verify the build and isolated profile, then open Coding')
  if (mode === 'all' || mode === 'navigation') await navigation()
  if (mode === 'all' || mode === 'filters') await filters()
  if (mode === 'all' || mode === 'submissions') await submissions()
  if (mode === 'all' || mode === 'navigation') await scrolling()
  assert.deepEqual(errors, [])
} catch (e) {
  errors.push(e.message)
  if (page && !page.isClosed()) {
    await page.screenshot({ path: join(proof, 'failure.png') }).catch(() => {})
    console.error(
      (
        await page
          .locator('body')
          .ariaSnapshot({ timeout: 2000 })
          .catch(() => '')
      ).slice(0, 2600)
    )
  }
  throw e
} finally {
  try {
    if (app) await app.close()
  } finally {
    rmSync(work, { recursive: true, force: true })
    writeFileSync(
      join(proof, 'checks.json'),
      JSON.stringify({ mode, checks, errors, cleaned: !existsSync(work) }, null, 2)
    )
    assert(checks.every((c) => existsSync(join(proof, c.image))))
  }
}
