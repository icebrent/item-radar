import { expect, it, vi } from 'vitest'
import { freshData } from '../../src/services/storage'
import { encodeBackupCode } from '../../src/utils/backupCode'
import { itemRepository } from '../miniprogram/services/itemRepository'

it('requires confirmation before replacing WeChat data with a Web backup', async () => {
  let page
  const replace = vi.spyOn(itemRepository, 'replaceData').mockImplementation(() => {})
  vi.spyOn(itemRepository, 'load').mockReturnValue(freshData())
  vi.stubGlobal('wx', { showToast: vi.fn() })
  vi.stubGlobal('Page', definition => {
    page = { ...definition, setData(patch) { Object.assign(this.data, patch) } }
  })
  try {
    await import('../miniprogram/pages/settings/index')
    const data = freshData()
    page.data.importCode = await encodeBackupCode(data)
    await page.prepareImport()
    expect(page.data.confirmingImport).toBe(true)
    page.cancelImport()
    page.confirmImport()
    expect(replace).not.toHaveBeenCalled()
    await page.prepareImport()
    page.confirmImport()
    expect(replace).toHaveBeenCalledWith(data)
    page.data.importCode = 'B1I.broken'
    await page.prepareImport()
    page.confirmImport()
    expect(replace).toHaveBeenCalledTimes(1)
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
