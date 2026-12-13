import { useEffect, useRef, useState } from 'react'
import { RISKS, type RiskId } from '../data/risks'
import { isComplete, type Progress } from '../lib/progress'
import { navigate, type Route } from '../lib/route'
import { RiskIcon } from './RiskIcon'

export function BrandMark() {
  return (
    <svg className="brand-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path className="shield" d="M24 4l16 6v11c0 11-7 18-16 23C15 39 8 32 8 21V10z" />
      <path className="ten" d="M17 19v12M23.5 19h5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-5a2.5 2.5 0 0 1-2.5-2.5v-7a2.5 2.5 0 0 1 2.5-2.5z" />
    </svg>
  )
}

export function Brand() {
  return (
    <header className="brand">
      <BrandMark />
      <span className="brand-rule" aria-hidden="true" />
      <div className="brand-text">
        <h1>Learn OWASP</h1>
        <p>
          Attack <i>·</i> Defend <i>·</i> Understand
        </p>
      </div>
    </header>
  )
}

export function ProgressCard({ completed, total }: { completed: number; total: number }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="top-right">
      <div className="progress-card card">
        <svg viewBox="0 0 32 32" className="risk-icon" aria-hidden="true">
          <path d="M16 4l10 4v7c0 7-4.5 11-10 13C10.5 26 6 22 6 15V8z" />
        </svg>
        <div>
          <span className="eyebrow">Top 10:2025</span>
          <div className="progress-bar">
            <span style={{ width: `${(completed / total) * 100}%` }} />
          </div>
        </div>
        <b>
          {completed}/{total}
        </b>
      </div>
      <div className="clock" aria-hidden="true">
        <span>{now.toLocaleDateString('en-NZ', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase()}</span>
        <span>{now.toLocaleTimeString('en-NZ', { hour12: false })}</span>
      </div>
    </div>
  )
}

const NAV = [
  { key: 'home', label: 'Home', d: 'M16 4.2 3.6 15.1c-.7.6-.3 1.7.6 1.7H6v9.4c0 1 .8 1.8 1.8 1.8h5.4v-7.3h5.6V28h5.4c1 0 1.8-.8 1.8-1.8v-9.4h1.8c.9 0 1.3-1.1.6-1.7z' },
  { key: 'lessons', label: 'Labs', d: 'M5 7h22v18H5zM9 13l4 3-4 3M15 20h7' },
  { key: 'about', label: 'About', d: 'M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM16 14v8M16 10h.01' },
] as const

export function Sidebar({ route, firstUnfinished, onReset }: { route: Route; firstUnfinished: RiskId; onReset: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const active = route.view === 'lesson' ? 'lessons' : route.view

  function go(key: (typeof NAV)[number]['key']) {
    switch (key) {
      case 'home':
        navigate({ view: 'home' })
        return
      case 'lessons':
        navigate({ view: 'lesson', id: route.view === 'lesson' ? route.id : firstUnfinished })
        return
      case 'about':
        navigate({ view: 'about' })
        return
      default: {
        const unreachable: never = key
        throw new Error(`Unknown nav ${unreachable}`)
      }
    }
  }

  return (
    <nav className={`sidebar${expanded ? ' is-expanded' : ''}`} aria-label="Main">
      <button className="side-toggle" aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
        <svg viewBox="0 0 24 24">
          <path d={expanded ? 'M15 5.5 8.5 12 15 18.5' : 'M9 5.5 15.5 12 9 18.5'} />
        </svg>
      </button>
      <ul className="side-nav">
        {NAV.map((item) => (
          <li key={item.key} className={active === item.key ? 'is-active' : undefined}>
            <button onClick={() => go(item.key)} title={item.label} aria-label={item.label}>
              <svg viewBox="0 0 32 32" className={item.key === 'home' ? 'fill' : undefined}>
                <path d={item.d} />
              </svg>
              <span className="side-label">{item.label}</span>
            </button>
          </li>
        ))}
        <li className="is-muted">
          <button
            onClick={() => {
              if (window.confirm('Reset all lab progress?')) onReset()
            }}
            title="Reset progress"
            aria-label="Reset progress"
          >
            <svg viewBox="0 0 32 32">
              <path d="M6 16a10 10 0 1 0 3-7.1M6 5v6h6" />
            </svg>
            <span className="side-label">Reset</span>
          </button>
        </li>
      </ul>
      <a className="credit" href="https://owasp.org/Top10/2025/" target="_blank" rel="noopener noreferrer" title="Content: OWASP Top 10:2025, CC BY 3.0">
        <span className="credit-text">
          <small>Content</small>
          <b>OWASP · CC BY 3.0</b>
        </span>
      </a>
    </nav>
  )
}

export function LessonStrip({ activeId, progress }: { activeId?: RiskId; progress: Progress }) {
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!activeId) return
    trackRef.current?.querySelector<HTMLElement>(`[data-id="${activeId}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
  }, [activeId])

  const scroll = (direction: 1 | -1) => trackRef.current?.scrollBy({ left: direction * 320, behavior: 'smooth' })

  return (
    <section className="lessons" aria-label="Lessons">
      <h2 className="section-title">Lessons</h2>
      <div className="lesson-row">
        <button className="round-btn" onClick={() => scroll(-1)} aria-label="Scroll lessons left">
          ‹
        </button>
        <div className="lesson-track" ref={trackRef}>
          {RISKS.map((risk) => {
            const entry = progress[risk.id]
            return (
              <button
                key={risk.id}
                data-id={risk.id}
                className={`lesson-card${risk.id === activeId ? ' is-active' : ''}${isComplete(entry) ? ' is-complete' : ''}`}
                onClick={() => navigate({ view: 'lesson', id: risk.id })}
              >
                <RiskIcon id={risk.id} />
                <span className="lesson-label">
                  <b>{risk.code}</b> {risk.shortTitle}
                </span>
                <span className="lesson-dots" aria-label={`${entry.exploited ? 'exploited' : 'not exploited'}, ${entry.blocked ? 'defended' : 'not defended'}`}>
                  <i className={entry.exploited ? 'is-exploit' : undefined} />
                  <i className={entry.blocked ? 'is-defend' : undefined} />
                </span>
              </button>
            )
          })}
        </div>
        <button className="round-btn" onClick={() => scroll(1)} aria-label="Scroll lessons right">
          ›
        </button>
      </div>
    </section>
  )
}
