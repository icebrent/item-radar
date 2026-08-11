import { itemRepository } from '../../services/itemRepository'
import { detailView } from '../../utils/viewModels'
Page({
  data: { id: '', source: 'items', missing: false, detail: null as ReturnType<typeof detailView> | null, confirming: false },
  onLoad(query: Record<string, string>) { this.setData({ id: query.id ?? '', source: query.source ?? 'items' }) },
  onShow() { const data = itemRepository.load(); const item = data.items.find(candidate => candidate.id === this.data.id); this.setData({ missing: !item, detail: item ? detailView(item, data) : null }); if (item) wx.setNavigationBarTitle({ title: item.name }) },
  editItem() { wx.navigateTo({ url: `/pages/item-edit/index?id=${encodeURIComponent(this.data.id)}` }) },
  addActivity() { wx.navigateTo({ url: `/pages/event-edit/index?itemId=${encodeURIComponent(this.data.id)}&mode=new` }) },
  editEvent(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/event-edit/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }) },
  askDelete() { this.setData({ confirming: true }) }, cancelDelete() { this.setData({ confirming: false }) },
  deleteItem() { itemRepository.deleteItem(this.data.id); const source = ['radar', 'history'].includes(this.data.source) ? this.data.source : 'items'; wx.showToast({ title: '物品已删除', icon: 'success' }); wx.switchTab({ url: `/pages/${source}/index` }) },
})
