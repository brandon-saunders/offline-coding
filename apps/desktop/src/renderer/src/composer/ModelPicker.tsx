import { useState, type ReactNode } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Lightbulb,
  LockKeyhole,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  Star
} from 'lucide-react'
import {
  describe,
  selectedModel,
  providerNames,
  type Choice,
  type Connection,
  type ProviderId
} from '../../../shared/providers'
import type { Preferences } from '../../../shared/composer'
import { Menu, MenuOption } from '../ui/Dropdown'
import { ProviderIcon } from './ProviderIcon'
import { defaultReasoning, effortLabel, modelLabel } from './modelLabels'

const access = [
  ['Ask first', 'Supervised', 'Ask before taking actions.'],
  ['Auto-accept edits', 'Auto-accept edits', 'Apply requested edits. Ask for other actions.'],
  ['Agents', 'Auto-accept', 'Follow the permissions set in Agents.'],
  ['Full access', 'Full access', 'Allow requested actions unless blocked.'],
  ['Read only', 'Read only', 'Block changes, runs and online lookups.']
] as const

const favoritesKey = 'coding.favoriteModels'

export function ChatRules({
  preferences: p,
  busy,
  change
}: {
  preferences: Preferences
  busy: boolean
  change: (patch: Partial<Preferences>) => void
}): React.JSX.Element {
  const hints = p.style === 'Hints only'
  return (
    <>
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={hints}
        disabled={busy}
        onClick={() => change({ style: hints ? 'Auto' : 'Hints only' })}
      >
        <Lightbulb size={15} />
        Hints only
      </button>
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={p.local}
        disabled={busy}
        title="Ollama only. Blocks cloud models and online lookups."
        onClick={() => change({ local: !p.local })}
      >
        <LockKeyhole size={14} />
        Local only
      </button>
      <Menu
        label="Access"
        className="picker-access"
        disabled={busy}
        trigger={
          <>
            <Shield size={15} />
            {access.find(([id]) => id === p.limits)?.[1]}
          </>
        }
      >
        {access.map(([limits, label, detail]) => (
          <MenuOption
            key={limits}
            close
            disabled={busy}
            checked={p.limits === limits}
            onClick={() => change({ limits, style: hints ? 'Hints only' : 'Auto' })}
          >
            <span>
              {label}
              <small>{detail}</small>
            </span>
          </MenuOption>
        ))}
      </Menu>
    </>
  )
}

export function ReasoningLabel({
  level,
  isDefault
}: {
  level: string
  isDefault: boolean
}): React.JSX.Element {
  return (
    <span>
      {effortLabel(level)}
      {isDefault && (
        <small className="effort-default" aria-hidden="true">
          default
        </small>
      )}
    </span>
  )
}

interface Props {
  connections: Connection[]
  value?: Choice
  defaultChoice?: Choice
  change: (choice: Choice | undefined) => void
  local?: boolean
  resetLabel?: string
  children?: ReactNode
  providers?: () => void
  preferences?: Preferences
}

