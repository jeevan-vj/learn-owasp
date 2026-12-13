import { RISKS, type RiskId } from '../data/risks'
import { isComplete, type Progress } from '../lib/progress'
import { navigate } from '../lib/route'
import { RiskIcon } from './RiskIcon'

export function Home({ progress, firstUnfinished }: { progress: Progress; firstUnfinished: RiskId }) {
  return (
    <section className="home">
      <div className="home-hero">
        <span className="eyebrow">OWASP Top 10:2025</span>
        <h2>Break it, then fix it.</h2>
        <p>
          The OWASP Top 10 is the standard awareness document for web application security: a broad consensus on the
          most critical risks. Each lesson here has a small vulnerable app that runs in your browser. Exploit it, flip
          the defenses on, and watch the same attack fail.
        </p>
        <button className="btn btn-large" onClick={() => navigate({ view: 'lesson', id: firstUnfinished })}>
          {Object.values(progress).some((entry) => entry.exploited) ? 'Continue' : 'Start with A01'} →
        </button>
      </div>
      <ol className="risk-grid">
        {RISKS.map((risk) => {
          const entry = progress[risk.id]
          return (
            <li key={risk.id}>
              <button className={`risk-tile${isComplete(entry) ? ' is-complete' : ''}`} onClick={() => navigate({ view: 'lesson', id: risk.id })}>
                <RiskIcon id={risk.id} />
                <span className="risk-code">{risk.code}</span>
                <span className="risk-title">{risk.title}</span>
                <span className="risk-tagline">{risk.tagline}</span>
                <span className="risk-move">{risk.movement}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function HomeInfo() {
  return (
    <aside className="info-panel card">
      <div className="tab-body">
        <h3>How the labs work</h3>
        <ol className="steps">
          <li>
            <b>Attack.</b> Defenses start off. Use the hints and payloads to make the attack succeed.
          </li>
          <li>
            <b>Defend.</b> Flip the switch. The lab now runs the fixed server code. Repeat the attack and watch it fail.
          </li>
          <li>
            <b>Read the fix.</b> The Code tab shows the vulnerable and fixed code side by side with the switch.
          </li>
        </ol>
        <h4>What changed in 2025</h4>
        <ul className="bullets">
          <li>Two new categories: A03 Software Supply Chain Failures (expanded from Vulnerable and Outdated Components) and A10 Mishandling of Exceptional Conditions.</li>
          <li>SSRF is now part of A01 Broken Access Control.</li>
          <li>Security Misconfiguration moved up from #5 to #2.</li>
        </ul>
        <p className="muted small">
          Everything runs in your browser. No real systems are attacked, and the crypto labs use the browser’s Web Crypto
          API for real hashes and signatures.
        </p>
      </div>
      <a className="source-link" href="https://top10.owasp.org/2025/0x00_2025-Introduction/" target="_blank" rel="noopener noreferrer">
        OWASP introduction to the 2025 list ↗
      </a>
    </aside>
  )
}

export function About() {
  return (
    <section className="about card">
      <h2>About</h2>
      <p>
        Learn OWASP is an interactive companion to the{' '}
        <a href="https://top10.owasp.org/2025/" target="_blank" rel="noopener noreferrer">
          OWASP Top 10:2025
        </a>
        . Category summaries, prevention guidance and scenarios are adapted from that document, which the OWASP Top 10
        team publishes under the{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
          Creative Commons Attribution 3.0 Unported license
        </a>
        .
      </p>
      <p>
        The labs are simulations written for teaching. They model each weakness in the browser and never send attack
        traffic anywhere. Code samples are short illustrations, not drop-in production code.
      </p>
      <p>
        The layout takes inspiration from{' '}
        <a href="https://learn-arduino-red.vercel.app/" target="_blank" rel="noopener noreferrer">
          Learn Arduino
        </a>{' '}
        by Dilum Sanjaya.
      </p>
      <p className="muted small">Progress is stored in this browser’s localStorage only.</p>
    </section>
  )
}
