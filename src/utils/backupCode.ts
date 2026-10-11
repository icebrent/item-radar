import * as core from './backupCore'
export { MAX_BACKUP_CODE_CHARS, MAX_GZIP_BYTES, MAX_JSON_BYTES } from './backupCore'
export type { BackupCodeDecodeResult } from './backupCore'

async function transform(bytes: Uint8Array, decompress: boolean): Promise<Uint8Array> {
  const stream = decompress ? new DecompressionStream('gzip') : new CompressionStream('gzip')
  const reader = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(stream).getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > (decompress ? core.MAX_JSON_BYTES : core.MAX_GZIP_BYTES)) throw new Error('size')
      chunks.push(value)
    }
  } catch (error) {
    await reader.cancel().catch(() => {})
    if (error instanceof Error && error.message === 'size') throw error
    throw new Error('checksum')
  } finally { reader.releaseLock() }
  const output = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
  return output
}

export function browserCodec(): core.GzipCodec {
  let compress = core.fallbackCodec.compress
  let decompress = core.fallbackCodec.decompress
  if (typeof CompressionStream !== 'undefined') {
    try { new CompressionStream('gzip'); compress = bytes => transform(bytes, false) } catch { /* use fallback */ }
  }
  if (typeof DecompressionStream !== 'undefined') {
    try { new DecompressionStream('gzip'); decompress = bytes => transform(bytes, true) } catch { /* use fallback */ }
  }
  return { compress, decompress }
}
export const encodeBackupCode = (value: unknown) => core.encodeBackupCode(value, browserCodec())
export const encodeBackupFile = (value: unknown) => core.encodeBackupFile(value, browserCodec())
export const decodeBackupCode = (code: string) => core.decodeBackupCode(code, browserCodec())
export const decodeBackupFile = (bytes: Uint8Array) => core.decodeBackupFile(bytes, browserCodec())
