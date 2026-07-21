import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { Item, ItemEvent, ObjectTemplate } from '../models/types'
import { currency, formatDate } from '../utils/date'
import { buildLifecycleTrend, type ReadyTrend, type TrendPoint } from '../utils/trendData'

interface LifecycleTrendChartProps { item: Item; template?: ObjectTemplate; events: ItemEvent[] }

const formatYen = (value: number) => `¥${new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 0 }).format(value)}`

function TrendTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload.length) return null
  const point = payload[0]?.payload as TrendPoint | undefined
  const valueName = payload[0]?.name
  if (!point) return null
  const isInterval = valueName === '间隔天数'
  const valueLabel = valueName === '平均每次成本' ? '平均每次成本' : valueName === '平均每日成本' ? '平均每日成本' : '费用'
  return <div className="trend-tooltip"><strong>{formatDate(point.date)}</strong>
    {point.usageCount !== undefined && <span>累计使用：{point.usageCount}次</span>}
    <span>{isInterval ? `间隔：${point.value}天` : `${valueLabel}：${formatYen(point.value)}`}</span>
    {point.expiryDate && <span>新到期日：{formatDate(point.expiryDate)}</span>}
  </div>
}

function Summary({ trend }: { trend: ReadyTrend }) {
  if (trend.latest === undefined || trend.average === undefined) return null
  if (trend.kind === 'interval') return <p className="trend-summary">最近一次间隔：{trend.latest}天 · 平均间隔：{trend.average}天</p>
  return <p className="trend-summary">最近一次费用：{currency(trend.latest)} · 平均费用：{currency(trend.average)}</p>
}

export function LifecycleTrendChart({ item, template, events }: LifecycleTrendChartProps) {
  const trend = useMemo(() => {
    try { return buildLifecycleTrend(item, template, events) }
    catch { return { state: 'empty' as const, message: '趋势暂时无法生成，请稍后再试。' } }
  }, [events, item, template])
  if (trend.state === 'empty') return <article className="tracker-card trend-card trend-card--empty"><p>{trend.message}</p></article>
  const isInterval = trend.kind === 'interval'
  const valueName = isInterval ? '间隔天数' : trend.kind === 'usageCost' ? '平均每次成本' : trend.kind === 'ownershipCost' ? '平均每日成本' : '续期费用'
  return <article className="tracker-card trend-card">
    <div className="trend-card__head"><h3>{trend.title}</h3>{trend.referenceDays !== undefined && <span>当前规则：{trend.referenceDays}天</span>}</div>
    <div className="trend-chart" role="img" aria-label={`${trend.title}折线图，共${trend.points.length}个数据点`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={trend.points} margin={{ top: 12, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
          <XAxis dataKey="xLabel" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} minTickGap={18} />
          <YAxis axisLine={false} tickLine={false} width={54} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={value => isInterval ? `${value}天` : formatCompactCurrency(Number(value))} />
          <Tooltip content={props => <TrendTooltip {...props} />} cursor={{ stroke: 'var(--line)', strokeWidth: 1 }} />
          {trend.referenceDays !== undefined && <ReferenceLine y={trend.referenceDays} stroke="var(--muted)" strokeDasharray="4 5" strokeOpacity={0.55} />}
          <Line type="monotone" dataKey="value" name={valueName} stroke="var(--green)" strokeWidth={2} dot={{ r: 3, fill: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
    <Summary trend={trend} />
  </article>
}

function formatCompactCurrency(value: number) {
  if (Math.abs(value) >= 10_000) return `¥${new Intl.NumberFormat('ja-JP', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`
  return `¥${new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 0 }).format(value)}`
}
