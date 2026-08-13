import { itemRepository } from '../../services/itemRepository'
import { detailView } from '../../utils/viewModels'

function navigationMetrics() {
  const windowInfo = wx.getWindowInfo()
  const menuButton = wx.getMenuButtonBoundingClientRect()
  const statusBarHeight = windowInfo.statusBarHeight ?? 0
  const actionSize = 40
  const capsuleGap = Math.max(menuButton.top - statusBarHeight, 4)
  const navTop = Math.max(statusBarHeight, menuButton.top - (actionSize - menuButton.height) / 2)
  return {
    navTop: Math.round(navTop),
    navHeight: Math.ceil(navTop + actionSize + capsuleGap),
    navRightInset: Math.ceil(windowInfo.windowWidth - menuButton.left + 8),
  }
}

Page({
  data: { id: '', source: 'items', missing: false, detail: null as ReturnType<typeof detailView> | null, confirming: false, menuOpen: false, ...navigationMetrics() },
  onLoad(query: Record<string, string>) { this.setData({ id: query.id ?? '', source: query.source ?? 'items', ...navigationMetrics() }) },
  onShow() { const data = itemRepository.load(); const item = data.items.find(candidate => candidate.id === this.data.id); this.setData({ missing: !item, detail: item ? detailView(item, data) : null }) },
  editItem() { wx.navigateTo({ url: `/pages/item-edit/index?id=${encodeURIComponent(this.data.id)}` }) },
  goBack() { const pages = getCurrentPages(); if (pages.length > 1) wx.navigateBack(); else wx.switchTab({ url: `/pages/${this.data.source === 'radar' || this.data.source === 'history' ? this.data.source : 'items'}/index` }) },
  toggleMenu() { this.setData({ menuOpen: !this.data.menuOpen }) },
  editEvent(event: MiniProgramTapEvent) { if (event.currentTarget.dataset.type === 'purchased') return; wx.navigateTo({ url: `/pages/event-edit/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }) },
  askDelete() { this.setData({ confirming: true, menuOpen: false }) }, cancelDelete() { this.setData({ confirming: false }) },
  deleteItem() { itemRepository.deleteItem(this.data.id); const source = ['radar', 'history'].includes(this.data.source) ? this.data.source : 'items'; wx.showToast({ title: '物品已删除', icon: 'success' }); wx.switchTab({ url: `/pages/${source}/index` }) },
})
