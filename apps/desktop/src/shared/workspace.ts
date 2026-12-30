import { z } from 'zod'
import type { AppState, Result } from './coding'

export const evaluationSchema = z.strictObject({
  status: z.string().max(256),
  passed: z.number(),
  total: z.number(),
  stale: z.boolean(),
  // Older native runs and saved submissions can still contain JSON null.
  line: z
    .number()
    .nullable()
    .transform((line) => line ?? undefined)
    .optional(),
  failure: z.string().max(100000).optional(),
  trace: z.string().max(100000).optional(),
  stdout: z.string().max(100000).optional(),
  first: z
    .object({
      input: z.string(),
      expected: z.string(),
      output: z.string(),
      note: z
        .string()
        .nullable()
        .transform((note) => note ?? undefined)
        .optional()
    })
    .optional()
})
export const editorSchema = z.strictObject({
  key: z.string().max(320),
  code: z.string().max(500000),
  revision: z.uuid(),
  preview: z.string().optional(),
  comparisonDraft: z.string().max(500000).optional(),
  selection: z.strictObject({ from: z.int().nonnegative(), to: z.int().nonnegative() }).optional(),
  result: evaluationSchema.optional()
})
export type EditorSnapshot = z.infer<typeof editorSchema>
export const filtersSchema = z.object({
  q: z.string().max(1024),
  diff: z.enum(['All', 'Easy', 'Medium', 'Hard']),
  stage: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).nullable(),
  topic: z.string().max(256),
  sort: z.enum(['last', 'times', 'diff', 'id'])
})
export const viewSchema = z.strictObject({
  page: z.enum(['Tracker', 'Problem']),
  location: z.string().max(100),
  busy: z.boolean(),
  editor: editorSchema.optional(),
  filters: filtersSchema.optional()
})
export type View = z.infer<typeof viewSchema>
export type ViewCommand =
  | { type: 'read' }
  | { type: 'open'; location: string; key: string }
  | { type: 'save'; location: string }
  | {
      type: 'replace'
      location: string
      key: string
      revision: string
      before: string
      after: string
    }
  | { type: 'refresh'; tracker?: boolean }
  | { type: 'filters'; location: string; value: z.infer<typeof filtersSchema> }
  | { type: 'result'; key: string; code: string; result: Result }
export interface ViewRequest {
  id: string
  command: ViewCommand
}
export interface Workspace {
  send: (command: ViewCommand, signal?: AbortSignal) => Promise<View>
  load: () => Promise<AppState>
  statement: (key: string) => Promise<string | null>
}
