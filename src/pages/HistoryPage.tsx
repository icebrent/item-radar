import { Edit3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ActivityEventEditor } from '../components/ActivityEventEditor'
import { PageHeader } from '../components/Layout'
import { Button, EmptyState, IconButton, LifecycleIcon, SegmentedTabs } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { lifecycleOrder, lifecycleTypes } from '../models/lifecycle'
import type { Item, ItemEvent } from '../models/types'
import { formatDate, formatMoney } from '../utils/date'
import { filterEventsByLifecycle, sortEventsByBusinessDateDesc, type HistoryFilter } from '../utils/events'

const options = [{ value: 'all' as const, label: '全部' }, ...lifecycleOrder.map(value => ({ value, label: lifecycleTypes[value].name }))]

export function HistoryPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const app = useAppData()
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const [editing, setEditing] = useState<ItemEvent>()
  const events = useMemo(() => filterEventsByLifecycle(app.data.events, app.data.items, filter).sort(sortEventsByBusinessDateDesc), [app.data.events, app.data.items, filter])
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
      const openItem = () => onOpenItem(item.id)
      return <article className="activity-row" key={event.id} role="button" tabIndex={0} aria-label={`打开${item.name}详情`} onClick={openItem} onKeyDown={keyEvent => {
        if (keyEvent.target !== keyEvent.currentTarget || (keyEvent.key !== 'Enter' && keyEvent.key !== ' ')) return
        keyEvent.preventDefault()
        openItem()
      }}>
        <span className="activity-icon"><LifecycleIcon type={item.lifecycleType} size={18} /></span>
        <span className="activity-content"><strong>{item.name}</strong><p>{event.description}</p><HistoryMetadata event={event} item={item} /><time>{formatDate(event.date)}</time></span>
        {event.type !== 'purchased' && <span className="activity-actions"><IconButton label="编辑记录" onClick={clickEvent => { clickEvent.stopPropagation(); setEditing(event) }}><Edit3 size={16} /></IconButton></span>}
      </article>
    })}</div>
    {editing && editingItem && <ActivityEventEditor item={editingItem} event={editing} onClose={() => setEditing(undefined)} onSave={input => app.updateEvent(editing.id, input)} onDelete={() => app.deleteEvent(editing.id)} />}
  </div>
}

function HistoryMetadata({ event, item }: { event: ItemEvent; item: Item }) {
  const values = [
    typeof event.metadata?.quantity === 'number' ? `数量：${event.metadata.quantity}${item.unit ?? ''}` : '',
    typeof event.metadata?.serviceProvider === 'string' ? `地点或服务商：${event.metadata.serviceProvider}` : '',
    typeof event.metadata?.expiryDate === 'string' ? `新到期日期：${formatDate(event.metadata.expiryDate)}` : '',
    typeof event.metadata?.cost === 'number' ? `${event.type === 'purchased' ? '购买价格' : '费用'}：${formatMoney(event.metadata.cost, item.currency)}` : '',
    item.lifecycleType === 'renewal' && typeof event.metadata?.autoRenew === 'boolean' ? `自动续期：${event.metadata.autoRenew ? '是' : '否'}` : '',
    typeof event.metadata?.notes === 'string' ? `备注：${event.metadata.notes}` : '',
  ].filter(Boolean)
  return values.length ? <p className="activity-meta">{values.join(' · ')}</p> : null
}
