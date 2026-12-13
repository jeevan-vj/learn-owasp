const encoder = new TextEncoder()

export function toHex(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function toBase64Url(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  const binary = atob(padded)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

export function encodeText(text: string) {
  return toBase64Url(encoder.encode(text))
}

export function decodeText(value: string) {
  return new TextDecoder().decode(fromBase64Url(value))
}

export async function sha1Hex(text: string) {
  return toHex(await crypto.subtle.digest('SHA-1', encoder.encode(text)))
}

export const PBKDF2_ITERATIONS = 600_000

export async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return toBase64Url(bits)
}

export function randomSalt() {
  return crypto.getRandomValues(new Uint8Array(16))
}

export async function createHmacKey() {
  return crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function hmacSign(key: CryptoKey, text: string) {
  return toBase64Url(await crypto.subtle.sign('HMAC', key, encoder.encode(text)))
}

export async function hmacVerify(key: CryptoKey, text: string, signature: string) {
  try {
    return await crypto.subtle.verify('HMAC', key, fromBase64Url(signature), encoder.encode(text))
  } catch {
    return false
  }
}
