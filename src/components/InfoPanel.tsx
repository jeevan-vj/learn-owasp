import { useState } from 'react'
import type { Risk } from '../data/risks'
import { CodeCompare } from './CodeBlock'

const TABS = ['overview', 'prevent', 'scenarios', 'code'] as const
type Tab = (typeof TABS)[number]

export function InfoPanel({ risk, defended }: { risk: Risk; defended: boolean }) {
  const [tab, setTab] = useState<Tab>('overview')

  return (
    <aside className="info-panel card">
      <div className="tabs" role="tablist">
        {TABS.map((name) => (
          <button key={name} role="tab" aria-selected={tab === name} className={tab === name ? 'is-active' : undefined} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="tab-body">
        <TabContent tab={tab} risk={risk} defended={defended} />
      </div>
      <a className="source-link" href={risk.source} target="_blank" rel="noopener noreferrer">
        Read {risk.code} on owasp.org ↗
      </a>
    </aside>
  )
}

function TabContent({ tab, risk, defended }: { tab: Tab; risk: Risk; defended: boolean }) {
  switch (tab) {
    case 'overview':
      return (
        <>
          <span className="eyebrow">{risk.code}:2025</span>
          <h3>{risk.title}</h3>
          <p className="movement">{risk.movement}</p>
          {risk.overview.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <h4>You may be vulnerable if</h4>
          <ul className="bullets">
            {risk.signs.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
          <h4>Notable CWEs</h4>
          <ul className="cwe-list">
            {risk.cwes.map((cwe) => {
              const id = /CWE-(\d+)/.exec(cwe)?.[1]
              return (
                <li key={cwe}>
                  {id ? (
                    <a href={`https://cwe.mitre.org/data/definitions/${id}.html`} target="_blank" rel="noopener noreferrer">
                      {cwe}
                    </a>
                  ) : (
                    cwe
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )
    case 'prevent':
      return (
        <>
          <h3>How to prevent</h3>
          <ul className="bullets is-check">
            {risk.prevent.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )
    case 'scenarios':
      return (
        <>
          <h3>Example attack scenarios</h3>
          {risk.scenarios.map((scenario, index) => (
            <div key={scenario.title} className="scenario">
              <span className="scenario-index">#{index + 1}</span>
              <div>
                <h4>{scenario.title}</h4>
                <p>{scenario.text}</p>
              </div>
            </div>
          ))}
        </>
      )
    case 'code':
      return <CodeCompare sample={risk.sample} defended={defended} />
    default: {
      const unreachable: never = tab
      throw new Error(`Unknown tab ${unreachable}`)
    }
  }
}
