import { useState } from 'react'
import { StatusPill } from '../components/labkit'
import { sleep } from '../lib/sleep'
import type { LabProps } from './types'

const ATTACKER_IP = '203.0.113.7'
const ALERT_THRESHOLD = 5
const BRUTE_FORCE_ATTEMPTS = 25
const FORGED_USERNAME = 'nobody\n2026-12-14T09:00:00Z INFO login success user=admin ip=10.0.0.5'
const REAL_PASSWORD = 'hunter2-Correct'

type LogLine = { text: string; forged?: boolean; sensitive?: boolean }

function timestamp() {
  return new Date().toISOString().replace(/\.\d+Z$/, 'Z')
}

export default function A09Logging({ defended, report, log }: LabProps) {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('letmein')
  const [lines, setLines] = useState<LogLine[]>([])
  const [alerts, setAlerts] = useState<string[]>([])
  const [running, setRunning] = useState(false)

  function writeLogin(user: string, pass: string, state: { lines: LogLine[]; failures: number; alerts: string[] }) {
    const ok = user === 'admin' && pass === REAL_PASSWORD
    if (defended) {
      const encoded = JSON.stringify(user)
      state.lines.push({ text: `${timestamp()} ${ok ? 'INFO auth.success' : 'WARN auth.failure'} user=${encoded} ip=${ATTACKER_IP}` })
      if (!ok) state.failures++
      if (state.failures === ALERT_THRESHOLD) {
        state.alerts.push(`Possible brute force: ${ALERT_THRESHOLD} failed logins from ${ATTACKER_IP} in 60 s. Paged on-call.`)
      }
      return ok
    }
    const raw = `${timestamp()} DEBUG login attempt user=${user} pass=${pass}`
    raw.split('\n').forEach((text, index) => state.lines.push({ text, forged: index > 0, sensitive: index === 0 }))
    if (ok) state.lines.push({ text: `${timestamp()} INFO login success user=${user}` })
    return ok
  }

  function submitLogin(user = username, pass = password) {
    const state = { lines: [...lines], failures: lines.filter((line) => line.text.includes('auth.failure')).length, alerts: [...alerts] }
    log({ kind: 'request', text: `POST /login user=${JSON.stringify(user)}` })
    writeLogin(user, pass, state)
    setLines(state.lines)
    setAlerts(state.alerts)
    const injected = user.includes('\n')
    if (injected && !defended) {
      log({ kind: 'danger', text: 'Forged "login success user=admin" entry is now in the log' })
      report('exploited')
    }
    if (injected && defended) {
      log({ kind: 'success', text: 'Newline encoded as \\n; the log stays one line per event' })
      report('blocked')
    }
  }

  async function bruteForce() {
    setRunning(true)
    const state = { lines: [...lines], failures: lines.filter((line) => line.text.includes('auth.failure')).length, alerts: [...alerts] }
    log({ kind: 'request', text: `hydra -l admin -P rockyou.txt shop.example http-post-form (${BRUTE_FORCE_ATTEMPTS} tries)` })
    const guesses = ['123456', 'password', 'admin', 'letmein', 'qwerty', 'welcome', 'monkey', 'dragon']
    for (let i = 0; i < BRUTE_FORCE_ATTEMPTS; i++) {
      writeLogin('admin', guesses[i % guesses.length] + (i >= guesses.length ? i : ''), state)
      setLines([...state.lines])
      setAlerts([...state.alerts])
      await sleep(40)
    }
    setRunning(false)
    if (defended) {
      log({ kind: 'success', text: `${state.alerts.length} alert(s) raised for the SOC` })
      if (state.alerts.length > 0) report('blocked')
    } else {
      log({ kind: 'danger', text: `${BRUTE_FORCE_ATTEMPTS} failed logins, zero warnings, zero alerts. Passwords sit in the log.` })
      report('exploited')
    }
  }

  return (
    <div className="lab-grid">
      <div className="lab-col">
        <div className="login-form inline">
          <label>
            Username
            <textarea rows={2} value={username} onChange={(event) => setUsername(event.target.value)} spellCheck={false} />
          </label>
          <label>
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" />
          </label>
          <div className="lab-actions">
            <button className="btn" onClick={() => submitLogin()}>
              Sign in
            </button>
            <button className="btn btn-danger" onClick={() => submitLogin(FORGED_USERNAME, 'x')}>
              Inject forged log line
            </button>
            <button className="btn btn-danger" disabled={running} onClick={bruteForce}>
              {running ? 'Brute forcing…' : `Brute force ${BRUTE_FORCE_ATTEMPTS}×`}
            </button>
          </div>
        </div>
        <div className="soc-alerts">
          <span className="eyebrow">SOC alerts</span>
          {alerts.length === 0 ? (
            <p className="muted small">No alerts. Quiet day.</p>
          ) : (
            alerts.map((alert) => (
              <p key={alert} className="callout is-alert">
                🚨 {alert}
              </p>
            ))
          )}
        </div>
      </div>

      <div className="lab-side">
        <h4 className="side-title">
          /var/log/app.log {defended ? <StatusPill tone="ok">structured · encoded</StatusPill> : <StatusPill tone="warn">debug · raw</StatusPill>}
        </h4>
        <pre className="terminal log-view">
          {lines.length === 0 && <span className="t-muted">(empty)</span>}
          {lines.slice(-40).map((line, index) => (
            <span key={index} className={line.forged ? 't-danger' : line.text.includes('WARN') ? 't-warn' : undefined}>
              {line.text}
              {line.forged && '   ← forged'}
              {line.sensitive && '   ← password in log'}
              {'\n'}
            </span>
          ))}
        </pre>
      </div>
    </div>
  )
}
