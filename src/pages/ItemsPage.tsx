import { ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, CategoryIcon, EmptyState, LifecycleTag, SegmentedTabs, SeverityBadge } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { LifecycleType } from '../models/types'
import { actionableStatuses, mainStatus } from '../utils/status'

type Filter = 'all' | 'attention' | LifecycleType
const options: { value: Filter; label: string }[] = [{ value: 'all', label: '全部' }, { value: 'attention', label: '需要关注' }, { value: 'consumable', label: '消耗品' }, { value: 'recurringActivity', label: '周期活动' }, { value: 'durable', label: '长期持有' }, { value: 'renewal', label: '到期事项' }]

export function ItemsPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const { data } = useAppData()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const items = useMemo(() => data.items.filter(item => {
    if (!item.name.toLowerCase().includes(query.trim().toLowerCase())) return false
    if (filter === 'all') return true
    if (filter === 'attention') return actionableStatuses(item, data.events, 'list').length > 0
    return item.lifecycleType === filter
  }), [data.items, data.events, filter, query])
  const hasFilter = !!query.trim() || filter !== 'all'
  return <div className="page">
    <PageHeader eyebrow="ITEMS" title="物品" description="每个物品都有独立规则，并持续积累活动记录。" />
    <div className="search-box"><Search size={18} /><input aria-label="搜索物品" placeholder="按物品名称搜索" value={query} onChange={event => setQuery(event.target.value)} /></div>
    <SegmentedTabs options={options} value={filter} onChange={setFilter} />
    <div className="item-list">{items.length === 0
      ? <EmptyState title={hasFilter ? '没有符合条件的物品' : '还没有物品'} description={hasFilter ? '清除搜索和筛选后查看全部物品。' : '从四个生命周期模板中选择一个，添加你的第一个物品。'} action={hasFilter ? <Button variant="secondary" onClick={() => { setQuery(''); setFilter('all') }}>清除筛选</Button> : undefined} />
      : items.map(item => {
        const status = mainStatus(item, data.events, 'list')
        return <article className="item-card" key={item.id}><button className="item-card__body" onClick={() => onOpenItem(item.id)}><span className="category-icon"><CategoryIcon category={item.category} /></span><span className="item-card__content"><span className="item-card__title"><strong>{item.name}</strong><LifecycleTag type={item.lifecycleType} />{status && status.severity !== 'normal' && <SeverityBadge severity={status.severity} />}</span><span className="item-card__status">{status?.title ?? '状态正常'}</span><small>{status?.reason ?? '规则和历史已保存'}</small></span><ChevronRight size={18} /></button></article>
      })}
    </div>
  </div>
}
