import { useEffect, useState } from 'react'
import { MockWindow, StatusPill } from '../components/labkit'
import { createHmacKey, decodeText, encodeText, hmacSign, hmacVerify } from '../lib/crypto'
import type { LabProps } from './types'

const INITIAL_SESSION = JSON.stringify({ user: 'alice', role: 'customer' }, null, 2)

type View = { kind: 'page'; user: string; role: string } | { kind: 'error'; status: number; message: string }

export default function A08Integrity({ defended, report, log }: LabProps) {
  const [key, setKey] = useState<CryptoKey | null>(null)
  const [cookie, setCookie] = useState<string | null>(null)
  const [draft, setDraft] = useState(INITIAL_SESSION)
  const [view, setView] = useState<View | null>(null)

  useEffect(() => {
    let cancelled = false
    async function issue() {
      const serverKey = await createHmacKey()
      const payload = encodeText(JSON.stringify(JSON.parse(INITIAL_SESSION)))
      const value = defended ? `${payload}.${await hmacSign(serverKey, payload)}` : payload
      if (cancelled) return
      setKey(serverKey)
      setCookie(value)
      setView({ kind: 'page', user: 'alice', role: 'customer' })
    }
    issue()
    return () => {
      cancelled = true
    }
  }, [defended])

  async function serverRead(value: string): Promise<View> {
    try {
      if (defended) {
        const [payload, signature = ''] = value.split('.')
        if (!key || !(await hmacVerify(key, payload, signature))) {
          return { kind: 'error', status: 401, message: 'Session signature invalid. Signed out.' }
        }
        const session = JSON.parse(decodeText(payload))
        return { kind: 'page', user: String(session.user), role: String(session.role) }
      }
      const session = JSON.parse(decodeText(value))
      return { kind: 'page', user: String(session.user), role: String(session.role) }
    } catch {
      return { kind: 'error', status: 400, message: 'Malformed session cookie' }
    }
  }

  async function saveAndReload() {
    let compact: string
    try {
      compact = JSON.stringify(JSON.parse(draft))
    } catch {
      log({ kind: 'info', text: 'That is not valid JSON yet.' })
      return
    }
    const signature = cookie?.split('.')[1]
    const value = defended ? `${encodeText(compact)}.${signature ?? ''}` : encodeText(compact)
    setCookie(value)
    log({ kind: 'request', text: `GET /account  Cookie: session=${value.slice(0, 32)}…` })
    const result = await serverRead(value)
    setView(result)
    const tampered = compact !== JSON.stringify(JSON.parse(INITIAL_SESSION))
    if (result.kind === 'page') {
      const elevated = result.role === 'admin'
      log({ kind: elevated ? 'danger' : 'response', text: `200 OK as ${result.user} (${result.role})` })
      if (elevated) report('exploited')
    } else {
      log({ kind: 'success', text: `${result.status} ${result.message}` })
      if (tampered) report('blocked')
    }
  }

  const [payloadPart, signaturePart] = (cookie ?? '').split('.')

  return (
    <div className="lab-grid">
      <MockWindow url="https://shop.example/account" title="Shop">
        {view?.kind === 'page' && (
          <div className="account-card">
            <span className="eyebrow">Signed in</span>
            <h4>
              {view.user} · {view.role}
            </h4>
            {view.role === 'admin' ? (
              <>
                <StatusPill tone="bad">Admin panel unlocked</StatusPill>
                <ul className="small">
                  <li>Refund any order</li>
                  <li>Export customer list</li>
                  <li>Change product prices</li>
                </ul>
              </>
            ) : (
              <p className="small muted">Orders · Addresses · Payment methods</p>
            )}
          </div>
        )}
        {view?.kind === 'error' && (
          <div className="http-error">
            <span className="http-code">{view.status}</span>
            <span>{view.message}</span>
          </div>
        )}
      </MockWindow>

      <div className="lab-side">
        <h4 className="side-title">DevTools · Application · Cookies</h4>
        <div className="cookie-raw">
          <span className="eyebrow">session</span>
          <code className="hash">
            {payloadPart}
            {signaturePart !== undefined && (
              <>
                .<b className="param">{signaturePart}</b>
              </>
            )}
          </code>
        </div>
        <label className="cookie-editor">
          Decoded payload (editable)
          <textarea value={draft} rows={5} spellCheck={false} onChange={(event) => setDraft(event.target.value)} />
        </label>
        <div className="lab-actions">
          <button className="btn btn-danger" onClick={() => setDraft(draft.replace(/"customer"/, '"admin"'))}>
            Set role to admin
          </button>
          <button className="btn" onClick={saveAndReload} disabled={!cookie}>
            Save cookie and reload
          </button>
        </div>
        <p className="muted small">
          {defended
            ? 'The highlighted part is an HMAC-SHA256 signature made with a key only the server holds.'
            : 'The cookie is base64url-encoded JSON. Anyone can decode and re-encode it.'}
        </p>
      </div>
    </div>
  )
}
