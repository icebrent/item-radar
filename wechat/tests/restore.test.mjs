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

it('clears pending backup state only after confirmation and a successful write', async () => {
  vi.resetModules()
  let page
  const clear = vi.fn().mockImplementationOnce(() => { throw new Error('quota') }).mockReturnValue({ legacyCleared: false })
  vi.stubGlobal('wx', { showToast: vi.fn() })
  vi.stubGlobal('Page', definition => {
    page = { ...definition, setData(patch) { Object.assign(this.data, patch) } }
  })
  try {
    const { itemRepository } = await import('../miniprogram/services/itemRepository')
    vi.spyOn(itemRepository, 'clearAll').mockImplementation(clear)
    await import('../miniprogram/pages/settings/index')
    page.setData({ exportCode: 'copy', importCode: 'input', importSummary: 'summary', pendingImport: freshData(), busy: true })
    page.askClear()
    expect(page.data.confirming).toBe(false)
    page.setData({ busy: false })
    page.askClear()
    page.cancelClear()
    page.confirmClear()
    expect(clear).not.toHaveBeenCalled()
    page.askClear()
    page.confirmClear()
    expect(page.data.exportCode).toBe('copy')
    page.askClear()
    page.confirmClear()
    expect(page.data).toMatchObject({ exportCode: '', importCode: '', importSummary: '', pendingImport: null, confirmingImport: false })
    expect(wx.showToast).toHaveBeenLastCalledWith(expect.objectContaining({ icon: 'none', title: expect.stringContaining('旧版') }))
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
