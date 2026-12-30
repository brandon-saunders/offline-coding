import type { ReactNode } from 'react'

interface IconProps {
  size?: number
  color?: string
  fill?: string
  'aria-hidden'?: boolean | 'true' | 'false'
}

function Svg({
  size = 16,
  color = 'currentColor',
  fill = 'none',
  children,
  ...rest
}: IconProps & { children: ReactNode }): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={rest['aria-hidden'] ?? true}
      style={{ flex: 'none' }}
    >
      {children}
    </svg>
  )
}

export function Check(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M20 6 9 17l-5-5" />
    </Svg>
  )
}

export function ChevronDown(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  )
}

export function ChevronRight(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="m9 18 6-6-6-6" />
    </Svg>
  )
}

export function Columns3(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18M15 3v18" />
    </Svg>
  )
}

export function List(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13" />
    </Svg>
  )
}

export function RefreshCw(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" />
    </Svg>
  )
}

export function Flame(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
    </Svg>
  )
}

export function Play(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
    </Svg>
  )
}

export function RotateCcw(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" />
    </Svg>
  )
}

export function Lightbulb(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4" />
    </Svg>
  )
}

export function CheckCircle2(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="m16 9-5.5 5.5L8 12" />
    </Svg>
  )
}

export function X(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  )
}

export function XCircle(p: IconProps): React.JSX.Element {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6M9 9l6 6" />
    </Svg>
  )
}
