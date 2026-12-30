import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { DEFAULT_UI, type TrackerUi } from '../../../../shared/tracker'
export * from '../../../../shared/tracker'

export type UiState = [TrackerUi, Dispatch<SetStateAction<TrackerUi>>]
export function useTrackerUi(): UiState {
  // Start unfiltered so a saved search cannot hide the resumed problem.
  const [ui, setUi] = useState(DEFAULT_UI)
  return useMemo<UiState>(() => [ui, setUi], [ui])
}
