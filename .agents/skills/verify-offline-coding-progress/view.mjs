const names = ['Not Started', 'Learn', 'Review', 'Check', 'Cold']
export const title = 'Offline Coding practice progress'
export const state = ({ stage, count }) => names[stage] + ' (' + count + ')'
export const step = (action) => (action === 'Complete' ? 'Complete' : 'Undo')
export const group = ({ stage }) => (stage === 4 ? 'mastered' : 'active')
export const colors = { mastered: 'teal', active: 'blue' }
