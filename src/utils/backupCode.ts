const PREFIX = 'IR1'
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const MAX_DECOMPRESSED_BYTES = 20 * 1024 * 1024

export type BackupCodeDecodeResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'format' | 'checksum' | 'payload' }

function utf8Encode(value: string): Uint8Array {
  const bytes: number[] = []
  for (let index = 0; index < value.length; index += 1) {
    let code = value.charCodeAt(index)
    if (code >= 0xd800 && code <= 0xdbff && index + 1 < value.length) {
      const low = value.charCodeAt(index + 1)
      if (low >= 0xdc00 && low <= 0xdfff) { code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00); index += 1 }
    }
    if (code <= 0x7f) bytes.push(code)
    else if (code <= 0x7ff) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    else if (code <= 0xffff) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
  }
  return Uint8Array.from(bytes)
}

function utf8Decode(bytes: Uint8Array): string {
  let result = ''
  for (let index = 0; index < bytes.length;) {
    const first = bytes[index++]
    let code: number
    if (first <= 0x7f) code = first
    else if ((first & 0xe0) === 0xc0) {
      if (index >= bytes.length) throw new Error('Invalid UTF-8')
      code = ((first & 0x1f) << 6) | (bytes[index++] & 0x3f)
    } else if ((first & 0xf0) === 0xe0) {
      if (index + 1 >= bytes.length) throw new Error('Invalid UTF-8')
      code = ((first & 0x0f) << 12) | ((bytes[index++] & 0x3f) << 6) | (bytes[index++] & 0x3f)
    } else if ((first & 0xf8) === 0xf0) {
      if (index + 2 >= bytes.length) throw new Error('Invalid UTF-8')
      code = ((first & 0x07) << 18) | ((bytes[index++] & 0x3f) << 12) | ((bytes[index++] & 0x3f) << 6) | (bytes[index++] & 0x3f)
    } else throw new Error('Invalid UTF-8')
    if (code <= 0xffff) result += String.fromCharCode(code)
    else { const offset = code - 0x10000; result += String.fromCharCode(0xd800 + (offset >> 10), 0xdc00 + (offset & 0x3ff)) }
  }
  return result
}

function lzwCompress(input: Uint8Array): Uint8Array {
  if (!input.length) return new Uint8Array()
  const dictionary = new Map<string, number>()
  const codes: number[] = []
  let nextCode = 256
  let prefix = input[0]
  for (let index = 1; index < input.length; index += 1) {
    const byte = input[index]
    const key = `${prefix}:${byte}`
    const known = dictionary.get(key)
    if (known !== undefined) prefix = known
    else {
      codes.push(prefix)
      if (nextCode <= 0xffff) dictionary.set(key, nextCode++)
      prefix = byte
    }
  }
  codes.push(prefix)
  const output = new Uint8Array(codes.length * 2)
  codes.forEach((code, index) => { output[index * 2] = code >> 8; output[index * 2 + 1] = code & 0xff })
  return output
}

function lzwDecompress(input: Uint8Array): Uint8Array {
  if (!input.length || input.length % 2) throw new Error('Invalid LZW payload')
  const codes: number[] = []
  for (let index = 0; index < input.length; index += 2) codes.push((input[index] << 8) | input[index + 1])
  if (codes[0] > 255) throw new Error('Invalid first LZW code')
  const prefixes = new Uint16Array(65536)
  const suffixes = new Uint8Array(65536)
  const output: number[] = [codes[0]]
  let nextCode = 256
  let previous = codes[0]

  const expand = (code: number) => {
    const reversed: number[] = []
    let current = code
    while (current >= 256) {
      if (current >= nextCode) throw new Error('Invalid LZW dictionary reference')
      reversed.push(suffixes[current])
      current = prefixes[current]
    }
    reversed.push(current)
    reversed.reverse()
    return reversed
  }

  for (let index = 1; index < codes.length; index += 1) {
    const code = codes[index]
    const previousSequence = expand(previous)
    const sequence = code < nextCode ? expand(code) : code === nextCode ? [...previousSequence, previousSequence[0]] : (() => { throw new Error('Invalid LZW code') })()
    output.push(...sequence)
    if (output.length > MAX_DECOMPRESSED_BYTES) throw new Error('Backup payload is too large')
    if (nextCode <= 0xffff) {
      prefixes[nextCode] = previous
      suffixes[nextCode] = sequence[0]
      nextCode += 1
    }
    previous = code
  }
  return Uint8Array.from(output)
}

function base64UrlEncode(bytes: Uint8Array): string {
  let output = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]
    const second = index + 1 < bytes.length ? bytes[index + 1] : 0
    const third = index + 2 < bytes.length ? bytes[index + 2] : 0
    output += BASE64URL[first >> 2]
    output += BASE64URL[((first & 3) << 4) | (second >> 4)]
    if (index + 1 < bytes.length) output += BASE64URL[((second & 15) << 2) | (third >> 6)]
    if (index + 2 < bytes.length) output += BASE64URL[third & 63]
  }
  return output
}

function base64UrlDecode(value: string): Uint8Array {
  if (!value || value.length % 4 === 1 || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid base64url')
  const bytes: number[] = []
  for (let index = 0; index < value.length; index += 4) {
    const a = BASE64URL.indexOf(value[index])
    const b = BASE64URL.indexOf(value[index + 1])
    const c = index + 2 < value.length ? BASE64URL.indexOf(value[index + 2]) : 0
    const d = index + 3 < value.length ? BASE64URL.indexOf(value[index + 3]) : 0
    if ([a, b, c, d].some(code => code < 0)) throw new Error('Invalid base64url')
    bytes.push((a << 2) | (b >> 4))
    if (index + 2 < value.length) bytes.push(((b & 15) << 4) | (c >> 2))
    if (index + 3 < value.length) bytes.push(((c & 3) << 6) | d)
  }
  return Uint8Array.from(bytes)
}

function crc32(bytes: Uint8Array): string {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')
}

export function encodeBackupCode(value: unknown): string {
  const compressed = lzwCompress(utf8Encode(JSON.stringify(value)))
  return `${PREFIX}.${base64UrlEncode(compressed)}.${crc32(compressed)}`
}

export function decodeBackupCode(code: string): BackupCodeDecodeResult {
  const parts = code.trim().split('.')
  if (parts.length !== 3 || parts[0] !== PREFIX || !/^[0-9a-f]{8}$/i.test(parts[2])) return { ok: false, reason: 'format' }
  try {
    const compressed = base64UrlDecode(parts[1])
    if (crc32(compressed) !== parts[2].toLowerCase()) return { ok: false, reason: 'checksum' }
    return { ok: true, value: JSON.parse(utf8Decode(lzwDecompress(compressed))) }
  } catch { return { ok: false, reason: 'payload' } }
}
