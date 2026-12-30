import { useLayoutEffect, useRef, useState } from 'react'
import { Bot, CodeXml, GraduationCap, Layers, Plus, Workflow } from 'lucide-react'
import { Dropdown, Menu, MenuOption } from '../ui/Dropdown'
import { useAgents } from './useAgents'
import {
  actionNames,
  contextNames,
  contexts,
  operations,
  permissionLabel,
  preset,
  type AgentSettings,
  type Profile
} from '../../../shared/agents'
import { plan } from '../../../shared/intent'
import type { ProblemMeta } from '../../../shared/coding'
import { selectedModel } from '../../../shared/providers'
import { defaultReasoning, effortLabel } from './modelLabels'
import { ModelPicker, ReasoningLabel } from './ModelPicker'
import { useConnections } from './useConnections'

const agentIcons = new Map([
  ['orchestrator', Workflow],
  ['coach', GraduationCap],
  ['reviewer', CodeXml],
  ['manager', Layers]
])

interface Props {
  draft?: AgentSettings
  setDraft: (value: AgentSettings | undefined) => void
  id: string
  select: (id: string) => void
  entries: ProblemMeta[]
}

export default function Agents({ draft, setDraft, id, select, entries }: Props): React.JSX.Element {
  const connections = useConnections()
  const saved = useAgents()
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const selected = useRef<HTMLButtonElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const creating = useRef(false)
  const data = draft ?? saved
  const profile = data?.profiles.find((p) => p.id === id) ?? data?.profiles[0]
  useLayoutEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (creating.current) {
      creating.current = false
      name.current?.select()
    }
  }, [profile?.id])

  if (!data || !profile) return <p>Opening agents…</p>
  const choice = profile.choice
  const model = selectedModel(connections, choice)
  const savedChoice = saved?.profiles.find((p) => p.id === profile.id)?.choice
  const defaultLevel = defaultReasoning(model, choice, savedChoice)
  const selectedLevel = choice?.effort ?? defaultLevel
  const reasoning = !choice
    ? 'Choose a model'
    : !model || (selectedLevel && !model.efforts.includes(selectedLevel))
      ? 'Unavailable'
      : selectedLevel
        ? effortLabel(selectedLevel)
        : model.efforts.length
          ? 'Choose effort'
          : 'Fixed by model'
  const lead = profile === data.profiles[0]
  const proposed =
    lead && preview
      ? plan(data, preview, entries).map((step) =>
          step.task === 'navigate'
            ? 'Open problem'
            : step.task === 'unsupported'
              ? 'Unavailable'
              : step.agent.name
        )
      : []
  const custom = data.profiles.indexOf(profile) >= 4
  function update(change: Partial<Profile>): void {
    if (!data) return
    setDraft({
      ...data,
      profiles: data.profiles.map((p) => (p === profile ? { ...p, ...change } : p))
    })
    setError('')
  }
  const atLimit = data.profiles.length >= 24
  const create = (copy?: Profile): void => {
    const id = crypto.randomUUID()
    const next = copy
      ? { ...copy, id, name: copy.name + ' copy', actions: preset(id).actions }
      : preset(id)
    const base = next.name.slice(0, 48)
    next.name = base
    for (
      let i = 2;
      data.profiles.some((p) => p.name.toLowerCase() === next.name.toLowerCase());
      i++
    ) {
      const suffix = ' ' + i
      next.name = base.slice(0, 48 - suffix.length) + suffix
    }
    creating.current = true
    setError('')
    setDraft({ ...data, profiles: [...data.profiles, next] })
    select(id)
  }
  return (
    <div className="agent-settings">
      <button className="btn agent-new" disabled={saving || atLimit} onClick={() => create()}>
        <Plus size={15} /> New agent
      </button>
      <nav className="agent-list" aria-label="Agent profiles">
        {data.profiles.map((item) => {
          const Icon = agentIcons.get(item.id) ?? Bot
          const active = profile.id === item.id
          const label = item.name.trim() || 'Untitled'
          return (
            <button
              key={item.id}
              ref={active ? selected : undefined}
              className="btn ghost"
              aria-current={active ? 'true' : undefined}
              title={label}
              onClick={() => select(item.id)}
            >
              <Icon size={16} />
              <span className="ellipsis">{label}</span>
            </button>
          )
        })}
      </nav>
      <div className="agent-editor" key={profile.id} inert={saving}>
        {custom ? (
          <>
            <label>
              Name
              <input
                ref={name}
                value={profile.name}
                maxLength={48}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Route for <small>Comma-separated phrases</small>
              <input
                value={profile.description}
                maxLength={400}
                onChange={(e) => update({ description: e.target.value })}
              />
            </label>
            <div className="agent-triggers">
              <label>
                Exclude phrases
                <input
                  value={profile.exclusions}
                  maxLength={400}
                  onChange={(e) => update({ exclusions: e.target.value })}
                />
              </label>
              <label>
                Priority
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={profile.priority}
                  onChange={(e) => update({ priority: Number(e.target.value) })}
                />
              </label>
            </div>
          </>
        ) : (
          <div className="agent-intro">
            <h2>{profile.name}</h2>
            <p>{profile.description}</p>
          </div>
        )}
        <div className="settings-row">
          <span>Model</span>
          <ModelPicker
            connections={connections}
            value={profile.choice}
            defaultChoice={savedChoice}
            resetLabel="Clear model"
            change={(choice) => update({ choice })}
          />
        </div>
        <div className="settings-row">
          <span>Reasoning</span>
          <Menu label="Reasoning" disabled={!model?.efforts.length} trigger={reasoning}>
            {choice &&
              model?.efforts.map((level) => (
                <MenuOption
                  key={level}
                  close
                  checked={level === selectedLevel}
                  onClick={() => update({ choice: { ...choice, effort: level } })}
                >
                  <ReasoningLabel level={level} isDefault={level === defaultLevel} />
                </MenuOption>
              ))}
          </Menu>
        </div>
        {lead && profile.choice && data.profiles.some((p) => !p.choice) && (
          <button
            className="btn"
            onClick={() =>
              setDraft({
                ...data,
                profiles: data.profiles.map((p) =>
                  p.choice ? p : { ...p, choice: profile.choice }
                )
              })
            }
          >
            Use this model and reasoning for unconfigured agents
          </button>
        )}
        {lead && (
          <>
            <div className="settings-row">
              <span>Routing</span>
              <Dropdown<AgentSettings['routing']>
                label="Routing"
                value={data.routing}
                onChange={(routing) => setDraft({ ...data, routing })}
                options={[
                  { value: 'automatic', label: 'Automatic' },
                  { value: 'confirm', label: 'Confirm each route' },
                  { value: 'built-ins', label: 'Built-in specialists only' }
                ]}
              />
            </div>
            <section>
              <label>
                Preview routing
                <input
                  maxLength={1000}
                  value={preview}
                  onChange={(e) => setPreview(e.target.value)}
                  placeholder="Ask for a hint…"
                />
              </label>
              {preview && (
                <p role="status">
                  {proposed.length
                    ? proposed[0] === profile.name
                      ? profile.name
                      : 'Orchestrator → ' + proposed.join(' → ')
                    : 'Use up to eight steps.'}{' '}
                  · Preview only
                </p>
              )}
            </section>
          </>
        )}
        <section>
          <label>
            Instructions
            <textarea
              rows={3}
              maxLength={5000}
              value={profile.instructions}
              onChange={(e) => update({ instructions: e.target.value })}
            />
          </label>
        </section>
        <section>
          <h3>{lead ? 'Shared context limits' : 'Context access'}</h3>
          <div className="agent-context">
            {contexts.options.map((key) => {
              const denied = !lead && !data.profiles[0].context.includes(key)
              return (
                <label key={key}>
                  <input
                    type="checkbox"
                    disabled={denied}
                    checked={!denied && profile.context.includes(key)}
                    onChange={(e) =>
                      update({
                        context: e.target.checked
                          ? [...profile.context, key]
                          : profile.context.filter((k) => k !== key)
                      })
                    }
                  />
                  <span>
                    {contextNames[key]}
                    {denied && <small> · blocked by Orchestrator</small>}
                  </span>
                </label>
              )
            })}
          </div>
        </section>
        <section>
          <h3>{lead ? 'Shared action limits' : 'Action permissions'}</h3>
          {operations.options.map((op) => {
            const limit = data.profiles[0].actions[op]
            return (
              <div key={op} className="settings-row">
                <span>
                  {actionNames[op]}
                  {!lead && limit !== 'inherit' && <small> · limit {permissionLabel[limit]}</small>}
                </span>
                <Dropdown
                  label={actionNames[op]}
                  value={profile.actions[op]}
                  onChange={(value) => update({ actions: { ...profile.actions, [op]: value } })}
                  options={Object.entries(permissionLabel)
                    .filter(([key]) => lead || key !== 'inherit')
                    .map(([value, label]) => ({ value, label }))}
                />
              </div>
            )
          })}
        </section>
        <div className="agent-actions">
          {custom ? (
            <button
              className="btn"
              onClick={() => {
                if (
                  !window.confirm(
                    'Remove ' + profile.name + '? Earlier conversations will keep the name.'
                  )
                )
                  return
                setDraft({ ...data, profiles: data.profiles.filter((p) => p !== profile) })
                setError('')
                select(data.profiles[data.profiles.indexOf(profile) - 1].id)
              }}
            >
              Remove
            </button>
          ) : (
            <button
              className="btn"
              onClick={() => update({ ...preset(profile.id), choice: undefined })}
            >
              Reset preset
            </button>
          )}
          {!lead && (
            <button className="btn" disabled={atLimit} onClick={() => create(profile)}>
              Duplicate
            </button>
          )}
        </div>
      </div>
      <footer className="agent-footer">
        {error ? <p role="alert">{error}</p> : draft && <p role="status">Unsaved changes</p>}
        <button
          className="btn"
          disabled={!draft || saving}
          onClick={() => {
            setDraft(undefined)
            if (!saved?.profiles.some((item) => item.id === profile.id)) select('orchestrator')
            setError('')
          }}
        >
          Discard changes
        </button>
        <button
          className="btn primary"
          disabled={!draft || saving}
          onClick={async () => {
            setSaving(true)
            try {
              const result = await window.hub!.composer.saveAgents(data)
              if (!result.ok) setError(result.error)
              else {
                setError('')
                setDraft(undefined)
              }
            } catch {
              setError('Could not save agent settings. Try again.')
            } finally {
              setSaving(false)
            }
          }}
        >
          Save changes
        </button>
      </footer>
    </div>
  )
}
