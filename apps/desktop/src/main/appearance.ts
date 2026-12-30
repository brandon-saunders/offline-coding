import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { appearanceSchema, defaultAppearance, type Appearance } from '../shared/appearance.ts'

const file = (data: string): string => join(data, 'appearance.json')

export function loadAppearance(data: string): Appearance {
  try {
    return appearanceSchema.parse(JSON.parse(readFileSync(file(data), 'utf8')))
  } catch {
    return defaultAppearance
  }
}

export function saveAppearance(data: string, input: unknown): Appearance {
  const value = appearanceSchema.parse(input)
  const path = file(data)
  writeFileSync(path + '.tmp', JSON.stringify(value), { mode: 0o600 })
  renameSync(path + '.tmp', path)
  return value
}
