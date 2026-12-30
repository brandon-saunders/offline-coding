import { useEffect, useMemo, useRef, useState } from 'react'
import { Archive, Layers, ListChecks, ListPlus, Pin, Plus, X } from 'lucide-react'
import { StageIcon } from '../../ui/StageIcon'
import { SearchField } from '../../ui/SearchField'
import { ProblemWindow } from './ProblemWindow'
import { DEFAULT_UI, filterAndSort } from './filters'
import { DIFFICULTIES, type Problem } from './model'
import type { ListDialog, Lists, ProblemList } from './lists'

export function ListIcon({ list }: { list: ProblemList }): React.JSX.Element {
  if (list.stage !== undefined) return <StageIcon stage={list.stage} />
  const Glyph = list.custom ? ListChecks : list.id === 'archived' ? Archive : Layers
  return <Glyph size={16} color={list.color} />
}

export function PinButton({ list, lists }: { list: ProblemList; lists: Lists }): React.JSX.Element {
  const pinned = lists.library.pins.includes(list.id)
  const label = (pinned ? 'Unpin ' : 'Pin ') + list.name
  return (
    <button
      className="btn ghost icon list-pin"
      title={label}
      aria-label={label}
      aria-pressed={pinned}
      onClick={() => lists.pin(list.id)}
    >
      <Pin size={14} />
    </button>
  )
}

export function AddToList({
  problem,
  open
}: {
  problem: Problem
  open: () => void
}): React.JSX.Element {
  return (
    <button
      className="btn ghost icon"
      title="Add to list"
      aria-label={'Add ' + problem.title + ' to list'}
      onClick={open}
    >
      <ListPlus size={17} />
    </button>
  )
}

export function ListEditor({
  dialog,
  lists,
  problems
}: {
  dialog: ListDialog
  lists: Lists
  problems: Problem[]
}): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null)
  const { library, save, setDialog } = lists
  const editing = 'list' in dialog ? dialog.list : undefined
  const problem = 'problem' in dialog ? dialog.problem : undefined
  const membership = dialog.kind === 'membership'
  const deleting = dialog.kind === 'delete'
  const [name, setName] = useState(editing?.name ?? '')
  const [query, setQuery] = useState('')
  const [keys, setKeys] = useState(() => new Set(editing?.keys ?? (problem ? [problem.key] : [])))
  const [ids, setIds] = useState(
    () =>
      new Set(library.lists.filter((l) => problem && l.keys.includes(problem.key)).map((l) => l.id))
  )
  const [creating, setCreating] = useState(false)
  const chooseLists = membership && !creating
  const title = chooseLists
    ? 'Add to list'
    : deleting
      ? 'Delete list?'
      : editing
        ? 'Edit list'
        : 'New list'
  const duplicate = lists.lists.some(
    (l) => l.id !== editing?.id && l.name.toLowerCase() === name.trim().toLowerCase()
  )
  const rows = useMemo(
    () => filterAndSort(problems, { ...DEFAULT_UI, q: query }),
    [problems, query]
  )
  const cancel = (): void => {
    if (creating) {
      setCreating(false)
      setKeys(new Set(problem ? [problem.key] : []))
      setName('')
      setQuery('')
    } else setDialog(undefined)
  }
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  function submit(): void {
    if (deleting && editing) {
      save({
        pins: library.pins.filter((id) => id !== editing.id),
        lists: library.lists.filter((l) => l.id !== editing.id)
      })
      return
    }
    const updated = library.lists.map((l) => {
      if (!membership || !problem) return l
      const members = new Set(l.keys)
      if (ids.has(l.id)) members.add(problem.key)
      else members.delete(problem.key)
      return { ...l, keys: [...members] }
    })
    if (chooseLists) {
      save({ ...library, lists: updated })
      return
    }
    if (duplicate || !name.trim()) return
    const list = { id: editing?.id ?? crypto.randomUUID(), name: name.trim(), keys: [...keys] }
    const next = editing ? updated.map((l) => (l.id === list.id ? list : l)) : [...updated, list]
    save({ ...library, lists: next }, !editing && !membership ? list.id : undefined)
  }
  function toggle(key: string): void {
    const set = chooseLists ? setIds : setKeys
    set((old) => {
      const next = new Set(old)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }
  return (
    <dialog
      className="list-editor"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
      onClick={(e) => {
        if (e.target === ref.current) cancel()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <header>
          <h2>{title}</h2>
          <button type="button" className="btn ghost icon" aria-label="Close" onClick={cancel}>
            <X size={16} />
          </button>
        </header>
        {deleting ? (
          <p>Delete “{editing?.name}”? Your problems and progress will be kept.</p>
        ) : chooseLists && problem ? (
          <p>
            {problem.id}. {problem.title}
          </p>
        ) : (
          <>
            <input
              className="field"
              autoFocus
              aria-label="List name"
              placeholder="List name"
              value={name}
              maxLength={64}
              onChange={(e) => setName(e.target.value)}
            />
            {duplicate && <p role="alert">A list with this name already exists.</p>}
            <SearchField label="Search problems by title or #" value={query} onChange={setQuery} />
          </>
        )}
        {!deleting && (
          <div className="list-options" key={query}>
            {chooseLists ? (
              <>
                {lists.lists.map(
                  (list) =>
                    list.custom && (
                      <label key={list.id}>
                        <input
                          type="checkbox"
                          checked={ids.has(list.id)}
                          onChange={() => toggle(list.id)}
                        />
                        <ListIcon list={list} />
                        <span className="ellipsis">{list.name}</span>
                      </label>
                    )
                )}
                {!library.lists.length && <p>Create a list to save this problem.</p>}
              </>
            ) : (
              <>
                <ProblemWindow rows={rows} rowHeight={36}>
                  {(p) => (
                    <label key={p.key} title={p.title}>
                      <input
                        type="checkbox"
                        checked={keys.has(p.key)}
                        onChange={() => toggle(p.key)}
                      />
                      <span className="mono muted">{p.id}</span>
                      <span className="ellipsis">{p.title}</span>
                      <span
                        className="dot"
                        title={p.difficulty}
                        style={{ background: DIFFICULTIES[p.difficulty].color }}
                      />
                    </label>
                  )}
                </ProblemWindow>
                {!rows.length && <p>No matching problems</p>}
              </>
            )}
          </div>
        )}
        <footer>
          {chooseLists ? (
            <button type="button" className="btn ghost" onClick={() => setCreating(true)}>
              <Plus size={14} />
              New list
            </button>
          ) : (
            !deleting && (
              <span className="muted">
                {problems.filter((p) => keys.has(p.key)).length} selected
              </span>
            )
          )}
          <button type="button" className="btn ghost" onClick={cancel}>
            Cancel
          </button>
          <button
            className={'btn ' + (deleting ? 'delete-list' : 'primary')}
            disabled={!chooseLists && !deleting && (!name.trim() || duplicate)}
          >
            {deleting ? 'Delete' : chooseLists || editing ? 'Save' : 'Create list'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