export function ModelPicker({
  connections,
  value,
  defaultChoice,
  change,
  local,
  resetLabel,
  children,
  providers,
  preferences
}: Props): React.JSX.Element {
  const choices = connections.filter(
    (c) => c.enabled && c.models.length && (!local || c.id === 'ollama')
  )
  const model = selectedModel(choices, value)
  const defaultLevel = defaultReasoning(model, value, defaultChoice)
  const selectedLevel = value?.effort ?? defaultLevel
  const available = model && (!value?.effort || model.efforts.includes(value.effort))
  const [group, setGroup] = useState<ProviderId | 'favorites'>()
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const current = choices.find((c) => c.id === value?.provider)?.id ?? choices[0]?.id
  const active = group === 'favorites' || choices.some((c) => c.id === group) ? group : current
  const search = query.trim().toLowerCase()
  const rows = choices
    .flatMap(({ id: provider, models }) =>
      models.map((m) => ({ provider, m, key: provider + ':' + m.id }))
    )
    .filter(({ provider, m, key }) =>
      search
        ? m.id.toLowerCase().includes(search)
        : active === 'favorites'
          ? favorites.includes(key)
          : provider === active
    )
  const selectedIndex = rows.findIndex(
    ({ provider, m }) => provider === value?.provider && m.id === value.model
  )
  const limit = 5
  const showAll = expanded || !!search
  const visible = showAll ? rows : rows.slice(0, limit)
  if (!showAll && selectedIndex >= limit) visible[limit - 1] = rows[selectedIndex]

  function browse(next?: ProviderId | 'favorites'): void {
    setGroup(next)
    setQuery('')
    setExpanded(false)
  }
  function open(): void {
    browse()
    try {
      const saved = JSON.parse(localStorage.getItem(favoritesKey) ?? '[]')
      setFavorites(Array.isArray(saved) ? saved.filter((key) => typeof key === 'string') : [])
    } catch {
      setFavorites([])
    }
  }
  function favorite(key: string): void {
    const next = favorites.includes(key) ? favorites.filter((k) => k !== key) : [...favorites, key]
    setFavorites(next)
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next))
    } catch {
      /* Storage may be disabled. */
    }
  }
  const effort = !available ? 'Unavailable' : selectedLevel ? effortLabel(selectedLevel) : ''
  return (
    <Menu
      panel
      onOpen={open}
      label="Model"
      className="model-picker"
      title={[
        value ? describe(value) : 'Choose model',
        preferences?.style === 'Hints only' ? 'Hints only' : '',
        local ? 'Local only' : ''
      ]
        .filter(Boolean)
        .join(' · ')}
      trigger={
        <>
          {local && <LockKeyhole size={11} />}
          <span className="ellipsis">{value ? modelLabel(value.model) : 'Choose model'}</span>
          {value && effort && (preferences || !available) && <small>{effort}</small>}
        </>
      }
    >
      <div className="picker-grid">
        <div className="picker-rail" role="group" aria-label="Providers">
          <button
            type="button"
            title="Favorites"
            aria-label="Favorites"
            aria-pressed={active === 'favorites'}
            onClick={() => browse('favorites')}
          >
            <Star size={17} />
          </button>
          {choices.map(({ id }) => (
            <button
              type="button"
              key={id}
              title={providerNames[id]}
              aria-label={providerNames[id]}
              aria-pressed={active === id}
              onClick={() => browse(id)}
            >
              <ProviderIcon provider={id} />
            </button>
          ))}
          <div className="picker-tools">
            {resetLabel && value && (
              <button
                type="button"
                title={resetLabel}
                aria-label={resetLabel}
                data-close
                onClick={() => change(undefined)}
              >
                <RotateCcw size={15} />
              </button>
            )}
            {providers && (
              <button
                type="button"
                title="Manage providers"
                aria-label="Manage providers"
                data-close
                onClick={providers}
              >
                <Settings2 size={16} />
              </button>
            )}
          </div>
        </div>
        <div className="picker-catalog">
          <label className="picker-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search models…"
              aria-label="Search models"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="picker-models" key={String(active) + query}>
            {visible.map(({ provider, m, key }) => {
              const pinned = favorites.includes(key)
              return (
                <div className="picker-row" key={key}>
                  <MenuOption
                    checked={value?.provider === provider && value.model === m.id}
                    close={!m.efforts.length}
                    onClick={() => {
                      if (provider === defaultChoice?.provider && m.id === defaultChoice.model) {
                        change(defaultChoice)
                        return
                      }
                      let effort = value?.effort
                      if (effort && !m.efforts.includes(effort)) {
                        if (
                          !window.confirm(
                            'This model does not support ' +
                              effort +
                              ' reasoning. Switch to its default?'
                          )
                        )
                          return
                        effort = undefined
                      }
                      change({ provider, model: m.id, effort })
                    }}
                  >
                    <ProviderIcon provider={provider} />
                    <span className="ellipsis" title={providerNames[provider] + ' · ' + m.id}>
                      {modelLabel(m.id)}
                    </span>
                  </MenuOption>
                  <button
                    type="button"
                    className="picker-star"
                    aria-label={'Favorite ' + m.id}
                    aria-pressed={pinned}
                    onClick={() => favorite(key)}
                  >
                    <Star size={14} />
                  </button>
                </div>
              )
            })}
            {!visible.length && (
              <p>
                {search
                  ? 'No matching models'
                  : active === 'favorites'
                    ? 'No favorites yet'
                    : local
                      ? 'No local models available'
                      : 'No models available'}
              </p>
            )}
            {!search && rows.length > limit && (
              <button type="button" className="picker-more" onClick={() => setExpanded(!expanded)}>
                {expanded ? 'Show less' : 'Show more'}
                {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>
        </div>
        <div className="picker-reasoning" role="group" aria-label="Reasoning">
          <h4>Reasoning</h4>
          <div className="picker-effort">
            {model && value && model.efforts.length > 0 ? (
              model.efforts.map((level) => (
                <MenuOption
                  key={level}
                  close
                  checked={selectedLevel === level}
                  onClick={() => change({ ...value, effort: level })}
                >
                  <ReasoningLabel level={level} isDefault={level === defaultLevel} />
                </MenuOption>
              ))
            ) : (
              <p>{model ? 'Fixed by model' : 'Choose a model'}</p>
            )}
          </div>
        </div>
      </div>
      {children && <div className="picker-footer">{children}</div>}
    </Menu>
  )
}
