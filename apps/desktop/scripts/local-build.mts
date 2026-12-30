import { execFileSync, spawnSync } from 'node:child_process'
import {
  type KeyObject,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign
} from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { join, resolve } from 'node:path'
import { type Release, bundle, payload, readRelease } from '../src/main/updates/manifest.ts'
import { newer, nextVersion } from '../src/main/updates/version.ts'

const desktop = resolve(import.meta.dirname, '..')
const run = (cmd: string, args: string[]): void => {
  execFileSync(cmd, args, { cwd: desktop, stdio: 'inherit' })
}
const field = (app: string, key: string): string =>
  execFileSync('/usr/bin/plutil', ['-extract', key, 'raw', join(app, 'Contents/Info.plist')], {
    encoding: 'utf8'
  }).trim()

function identity(keys: string): { privateKey: KeyObject; publicKey: string } {
  mkdirSync(keys, { recursive: true, mode: 0o700 })
  const path = join(keys, 'signing.pem')
  if (!existsSync(path)) {
    const { privateKey } = generateKeyPairSync('ed25519')
    writeFileSync(path, privateKey.export({ type: 'pkcs8', format: 'pem' }), {
      flag: 'wx',
      mode: 0o600
    })
  }
  const info = lstatSync(path)
  if (!info.isFile() || info.uid !== process.getuid?.() || info.mode & 0o077)
    throw new Error('Check local release key permissions.')
  const privateKey = createPrivateKey(readFileSync(path))
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }).toString()
  return { privateKey, publicKey }
}

interface Options {
  profile: string
  keys: string
  installed: string
  request?: string
  saveVersion?: boolean
}
export function prepareRelease({
  profile,
  keys,
  installed,
  request,
  saveVersion = false
}: Options): Release & { installedVersion?: string; path: string } {
  if (process.platform !== 'darwin') throw new Error('Local app releases require macOS.')
  const folder = join(profile, 'updates')
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  if (!lstatSync(folder).isDirectory()) throw new Error('Invalid release directory.')
  const file = join(desktop, 'package.json')
  const original = readFileSync(file, 'utf8')
  const metadata = JSON.parse(original)
  const { privateKey, publicKey } = identity(keys)
  const latest = readRelease(folder, publicKey)
  const installedVersion = existsSync(installed)
    ? field(installed, 'CFBundleShortVersionString')
    : undefined
  let base = metadata.version
  for (const v of [installedVersion, latest?.version]) if (v && newer(v, base)) base = v
  const version = nextVersion(base, request)
  const path = bundle(folder, version)
  const temp = mkdtempSync(join(folder, '.building-'))
  try {
    run('pnpm', ['build'])
    writeFileSync(join(desktop, 'out/main/release.pub'), publicKey)
    run('/usr/bin/swiftc', ['scripts/install-update.swift', '-o', 'out/main/install-update'])
    run('pnpm', [
      'exec',
      'electron-builder',
      '--mac',
      '--dir',
      '--publish',
      'never',
      '-c.mac.identity=-',
      '-c.mac.entitlements=build/entitlements.local.plist',
      '-c.mac.entitlementsInherit=build/entitlements.local-inherit.plist',
      '-c.extraMetadata.version=' + version,
      '-c.directories.output=' + temp
    ])
    const app = join(temp, process.arch === 'arm64' ? 'mac-arm64' : 'mac', 'Offline Coding.app')
    const helper = join(app, 'Contents/Resources/app.asar.unpacked/out/main/install-update')
    if (
      !existsSync(helper) ||
      field(app, 'CFBundleIdentifier') !== 'com.brandonsaunders.offlinecoding' ||
      field(app, 'CFBundleShortVersionString') !== version
    )
      throw new Error('Unexpected packaged app.')
    run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app])
    const details = spawnSync('/usr/bin/codesign', ['-dvvv', app], { encoding: 'utf8' })
    const digest = details.stderr.match(/^CandidateCDHashFull sha256=([0-9a-f]{64})$/m)?.[1]
    if (!digest || details.status !== 0) throw new Error('Missing bundle digest.')
    const release = { version, digest, arch: process.arch }
    const signature = sign(null, payload(release), privateKey).toString('base64')
    const manifest = join(temp, 'latest.json')
    writeFileSync(manifest, JSON.stringify({ ...release, signature }), { mode: 0o600, flush: true })
    readRelease(temp, publicKey)
    if (saveVersion && readFileSync(file, 'utf8') !== original)
      throw new Error('The desktop package changed during the build. Run the release again.')
    mkdirSync(join(folder, version), { mode: 0o700 })
    renameSync(app, path)
    renameSync(manifest, join(folder, 'latest.json'))
    if (saveVersion) {
      metadata.version = version
      writeFileSync(file, JSON.stringify(metadata, null, 2) + '\n')
    }
    return { ...release, installedVersion, path }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
