export type Row = Record<string, string | number | null>

export type QueryResult =
  | { ok: true; rows: Row[]; extraStatements: string[] }
  | { ok: false; error: string }

type Token =
  | { type: 'string'; value: string }
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'keyword'; value: 'OR' | 'AND' | 'NOT' | 'IS' | 'NULL' }
  | { type: 'op'; value: '=' | '!=' | '<>' | '(' | ')' }

const KEYWORDS = new Set(['OR', 'AND', 'NOT', 'IS', 'NULL'])

class SqlError extends Error {}

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const char = source[i]
    if (/\s/.test(char)) {
      i++
      continue
    }
    if (char === "'") {
      let value = ''
      i++
      for (;;) {
        if (i >= source.length) throw new SqlError(`unterminated quoted string at or near "'${value}"`)
        if (source[i] === "'" && source[i + 1] === "'") {
          value += "'"
          i += 2
          continue
        }
        if (source[i] === "'") {
          i++
          break
        }
        value += source[i++]
      }
      tokens.push({ type: 'string', value })
      continue
    }
    if (/[0-9]/.test(char)) {
      const match = /^[0-9]+(\.[0-9]+)?/.exec(source.slice(i))!
      tokens.push({ type: 'number', value: Number(match[0]) })
      i += match[0].length
      continue
    }
    if (/[A-Za-z_]/.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i))!
      const upper = match[0].toUpperCase()
      if (KEYWORDS.has(upper)) tokens.push({ type: 'keyword', value: upper as 'OR' | 'AND' | 'NOT' | 'IS' | 'NULL' })
      else tokens.push({ type: 'ident', value: match[0] })
      i += match[0].length
      continue
    }
    const two = source.slice(i, i + 2)
    if (two === '!=' || two === '<>') {
      tokens.push({ type: 'op', value: two })
      i += 2
      continue
    }
    if (char === '=' || char === '(' || char === ')') {
      tokens.push({ type: 'op', value: char })
      i++
      continue
    }
    throw new SqlError(`syntax error at or near "${char}"`)
  }
  return tokens
}

type Value = string | number | null
type Expr = (row: Row) => Value | boolean

function parseWhere(tokens: Token[]): Expr {
  let position = 0
  const peek = () => tokens[position]
  const isKeyword = (value: string) => peek()?.type === 'keyword' && peek()!.value === value
  const isOp = (value: string) => peek()?.type === 'op' && peek()!.value === value

  function operand(): (row: Row) => Value {
    const token = tokens[position++]
    if (!token) throw new SqlError('syntax error at end of input')
    switch (token.type) {
      case 'string':
      case 'number':
        return () => token.value
      case 'ident': {
        const column = token.value.toLowerCase()
        return (row) => {
          const key = Object.keys(row).find((name) => name.toLowerCase() === column)
          if (!key) throw new SqlError(`column "${token.value}" does not exist`)
          return row[key]
        }
      }
      case 'keyword':
        if (token.value === 'NULL') return () => null
        throw new SqlError(`syntax error at or near "${token.value}"`)
      case 'op':
        throw new SqlError(`syntax error at or near "${token.value}"`)
      default: {
        const unreachable: never = token
        throw new SqlError(`unexpected token ${JSON.stringify(unreachable)}`)
      }
    }
  }

  function comparison(): Expr {
    if (isOp('(')) {
      position++
      const inner = orExpr()
      if (!isOp(')')) throw new SqlError('syntax error: missing ")"')
      position++
      return inner
    }
    const left = operand()
    if (isKeyword('IS')) {
      position++
      const negate = isKeyword('NOT')
      if (negate) position++
      if (!isKeyword('NULL')) throw new SqlError('syntax error: expected NULL after IS')
      position++
      return (row) => (left(row) === null) !== negate
    }
    const token = peek()
    if (token?.type === 'op' && token.value !== '(' && token.value !== ')') {
      position++
      const right = operand()
      const equal = token.value === '='
      return (row) => {
        const a = left(row)
        const b = right(row)
        if (a === null || b === null) return false
        return (String(a) === String(b)) === equal
      }
    }
    return (row) => Boolean(left(row))
  }

  function notExpr(): Expr {
    if (isKeyword('NOT')) {
      position++
      const inner = notExpr()
      return (row) => !inner(row)
    }
    return comparison()
  }

  function andExpr(): Expr {
    let left = notExpr()
    while (isKeyword('AND')) {
      position++
      const a = left
      const b = notExpr()
      left = (row) => Boolean(a(row)) && Boolean(b(row))
    }
    return left
  }

  function orExpr(): Expr {
    let left = andExpr()
    while (isKeyword('OR')) {
      position++
      const a = left
      const b = andExpr()
      left = (row) => Boolean(a(row)) || Boolean(b(row))
    }
    return left
  }

  const expression = orExpr()
  if (position < tokens.length) {
    const token = tokens[position]
    throw new SqlError(`syntax error at or near "${String(token.value)}"`)
  }
  return expression
}

function stripComment(sql: string) {
  let inString = false
  for (let i = 0; i < sql.length; i++) {
    if (sql[i] === "'") inString = !inString
    if (!inString && sql[i] === '-' && sql[i + 1] === '-') return sql.slice(0, i)
  }
  return sql
}

function splitStatements(sql: string) {
  const statements: string[] = []
  let inString = false
  let current = ''
  for (const char of sql) {
    if (char === "'") inString = !inString
    if (char === ';' && !inString) {
      statements.push(current)
      current = ''
      continue
    }
    current += char
  }
  statements.push(current)
  return statements.map((statement) => statement.trim()).filter(Boolean)
}

/** Runs `SELECT * FROM <table> WHERE ...` against in-memory rows. Later statements are reported, never run. */
export function runSelect(sql: string, rows: Row[]): QueryResult {
  try {
    const [first, ...rest] = splitStatements(stripComment(sql))
    const match = /^SELECT\s+\*\s+FROM\s+\w+\s+WHERE\s+([\s\S]*)$/i.exec(first ?? '')
    if (!match) throw new SqlError('only SELECT * FROM … WHERE … is supported in this lab')
    const where = parseWhere(tokenize(match[1]))
    return { ok: true, rows: rows.filter((row) => Boolean(where(row))), extraStatements: rest }
  } catch (error) {
    if (error instanceof SqlError) return { ok: false, error: `ERROR: ${error.message}` }
    throw error
  }
}
