import type { AppState, Change, Mode, Result } from '../../../../shared/coding'
import type { UiState } from './filters'
import type { Problem } from './model'

export interface DashboardProps {
  state: AppState
  problems: Problem[]
  today: number
  filters: UiState
  act: (change: Change) => Promise<void>
}

export interface Evaluation {
  mode: Mode
  code: string
  result?: Result
  eventId?: string
}
