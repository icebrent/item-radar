import { itemRepository } from '../../services/itemRepository'
import type { AppData } from '../../models/types'
import { parseItemRadarImport } from '../../services/storage'
import { encodeBackupCode } from '../../utils/backupCode'

Page({
  data: { itemCount: 0, eventCount: 0, confirming: false, confirmingImport: false, exportCode: '', importCode: '', pendingImport: null as AppData | null },
  onShow() { this.refresh() },
  refresh() { const data = itemRepository.load(); this.setData({ itemCount: data.items.length, eventCount: data.events.length }) },
  exportBackupCode() { const code = encodeBackupCode(itemRepository.load()); this.setData({ exportCode: code }); wx.setClipboardData({ data: code, success: () => wx.showToast({ title: '备份码已复制', icon: 'success' }) }) },
  inputBackupCode(event: MiniProgramInputEvent) { this.setData({ importCode: event.detail.value }) },
  prepareImport() {
    const parsed = parseItemRadarImport(this.data.importCode)
    if (!parsed.ok) { wx.showToast({ title: parsed.reason === 'checksum' ? '备份码已损坏' : '备份无法使用', icon: 'none' }); return }
    this.setData({ pendingImport: parsed.data, confirmingImport: true })
  },
  cancelImport() { this.setData({ pendingImport: null, confirmingImport: false }) },
  confirmImport() { if (!this.data.pendingImport) return; itemRepository.replaceData(this.data.pendingImport); this.setData({ pendingImport: null, confirmingImport: false, importCode: '', exportCode: '' }); this.refresh(); wx.showToast({ title: '备份已恢复', icon: 'success' }) },
  askClear() { this.setData({ confirming: true }) }, cancelClear() { this.setData({ confirming: false }) },
  confirmClear() { itemRepository.clearAll(); this.setData({ confirming: false, exportCode: '' }); this.refresh(); wx.showToast({ title: '数据已清空', icon: 'success' }) },
})
