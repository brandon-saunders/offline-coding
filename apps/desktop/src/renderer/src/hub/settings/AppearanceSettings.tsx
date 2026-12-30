import { Check, Minus, Monitor, Moon, Plus, Sun } from 'lucide-react'
import { accents, interfaceScale, stepScale, type Appearance } from '../../../../shared/appearance'

const themes = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor }
] as const

export function AppearanceSettings({
  value,
  change
}: {
  value: Appearance
  change: (next: Appearance) => void
}): React.JSX.Element {
  const scale = (next: number): void => change({ ...value, scale: next })
  return (
    <>
      <div className="settings-block">
        <h3>Theme</h3>
        <div className="theme-options" role="group" aria-label="Theme">
          {themes.map(({ id, label, Icon }) => (
            <button
              key={id}
              data-preview={id}
              aria-pressed={value.theme === id}
              onClick={() => change({ ...value, theme: id })}
            >
              <span className="theme-sample" aria-hidden="true">
                <span>
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="theme-name">
                <Icon size={15} />
                {label}
                {value.theme === id && <Check size={15} />}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="settings-block settings-row">
        <div>
          <h3>Accent color</h3>
          <p>{accents[value.accent]}</p>
        </div>
        <div className="accent-options" role="group" aria-label="Accent color">
          {(Object.keys(accents) as Appearance['accent'][]).map((accent) => (
            <button
              key={accent}
              aria-pressed={accent === value.accent}
              data-accent={accent}
              aria-label={accents[accent]}
              title={accents[accent]}
              onClick={() => change({ ...value, accent })}
            >
              {accent === value.accent && <Check size={14} strokeWidth={2.5} />}
            </button>
          ))}
        </div>
      </div>
      <div className="settings-block settings-row">
        <div>
          <h3>Interface scale</h3>
          <p>Resize text and controls across Offline Coding.</p>
        </div>
        <div className="settings-scale">
          <button
            className="btn ghost icon"
            aria-label="Decrease scale"
            disabled={value.scale <= interfaceScale.min}
            onClick={() => scale(stepScale(value.scale, -1))}
          >
            <Minus size={15} />
          </button>
          <button
            className="btn ghost"
            title="Reset to 100%"
            aria-label="Reset scale to 100%"
            onClick={() => scale(100)}
          >
            {value.scale}%
          </button>
          <button
            className="btn ghost icon"
            aria-label="Increase scale"
            disabled={value.scale >= interfaceScale.max}
            onClick={() => scale(stepScale(value.scale, 1))}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>
    </>
  )
}
