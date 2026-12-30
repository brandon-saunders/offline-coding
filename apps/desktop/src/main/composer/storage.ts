import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { z } from 'zod'

export function writePrivate(path: string, value: unknown): void {
  const temp = path + '.tmp'
  try {
    writeFileSync(temp, JSON.stringify(value), { mode: 0o600, flush: true })
    renameSync(temp, path)
  } finally {
    rmSync(temp, { force: true })
  }
}
export function privateDir(base: string, name: string): string {
  const dir = join(base, name)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  return dir
}

export function readValidated<T>(path: string, schema: z.ZodType<T>): T {
  return schema.parse(JSON.parse(readFileSync(path, 'utf8')))
}

export class Notice extends Error {}
export function message(error: unknown): string {
  return error instanceof Notice
    ? error.message
    : 'The operation could not finish. Check your settings and try again.'
}
