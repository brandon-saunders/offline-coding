import type {
  Action,
  AppState as LibraryState,
  ProblemMeta,
  ProblemDocs,
  Result
} from '../../../../modules/leetcode/dashboard/shared/types'

export type {
  Difficulty,
  Stage,
  Collection,
  ProblemMeta,
  Completion,
  Result,
  Attempt
} from '../../../../modules/leetcode/dashboard/shared/types'
export type AppState = LibraryState & {
  companies?: Record<string, string>
  leetTopics?: string[]
  unavailablePackages?: number
  archiveRevision?: string
  archived?: (ProblemMeta & { missing?: boolean })[]
}
export type Change = Exclude<Action, { type: 'complete' }>
export type Mode = 'run' | 'submit'

export interface Source extends ProblemDocs {
  provided: string
  starter: string
  initial: string
}

export interface Suggestion {
  id: string
  label: string
  kind?: number
  detail?: string
}

export interface CodingBridge {
  load(): Promise<AppState>
  archive(key: string, archive: boolean, revision: string): Promise<AppState>
  source(key: string): Promise<Source>
  change(action: Change): Promise<AppState>
  judge(
    key: string,
    code: string,
    mode: Mode
  ): Promise<{ result: Result; state?: AppState; eventId?: string }>
  stop(): Promise<void>
  documentation(id: string): Promise<string>
  suggest(code: string, line: number, character: number): Promise<Suggestion[]>
}
