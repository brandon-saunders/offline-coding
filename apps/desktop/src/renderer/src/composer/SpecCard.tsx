import { Dropdown } from '../ui/Dropdown'
import { useState } from 'react'
import type { Chat, Command, Page, Reply, Send } from '../../../shared/composer'
import { problemSpec, signature, type Intake, type ProblemSpec } from '../../../shared/problemSpec'

const fields = [
  ['summary', 'Statement'],
  ['input', 'Input'],
  ['output', 'Output'],
  ['constraints', 'Constraints'],
  ['ordering', 'Ordering and ties'],
  ['invalid', 'Invalid inputs']
] as const
// Keep even incomplete JSON and empty fields in memory until this revision changes.
export type SpecEdit = {
  id: string
  revision: number
  selected: number
  values: Record<string, string>
}
type Props = {
  edit?: SpecEdit
  setEdit: (value?: SpecEdit) => void
  chat: Chat
  intake: Intake
  busy: boolean
  page: Page
  call: (cmd: Command) => Promise<Reply>
  files: Send['files']
}
function EditSpec({
  spec,
  values,
  change,
  published,
  save,
  back
}: {
  spec: ProblemSpec
  values: SpecEdit['values']
  change: (name: string, value: string) => void
  published: boolean
  save: (value: ProblemSpec) => void
  back: () => void
}): React.JSX.Element {
  const [error, setError] = useState('')
  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const text = (key: string): string => String(data.get(key) ?? '').trim()
    try {
      const value = problemSpec.safeParse({
        ...spec,
        ...Object.fromEntries(data),
        number: spec.number ? Number(text('number')) : undefined,
        mutates: text('mutates') || undefined,
        additions: text('additions').split('\n').filter(Boolean),
        methods: JSON.parse(text('methods')),
        examples: JSON.parse(text('examples'))
      })
      if (!value.success) {
        const first = value.error.issues[0]
        setError([first.path.join('.'), first.message].filter(Boolean).join(' · '))
        return
      }
      save(value.data)
    } catch {
      setError('Check the JSON for the method signatures and examples.')
    }
  }
  return (
    <form
      className="spec-edit"
      onSubmit={submit}
      onChange={(event) => {
        const field = event.target
        if (
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement ||
          field instanceof HTMLSelectElement
        )
          change(field.name, field.value)
      }}
    >
      {spec.number && (
        <label>
          LeetCode ID
          <input
            type="number"
            name="number"
            readOnly={published}
            required
            defaultValue={values.number ?? spec.number}
          />
        </label>
      )}
      <label>
        Title
        <input
          name="title"
          readOnly={published}
          required
          defaultValue={values.title ?? spec.title}
        />
      </label>
      <label>
        Slug
        <input name="slug" readOnly={published} required defaultValue={values.slug ?? spec.slug} />
      </label>
      <label>
        Difficulty
        <Dropdown
          label="Difficulty"
          name="difficulty"
          disabled={published}
          value={values.difficulty ?? spec.difficulty}
          onChange={(v) => change('difficulty', v)}
          options={['Easy', 'Medium', 'Hard'].map((value) => ({ value, label: value }))}
        />
      </label>
      <label>
        Topic
        <input name="topic" required defaultValue={values.topic ?? spec.topic} />
      </label>
      {spec.company && (
        <>
          <label>
            Company folder
            <input name="company" required defaultValue={values.company ?? spec.company} />
          </label>
          <label>
            Shortcut
            <input name="acronym" required defaultValue={values.acronym ?? spec.acronym} />
          </label>
        </>
      )}
      {fields.map(([name, label]) => (
        <label key={name}>
          {label}
          <textarea rows={3} name={name} required defaultValue={values[name] ?? spec[name]} />
        </label>
      ))}
      <label>
        Proposed additions, one per line
        <textarea
          name="additions"
          rows={3}
          defaultValue={values.additions ?? spec.additions.join('\n')}
        />
      </label>
      <label>
        Class
        <input name="className" required defaultValue={values.className ?? spec.className} />
      </label>
      <label>
        Method signatures · JSON
        <textarea
          rows={8}
          name="methods"
          required
          defaultValue={values.methods ?? JSON.stringify(spec.methods, null, 2)}
        />
      </label>
      <label>
        Modified argument, if any
        <input name="mutates" defaultValue={values.mutates ?? spec.mutates} />
      </label>
      <label>
        Match
        <Dropdown
          label="Match"
          name="comparison"
          value={values.comparison ?? spec.comparison}
          onChange={(v) => change('comparison', v)}
          options={[
            { value: 'exact', label: 'Exact' },
            { value: 'unordered', label: 'Any order' },
            { value: 'valid', label: 'Any valid answer' }
          ]}
        />
      </label>
      <label>
        Worked examples · JSON
        <textarea
          name="examples"
          rows={8}
          required
          defaultValue={values.examples ?? JSON.stringify(spec.examples, null, 2)}
        />
      </label>
      {error && <span role="alert">{error}</span>}
      <button className="btn primary">Save revision</button>
      <button type="button" className="btn" onClick={back}>
        Discard edits
      </button>
    </form>
  )
}
export function SpecCard({
  intake,
  edit,
  setEdit,
  chat,
  page,
  call,
  busy,
  files
}: Props): React.JSX.Element {
  const revision = intake.revisions.length
  const [number, select] = useState(edit?.selected ?? revision)
  const spec = intake.revisions[number - 1]
  const approved = intake.approved === number
  const send = (action: 'generate' | 'approve' | 'refine'): void => {
    void call({
      type: 'send',
      id: chat.id,
      spec: { id: intake.id, revision, action },
      text:
        action === 'generate'
          ? 'Generate and verify revision ' + revision
          : action === 'approve'
            ? 'Review revision ' + revision
            : chat.draft.trim(),
      page,
      files: action === 'refine' ? files : [],
      omit: []
    })
  }
  return (
    <section className="chat-review spec-card" aria-label="Problem specification">
      <strong>
        {spec.number ? spec.number + '. ' : ''}
        {spec.title}
      </strong>
      <p>{[spec.difficulty, spec.topic, spec.company, spec.acronym].filter(Boolean).join(' · ')}</p>
      <Dropdown
        label="Specification revision"
        value={number}
        disabled={!!edit || busy}
        onChange={select}
        options={intake.revisions.map((_, i) => ({
          value: i + 1,
          label: 'Revision ' + (i + 1) + (intake.approved === i + 1 ? ' · approved' : '')
        }))}
      />
      {edit ? (
        <EditSpec
          spec={spec}
          published={!!intake.published}
          values={edit.values}
          change={(name, value) => setEdit({ ...edit, values: { ...edit.values, [name]: value } })}
          back={() => setEdit()}
          save={(value) =>
            void call({ type: 'saveSpec', id: chat.id, spec: intake.id, revision, value })
          }
        />
      ) : (
        <>
          <p>{spec.summary}</p>
          <pre tabIndex={0}>{signature(spec)}</pre>
          <details>
            <summary>Rules and worked examples</summary>
            {fields.slice(1).map(([key, title]) => (
              <p key={key}>
                <strong>{title}</strong>
                <br />
                {spec[key]}
              </p>
            ))}
            <p>
              {spec.comparison === 'exact'
                ? 'Exact match'
                : spec.comparison === 'unordered'
                  ? 'Any order'
                  : 'Any valid answer'}
              {spec.mutates ? ' · Mutates ' + spec.mutates : ''}
            </p>
            {spec.examples.map((e, i) => (
              <div key={i}>
                <strong>Example {i + 1}</strong>
                <pre>
                  {[
                    e.ops && JSON.stringify(e.ops),
                    JSON.stringify(e.args),
                    '→ ' + JSON.stringify(e.expected)
                  ]
                    .filter(Boolean)
                    .join('\n')}
                </pre>
                <p>{e.explanation}</p>
              </div>
            ))}
          </details>
          {spec.additions.length > 0 && (
            <p>
              <strong>Proposed additions</strong>
              <br />
              {spec.additions.join('\n')}
            </p>
          )}
          <div>
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => call({ type: 'cancelSpec', id: chat.id, spec: intake.id })}
            >
              Cancel
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => setEdit({ id: intake.id, revision, selected: number, values: {} })}
            >
              Edit
            </button>
            {number === revision && (
              <>
                <button
                  className="btn"
                  disabled={busy || !chat.draft.trim()}
                  onClick={() => send('refine')}
                >
                  Refine with message
                </button>
                <button
                  className={'btn ' + (approved ? '' : 'primary')}
                  disabled={busy}
                  onClick={() => send('approve')}
                >
                  {approved ? 'Review again' : 'Review specification'}
                </button>
                {approved && (
                  <button className="btn primary" disabled={busy} onClick={() => send('generate')}>
                    Generate and verify
                  </button>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}
