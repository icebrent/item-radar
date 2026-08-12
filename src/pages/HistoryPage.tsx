import { Edit3, ExternalLink, History as HistoryIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ActivityEventEditor } from '../components/ActivityEventEditor'
import { PageHeader } from '../components/Layout'
import { Button, EmptyState, SegmentedTabs } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { EventType, ItemEvent } from '../models/types'
import { formatDate, formatMoney } from '../utils/date'
import { eventLabel, sortEventsByBusinessDateDesc } from '../utils/events'

type Filter = 'all' | EventType
const options: { value: Filter; label: string }[] = [{ value: 'all', label: '全部' }, { value: 'maintenance', label: '维护' }, { value: 'completed', label: '完成' }, { value: 'restock', label: '补货' }, { value: 'renewed', label: '续期' }, { value: 'usage', label: '使用' }]

export function HistoryPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const app = useAppData()
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<ItemEvent>()
  const events = useMemo(() => [...app.data.events].filter(event => filter === 'all' || event.type === filter).sort(sortEventsByBusinessDateDesc), [app.data.events, filter])
  const editingItem = app.data.items.find(item => item.id === editing?.itemId)
  const empty = app.data.events.length === 0
    ? <EmptyState title="还没有记录" description="添加物品或为已有物品添加记录后，会显示在这里。" />
    : <EmptyState title="这个筛选没有记录" description="选择其他分类查看现有记录。" action={<Button variant="secondary" onClick={() => setFilter('all')}>查看全部记录</Button>} />
  return <div className="page">
    <PageHeader title="历史记录" />
    <SegmentedTabs options={options} value={filter} onChange={setFilter} />
    <div className="activity-list">{events.length === 0 ? empty : events.map(event => {
      const item = app.data.items.find(candidate => candidate.id === event.itemId)
      if (!item) return null
      return <article className="activity-row" key={event.id}><span className={`activity-icon activity-icon--${event.type}`}><HistoryIcon size={17} /></span><span className="activity-content"><span><strong>{item.name}</strong><em>{eventLabel(event.type)}</em></span><p>{event.description}</p>{typeof event.metadata?.cost === 'number' && <p>费用：{formatMoney(event.metadata.cost, item.currency)}</p>}{typeof event.metadata?.notes === 'string' && <p>备注：{event.metadata.notes}</p>}<time>{formatDate(event.date)}</time><span className="activity-actions"><Button variant="ghost" onClick={() => setEditing(event)}><Edit3 size={14} />编辑记录</Button><Button variant="ghost" onClick={() => onOpenItem(item.id)}><ExternalLink size={14} />物品详情</Button></span></span></article>
    })}</div>
    {editing && editingItem && <ActivityEventEditor item={editingItem} event={editing} onClose={() => setEditing(undefined)} onSave={input => app.updateEvent(editing.id, input)} onDelete={() => app.deleteEvent(editing.id)} />}
  </div>
}
