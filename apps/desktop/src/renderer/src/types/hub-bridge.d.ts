import type { ComposerBridge } from '../../../shared/composer'
import type { CodingBridge } from '../../../shared/coding'
import type { SettingsBridge } from '../../../shared/appearance'

declare global {
  interface Window {
    hub?: {
      settings: SettingsBridge
      coding: CodingBridge
      composer: ComposerBridge
      platform: string
    }
  }
}
