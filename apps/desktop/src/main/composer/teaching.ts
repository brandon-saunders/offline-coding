import type { Preferences } from '../../shared/composer.ts'
import type { Session } from './coordinator.ts'
import type { Step } from './route.ts'
import { current } from './permissions.ts'

export function preferHints(text: string): boolean {
  const prose = text.replace(
    /\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)|\x60[^\x60]*\x60|"[^"]*"|“[^”]*”|‘[^’]*’|(?<!\w)'[^'\n]*'(?!\w)/g,
    ' '
  )
  if (
    /\b(?:without|with no) (?:spoilers?|spoiling (?:it|the (?:answer|solution))|(?:showing|giving(?: away)?|revealing|telling)(?: me)? (?:the |any )?(?:full |complete )?(?:answer|solution|code))\b/i.test(
      prose
    )
  )
    return true
  if (/\bwithout (?:any )?code(?=\s*(?:[.,!?;\n]|$))/i.test(prose)) return true
  return prose.split(/[,.!?\n;:]|\b(?:but|and|also)\s+/i).some((clause) => {
    const request = clause.trim().replace(/^(?:(?:please|just)\s+)+/i, '')
    return /^(?:no (?:spoilers?|code|solutions?)|(?:give me |i(?:['’]d like| want| prefer) )?(?:hints? only|only hints?)|i only want hints?|do(?:n['’]t| not) (?:just )?(?:(?:show|give(?: away)?|tell|reveal)(?: me)? (?:the |any |a )?(?:full |complete )?(?:answer|solution|code)|solve (?:it|this)(?: for me)?))(?: yet| please)*(?=$|\s+(?:for|on|about|until)\b)/i.test(
      request
    )
  })
}

export function hintRequest(preferences: Preferences, text: string): boolean {
  return (
    preferences.style === 'Hints only' ||
    (/\b(?:hint|nudge|clue)\b/i.test(text) && !/\b(?:full|complete) solution\b/i.test(text))
  )
}
export async function teachingMode(s: Session, steps: Step[]): Promise<void> {
  if (preferHints(s.turn.prompt)) {
    s.chat.preferences.style = 'Hints only'
    s.preferences.style = 'Hints only'
    s.checkpoint()
  }
  if (s.preferences.style !== 'Hints only') return
  if (
    !preferHints(s.turn.prompt) &&
    (steps.some((step) => ['edit', 'preview', 'apply'].includes(step.task)) ||
      /\b(?:give|show|write|explain|reveal|tell)\b.*\b(?:solution|answer|full code|implementation)\b/i.test(
        s.turn.prompt
      ))
  ) {
    await s.review({
      title: 'Leave Hints only?',
      detail: 'This request may reveal the solution. Edits still follow your approval settings.',
      accept: 'Switch to Auto'
    })
    current(s)
    s.chat.preferences.style = 'Auto'
    s.preferences.style = 'Auto'
    s.checkpoint()
  }
}

export function teachingInstructions(s: Session, step: Step): string {
  const hints = hintRequest(s.preferences, step.text)
  return [
    'Teach with the smallest useful next step. Respect the user’s preferred level and focus. Do not reveal a full solution unless explicitly requested.',
    'For a walkthrough, trace a concrete example. For an interview or quiz, ask one question and wait. Escalate hints gradually across turns. For a review, find a minimal counterexample, and account for slicing, copying and recursion when discussing complexity.',
    'Only use the supplied visible code and line numbers, starting at 1. The platform supplies helper classes mentioned in comments. The editable draft and a read-only submission are different versions. Never infer removed code or compare with an unseen attempt.',
    'Label a reasoned trace as a trace. Never claim that you ran tests. A stale result is from different code. Describe it as stale. Actions and results are shown in app receipts.',
    hints
      ? 'Return ONE short guiding question ending in ?. No code, pseudocode, complete answer, solution steps, final values or implementation. Use what the learner has already tried.'
      : 'Use readable Markdown. Link visible editor lines like [line 3](#L3). Keep reasoning private. Give concise reasoning suitable for a learner.'
  ].join('\n')
}

// Do not stream an unchecked solution into a restricted turn.
export function safeHint(text: string, topic?: string): string {
  const trimmed = text.trim()
  if (
    trimmed.length <= 280 &&
    /^[^?!\n]+\?$/.test(trimmed) &&
    !/\.\s+[A-Z]|^(?:is|are|could|would|can) (?:the |your )?(?:final )?(?:answers?|results?|outputs?|solutions?)\b|\b(?:answer|result|output|solution) (?:be|equals?)\s*[-+[\d"']/i.test(
      trimmed
    ) &&
    !/[{}`;=]|\b(?:def|return|class|for .+ in|while |solution is|answer is|first .+ then|you (?:should|need to))\b/i.test(
      trimmed
    )
  )
    return trimmed
  return topic?.toLowerCase().includes('two sum')
    ? 'When you trace the first value, which indices are already available for a pair?'
    : 'What must be true before you process the next item in a small example?'
}
