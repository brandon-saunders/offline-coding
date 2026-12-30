import type { UpdateCommand, UpdateStatus } from './updates'
import { z } from 'zod'

export const accents = {
  indigo: 'Indigo',
  blue: 'Blue',
  teal: 'Teal',
  green: 'Green',
  orange: 'Orange',
  rose: 'Rose',
  purple: 'Purple'
} as const

export const interfaceScale = { min: 80, max: 200, step: 5 } as const

export function stepScale(current: number, direction: 1 | -1): number {
  const { min, max, step } = interfaceScale
  return Math.max(min, Math.min(max, current + direction * step))
}

export const appearanceSchema = z.strictObject({
  theme: z.enum(['light', 'dark', 'system']),
  accent: z.enum(Object.keys(accents) as (keyof typeof accents)[]),
  scale: z.int().min(interfaceScale.min).max(interfaceScale.max)
})

export type Appearance = z.infer<typeof appearanceSchema>
export const defaultAppearance: Appearance = { theme: 'dark', accent: 'indigo', scale: 100 }

export interface SettingsBridge {
  update(command: UpdateCommand): Promise<UpdateStatus>
  onUpdate(listener: (status: UpdateStatus) => void): () => void
  initialize(): Promise<void>
  backup(command: import('./backup').BackupCommand): Promise<import('./backup').BackupResponse>
  appearance(value?: Appearance): Promise<Appearance>
  onScale(listener: (scale: number) => void): () => void
  onRequest(listener: (open: boolean) => void): () => void
  visible(open: boolean): void
}
