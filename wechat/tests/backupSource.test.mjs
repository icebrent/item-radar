import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

it('keeps platform backup cores and vendored pako source in sync', () => {
  expect(readFileSync('src/utils/backupCore.ts', 'utf8')).toBe(readFileSync('wechat/miniprogram/utils/backupCode.ts', 'utf8'))
  const vendor = readFileSync('wechat/miniprogram/vendor/pako.ts', 'utf8')
  const original = readFileSync('node_modules/pako/dist/pako.mjs', 'utf8')
  const clean = source => source.slice(source.indexOf('//#region')).replace(/^\/\/# sourceMappingURL=.*$/m, '').trim()
  expect(clean(vendor)).toBe(clean(original))
})
