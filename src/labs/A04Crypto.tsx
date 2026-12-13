import { useEffect, useState } from 'react'
import { StatusPill } from '../components/labkit'
import { PBKDF2_ITERATIONS, pbkdf2, randomSalt, sha1Hex, toBase64Url } from '../lib/crypto'
import type { LabProps } from './types'

const USERS = [
  { name: 'alice', password: 'sunshine' },
  { name: 'bob', password: 'password1' },
  { name: 'carol', password: 'sunshine' },
  { name: 'dave', password: 'correct-horse-battery-staple-91' },
]

const WORDLIST = [
  '123456', 'password', '123456789', 'qwerty', 'abc123', 'password1', 'iloveyou', '111111',
  'dragon', 'monkey', 'letmein', 'football', 'baseball', 'sunshine', 'princess', 'welcome',
  'shadow', 'superman', 'trustno1', 'master', 'hello', 'freedom', 'whatever', 'qazwsx',
]

const BIG_LIST_SIZE = 10_000_000

type StoredRow = { name: string; stored: string; salt?: Uint8Array<ArrayBuffer> }
type Cracked = Record<string, string>

function formatDuration(ms: number) {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)} s`
  const hours = seconds / 3600
  if (hours < 48) return `${hours.toFixed(1)} hours`
  return `${(hours / 24).toFixed(0)} days`
}

export default function A04Crypto({ defended, report, log }: LabProps) {
  const [rows, setRows] = useState<StoredRow[] | null>(null)
  const [cracked, setCracked] = useState<Cracked>({})
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function build() {
      const built: StoredRow[] = []
      for (const user of USERS) {
        if (defended) {
          const salt = randomSalt()
          const hash = await pbkdf2(user.password, salt)
          built.push({ name: user.name, salt, stored: `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${hash}` })
        } else {
          built.push({ name: user.name, stored: await sha1Hex(user.password) })
        }
      }
      if (!cancelled) setRows(built)
    }
    build()
    return () => {
      cancelled = true
    }
  }, [defended])

  async function attackFast(table: StoredRow[]) {
    const started = performance.now()
    const found: Cracked = {}
    for (const word of WORDLIST) {
      const hash = await sha1Hex(word)
      for (const row of table) if (row.stored === hash) found[row.name] = word
    }
    const elapsed = performance.now() - started
    const perSecond = Math.round((WORDLIST.length / elapsed) * 1000)
    setCracked(found)
    setSummary(
      `Tested ${WORDLIST.length} words in ${elapsed.toFixed(1)} ms (~${perSecond.toLocaleString()} guesses/s in this browser, GPUs do billions). Cracked ${Object.keys(found).length} of ${table.length}.`,
    )
    log({ kind: 'danger', text: `Cracked ${Object.keys(found).join(', ')} with a ${WORDLIST.length}-word list` })
    if (Object.keys(found).length > 0) report('exploited')
  }

  async function attackSlow(table: StoredRow[]) {
    const target = table[0]
    const sample = WORDLIST.slice(0, 3)
    const started = performance.now()
    for (const word of sample) await pbkdf2(word, target.salt!)
    const perGuess = (performance.now() - started) / sample.length
    const fullListMs = perGuess * BIG_LIST_SIZE * table.length
    setCracked({})
    setSummary(
      `Each guess costs ${perGuess.toFixed(0)} ms per user here, and every user needs separate work because the salts differ. A ${BIG_LIST_SIZE.toLocaleString()}-word list against ${table.length} users would take ~${formatDuration(fullListMs)} on this device. Slow hashing buys time; weak passwords still need breached-password checks (A07).`,
    )
    log({ kind: 'success', text: `PBKDF2 guess cost ${perGuess.toFixed(0)} ms; bulk cracking made expensive` })
    report('blocked')
  }

  async function runAttack() {
    if (!rows) return
    setBusy(true)
    log({ kind: 'request', text: `hashcat --attack-mode 0 users.db common-passwords.txt` })
    try {
      if (defended) await attackSlow(rows)
      else await attackFast(rows)
    } finally {
      setBusy(false)
    }
  }

  const duplicate = !defended && rows && rows[0].stored === rows[2].stored

  return (
    <div className="lab-stack">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>user</th>
              <th>password_hash</th>
              <th>cracked</th>
            </tr>
          </thead>
          <tbody>
            {!rows && (
              <tr>
                <td colSpan={3} className="muted">
                  {defended ? `Hashing with PBKDF2 (${PBKDF2_ITERATIONS.toLocaleString()} iterations)…` : 'Loading…'}
                </td>
              </tr>
            )}
            {rows?.map((row) => (
              <tr key={row.name} className={cracked[row.name] ? 'is-bad' : undefined}>
                <td>{row.name}</td>
                <td>
                  <code className="hash">{row.stored}</code>
                </td>
                <td>{cracked[row.name] ? <StatusPill tone="bad">{cracked[row.name]}</StatusPill> : <span className="muted">·</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lab-actions">
        <button className="btn btn-danger" disabled={!rows || busy} onClick={runAttack}>
          {busy ? 'Cracking…' : 'Run dictionary attack'}
        </button>
        <span className="muted small">
          {defended ? 'Storage: PBKDF2-HMAC-SHA256, 16-byte random salt per user' : 'Storage: unsalted SHA-1'}
        </span>
      </div>
      {duplicate && <p className="callout">alice and carol have identical hashes, so they share a password. Crack one, get both.</p>}
      {summary && <p className="callout">{summary}</p>}
    </div>
  )
}
