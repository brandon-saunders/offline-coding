import type { Choice, Model } from '../../../shared/providers'

export function defaultReasoning(
  model: Model | undefined,
  choice?: Choice,
  saved?: Choice
): string | undefined {
  if (!model || !choice) return
  const configured =
    saved?.provider === choice.provider && saved.model === choice.model ? saved.effort : undefined
  return [configured, model.defaultEffort].find((level) => level && model.efforts.includes(level))
}

export function effortLabel(level: string): string {
  if (level === 'xhigh') return 'Extra High'
  if (level === 'true') return 'On'
  if (level === 'false') return 'Off'
  return level.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function modelLabel(id: string): string {
  return id
    .replace(/^gpt-/, 'GPT-')
    .replace(
      /-(astra|sol|terra|luna)$/i,
      (suffix) => suffix.toUpperCase().slice(0, 2) + suffix.slice(2)
    )
}
