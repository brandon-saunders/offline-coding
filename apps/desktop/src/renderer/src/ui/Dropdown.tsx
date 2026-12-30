import { useId, useRef, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

interface Trigger {
  label: string
  title?: string
  disabled?: boolean
  className?: string
}

// Native popovers handle outside clicks, Escape and switching between menus.
export function Menu({
  label,
  title,
  disabled,
  className,
  trigger,
  children,
  panel,
  onOpen
}: Trigger & {
  trigger: ReactNode
  children: ReactNode
  panel?: boolean
  onOpen?: () => void
}): React.JSX.Element {
  const id = useId()
  const menu = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  function position(): void {
    const pop = menu.current!
    const rect = button.current!.getBoundingClientRect()
    const box = panel && button.current!.closest('.chat-box')?.getBoundingClientRect()
    const anchor = box && box.top >= pop.offsetHeight + 12 ? box : rect
    const below = window.innerHeight - rect.bottom - 12
    const above = below < (panel ? 420 : 180) && rect.top > below
    Object.assign(pop.style, {
      left: rect.left + 'px',
      minWidth: rect.width + 'px',
      maxHeight: Math.min(panel ? 640 : 360, above ? anchor.top - 12 : below) + 'px',
      top: above ? 'auto' : rect.bottom + 6 + 'px',
      bottom: above ? window.innerHeight - anchor.top + 6 + 'px' : 'auto'
    })
    pop.style.left = Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8) + 'px'
    const item =
      pop.querySelector<HTMLElement>(
        panel ? 'input[type=search]' : '[aria-checked=true]:enabled'
      ) ?? pop.querySelector<HTMLElement>('button:enabled')
    item?.focus({ preventScroll: true })
    item?.scrollIntoView({ block: 'nearest' })
    if (panel) pop.scrollTop = 0
    else if (item)
      pop.scrollTop =
        item.getBoundingClientRect().top -
        pop.getBoundingClientRect().top +
        pop.scrollTop -
        pop.clientHeight / 2
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        title={title}
        className={'btn menu-trigger ' + (className ?? '')}
        aria-label={label}
        aria-haspopup="menu"
        popoverTarget={id}
      >
        <span className="ellipsis">{trigger}</span>
        <ChevronDown size={12} />
      </button>
      <div
        id={id}
        onToggle={(e) => {
          if (e.target === e.currentTarget && e.newState === 'open') {
            onOpen?.()
            position()
          }
        }}
        popover="auto"
        className={panel ? 'coding-menu picker-menu' : 'coding-menu'}
        ref={menu}
        role="menu"
        aria-label={label}
        onClick={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest('.coding-menu') === e.currentTarget &&
            e.target.closest('[data-close]')
          ) {
            menu.current?.hidePopover()
            button.current?.focus()
          }
        }}
        onKeyDown={(e) => {
          if (
            !(e.target instanceof Element) ||
            e.target.closest('.coding-menu') !== e.currentTarget
          )
            return
          if (e.target instanceof HTMLInputElement && ['Home', 'End'].includes(e.key)) return
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
            e.preventDefault()
            const buttons = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')
            ).filter((b) => b.closest('.coding-menu') === e.currentTarget)
            if (e.target instanceof HTMLInputElement) {
              e.currentTarget
                .querySelector<HTMLButtonElement>('.picker-models [role=menuitemradio]:enabled')
                ?.focus()
              return
            }
            const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
            buttons[
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? buttons.length - 1
                  : (i + buttons.length + (e.key === 'ArrowDown' ? 1 : -1)) % buttons.length
            ]?.focus()
          }
        }}
      >
        {children}
      </div>
    </>
  )
}

export function MenuOption({
  children,
  checked,
  onClick,
  close = false,
  disabled
}: {
  children: ReactNode
  checked: boolean
  close?: boolean
  onClick: () => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="menuitemradio"
      data-close={close || undefined}
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
      {checked && <Check size={13} />}
    </button>
  )
}

export function Dropdown<T extends string | number>({
  value,
  options,
  label,
  onChange,
  disabled,
  name
}: Trigger & {
  value: T
  options: readonly { value: T; label: ReactNode }[]
  onChange: (value: T) => void
  name?: string
}): React.JSX.Element {
  const current = options.find((o) => o.value === value)
  return (
    <>
      {name && <input type="hidden" disabled={disabled} name={name} value={value} />}
      <Menu
        label={label}
        disabled={disabled}
        className={'menu-' + label.replaceAll(' ', '-')}
        trigger={current?.label}
        title={typeof current?.label === 'string' ? current.label : undefined}
      >
        {options.map((o) => (
          <MenuOption
            key={o.value}
            close
            checked={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </MenuOption>
        ))}
      </Menu>
    </>
  )
}
