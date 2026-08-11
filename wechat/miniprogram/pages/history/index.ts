import type { EventType } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { sortEventsByBusinessDateDesc } from '../../utils/events'
import { toEventRow } from '../../utils/viewModels'
type Filter = 'all' | EventType
const filters: Array<{ value: Filter; label: string }> = [{ value: 'all', label: '全部' }, { value: 'restock', label: '补货' }, { value: 'completed', label: '活动' }, { value: 'usage', label: '使用' }, { value: 'maintenance', label: '维护' }, { value: 'renewed', label: '续期' }]
Page({ data: { filter: 'all' as Filter, filters, rows: [] as ReturnType<typeof toEventRow>[] }, onShow() { this.refresh() }, chooseFilter(event: MiniProgramTapEvent) { this.setData({ filter: event.currentTarget.dataset.value as Filter }); this.refresh() }, refresh() { const data = itemRepository.load(); const events = [...data.events].filter(event => this.data.filter === 'all' || event.type === this.data.filter).sort(sortEventsByBusinessDateDesc); this.setData({ rows: events.map(event => toEventRow(event, data)) }) }, openItem(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}&source=history` }) }, editEvent(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/event-edit/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }) } })
