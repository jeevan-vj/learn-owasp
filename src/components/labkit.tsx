import type { ReactNode } from 'react'

export function MockWindow({
  url,
  onUrlChange,
  onSubmit,
  children,
  title,
}: {
  url: string
  onUrlChange?: (url: string) => void
  onSubmit?: () => void
  children: ReactNode
  title?: string
}) {
  return (
    <div className="mock-window">
      <form
        className="mock-bar"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <span className="mock-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {onUrlChange ? (
          <input
            className="mock-url"
            value={url}
            spellCheck={false}
            aria-label={title ?? 'Address'}
            onChange={(event) => onUrlChange(event.target.value)}
          />
        ) : (
          <span className="mock-url is-static">{url}</span>
        )}
        {onSubmit && (
          <button type="submit" className="btn btn-small">
            Go
          </button>
        )}
      </form>
      <div className="mock-body">{children}</div>
    </div>
  )
}

export function Panel({ title, children, tone }: { title: string; children: ReactNode; tone?: 'attack' | 'victim' }) {
  return (
    <section className={`lab-panel${tone ? ` is-${tone}` : ''}`}>
      <h3 className="lab-panel-title">{title}</h3>
      {children}
    </section>
  )
}

export function Terminal({ lines, placeholder }: { lines: { text: string; tone?: 'muted' | 'danger' | 'success' | 'warn' }[]; placeholder?: string }) {
  return (
    <pre className="terminal" aria-live="polite">
      {lines.length === 0 && <span className="t-muted">{placeholder ?? '$'}</span>}
      {lines.map((line, index) => (
        <span key={index} className={line.tone ? `t-${line.tone}` : undefined}>
          {line.text}
          {'\n'}
        </span>
      ))}
    </pre>
  )
}

export function StatusPill({ tone, children }: { tone: 'ok' | 'bad' | 'warn' | 'neutral'; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>
}