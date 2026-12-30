export type BackupKind = 'daily' | 'manual' | 'recovery'
export interface BackupEntry {
  id: string
  created: number
  kind: BackupKind
  bytes: number
}
export interface BackupPreview {
  token: string
  created: number
  version: string
  problems: number
  drafts: number
  submissions: number
  completions: number
  lists: number
  chats: number
}
export type BackupCommand =
  | { type: 'status' | 'manual' | 'export' | 'folder' | 'import' | 'daily' | 'cancel' }
  | { type: 'automatic'; enabled: boolean }
  | { type: 'preview'; id: string }
  | { type: 'restore'; token: string }

export interface BackupResponse {
  entries?: BackupEntry[]
  automatic?: boolean
  preview?: BackupPreview
  message?: string
  error?: string
}

export const storageKey =
  /^coding\.(?:draft\..+|last|lastList|lists\.v1|favoriteModels|composerTabs|sidebar|width|composerWidth|session|problemWidth|completions)$/
