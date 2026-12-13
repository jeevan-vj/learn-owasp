import { useState } from 'react'
import { MockWindow, StatusPill } from '../components/labkit'
import { sleep } from '../lib/sleep'
import type { LabProps } from './types'

const USERS: Record<string, string> = {
  sam: 'Sunny-Ferret-42-Kayak',
  jordan: 'Winter2025!',
  lee: 'ILoveMyDog7',
}

const BREACH_DUMP: [string, string][] = [
  ['alex', 'qwerty'],
  ['jordan', 'Winter2024!'],
  ['sam', 'Summer2023'],
  ['lee', 'ILoveMyDog6'],
]

const PER_ACCOUNT_LIMIT = 5
const PER_IP_LIMIT = 6

type Outcome = 'unknown-user' | 'wrong-password' | 'generic-failure' | 'taken-over' | 'mfa-required' | 'throttled'

const MESSAGES: Record<Outcome, string> = {
  'unknown-user': 'Unknown user',
  'wrong-password': 'Wrong password',
  'generic-failure': 'Invalid username or password.',
  'taken-over': 'Welcome back!',
  'mfa-required': 'Enter the 6-digit code from your authenticator app.',
  throttled: 'Too many attempts. Try again in 15 minutes.',
}

function toneFor(outcome: Outcome) {
  switch (outcome) {
    case 'taken-over':
      return 'bad' as const
    case 'mfa-required':
    case 'throttled':
      return 'ok' as const
    case 'unknown-user':
      return 'warn' as const
    case 'wrong-password':
    case 'generic-failure':
      return 'neutral' as const
    default: {
      const unreachable: never = outcome
      throw new Error(`Unhandled outcome ${unreachable}`)
    }
  }
}

function variations(password: string) {
  const match = /(\d+)(\D*)$/.exec(password)
  if (!match) return [password]
  const number = Number(match[1])
  const prefix = password.slice(0, match.index)
  const bump = (n: number) => `${prefix}${String(n).padStart(match[1].length, '0')}${match[2]}`
  return [password, bump(number + 1), bump(number - 1)]
}

type Failures = { ip: number; accounts: Record<string, number> }
type Attempt = { user: string; password: string; outcome: Outcome }

export default function A07Authentication({ defended, report, log }: LabProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [running, setRunning] = useState(false)
  const [failures, setFailures] = useState<Failures>({ ip: 0, accounts: {} })

  /** Mutates `counts` so a script run can share throttling state across attempts. */
  function attempt(user: string, pass: string, counts: Failures): Outcome {
    const exists = user in USERS
    const correct = exists && USERS[user] === pass
    if (!defended) {
      if (!exists) return 'unknown-user'
      return correct ? 'taken-over' : 'wrong-password'
    }
    if (counts.ip >= PER_IP_LIMIT || (counts.accounts[user] ?? 0) >= PER_ACCOUNT_LIMIT) return 'throttled'
    if (correct) return 'mfa-required'
    counts.ip++
    counts.accounts[user] = (counts.accounts[user] ?? 0) + 1
    return 'generic-failure'
  }

  function manualLogin() {
    const counts = { ip: failures.ip, accounts: { ...failures.accounts } }
    const outcome = attempt(username, password, counts)
    setFailures(counts)
    setMessage(outcome === 'taken-over' ? `Welcome back, ${username}!` : MESSAGES[outcome])
    log({ kind: 'request', text: `POST /login user=${username}` })
    log({ kind: outcome === 'taken-over' ? 'danger' : 'response', text: MESSAGES[outcome] })
    if (outcome === 'taken-over') report('exploited')
    if (outcome === 'throttled' || outcome === 'mfa-required') report('blocked')
  }

  async function runScript() {
    setRunning(true)
    setAttempts([])
    const counts = { ip: failures.ip, accounts: { ...failures.accounts } }
    const list: Attempt[] = []
    const taken: string[] = []
    let stoppedBy: Outcome | null = null
    log({ kind: 'request', text: 'stuffer.py --dump breach.txt --mutate increment' })

    accounts: for (const [user, base] of BREACH_DUMP) {
      for (const guess of variations(base)) {
        const outcome = attempt(user, guess, counts)
        list.push({ user, password: guess, outcome })
        setAttempts([...list])
        await sleep(110)
        if (outcome === 'taken-over') {
          taken.push(user)
          break
        }
        if (outcome === 'unknown-user') {
          log({ kind: 'info', text: `"Unknown user" tells the script ${user} has no account; skipping` })
          break
        }
        if (outcome === 'mfa-required') {
          stoppedBy ??= outcome
          break
        }
        if (outcome === 'throttled') {
          stoppedBy = outcome
          break accounts
        }
      }
    }

    setFailures(counts)
    setRunning(false)
    if (taken.length > 0) {
      log({ kind: 'danger', text: `Accounts taken over: ${taken.join(', ')}` })
      report('exploited')
    }
    if (defended && stoppedBy) {
      log({
        kind: 'success',
        text:
          stoppedBy === 'throttled'
            ? `Throttled after ${counts.ip} failures from this IP; no account taken over`
            : 'Correct password guessed, but MFA stopped the takeover',
      })
      report('blocked')
    }
  }

  return (
    <div className="lab-grid">
      <MockWindow url="https://shopnow.example/login" title="Sign in">
        <form
          className="login-form"
          onSubmit={(event) => {
            event.preventDefault()
            manualLogin()
          }}
        >
          <strong>ShopNow</strong>
          <label>
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
          </label>
          <label>
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" />
          </label>
          <button className="btn" type="submit">
            Sign in
          </button>
          {message && <p className="form-error">{message}</p>}
        </form>
      </MockWindow>

      <div className="lab-side">
        <h4 className="side-title">breach.txt (from another site)</h4>
        <div className="chip-list">
          {BREACH_DUMP.map(([user, pass]) => (
            <button
              key={user}
              className="chip mono"
              onClick={() => {
                setUsername(user)
                setPassword(pass)
              }}
            >
              {user}:{pass}
            </button>
          ))}
        </div>
        <button className="btn btn-danger" disabled={running} onClick={runScript}>
          {running ? 'Spraying…' : 'Run hybrid stuffing script'}
        </button>
        <div className="attempt-list">
          {attempts.map((item, index) => (
            <div key={index} className="attempt">
              <code>
                {item.user}:{item.password}
              </code>
              <StatusPill tone={toneFor(item.outcome)}>{MESSAGES[item.outcome]}</StatusPill>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
