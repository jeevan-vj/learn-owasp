import { useCallback, useEffect, useRef, useState } from 'react'
import type { Risk } from '../data/risks'
import { LABS } from '../labs'
import type { LogEntry } from '../labs/types'
import type { LabOutcome, LessonProgress } from '../lib/progress'
import { RiskIcon } from './RiskIcon'

const LOG_PREFIX: Record<LogEntry['kind'], string> = {
  request: '→',
  response: '←',
  info: '·',
  success: '✓',
  danger: '✗',
  alert: '!',
}

type Props = {
  risk: Risk
  defended: boolean
  onDefendedChange: (defended: boolean) => void
  lessonProgress: LessonProgress
  onOutcome: (outcome: LabOutcome) => void
  onNext?: () => void
}

export function LabFrame({ risk, defended, onDefendedChange, lessonProgress, onOutcome, onNext }: Props) {
  const Lab = LABS[risk.id]
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [runId, setRunId] = useState(0)
  const [showHints, setShowHints] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const consoleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    consoleRef.current?.scrollTo({ top: consoleRef.current.scrollHeight })
  }, [entries])

  const log = useCallback((entry: LogEntry) => setEntries((current) => [...current.slice(-120), entry]), [])

  const report = useCallback(
    (outcome: LabOutcome) => {
      const allowed = outcome === 'exploited' ? !defended : defended
      if (!allowed) return
      onOutcome(outcome)
      setToast(outcome === 'exploited' ? 'Attack worked. Now turn defenses on and try again.' : 'Attack blocked. The fix holds.')
    },
    [defended, onOutcome],
  )

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  function toggle() {
    onDefendedChange(!defended)
    setEntries((current) => [...current, { kind: 'info', text: `── defenses ${defended ? 'OFF' : 'ON'} · server redeployed ──` }])
  }

  const complete = lessonProgress.exploited && lessonProgress.blocked

  return (
    <section className="lab-frame" aria-label={`${risk.code} lab`}>
      <header className="lab-head">
        <div className="lab-title">
          <RiskIcon id={risk.id} className="lab-icon" />
          <div>
            <span className="eyebrow">
              {risk.code}:2025 · Lab
            </span>
            <h2>{risk.lab.title}</h2>
          </div>
        </div>
        <div className="lab-controls">
          <div className="status-chips" aria-label="Lesson progress">
            <span className={`status-chip${lessonProgress.exploited ? ' is-done' : ''}`}>
              <i aria-hidden="true" /> Exploit
            </span>
            <span className={`status-chip is-defend${lessonProgress.blocked ? ' is-done' : ''}`}>
              <i aria-hidden="true" /> Defend
            </span>
          </div>
          <button
            className={`switch${defended ? ' is-on' : ''}`}
            role="switch"
            aria-checked={defended}
            onClick={toggle}
          >
            <span className="switch-track">
              <span className="switch-thumb" />
            </span>
            <span className="switch-label">Defenses {defended ? 'on' : 'off'}</span>
          </button>
        </div>
      </header>

      <div className={`objective${defended ? ' is-defend' : ''}`}>
        <b>{defended ? 'Defend' : 'Attack'}:</b> {defended ? risk.lab.defendGoal : risk.lab.attackGoal}
        <button className="link-btn" onClick={() => setShowHints((value) => !value)}>
          {showHints ? 'Hide hints' : 'Hints'}
        </button>
        {showHints && (
          <ul className="hints">
            {risk.lab.hints.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        )}
      </div>

      <div className={`lab-body${defended ? ' is-defended' : ''}`}>
        <Lab key={`${risk.id}-${defended}-${runId}`} defended={defended} report={report} log={log} />
      </div>

      <div className="lab-console">
        <div className="console-head">
          <span className="eyebrow">Server events</span>
          <div>
            <button className="link-btn" onClick={() => setEntries([])}>
              Clear
            </button>
            <button className="link-btn" onClick={() => setRunId((value) => value + 1)}>
              Reset lab
            </button>
          </div>
        </div>
        <div className="console-body" ref={consoleRef} aria-live="polite">
          {entries.length === 0 && <span className="muted">Events from the lab show up here.</span>}
          {entries.map((entry, index) => (
            <div key={index} className={`log-line log-${entry.kind}`}>
              <span className="log-prefix">{LOG_PREFIX[entry.kind]}</span>
              {entry.text}
            </div>
          ))}
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
      {complete && onNext && (
        <button className="next-lesson" onClick={onNext}>
          Lesson complete · Next lesson →
        </button>
      )}
    </section>
  )
}
