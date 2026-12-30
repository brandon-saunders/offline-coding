import { useLocation } from 'react-router-dom'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { RangeSet, Compartment, EditorState, Prec } from '@codemirror/state'
import {
  GutterMarker,
  gutterLineClass,
  Decoration,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers
} from '@codemirror/view'
import { python } from '@codemirror/lang-python'
import {
  bracketMatching,
  HighlightStyle,
  indentUnit,
  syntaxHighlighting
} from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { defaultKeymap, history, historyKeymap, indentMore, indentLess } from '@codemirror/commands'
import { searchKeymap } from '@codemirror/search'
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  type CompletionSource
} from '@codemirror/autocomplete'
import { newlineCount } from '../../../../shared/practice'

class ErrorMarker extends GutterMarker {
  elementClass = 'error-line'
}
const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.self, tags.bool, tags.null], color: 'var(--code-keyword)' },
  { tag: [tags.typeName, tags.standard(tags.variableName)], color: 'var(--diff-medium)' },
  { tag: [tags.definition(tags.variableName), tags.className], color: 'var(--ink)' },
  { tag: tags.comment, color: 'var(--ink-subtle)', fontStyle: 'italic' },
  { tag: tags.string, color: 'var(--code-string)' },
  { tag: tags.number, color: 'var(--due)' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--code-operator)' }
])
const kinds: Record<number, string> = {
  2: 'method',
  3: 'function',
  5: 'property',
  6: 'variable',
  7: 'class',
  9: 'namespace',
  10: 'property',
  14: 'keyword',
  21: 'constant'
}
const complete = new Compartment()
const mark = new Compartment()

function suggestions(
  enabled: boolean,
  provided: string,
  failed: (value: boolean) => void
): ReturnType<typeof autocompletion> {
  if (!enabled) return []
  const providedLines = newlineCount(provided)
  const source: CompletionSource = async (ctx) => {
    const word = ctx.matchBefore(/[\w]*/)
    if (!word) return null
    const line = ctx.state.doc.lineAt(ctx.pos)
    const before = line.text.slice(0, ctx.pos - line.from)
    if (!ctx.explicit && !word.text && !before.endsWith('.') && !/\b(import|from) $/.test(before))
      return null
    try {
      const items = await window.hub!.coding.suggest(
        provided + ctx.state.doc.toString(),
        line.number - 1 + providedLines,
        ctx.pos - line.from
      )
      if (ctx.aborted || !ctx.view?.hasFocus) return null
      failed(false)
      return {
        from: word.from,
        options: items.map((item) => ({
          label: item.label,
          type: kinds[item.kind ?? 0] ?? 'text',
          detail: item.detail ?? kinds[item.kind ?? 0],
          info: async () => {
            const text = await window.hub!.coding.documentation(item.id).catch(() => '')
            if (!text) return null
            const dom = document.createElement('div')
            dom.textContent = text
            return dom
          },
          boost: item.label.startsWith('_') ? -20 : 0
        })),
        validFor: /^\w*$/
      }
    } catch {
      failed(true)
      return null
    }
  }
  return autocompletion({ override: [source], defaultKeymap: false, activateOnTypingDelay: 100 })
}

interface EditorProps {
  code: string
  provided: string
  enabled: boolean
  readOnly: boolean
  errorLine?: number
  change: (s: string) => void
  selection: (range?: { from: number; to: number }) => void
}

export function Editor({
  code,
  provided,
  enabled,
  readOnly,
  errorLine,
  selection,
  change
}: EditorProps): React.JSX.Element {
  const location = useLocation()
  const parent = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView>(null)
  const [failed, setFailed] = useState(false)
  const initialCode = useRef(code)
  const changeRef = useRef(change)
  const lastDoc = useRef(code)
  useEffect(() => {
    changeRef.current = change
  }, [change])
  useEffect(() => {
    const view = new EditorView({
      parent: parent.current!,
      doc: initialCode.current,
      extensions: [
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({ 'aria-label': 'Python editor', spellcheck: 'false' }),
        python(),
        lineNumbers(),
        bracketMatching(),
        closeBrackets(),
        history(),
        highlightActiveLine(),
        indentUnit.of('    '),
        EditorState.tabSize.of(4),
        syntaxHighlighting(highlight),
        EditorView.theme({}, { dark: true }),
        complete.of([]),
        mark.of([]),
        Prec.highest(
          keymap.of([
            ...completionKeymap,
            { key: 'Tab', run: acceptCompletion },
            {
              key: 'Tab',
              run: (v) => {
                if (v.state.readOnly) return false
                if (!v.state.selection.main.empty) return indentMore(v)
                v.dispatch(v.state.replaceSelection('    '))
                return true
              },
              shift: indentLess
            },
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap
          ])
        ),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet || update.docChanged) {
            const range = update.state.selection.main
            selection(range.empty ? undefined : { from: range.from, to: range.to })
          }
          if (update.docChanged && !readOnly) {
            const next = update.state.doc.toString()
            if (next === lastDoc.current) return
            lastDoc.current = next
            changeRef.current(next)
          }
        })
      ]
    })
    selection(undefined)
    editor.current = view
    return () => {
      view.destroy()
      editor.current = null
    }
  }, [readOnly, selection])
  useEffect(() => {
    const view = editor.current!
    view.dispatch({
      effects: complete.reconfigure(suggestions(enabled && !readOnly, provided, setFailed))
    })
  }, [enabled, provided, readOnly])
  useLayoutEffect(() => {
    const view = editor.current
    if (!view || readOnly || code === lastDoc.current) return
    const doc = view.state.doc
    if (doc.toString() !== code) {
      lastDoc.current = code
      const before = doc.toString()
      let from = 0,
        suffix = 0
      while (from < Math.min(before.length, code.length) && before[from] === code[from]) from++
      while (
        suffix < Math.min(before.length, code.length) - from &&
        before.at(-1 - suffix) === code.at(-1 - suffix)
      )
        suffix++
      view.dispatch({
        changes: {
          from,
          to: before.length - suffix,
          insert: code.slice(from, code.length - suffix)
        }
      })
    }
  }, [code, readOnly])
  useEffect(() => {
    const view = editor.current!
    const line =
      errorLine && errorLine <= view.state.doc.lines ? view.state.doc.line(errorLine) : null
    view.dispatch({
      effects: mark.reconfigure(
        line
          ? [
              EditorView.decorations.of(
                Decoration.set([Decoration.line({ class: 'error-line' }).range(line.from)])
              ),
              gutterLineClass.of(RangeSet.of([new ErrorMarker().range(line.from)]))
            ]
          : []
      )
    })
    if (line) view.dispatch({ effects: EditorView.scrollIntoView(line.from, { y: 'nearest' }) })
  }, [errorLine, readOnly])
  useEffect(() => {
    const number = location.state?.line
    const view = editor.current
    if (!view || !Number.isInteger(number) || number < 1 || number > view.state.doc.lines) return
    const line = view.state.doc.line(number)
    view.dispatch({ selection: { anchor: line.from, head: line.to }, scrollIntoView: true })
    view.focus()
  }, [location])
  return (
    <div className="editor-host" ref={parent}>
      {failed && enabled && (
        <div className="language-error" role="alert">
          Python completions unavailable. Retrying on the next edit.
        </div>
      )}
    </div>
  )
}
