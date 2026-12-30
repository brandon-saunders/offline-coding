export const STAGES = [
  { name: 'Not Started', color: 'var(--stage-new)', frac: 0 },
  { name: 'Learn', color: 'var(--stage-learning)', frac: 0.25 },
  { name: 'Review', color: 'var(--stage-review)', frac: 0.5 },
  { name: 'Check', color: 'var(--stage-check)', frac: 0.75 },
  { name: 'Cold', color: 'var(--stage-cold)', frac: 1 }
] as const
