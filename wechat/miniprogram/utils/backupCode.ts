import { gzip, Inflate } from './gzipBackend'

export const MAX_BACKUP_CODE_CHARS = 7_000_000
export const MAX_JSON_BYTES = 5 * 1024 * 1024
export const MAX_GZIP_BYTES = Math.floor((MAX_BACKUP_CODE_CHARS - 4) * 3 / 4)
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export type BackupCodeDecodeResult = { ok: true; value: unknown } | { ok: false; reason: 'format' | 'checksum' | 'payload' | 'schema' | 'size' }
export interface GzipCodec {
  compress(bytes: Uint8Array): Promise<Uint8Array>
  decompress(bytes: Uint8Array): Promise<Uint8Array>
}
export const fallbackCodec: GzipCodec = {
  async compress(bytes) { return gzip(bytes) },
  async decompress(bytes) {
    const chunks: Uint8Array[] = []
    let size = 0
    const inflater = new Inflate({ windowBits: 31, chunkSize: 65536 })
    inflater.onData = chunk => {
      size += chunk.length
      if (size > MAX_JSON_BYTES) throw new Error('size')
      chunks.push(chunk)
    }
    if (!inflater.push(bytes, true) || inflater.err || !inflater.ended) throw new Error('checksum')
    const output = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
    return output
  },
}
export function base64UrlEncode(bytes: Uint8Array): string {
  const chunks: string[] = []
  for (let start = 0; start < bytes.length; start += 12288) {
    let output = ''
    for (let i = start; i < Math.min(start + 12288, bytes.length); i += 3) {
      const a = bytes[i], b = bytes[i + 1] ?? 0, c = bytes[i + 2] ?? 0
      output += BASE64URL[a >> 2] + BASE64URL[((a & 3) << 4) | (b >> 4)]
      if (i + 1 < bytes.length) output += BASE64URL[((b & 15) << 2) | (c >> 6)]
      if (i + 2 < bytes.length) output += BASE64URL[c & 63]
    }
    chunks.push(output)
  }
  return chunks.join('')
}
function base64UrlDecode(value: string): Uint8Array {
  if (!value || value.length % 4 === 1 || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('format')
  const bytes = new Uint8Array(Math.floor(value.length * 3 / 4))
  let offset = 0
  for (let i = 0; i < value.length; i += 4) {
    const a = BASE64URL.indexOf(value[i]), b = BASE64URL.indexOf(value[i + 1])
    const c = i + 2 < value.length ? BASE64URL.indexOf(value[i + 2]) : 0
    const d = i + 3 < value.length ? BASE64URL.indexOf(value[i + 3]) : 0
    if ((i + 2 === value.length && (b & 15)) || (i + 3 === value.length && (c & 3))) throw new Error('format')
    bytes[offset++] = (a << 2) | (b >> 4)
    if (i + 2 < value.length) bytes[offset++] = ((b & 15) << 4) | (c >> 2)
    if (i + 3 < value.length) bytes[offset++] = ((c & 3) << 6) | d
  }
  return bytes
}
function utf8Encode(text: string): Uint8Array {
  // Bound the working buffer as well as the final JSON bytes, without relying on TextEncoder.
  const bytes = new Uint8Array(Math.min(text.length * 3, MAX_JSON_BYTES + 1))
  let offset = 0
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      const low = text.charCodeAt(++i)
      if (!(low >= 0xdc00 && low <= 0xdfff)) throw new Error('payload')
      code = 0x10000 + ((code - 0xd800) << 10) + low - 0xdc00
    } else if (code >= 0xdc00 && code <= 0xdfff) throw new Error('payload')
    const length = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
    if (offset + length > MAX_JSON_BYTES) throw new Error('size')
    if (length === 1) bytes[offset++] = code
    else {
      if (length === 2) bytes[offset++] = 0xc0 | (code >> 6)
      else if (length === 3) { bytes[offset++] = 0xe0 | (code >> 12); bytes[offset++] = 0x80 | ((code >> 6) & 63) }
      else { bytes[offset++] = 0xf0 | (code >> 18); bytes[offset++] = 0x80 | ((code >> 12) & 63); bytes[offset++] = 0x80 | ((code >> 6) & 63) }
      bytes[offset++] = 0x80 | (code & 63)
    }
  }
  return bytes.slice(0, offset)
}
function utf8Decode(bytes: Uint8Array): string {
  const chunks: string[] = []
  for (let start = 0; start < bytes.length; start += 8192) {
    let text = ''
    for (let i = start; i < Math.min(start + 8192, bytes.length); i++) text += '%' + bytes[i].toString(16).padStart(2, '0')
    chunks.push(text)
  }
  return decodeURIComponent(chunks.join(''))
}
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}
function validateGzip(bytes: Uint8Array) {
  if (bytes.length > MAX_GZIP_BYTES) throw new Error('size')
  if (bytes.length < 18 || bytes[0] !== 31 || bytes[1] !== 139 || bytes[2] !== 8 || (bytes[3] & 0xe0)) throw new Error('format')
}
export async function encodeBackupFile(value: unknown, codec = fallbackCodec): Promise<Uint8Array> {
  if ((value as { schemaVersion?: unknown } | null)?.schemaVersion !== 4) throw new Error('schema')
  const json = JSON.stringify({ format: 'AULOS_BACKUP', version: 1, app: 'item-radar', schemaVersion: 4, exportedAt: new Date().toISOString(), data: value })
  if (json.length > MAX_JSON_BYTES) throw new Error('size')
  const bytes = utf8Encode(json)
  if (bytes.length > MAX_JSON_BYTES) throw new Error('size')
  const compressed = await codec.compress(bytes)
  validateGzip(compressed)
  return compressed
}
export async function encodeBackupCode(value: unknown, codec = fallbackCodec): Promise<string> {
  const code = 'B1I.' + base64UrlEncode(await encodeBackupFile(value, codec))
  if (code.length > MAX_BACKUP_CODE_CHARS) throw new Error('size')
  return code
}
export async function decodeBackupFile(bytes: Uint8Array, codec = fallbackCodec): Promise<BackupCodeDecodeResult> {
  try {
    validateGzip(bytes)
    const output = await codec.decompress(bytes)
    if (output.length > MAX_JSON_BYTES) throw new Error('size')
    const trailer = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - 8, 8)
    if (trailer.getUint32(0, true) !== crc32(output) || trailer.getUint32(4, true) !== output.length) throw new Error('checksum')
    const envelope = JSON.parse(utf8Decode(output))
    if (!envelope || envelope.format !== 'AULOS_BACKUP' || envelope.version !== 1 || envelope.app !== 'item-radar' ||
      typeof envelope.exportedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(envelope.exportedAt) ||
      !Number.isFinite(Date.parse(envelope.exportedAt)) || new Date(envelope.exportedAt).toISOString() !== envelope.exportedAt ||
      !Object.prototype.hasOwnProperty.call(envelope, 'data')) return { ok: false, reason: 'format' }
    if (envelope.schemaVersion !== 4 || envelope.data?.schemaVersion !== 4) return { ok: false, reason: 'schema' }
    return { ok: true, value: envelope.data }
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    return { ok: false, reason: message === 'size' || message === 'format' || message === 'checksum' ? message : 'payload' }
  }
}
export async function decodeBackupCode(code: string, codec = fallbackCodec): Promise<BackupCodeDecodeResult> {
  if (code.length > MAX_BACKUP_CODE_CHARS) return { ok: false, reason: 'size' }
  const trimmed = code.trim()
  if (!trimmed.startsWith('B1I.')) return { ok: false, reason: 'format' }
  try { return await decodeBackupFile(base64UrlDecode(trimmed.slice(4)), codec) }
  catch { return { ok: false, reason: 'format' } }
}
