import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runSelect, type Row } from '../src/lib/miniSql.ts'

const ROWS: Row[] = [
  { custID: 'alice', balance: 10 },
  { custID: 'bob', balance: 20 },
  { custID: 'carol', balance: null },
]

const query = (input: string) => runSelect(`SELECT * FROM accounts WHERE custID='${input}'`, ROWS)

function rowsOf(result: ReturnType<typeof runSelect>) {
  assert.ok(result.ok, result.ok ? '' : result.error)
  return result.rows.map((row) => row.custID)
}

test('a plain ID returns only that row', () => {
  assert.deepEqual(rowsOf(query('alice')), ['alice'])
})

test('tautology returns every row', () => {
  assert.deepEqual(rowsOf(query("' OR '1'='1")), ['alice', 'bob', 'carol'])
})

test('OWASP HQL payload returns every row', () => {
  assert.deepEqual(rowsOf(query("' OR custID IS NOT NULL OR custID='")), ['alice', 'bob', 'carol'])
})

test('comment truncates the rest of the query', () => {
  assert.deepEqual(rowsOf(query("bob'--")), ['bob'])
})

test('stacked statements are reported, not run', () => {
  const result = query("alice'; DROP TABLE accounts; --")
  assert.ok(result.ok)
  assert.deepEqual(result.rows.map((row) => row.custID), ['alice'])
  assert.deepEqual(result.extraStatements, ['DROP TABLE accounts'])
})

test('AND binds tighter than OR', () => {
  assert.deepEqual(rowsOf(query("x' OR custID='bob' AND '1'='2")), [])
})

test('IS NULL checks', () => {
  assert.deepEqual(rowsOf(runSelect('SELECT * FROM t WHERE balance IS NULL', ROWS)), ['carol'])
})

test('unbalanced quote is a syntax error', () => {
  const result = query("o'brien")
  assert.equal(result.ok, false)
  assert.match(result.ok ? '' : result.error, /syntax error|unterminated/)
})

test('escaped quote inside a literal', () => {
  assert.deepEqual(rowsOf(query("o''brien")), [])
})

test('unknown column is an error', () => {
  const result = query("' OR password='x")
  assert.equal(result.ok, false)
})
