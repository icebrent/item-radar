import type { LifecycleType } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { actionableStatuses } from '../../utils/status'
import { toItemRow } from '../../utils/viewModels'

type Filter = 'all' | 'attention' | LifecycleType
const filters: Array<{ value: Filter; label: string }> = [{ value: 'all', label: '全部' }, { value: 'attention', label: '需要留意' }, { value: 'consumable', label: '需要补货' }, { value: 'recurringActivity', label: '定期要做' }, { value: 'durable', label: '长期使用' }, { value: 'renewal', label: '到期要办' }]
Page({
  data: { query: '', filter: 'all' as Filter, filters, rows: [] as ReturnType<typeof toItemRow>[], hasData: false, hasFilter: false },
  onShow() { this.refresh() },
  onQuery(event: MiniProgramInputEvent) { this.setData({ query: event.detail.value }); this.refresh() },
  chooseFilter(event: MiniProgramTapEvent) { this.setData({ filter: event.currentTarget.dataset.value as Filter }); this.refresh() },
  clearFilter() { this.setData({ query: '', filter: 'all' }); this.refresh() },
  refresh() { const data = itemRepository.load(); const query = this.data.query.trim().toLowerCase(); const items = data.items.filter(item => { if (!item.name.toLowerCase().includes(query)) return false; if (this.data.filter === 'all') return true; if (this.data.filter === 'attention') return actionableStatuses(item, data.events, 'list').length > 0; return item.lifecycleType === this.data.filter }); this.setData({ rows: items.map(item => toItemRow(item, data)), hasData: data.items.length > 0, hasFilter: !!query || this.data.filter !== 'all' }) },
  openItem(event: MiniProgramTapEvent) { wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(event.currentTarget.dataset.id)}&source=items` }) },
})
