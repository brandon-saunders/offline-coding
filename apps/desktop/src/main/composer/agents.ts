import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defaults, settingsSchema, type AgentSettings } from '../../shared/agents.ts'
import type { Connection } from '../../shared/providers.ts'
import { selectedModel } from '../../shared/providers.ts'
import { Notice, readValidated, writePrivate } from './storage.ts'

export class Agents {
  private readonly file: string
  private data: AgentSettings
  constructor(base: string) {
    this.file = join(base, 'agents.json')
    try {
      this.data = existsSync(this.file) ? readValidated(this.file, settingsSchema) : defaults()
    } catch {
      this.data = defaults()
    }
  }
  snapshot(): AgentSettings {
    return structuredClone(this.data)
  }
  change(input: unknown, connections: Connection[]): AgentSettings {
    const result = settingsSchema.safeParse(input)
    if (!result.success)
      throw new Notice(
        'Each specialist needs a unique name, a routing description and valid permissions.'
      )
    const next = result.data
    if (next.revision !== this.data.revision)
      throw new Notice('Agent settings changed. Reopen Settings before saving.')
    for (const p of next.profiles) {
      const before = this.data.profiles.find((other) => other.id === p.id)
      if (p.choice && JSON.stringify(before?.choice) !== JSON.stringify(p.choice)) {
        const info = selectedModel(connections, p.choice)
        if (!info || (p.choice.effort && !info.efforts.includes(p.choice.effort)))
          throw new Notice('Choose an available model and effort for ' + p.name + '.')
      }
    }
    next.revision++
    writePrivate(this.file, next)
    this.data = next
    return this.snapshot()
  }
}
