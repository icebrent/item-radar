import { ArchiveRestore, ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, CategoryIcon, EmptyState, LifecycleTag, SegmentedTabs, SeverityBadge } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { LifecycleType } from '../models/types'
import { actionableStatuses, mainStatus } from '../utils/status'

type Filter = 'all' | 'attention' | LifecycleType | 'archived'
const options: { value: Filter; label: string }[] = [{ value: 'all', label: '全部' }, { value: 'attention', label: '需要关注' }, { value: 'consumable', label: '消耗品' }, { value: 'recurringActivity', label: '周期活动' }, { value: 'durable', label: '长期持有' }, { value: 'renewal', label: '到期事项' }, { value: 'archived', label: '已归档' }]

export function ItemsPage({ onOpenItem, onAdd }: { onOpenItem: (id: string) => void; onAdd: () => void }) {
  const { data, restoreItem } = useAppData(); const [filter, setFilter] = useState<Filter>('all'); const [query, setQuery] = useState('')
  const templateFor = (templateId?: string) => data.templates.find(t => t.id === templateId)
  const items = useMemo(() => data.items.filter(item => {
    if (!item.name.toLowerCase().includes(query.trim().toLowerCase())) return false
    if (filter === 'archived') return !!item.archivedAt
    if (item.archivedAt) return false
    if (filter === 'all') return true
    if (filter === 'attention') return actionableStatuses(item, templateFor(item.templateId)).length > 0
    return item.lifecycleType === filter
  }), [data.items, data.templates, filter, query])
  return <div className="page"><PageHeader eyebrow="OBJECTS" title="对象" description="复用默认规则，连续积累每一次记录。" action={<Button onClick={onAdd}>快速录入</Button>} /><div className="search-box"><Search size={18} /><input aria-label="搜索对象" placeholder="按对象名称搜索" value={query} onChange={e => setQuery(e.target.value)} /></div><SegmentedTabs options={options} value={filter} onChange={setFilter} /><div className="item-list">{items.length === 0 ? <EmptyState title={filter === 'archived' ? '还没有归档对象' : '没有找到对象'} description={query ? '尝试换一个关键词。' : '选择内置模板或创建自己的对象。'} /> : items.map(item => { const status = mainStatus(item, templateFor(item.templateId)); return <article className="item-card" key={item.id}><button className="item-card__body" onClick={() => onOpenItem(item.id)}><span className="category-icon"><CategoryIcon category={item.category} /></span><span className="item-card__content"><span className="item-card__title"><strong>{item.name}</strong><LifecycleTag type={item.lifecycleType} />{status && <SeverityBadge severity={status.severity} />}</span><span className="item-card__status">{item.archivedAt ? `已归档 · ${item.archiveReason}` : status?.title ?? '状态正常'}</span><small>{item.archivedAt ? '历史数据仍被完整保留' : status?.reason ?? '规则和历史已保存'}</small></span><ChevronRight size={18} /></button>{item.archivedAt && <Button variant="secondary" className="restore-button" onClick={() => restoreItem(item.id)}><ArchiveRestore size={16} />恢复对象</Button>}</article> })}</div></div>
}
