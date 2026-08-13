import { lifecycleOptions } from '../../models/lifecycle'
import { itemRepository } from '../../services/itemRepository'
import { filterEventsByLifecycle, sortEventsByBusinessDateDesc, type HistoryFilter } from '../../utils/events'
import { toEventRow } from '../../utils/viewModels'

const filters = [{ value: 'all' as const, label: '全部' }, ...lifecycleOptions]

Page({
  data: { filter: 'all' as HistoryFilter, filters, rows: [] as ReturnType<typeof toEventRow>[], hasEvents: false },
  onShow() { this.refresh() },
  chooseFilter(event: MiniProgramTapEvent) { this.setData({ filter: event.currentTarget.dataset.value as HistoryFilter }); this.refresh() },
  refresh() { const data = itemRepository.load(); const events = filterEventsByLifecycle(data.events, data.items, this.data.filter).sort(sortEventsByBusinessDateDesc); this.setData({ rows: events.map(event => toEventRow(event, data)), hasEvents: data.events.length > 0 }) },
  showAll() { this.setData({ filter: 'all' }); this.refresh() },
  openItem(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}&source=history` }) },
  editEvent(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/event-edit/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }) },
})
