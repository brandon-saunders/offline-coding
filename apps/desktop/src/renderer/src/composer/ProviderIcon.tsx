import type { ProviderId } from '../../../shared/providers'

// Lobe Icons (https://github.com/lobehub/lobe-icons), see assets/providers/LICENSE.
export function ProviderIcon({ provider }: { provider: ProviderId }): React.JSX.Element {
  return <span aria-hidden="true" className={'provider-icon provider-icon-' + provider} />
}
