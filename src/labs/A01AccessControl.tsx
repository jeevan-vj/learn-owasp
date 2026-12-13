import { useState } from 'react'
import { MockWindow, StatusPill } from '../components/labkit'
import type { LabProps } from './types'

type Account = { acct: string; owner: string; name: string; balance: number; iban: string }

const SESSION: { user: string; role: 'customer' | 'admin' } = { user: 'alice', role: 'customer' }

const ACCOUNTS: Account[] = [
  { acct: '1001', owner: 'alice', name: 'Alice Moreno', balance: 2_430.12, iban: 'NZ02 1001 4410 0012' },
  { acct: '1002', owner: 'bob', name: 'Bob Tanaka', balance: 18_904.5, iban: 'NZ02 1002 8821 0457' },
  { acct: '1003', owner: 'carol', name: 'Carol Ngata', balance: 312_550, iban: 'NZ02 1003 1290 7731' },
]

const ADMIN_INFO = {
  app: 'bank-portal 4.2.0',
  users: ['alice (customer)', 'bob (customer)', 'carol (admin)'],
  featureFlags: { wireTransfersWithoutReview: false },
}

type Response =
  | { status: 200; kind: 'account'; account: Account }
  | { status: 200; kind: 'admin' }
  | { status: 403 | 404 | 400; message: string }

function handle(rawUrl: string, defended: boolean): Response {
  let url: URL
  try {
    url = new URL(rawUrl, 'https://bank.example')
  } catch {
    return { status: 400, message: 'Bad request' }
  }
  switch (url.pathname) {
    case '/app/accountInfo': {
      const account = ACCOUNTS.find((item) => item.acct === url.searchParams.get('acct'))
      if (!account) return { status: 404, message: 'Account not found' }
      if (defended && account.owner !== SESSION.user) return { status: 403, message: 'Forbidden' }
      return { status: 200, kind: 'account', account }
    }
    case '/app/admin_getappInfo':
      if (defended && SESSION.role !== 'admin') return { status: 403, message: 'Forbidden' }
      return { status: 200, kind: 'admin' }
    default:
      return { status: 404, message: 'Not found' }
  }
}

const QUICK_URLS = ['/app/accountInfo?acct=1001', '/app/accountInfo?acct=1002', '/app/admin_getappInfo']

export default function A01AccessControl({ defended, report, log }: LabProps) {
  const [url, setUrl] = useState(QUICK_URLS[0])
  const [response, setResponse] = useState<Response | null>(null)

  function send(target = url) {
    setUrl(target)
    log({ kind: 'request', text: `GET ${target}  (cookie: session=alice)` })
    const result = handle(target, defended)
    setResponse(result)

    const foreign = isForeignTarget(target)

    if ('kind' in result) {
      const what = result.kind === 'admin' ? 'admin panel' : `account ${result.account.acct} (${result.account.owner})`
      log({ kind: foreign ? 'danger' : 'response', text: `200 OK ${what}` })
      if (foreign) report('exploited')
    } else {
      log({ kind: result.status === 403 ? 'success' : 'response', text: `${result.status} ${result.message}` })
      if (result.status === 403 && foreign) report('blocked')
    }
  }

  return (
    <div className="lab-grid">
      <MockWindow url={url} onUrlChange={setUrl} onSubmit={() => send()} title="Bank URL">
        <div className="bank-header">
          <strong>Kiwi Bank Online</strong>
          <span>
            Signed in as <b>alice</b>
          </span>
        </div>
        {!response && <p className="muted">Press Go to load the page.</p>}
        {response && 'kind' in response && response.kind === 'account' && (
          <div className={`account-card${response.account.owner !== SESSION.user ? ' is-foreign' : ''}`}>
            <span className="eyebrow">Account {response.account.acct}</span>
            <h4>{response.account.name}</h4>
            <p className="account-balance">
              ${response.account.balance.toLocaleString('en-NZ', { minimumFractionDigits: 2 })}
            </p>
            <code>{response.account.iban}</code>
            {response.account.owner !== SESSION.user && <StatusPill tone="bad">Not your account</StatusPill>}
          </div>
        )}
        {response && 'kind' in response && response.kind === 'admin' && (
          <div className="account-card is-foreign">
            <span className="eyebrow">Admin · app info</span>
            <pre className="json">{JSON.stringify(ADMIN_INFO, null, 2)}</pre>
            <StatusPill tone="bad">Admin data served to a customer</StatusPill>
          </div>
        )}
        {response && !('kind' in response) && (
          <div className="http-error">
            <span className="http-code">{response.status}</span>
            <span>{response.message}</span>
          </div>
        )}
      </MockWindow>

      <div className="lab-side">
        <h4 className="side-title">Try these requests</h4>
        <div className="chip-list">
          {QUICK_URLS.map((target) => (
            <button key={target} className="chip" onClick={() => send(target)}>
              {target}
            </button>
          ))}
        </div>
        <p className="muted small">
          The bank’s menu only links to your own account. Nothing in the server stops you asking for others unless
          defenses are on.
        </p>
      </div>
    </div>
  )
}

function isForeignTarget(target: string) {
  try {
    const url = new URL(target, 'https://bank.example')
    if (url.pathname === '/app/admin_getappInfo') return true
    const account = ACCOUNTS.find((item) => item.acct === url.searchParams.get('acct'))
    return Boolean(account && account.owner !== SESSION.user)
  } catch {
    return false
  }
}
