import { useState } from 'react'
import { MockWindow, Panel, StatusPill } from '../components/labkit'
import type { LabProps } from './types'

const DEFAULT_LOGINS = [
  ['admin', 'admin'],
  ['admin', 'password'],
  ['tomcat', 'tomcat'],
] as const

const STACK_TRACE = `java.lang.NumberFormatException: For input string: "abc"
  at java.lang.Long.parseLong(Long.java:589)
  at com.shop.api.OrderController.get(OrderController.java:42)
  at org.apache.catalina.core.StandardWrapperValve.invoke(...)
Server: Apache Tomcat/9.0.30 · Spring Boot 2.1.4
Admin console: /console (AcmeConsole 3.1)`

const HEADERS_OPEN = ['Server: Apache Tomcat/9.0.30', 'X-Powered-By: Spring Boot 2.1.4']
const HEADERS_HARDENED = [
  'Strict-Transport-Security: max-age=63072000; includeSubDomains',
  "Content-Security-Policy: default-src 'self'",
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy: no-referrer',
]

export default function A02Misconfiguration({ defended, report, log }: LabProps) {
  const [errorBody, setErrorBody] = useState<string | null>(null)
  const [headers, setHeaders] = useState<string[] | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [consoleState, setConsoleState] = useState<'idle' | 'denied' | 'in' | 'disabled'>('idle')

  function sendMalformed() {
    log({ kind: 'request', text: 'GET /api/orders?id=abc' })
    if (defended) {
      const ref = Math.random().toString(36).slice(2, 8).toUpperCase()
      setErrorBody(`Something went wrong. Reference: ${ref}`)
      setHeaders(HEADERS_HARDENED)
      log({ kind: 'success', text: `500 generic error (ref ${ref}), details stay in server logs` })
    } else {
      setErrorBody(STACK_TRACE)
      setHeaders(HEADERS_OPEN)
      log({ kind: 'danger', text: '500 with full stack trace: versions and /console path leaked' })
    }
  }

  function login(user = username, pass = password) {
    setUsername(user)
    setPassword(pass)
    log({ kind: 'request', text: `POST /console/login user=${user}` })
    const isDefault = DEFAULT_LOGINS.some(([u, p]) => u === user && p === pass)
    if (defended) {
      setConsoleState('disabled')
      log({ kind: 'success', text: '404 /console is not deployed in production' })
      if (isDefault) report('blocked')
      return
    }
    if (isDefault) {
      setConsoleState('in')
      log({ kind: 'danger', text: '302 → /console/dashboard  (default credentials accepted)' })
      report('exploited')
    } else {
      setConsoleState('denied')
      log({ kind: 'response', text: '401 Invalid credentials' })
    }
  }

  return (
    <div className="lab-grid">
      <div className="lab-col">
        <Panel title="1 · Probe the API" tone="attack">
          <button className="btn" onClick={sendMalformed}>
            Send GET /api/orders?id=abc
          </button>
          {errorBody && <pre className={`terminal${defended ? '' : ' is-leak'}`}>{errorBody}</pre>}
          {headers && (
            <div className="header-list">
              <span className="eyebrow">Response headers</span>
              {headers.map((header) => (
                <code key={header}>{header}</code>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <MockWindow url="https://shop.example/console" title="Admin console">
        {consoleState === 'in' ? (
          <div className="console-dash">
            <StatusPill tone="bad">Logged in as admin</StatusPill>
            <ul>
              <li>Deploy WAR file</li>
              <li>Manage users</li>
              <li>View JVM properties</li>
            </ul>
            <p className="muted small">With deploy rights the attacker can upload code and take over the server.</p>
          </div>
        ) : consoleState === 'disabled' ? (
          <div className="http-error">
            <span className="http-code">404</span>
            <span>Not found</span>
          </div>
        ) : (
          <form
            className="login-form"
            onSubmit={(event) => {
              event.preventDefault()
              login()
            }}
          >
            <strong>AcmeConsole 3.1</strong>
            <label>
              Username
              <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="off"
              />
            </label>
            <button className="btn" type="submit">
              Sign in
            </button>
            {consoleState === 'denied' && <p className="form-error">Invalid credentials</p>}
          </form>
        )}
        <div className="chip-list">
          <span className="eyebrow">From the vendor manual</span>
          {DEFAULT_LOGINS.map(([u, p]) => (
            <button key={u + p} className="chip" onClick={() => login(u, p)}>
              {u} / {p}
            </button>
          ))}
        </div>
      </MockWindow>
    </div>
  )
}
