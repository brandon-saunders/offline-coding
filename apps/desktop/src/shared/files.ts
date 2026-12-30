export interface Attachment {
  id: string
  name: string
  size: number
  kind: 'text' | 'pdf' | 'image'
  preview: string
  pages?: number
}
export interface FileSelection {
  files: Attachment[]
  errors: string[]
}
export const fileLimits = {
  count: 5,
  bytes: 5 * 1024 * 1024,
  total: 12 * 1024 * 1024,
  text: 60000,
  pages: 60,
  pixels: 16000000
}
