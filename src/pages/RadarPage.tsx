import { ArrowRight, Check, ChevronDown, Minus, PackagePlus, Plus, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ItemStatus, Severity } from '../models/types'
import { useAppData } from '../hooks/useAppData'
import { actionableStatuses, averageCost, usageTracker } from '../utils/status'
import { currency } from '../utils/date'
import { Button, CategoryIcon, EmptyState, SeverityBadge } from '../components/ui'

const groups: { title: string; severities: Severity[] }[] = [
  { title: '现在需要处理', severities: ['overdue', 'urgent'] },
  { title: '近期需要关注', severities: ['soon'] },
  { title: '值得检查', severities: ['check'] },
]

export function RadarPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const { data, completeMaintenance, replaceConsumable, changeSpare, useOnce, renewItem } = useAppData()
  const [heroExpanded, setHeroExpanded] = useState(false)
  const [expandedStatusId, setExpandedStatusId] = useState<string | null>(null)
  const rows = useMemo(
    () => data.items.filter(i => !i.archivedAt).flatMap(item => actionableStatuses(item, data.templates.find(t => t.id === item.templateId)).map(status => ({ item, status }))),
    [data.items, data.templates],
  )
  const recent = data.events.filter(e => ['maintenance', 'replacement', 'restock', 'usage'].includes(e.type)).slice(0, 3)

  const act = (status: ItemStatus, itemId: string) => {
    if (status.suggestedAction === '已完成') completeMaintenance(itemId, status.trackerId)
    else if (status.suggestedAction === '已更换' && status.trackerId) {
      const item = data.items.find(i => i.id === itemId)
      const tracker = item?.trackers.find(t => t.id === status.trackerId)
      if (tracker?.type === 'consumable' && tracker.spareCount === 0 && !confirm('备用数量为 0，仍要记录更换吗？')) return
      replaceConsumable(itemId, status.trackerId)
    } else if (status.suggestedAction === '已补货') changeSpare(itemId, status.trackerId, 1, '已补货，库存加一')
    else if (status.suggestedAction === '已续期') renewItem(itemId)
    else if (status.suggestedAction === '使用一次') useOnce(itemId)
    else onOpenItem(itemId)
  }

  return <div className="page radar-page">
    <header className={`radar-hero ${heroExpanded ? 'radar-hero--expanded' : ''}`}>
      <button className="radar-hero__summary" type="button" aria-expanded={heroExpanded} aria-controls="radar-tool-description" onClick={() => setHeroExpanded(open => !open)}>
        <span className="radar-hero__title"><span className="eyebrow">ITEM RADAR</span><strong>物品雷达</strong></span>
        <span className="radar-hero__controls"><span className="attention-count"><strong>{rows.length}</strong><span>项需关注</span></span><span className="hero-toggle" aria-hidden="true">{heroExpanded ? <Minus size={19} /> : <Plus size={19} />}</span></span>
      </button>
      {heroExpanded && <div className="radar-hero__description" id="radar-tool-description"><h1>现在需要处理什么</h1><p>只关注正在变化、需要你行动的物品。</p></div>}
    </header>
    {rows.length === 0
      ? <EmptyState title="暂时没有需要处理的物品。" description="所有追踪状态都在正常范围内。" />
      : groups.map(group => {
        const items = rows.filter(row => group.severities.includes(row.status.severity))
        if (!items.length) return null
        return <section className="radar-group" key={group.title}>
          <div className="section-heading"><h2>{group.title}</h2><span>{items.length}</span></div>
          <div className="radar-grid">{items.map(({ item, status }) => {
            const value = status.type === 'usage' ? averageCost(item, 'usageCount') : undefined
            const expanded = expandedStatusId === status.id
            const contentId = `status-card-content-${status.id}`
            return <article className={`status-card status-card--${status.severity} ${expanded ? 'status-card--expanded' : ''}`} key={status.id}>
              <button className="status-card__summary" type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpandedStatusId(current => current === status.id ? null : status.id)}>
                <span className="category-icon status-card__icon"><CategoryIcon category={item.category} size={19} /></span>
                <span className="status-card__summary-content"><span className="status-card__name">{item.name}</span><span className="status-card__headline"><strong>{status.title}</strong><span>{status.reason}</span></span></span>
                <ChevronDown className="status-card__chevron" size={18} aria-hidden="true" />
              </button>
              {expanded && <div className="status-card__details" id={contentId}>
                <SeverityBadge severity={status.severity} />
                {value && usageTracker(item) && <div className="cost-note">平均每次使用成本 {currency(value)}</div>}
                <div className="card-actions">
                  <Button onClick={() => act(status, item.id)}>{status.suggestedAction === '已完成' ? <Check size={16} /> : status.suggestedAction === '已补货' ? <PackagePlus size={16} /> : status.suggestedAction === '已更换' ? <RefreshCw size={16} /> : status.suggestedAction === '使用一次' ? <Check size={16} /> : <ArrowRight size={16} />}{status.suggestedAction}</Button>
                  <Button variant="ghost" onClick={() => onOpenItem(item.id)}>查看详情</Button>
                </div>
              </div>}
            </article>
          })}</div>
        </section>
      })}
    {recent.length > 0 && <section className="radar-group completed-group">
      <div className="section-heading"><h2>最近完成</h2></div>
      <div className="recent-list">{recent.map(e => <button key={e.id} onClick={() => onOpenItem(e.itemId)}><span className="done-icon"><Check size={15} /></span><span><strong>{data.items.find(i => i.id === e.itemId)?.name ?? '已删除物品'}</strong><small>{e.description}</small></span><ArrowRight size={16} /></button>)}</div>
    </section>}
  </div>
}
