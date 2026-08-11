import { itemRepository } from '../../services/itemRepository'
import { radarRows, recentEvents } from '../../utils/viewModels'

Page({
  data: { heroExpanded: false, expandedId: '', attentionCount: 0, groups: [] as Array<{ title: string; rows: ReturnType<typeof radarRows> }>, recent: [] as ReturnType<typeof recentEvents> },
  onShow() { const data = itemRepository.load(); const rows = radarRows(data); const definitions = [{ title: '到期事项', severities: ['overdue', 'soon'] }, { title: '超过建议周期', severities: ['cycleDue'] }, { title: '接近建议周期', severities: ['cycleSoon'] }, { title: '值得检查', severities: ['check'] }]; this.setData({ attentionCount: rows.length, groups: definitions.map(group => ({ title: group.title, rows: rows.filter(row => group.severities.includes(row.severity)) })).filter(group => group.rows.length), recent: recentEvents(data) }) },
  toggleHero() { this.setData({ heroExpanded: !this.data.heroExpanded }) },
  toggleStatus(event: MiniProgramTapEvent) { const id = event.currentTarget.dataset.id; this.setData({ expandedId: this.data.expandedId === id ? '' : id }) },
  openItem(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}&source=radar` }) },
})
