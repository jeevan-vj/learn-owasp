import type { LabOutcome } from '../lib/progress'

export type LogKind = 'request' | 'response' | 'info' | 'success' | 'danger' | 'alert'

export type LogEntry = { kind: LogKind; text: string }

export type LabProps = {
  /** true when the server runs the fixed code */
  defended: boolean
  /** report that the attack worked (defenses off) or was stopped (defenses on) */
  report: (outcome: LabOutcome) => void
  log: (entry: LogEntry) => void
}
