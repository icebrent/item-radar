import { itemRepository } from '../../services/itemRepository'
import type { AppData } from '../../models/types'
import { isAppData, parseItemRadarImport } from '../../services/storage'
import { encodeBackupCode } from '../../utils/backupCode'

Page({
  data: { itemCount: 0, eventCount: 0, busy: false, importSummary: '', confirming: false, confirmingImport: false, exportCode: '', importCode: '', pendingImport: null as AppData | null },
  onShow() { this.refresh() },
  refresh() { const data = itemRepository.load(); this.setData({ itemCount: data.items.length, eventCount: data.events.length }) },
  async exportBackupCode() {
    if (this.data.busy) return
    this.setData({ busy: true })
    try {
      const data = itemRepository.load()
      if (!isAppData(data)) throw new Error('schema')
      const code = await encodeBackupCode(data)
      this.setData({ exportCode: code })
      wx.setClipboardData({ data: code, success: () => wx.showToast({ title: '备份码已复制', icon: 'success' }), fail: () => wx.showToast({ title: '请手动复制备份码', icon: 'none' }) })
    } catch { wx.showToast({ title: '备份生成失败或超限', icon: 'none' }) }
    finally { this.setData({ busy: false }) }
  },
  inputBackupCode(event: MiniProgramInputEvent) { this.setData({ importCode: event.detail.value }) },
  async prepareImport() {
    if (this.data.busy) return
    this.setData({ busy: true })
    const parsed = await parseItemRadarImport(this.data.importCode)
    this.setData({ busy: false })
    if (!parsed.ok) { wx.showToast({ title: parsed.reason === 'checksum' ? '备份码已损坏' : '备份无法使用', icon: 'none' }); return }
    this.setData({ pendingImport: parsed.data, confirmingImport: true, importSummary: `备份包含 ${parsed.data.items.length} 个物品、${parsed.data.events.length} 条记录和 ${parsed.data.templates.length} 个模板。确认后替换当前全部数据。` })
  },
  cancelImport() { this.setData({ pendingImport: null, confirmingImport: false }) },
  confirmImport() {
    if (!this.data.pendingImport) return
    try { itemRepository.replaceData(this.data.pendingImport) }
    catch { wx.showToast({ title: '保存失败，原数据未替换', icon: 'none' }); return }
    this.setData({ pendingImport: null, confirmingImport: false, importCode: '', exportCode: '' })
    this.refresh()
    wx.showToast({ title: '备份已恢复', icon: 'success' })
  },
  askClear() { if (!this.data.busy) this.setData({ confirming: true }) },
  cancelClear() { this.setData({ confirming: false }) },
  confirmClear() {
    if (this.data.busy || !this.data.confirming) return
    this.setData({ confirming: false })
    let result
    try { result = itemRepository.clearAll() }
    catch { wx.showToast({ title: '保存失败，数据未清空', icon: 'none' }); return }
    this.setData({
      itemCount: 0, eventCount: 0, exportCode: '', importCode: '',
      pendingImport: null, confirmingImport: false, importSummary: '',
    })
    if (result.legacyCleared) wx.showToast({ title: '数据已清空', icon: 'success' })
    else wx.showToast({ title: '旧版存档清除失败，请重试', icon: 'none' })
  },
})
