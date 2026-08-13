import { itemRepository } from '../../services/itemRepository'
import { detailView } from '../../utils/viewModels'
Page({
  data: { id: '', source: 'items', missing: false, detail: null as ReturnType<typeof detailView> | null, confirming: false, menuOpen: false },
  onLoad(query: Record<string, string>) { this.setData({ id: query.id ?? '', source: query.source ?? 'items' }) },
  onShow() { const data = itemRepository.load(); const item = data.items.find(candidate => candidate.id === this.data.id); this.setData({ missing: !item, detail: item ? detailView(item, data) : null }); if (item) wx.setNavigationBarTitle({ title: item.name }) },
  editItem() { wx.navigateTo({ url: `/pages/item-edit/index?id=${encodeURIComponent(this.data.id)}` }) },
  goBack() { const pages = getCurrentPages(); if (pages.length > 1) wx.navigateBack(); else wx.switchTab({ url: `/pages/${this.data.source === 'radar' || this.data.source === 'history' ? this.data.source : 'items'}/index` }) },
  toggleMenu() { this.setData({ menuOpen: !this.data.menuOpen }) },
  editEvent(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/event-edit/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }) },
  askDelete() { this.setData({ confirming: true, menuOpen: false }) }, cancelDelete() { this.setData({ confirming: false }) },
  deleteItem() { itemRepository.deleteItem(this.data.id); const source = ['radar', 'history'].includes(this.data.source) ? this.data.source : 'items'; wx.showToast({ title: '物品已删除', icon: 'success' }); wx.switchTab({ url: `/pages/${source}/index` }) },
})
