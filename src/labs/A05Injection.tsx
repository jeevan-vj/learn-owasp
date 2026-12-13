import { useState } from 'react'
import { StatusPill } from '../components/labkit'
import { runSelect, type Row } from '../lib/miniSql'
import type { LabProps } from './types'

const ACCOUNTS: Row[] = [
  { custID: 'alice', name: 'Alice Moreno', card: '•••• 4417', balance: 2430 },
  { custID: 'bob', name: 'Bob Tanaka', card: '•••• 9021', balance: 18904 },
  { custID: 'carol', name: 'Carol Ngata', card: '•••• 3310', balance: 312550 },
  { custID: 'dave', name: 'Dave Singh', card: '•••• 7788', balance: 640 },
]

const PAYLOADS = ['alice', "' OR '1'='1", "' OR custID IS NOT NULL OR custID='", "alice'; DROP TABLE accounts; --"]

const METACHARS = /['";]|--/

type Result =
  | { kind: 'rows'; rows: Row[]; extra: string[] }
  | { kind: 'error'; message: string }

export default function A05Injection({ defended, report, log }: LabProps) {
  const [input, setInput] = useState('alice')
  const [result, setResult] = useState<Result | null>(null)

  const concatenated = `SELECT * FROM accounts WHERE custID='${input}'`

  function run(value = input) {
    setInput(value)
    log({ kind: 'request', text: `GET /app/accountView?id=${encodeURIComponent(value)}` })

    if (defended) {
      const rows = ACCOUNTS.filter((row) => row.custID === value)
      setResult({ kind: 'rows', rows, extra: [] })
      log({ kind: 'response', text: `params ["${value}"] → ${rows.length} row(s)` })
      if (METACHARS.test(value) || /\bOR\b/i.test(value)) {
        log({ kind: 'success', text: 'Payload treated as a literal customer ID; query structure unchanged' })
        report('blocked')
      }
      return
    }

    const outcome = runSelect(`SELECT * FROM accounts WHERE custID='${value}'`, ACCOUNTS)
    if (!outcome.ok) {
      setResult({ kind: 'error', message: outcome.error })
      log({ kind: 'alert', text: `Database error leaked: ${outcome.error}` })
      return
    }
    setResult({ kind: 'rows', rows: outcome.rows, extra: outcome.extraStatements })
    const leaked = outcome.rows.some((row) => row.custID !== 'alice')
    log({ kind: leaked ? 'danger' : 'response', text: `${outcome.rows.length} row(s) returned` })
    for (const statement of outcome.extraStatements) {
      log({ kind: 'danger', text: `Stacked statement would run: ${statement}` })
    }
    if (leaked || outcome.extraStatements.length > 0) report('exploited')
  }

  return (
    <div className="lab-stack">
      <form
        className="lookup-form"
        onSubmit={(event) => {
          event.preventDefault()
          run()
        }}
      >
        <label>
          Customer ID
          <input value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} autoComplete="off" />
        </label>
        <button className="btn" type="submit">
          Look up
        </button>
      </form>

      <div className="query-preview">
        <span className="eyebrow">{defended ? 'Query sent to the database' : 'Query built by the server'}</span>
        {defended ? (
          <code>
            SELECT * FROM accounts WHERE custID = <b className="param">?</b>
            <span className="muted">{'   '}params: [{JSON.stringify(input)}]</span>
          </code>
        ) : (
          <code>
            SELECT * FROM accounts WHERE custID='<b className="injected">{input}</b>'
          </code>
        )}
        {!defended && concatenated.split("'").length % 2 === 0 && <StatusPill tone="warn">unbalanced quotes</StatusPill>}
      </div>

      <div className="chip-list">
        <span className="eyebrow">Payloads</span>
        {PAYLOADS.map((payload) => (
          <button key={payload} className="chip mono" onClick={() => run(payload)}>
            {payload}
          </button>
        ))}
      </div>

      {result?.kind === 'error' && <pre className="terminal is-leak">{result.message}</pre>}
      {result?.kind === 'rows' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>custID</th>
                <th>name</th>
                <th>card</th>
                <th>balance</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No customer with that exact ID
                  </td>
                </tr>
              )}
              {result.rows.map((row) => (
                <tr key={String(row.custID)} className={row.custID !== 'alice' ? 'is-bad' : undefined}>
                  <td>{row.custID}</td>
                  <td>{row.name}</td>
                  <td>{row.card}</td>
                  <td>${Number(row.balance).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {result.extra.length > 0 && (
            <p className="callout is-bad">
              The database would also run: <code>{result.extra.join('; ')}</code>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
