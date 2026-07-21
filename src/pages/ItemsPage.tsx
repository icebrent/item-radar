import { ArchiveRestore, ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, CategoryIcon, EmptyState, SegmentedTabs, SeverityBadge, TrackerTags } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { actionableStatuses, mainStatus } from '../utils/status'

type Filter = 'all' | 'attention' | 'maintenance' | 'consumable' | 'warranty' | 'value' | 'archived'
const options: { value: Filter; label: string }[] = [{ value: 'all', label: '全部' }, { value: 'attention', label: '需要关注' }, { value: 'maintenance', label: '维护' }, { value: 'consumable', label: '耗材' }, { value: 'warranty', label: '保修' }, { value: 'value', label: '使用价值' }, { value: 'archived', label: '已归档' }]

export function ItemsPage({ onOpenItem, onAdd }: { onOpenItem: (id: string) => void; onAdd: () => void }) {
  const { data, restoreItem } = useAppData(); const [filter, setFilter] = useState<Filter>('all'); const [query, setQuery] = useState('')
  const items = useMemo(() => data.items.filter(item => {
    if (!item.name.toLowerCase().includes(query.trim().toLowerCase())) return false
    if (filter === 'archived') return !!item.archivedAt
    if (item.archivedAt) return false
    if (filter === 'all') return true
    if (filter === 'attention') return actionableStatuses(item).length > 0
    return item.trackers.some(t => t.type === filter)
  }), [data.items, filter, query])
  return <div className="page"><PageHeader eyebrow="ITEMS" title="物品" description="只保留那些会随时间和使用发生变化的物品。" action={<Button onClick={onAdd}>添加物品</Button>} /><div className="search-box"><Search size={18} /><input aria-label="搜索物品" placeholder="按名称搜索" value={query} onChange={e => setQuery(e.target.value)} /></div><SegmentedTabs options={options} value={filter} onChange={setFilter} /><div className="item-list">{items.length === 0 ? <EmptyState title={filter === 'archived' ? '还没有归档物品' : '没有找到物品'} description={query ? '尝试换一个关键词。' : '添加一个会随时间或使用发生变化的物品。'} /> : items.map(item => { const status = mainStatus(item); return <article className="item-card" key={item.id}><button className="item-card__body" onClick={() => onOpenItem(item.id)}><span className="category-icon"><CategoryIcon category={item.category} /></span><span className="item-card__content"><span className="item-card__title"><strong>{item.name}</strong>{status && <SeverityBadge severity={status.severity} />}</span><span className="item-card__status">{item.archivedAt ? `已归档 · ${item.archiveReason}` : status?.title ?? '尚未产生状态'}</span><small>{item.archivedAt ? '历史数据仍被完整保留' : status?.reason ?? '可以继续添加追踪内容'}</small><TrackerTags trackers={item.trackers} /></span><ChevronRight size={18} /></button>{item.archivedAt && <Button variant="secondary" className="restore-button" onClick={() => restoreItem(item.id)}><ArchiveRestore size={16} />恢复物品</Button>}</article> })}</div></div>
}
