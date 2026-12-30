import { parser as pythonParser } from '@lezer/python'
import type { Result } from './coding'

const annotations = 'from __future__ import annotations'
const helperCache = new Map<string, Set<string>>()

function helperClasses(provided: string): Set<string> {
  const cached = helperCache.get(provided)
  if (cached) return cached
  const helpers = new Set(
    pythonParser
      .parse(provided)
      .topNode.getChildren('ClassDefinition')
      .map((node) => provided.slice(node.from, node.to).trimEnd())
  )
  if (helperCache.size >= 64) helperCache.clear()
  helperCache.set(provided, helpers)
  return helpers
}

// In the blank stubs, the last class is the one the user implements.
export function providedCode(starter: string): string {
  const module = pythonParser.parse(starter).topNode
  const classes = module.getChildren('ClassDefinition').slice(0, -1)
  const imports = module
    .getChildren('ImportStatement')
    .filter((node) => starter.slice(node.from, node.to).trim() === annotations)
  return [...imports, ...classes]
    .map((node) => starter.slice(node.from, node.to).trimEnd() + '\n')
    .join('')
}

function commented(definition: string): string {
  const text = definition.replace(/^(class .+\n) {4}"""(.+)"""\n\n/, '$2\n$1')
  return text
    .split('\n')
    .map((line) => (line ? '# ' + line : '#'))
    .join('\n')
}

// Old drafts and submissions can still contain the original boilerplate.
// Leave user-defined classes and edits to the supplied definitions intact.
export function editorCode(code: string, provided: string): string {
  if (!provided && !code.includes(annotations)) return code
  const helpers = provided ? helperClasses(provided) : null
  const module = pythonParser.parse(code).topNode
  for (let node = module.lastChild; node; node = node.prevSibling) {
    const text = code.slice(node.from, node.to).trimEnd()
    if (node.name === 'ImportStatement' && text === annotations) {
      code = code.slice(0, node.from) + code.slice(node.to).replace(/^(?:[ \t]*\r?\n)+/, '')
    } else if (node.name === 'ClassDefinition' && helpers?.has(text)) {
      const rest = code.slice(node.from + text.length).replace(/^\n{3,}/, '\n\n')
      code = code.slice(0, node.from) + commented(text) + rest
    }
  }
  return code
}

export function newlineCount(text: string): number {
  let count = 0
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) count++
  return count
}

export function editorResult(result: Result, hiddenLines: number): Result {
  if (!hiddenLines) return result
  return {
    ...result,
    line: result.line && result.line > hiddenLines ? result.line - hiddenLines : undefined,
    trace: result.trace?.replace(/^ {2}Line (\d+) in /gm, (_, n) =>
      Number(n) > hiddenLines ? `  Line ${Number(n) - hiddenLines} in ` : '  Provided code in '
    )
  }
}
