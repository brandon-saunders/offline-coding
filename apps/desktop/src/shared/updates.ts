export interface UpdateStatus {
  version: string
  channel: 'development' | 'local' | 'manual'
  automatic: boolean
  available?: string
  checked?: number
  error?: string
}

export type UpdateCommand =
  | { type: 'status' | 'check' }
  | { type: 'automatic'; enabled: boolean }
  | { type: 'install'; version: string }
