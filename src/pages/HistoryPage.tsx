import { History as HistoryIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { EmptyState, SegmentedTabs } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { EventType } from '../models/types'
import { formatDateTime } from '../utils/date'

type Filter = 'all' | 'maintenance' | 'completed' | 'replacement' | 'restock' | 'renewed' | 'usage' | 'edited'
const options: { value: Filter; label: string }[] = [{ value: 'all', label: '全部' }, { value: 'maintenance', label: '维护' }, { value: 'completed', label: '完成' }, { value: 'replacement', label: '更换' }, { value: 'restock', label: '补货' }, { value: 'renewed', label: '续期' }, { value: 'usage', label: '使用' }, { value: 'edited', label: '编辑' }]
const labels: Record<EventType, string> = { created: '创建', maintenance: '维护', replacement: '更换', restock: '补货', stockAdjusted: '库存', completed: '完成', renewed: '续期', usage: '使用', edited: '编辑', archived: '归档', restored: '恢复' }

export function HistoryPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const { data } = useAppData(); const [filter, setFilter] = useState<Filter>('all')
  const events = useMemo(() => [...data.events].filter(e => filter === 'all' || e.type === filter).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)), [data.events, filter])
  return <div className="page"><PageHeader eyebrow="ACTIVITY" title="记录" description="所有物品的操作和变化都会保留在这里。" /><SegmentedTabs options={options} value={filter} onChange={setFilter} /><div className="activity-list">{events.length === 0 ? <EmptyState title="这个分类还没有记录" /> : events.map(event => { const item = data.items.find(i => i.id === event.itemId); return <button key={event.id} onClick={() => item && onOpenItem(item.id)} disabled={!item}><span className={`activity-icon activity-icon--${event.type}`}><HistoryIcon size={17} /></span><span className="activity-content"><span><strong>{item?.name ?? '已删除物品'}</strong><em>{labels[event.type]}</em></span><p>{event.description}</p><time>{formatDateTime(event.occurredAt)}</time></span></button> })}</div></div>
}
