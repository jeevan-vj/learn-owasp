import { useState } from 'react'
import type { CodeSample } from '../data/risks'

const KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'async', 'await', 'return', 'if', 'else', 'throw', 'new', 'try', 'catch',
  'for', 'of', 'in', 'true', 'false', 'null', 'undefined', 'import', 'export', 'from', 'type',
  'SELECT', 'FROM', 'WHERE', 'OR', 'AND', 'run', 'uses', 'steps', 'env',
])

type Piece = { text: string; kind?: 'kw' | 'str' | 'com' | 'num' }

function highlight(line: string, language: CodeSample['language']): Piece[] {
  const commentStart = language === 'yaml' || language === 'shell' ? /(^|\s)#/ : /\/\//
  const pieces: Piece[] = []
  const pattern = /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|\b\d[\d_]*\b|\b[A-Za-z_]+\b)/g
  let body = line
  let comment = ''
  const commentMatch = commentStart.exec(line)
  if (commentMatch) {
    const index = commentMatch.index + (commentMatch[1]?.length ?? 0)
    const before = line.slice(0, index)
    const quotes = (before.match(/['"`]/g) ?? []).length
    if (quotes % 2 === 0) {
      body = before
      comment = line.slice(index)
    }
  }
  let last = 0
  for (const match of body.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) pieces.push({ text: body.slice(last, index) })
    const token = match[0]
    if (/^['"`]/.test(token)) pieces.push({ text: token, kind: 'str' })
    else if (/^\d/.test(token)) pieces.push({ text: token, kind: 'num' })
    else if (KEYWORDS.has(token)) pieces.push({ text: token, kind: 'kw' })
    else pieces.push({ text: token })
    last = index + token.length
  }
  if (last < body.length) pieces.push({ text: body.slice(last) })
  if (comment) pieces.push({ text: comment, kind: 'com' })
  return pieces
}

export function CodeView({ code, language }: { code: string; language: CodeSample['language'] }) {
  return (
    <pre className="code">
      {code.split('\n').map((line, index) => (
        <span key={index} className="code-line">
          <span className="code-num">{index + 1}</span>
          <span>
            {highlight(line, language).map((piece, i) =>
              piece.kind ? (
                <span key={i} className={`tok-${piece.kind}`}>
                  {piece.text}
                </span>
              ) : (
                piece.text
              ),
            )}
          </span>
          {'\n'}
        </span>
      ))}
    </pre>
  )
}

export function CodeCompare({ sample, defended }: { sample: CodeSample; defended: boolean }) {
  const [copied, setCopied] = useState(false)
  const code = defended ? sample.fixed : sample.vulnerable

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch (error) {
      console.warn('Clipboard unavailable', error)
    }
  }

  return (
    <div className="code-compare">
      <div className="code-head">
        <span className={`pill ${defended ? 'pill-ok' : 'pill-bad'}`}>{defended ? 'Fixed' : 'Vulnerable'}</span>
        <button className="icon-btn" onClick={copy} aria-label="Copy code" title="Copy code">
          {copied ? '✓' : '⧉'}
        </button>
      </div>
      <CodeView code={code} language={sample.language} />
      <p className="muted small">The code follows the defenses switch above the lab.</p>
    </div>
  )
}
