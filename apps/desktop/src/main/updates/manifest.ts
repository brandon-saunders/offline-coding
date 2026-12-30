import { verify } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { versionParts } from './version.ts'

export interface Release {
  version: string
  digest: string
  arch: string
}

export function payload({ version, digest, arch }: Release): Buffer {
  return Buffer.from(JSON.stringify(['offline-coding-mac-v1', version, digest, arch]))
}

export function readRelease(folder: string, publicKey: string): Release | undefined {
  const path = join(folder, 'latest.json')
  const info = lstatSync(path, { throwIfNoEntry: false })
  if (!info) return
  if (!info.isFile() || info.size > 2048) throw new Error('Invalid release file.')
  const { version, digest, arch, signature } = JSON.parse(readFileSync(path, 'utf8'))
  const release = { version, digest, arch }
  versionParts(version)
  if (
    arch !== process.arch ||
    typeof digest !== 'string' ||
    !/^[a-f0-9]{64}$/.test(digest) ||
    typeof signature !== 'string' ||
    !verify(null, payload(release), publicKey, Buffer.from(signature, 'base64'))
  )
    throw new Error('Cannot verify this release.')
  return release
}

export function bundle(folder: string, version: string): string {
  versionParts(version)
  return join(folder, version, 'Offline Coding.app')
}
