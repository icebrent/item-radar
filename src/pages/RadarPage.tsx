import { ArrowRight, Check, ChevronDown, Minus, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Severity } from '../models/types'
import { useAppData } from '../hooks/useAppData'
import { sortEventsByBusinessDateDesc } from '../utils/events'
import { actionableStatuses } from '../utils/status'
import { Button, CategoryIcon, EmptyState, SeverityBadge } from '../components/ui'

const groups: { title: string; severities: Severity[] }[] = [
  { title: '到期事项', severities: ['overdue', 'soon'] },
  { title: '超过建议周期', severities: ['cycleDue'] },
  { title: '接近建议周期', severities: ['cycleSoon'] },
  { title: '值得检查', severities: ['check'] },
]

export function RadarPage({ onOpenItem }: { onOpenItem: (id: string) => void }) {
  const { data } = useAppData(); const [heroExpanded, setHeroExpanded] = useState(false); const [expandedStatusId, setExpandedStatusId] = useState<string | null>(null)
  const rows = useMemo(() => data.items.flatMap(item => actionableStatuses(item, data.events, 'radar').map(status => ({ item, status }))), [data.items, data.events])
  const recent = [...data.events].sort(sortEventsByBusinessDateDesc).slice(0, 3)
  return <div className="page radar-page">
    <header className={`radar-hero ${heroExpanded ? 'radar-hero--expanded' : ''}`}><button className="radar-hero__summary" type="button" aria-expanded={heroExpanded} aria-controls="radar-tool-description" onClick={() => setHeroExpanded(open => !open)}><span className="radar-hero__title"><span className="eyebrow">ITEM RADAR</span><strong>物品雷达</strong></span><span className="radar-hero__controls"><span className="attention-count"><strong>{rows.length}</strong><span>项需关注</span></span><span className="hero-toggle" aria-hidden="true">{heroExpanded ? <Minus size={19} /> : <Plus size={19} />}</span></span></button>{heroExpanded && <div className="radar-hero__description" id="radar-tool-description"><h1>值得留意的变化</h1><p>到期事项使用明确警示；周期活动以温和方式提示。</p></div>}</header>
    {rows.length === 0 ? <EmptyState title="暂时没有需要关注的物品。" description="所有追踪状态都在正常范围内。" /> : groups.map(group => { const entries = rows.filter(row => group.severities.includes(row.status.severity)); if (!entries.length) return null; return <section className="radar-group" key={group.title}><div className="section-heading"><h2>{group.title}</h2><span>{entries.length}</span></div><div className="radar-grid">{entries.map(({ item, status }) => { const expanded = expandedStatusId === status.id; const contentId = `status-card-content-${status.id}`; return <article className={`status-card status-card--${status.severity} ${expanded ? 'status-card--expanded' : ''}`} key={status.id}><button className="status-card__summary" type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpandedStatusId(current => current === status.id ? null : status.id)}><span className="category-icon status-card__icon"><CategoryIcon category={item.category} size={19} /></span><span className="status-card__summary-content"><span className="status-card__name">{item.name}</span><span className="status-card__headline"><strong>{status.title}</strong><span>{status.reason}</span></span></span><ChevronDown className="status-card__chevron" size={18} aria-hidden="true" /></button>{expanded && <div className="status-card__details" id={contentId}><SeverityBadge severity={status.severity} /><div className="card-actions"><Button onClick={() => onOpenItem(item.id)}><ArrowRight size={16} />查看详情</Button></div></div>}</article> })}</div></section> })}
    {recent.length > 0 && <section className="radar-group completed-group"><div className="section-heading"><h2>最近记录</h2></div><div className="recent-list">{recent.map(event => <button key={event.id} onClick={() => onOpenItem(event.itemId)}><span className="done-icon"><Check size={15} /></span><span><strong>{data.items.find(item => item.id === event.itemId)?.name ?? '物品'}</strong><small>{event.description}</small></span><ArrowRight size={16} /></button>)}</div></section>}
  </div>
}
