import { useState } from 'react'
import { StatusPill } from '../components/labkit'
import { sleep } from '../lib/sleep'
import type { LabProps } from './types'

const FRAUD_LIMIT = 500
const STEPS = ['Fraud check', 'Debit sender', 'Credit merchant', 'Write ledger'] as const
type DropPoint = 'none' | 'after-debit' | 'after-credit'
type StepState = 'idle' | 'running' | 'done' | 'failed' | 'skipped' | 'rolled-back'

type Books = { sender: number; merchant: number; ledger: number }
const START: Books = { sender: 1000, merchant: 0, ledger: 0 }

class NetworkDropped extends Error {}

export default function A10Exceptions({ defended, report, log }: LabProps) {
  const [amount, setAmount] = useState(400)
  const [fraudTimeout, setFraudTimeout] = useState(false)
  const [drop, setDrop] = useState<DropPoint>('none')
  const [books, setBooks] = useState<Books>(START)
  const [steps, setSteps] = useState<StepState[]>(STEPS.map(() => 'idle'))
  const [running, setRunning] = useState(false)
  const [processedKeys] = useState(() => new Set<string>())

  const balanced = books.sender + books.merchant === START.sender + START.merchant && books.ledger === books.merchant

  async function transfer() {
    setRunning(true)
    const chaos = fraudTimeout || drop !== 'none'
    const working: Books = { ...books }
    const stepState: StepState[] = STEPS.map(() => 'idle')
    const paint = async (index: number, state: StepState) => {
      stepState[index] = state
      setSteps([...stepState])
      await sleep(260)
    }
    const idempotencyKey = crypto.randomUUID()
    let flaggedButApproved = false

    async function attemptOnce(isRetry: boolean) {
      if (defended && processedKeys.has(idempotencyKey)) {
        log({ kind: 'success', text: `Retry with key ${idempotencyKey.slice(0, 8)} already processed; returning stored result` })
        return
      }
      log({ kind: 'request', text: `POST /transfers {"amount":${amount}}${isRetry ? '  (automatic retry)' : ''}` })

      await paint(0, 'running')
      let allowed: boolean
      if (fraudTimeout) {
        log({ kind: 'alert', text: 'fraud-service: timeout after 3000 ms' })
        allowed = !defended
        if (!defended) log({ kind: 'danger', text: 'catch {} swallowed the timeout; transfer allowed (fail open)' })
      } else {
        allowed = amount <= FRAUD_LIMIT
      }
      if (!allowed) {
        await paint(0, 'failed')
        const reason = fraudTimeout ? 'fraud check unavailable, failing closed' : `over the $${FRAUD_LIMIT} review limit`
        log({ kind: defended && chaos ? 'success' : 'response', text: `402 Transfer declined: ${reason}` })
        throw new Error('declined')
      }
      if (amount > working.sender) {
        await paint(0, 'failed')
        log({ kind: 'response', text: '402 Insufficient funds. Reset balances to try again.' })
        throw new Error('insufficient funds')
      }
      if (amount > FRAUD_LIMIT) flaggedButApproved = true
      await paint(0, 'done')

      const snapshot = { ...working }
      try {
        await paint(1, 'running')
        working.sender -= amount
        setBooks({ ...working })
        await paint(1, 'done')
        if (drop === 'after-debit' && !isRetry) throw new NetworkDropped()

        await paint(2, 'running')
        working.merchant += amount
        setBooks({ ...working })
        await paint(2, 'done')
        if (drop === 'after-credit' && !isRetry) throw new NetworkDropped()

        await paint(3, 'running')
        working.ledger += amount
        setBooks({ ...working })
        await paint(3, 'done')
        if (defended) processedKeys.add(idempotencyKey)
        log({ kind: 'response', text: '201 Transfer complete' })
      } catch (error) {
        if (!(error instanceof NetworkDropped)) throw error
        log({ kind: 'alert', text: 'Connection reset by peer' })
        if (defended) {
          Object.assign(working, snapshot)
          setBooks({ ...working })
          for (let index = 1; index < STEPS.length; index++) stepState[index] = 'rolled-back'
          setSteps([...stepState])
          log({ kind: 'success', text: 'Transaction rolled back; nothing half-done' })
        } else {
          for (let index = 1; index < STEPS.length; index++) if (stepState[index] === 'idle') stepState[index] = 'skipped'
          setSteps([...stepState])
          log({ kind: 'danger', text: 'No rollback: completed steps stay applied' })
        }
        throw error
      }
    }

    try {
      await attemptOnce(false)
    } catch (error) {
      if (error instanceof NetworkDropped) {
        await sleep(400)
        setSteps(STEPS.map(() => 'idle'))
        try {
          await attemptOnce(true)
        } catch {
          // the retry's own failure is already logged
        }
      }
    }

    const consistent =
      working.sender + working.merchant === START.sender + START.merchant && working.ledger === working.merchant
    setRunning(false)

    if (!defended && (flaggedButApproved || !consistent)) {
      log({
        kind: 'danger',
        text: !consistent
          ? `Books broken: sender $${working.sender}, merchant $${working.merchant}, ledger $${working.ledger}`
          : `Flagged $${amount} transfer approved because the fraud check failed open`,
      })
      report('exploited')
    }
    if (defended && chaos && consistent && !flaggedButApproved) report('blocked')
  }

  function reset() {
    setBooks(START)
    setSteps(STEPS.map(() => 'idle'))
    processedKeys.clear()
  }

  return (
    <div className="lab-grid">
      <div className="lab-col">
        <ol className="pipeline">
          {STEPS.map((step, index) => (
            <li key={step} className={`step is-${steps[index]}`}>
              <span className="step-index">{index + 1}</span>
              <span>{step}</span>
              <small>{steps[index] === 'idle' ? '' : steps[index].replace('-', ' ')}</small>
            </li>
          ))}
        </ol>
        <div className="books">
          <div>
            <span className="eyebrow">Sender</span>
            <b>${books.sender}</b>
          </div>
          <div>
            <span className="eyebrow">Merchant (you)</span>
            <b>${books.merchant}</b>
          </div>
          <div>
            <span className="eyebrow">Ledger total</span>
            <b>${books.ledger}</b>
          </div>
          {balanced ? <StatusPill tone="ok">Books balance</StatusPill> : <StatusPill tone="bad">Books do not balance</StatusPill>}
        </div>
      </div>

      <div className="lab-side">
        <h4 className="side-title">Transfer</h4>
        <label className="slider">
          Amount <b>${amount}</b> {amount > FRAUD_LIMIT && <StatusPill tone="warn">needs fraud review</StatusPill>}
          <input type="range" min={50} max={1000} step={50} value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
        </label>

        <h4 className="side-title">Chaos controls (attacker)</h4>
        <label className="check">
          <input type="checkbox" checked={fraudTimeout} onChange={(event) => setFraudTimeout(event.target.checked)} />
          Flood the fraud service so it times out
        </label>
        <label className="select">
          Drop the connection
          <select value={drop} onChange={(event) => setDrop(event.target.value as DropPoint)}>
            <option value="none">never</option>
            <option value="after-debit">after the debit</option>
            <option value="after-credit">after the credit</option>
          </select>
        </label>
        <div className="lab-actions">
          <button className="btn btn-danger" disabled={running} onClick={transfer}>
            {running ? 'Processing…' : 'Send transfer'}
          </button>
          <button className="btn btn-ghost" disabled={running} onClick={reset}>
            Reset balances
          </button>
        </div>
      </div>
    </div>
  )
}
