import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundle, payload, readRelease } from '../src/main/updates/manifest.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newer, nextVersion } from '../src/main/updates/version.ts'

test('local releases use stable numeric versions and never downgrade', () => {
  assert.equal(nextVersion('0.2.9'), '0.2.10')
  assert.equal(nextVersion('0.2.9', 'minor'), '0.3.0')
  assert.equal(nextVersion('0.2.9', 'major'), '1.0.0')
  assert.equal(nextVersion('0.2.9', '1.2.3'), '1.2.3')
  assert.equal(newer('0.10.0', '0.9.99'), true)
  assert.equal(newer('1.2.0', '1.2.0'), false)
  for (const invalid of ['1.2.0', '0.9.0', '1.x', '2.0.0-beta', '2.0.01', '../2.0.0', '2.0.0\n'])
    assert.throws(() => nextVersion('1.2.0', invalid))
})

test('only a signed release for this machine architecture is accepted', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'release-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const pinned = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const path = join(folder, 'latest.json')
  const release = { version: '1.0.0', digest: 'a'.repeat(64), arch: process.arch }
  const signature = sign(null, payload(release), privateKey).toString('base64')
  assert.equal(readRelease(folder, pinned), undefined)
  writeFileSync(path, JSON.stringify({ ...release, signature }))
  assert.deepEqual(readRelease(folder, pinned), release)
  for (const change of [
    { version: '2.0.0' },
    { digest: 'b'.repeat(64) },
    { signature: '' },
    { version: '../../other' }
  ]) {
    writeFileSync(path, JSON.stringify({ ...release, signature, ...change }))
    assert.throws(() => readRelease(folder, pinned))
  }
  const other = { ...release, arch: 'other' }
  writeFileSync(
    path,
    JSON.stringify({
      ...other,
      signature: sign(null, payload(other), privateKey).toString('base64')
    })
  )
  assert.throws(() => readRelease(folder, pinned))
  assert.throws(() => bundle(folder, '../outside'))
})
