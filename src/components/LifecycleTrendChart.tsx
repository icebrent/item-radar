import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { Item, ItemEvent } from '../models/types'
import { ruleSummary } from '../models/lifecycle'
import { formatDate, formatMoney } from '../utils/date'
import { buildLifecycleTrend, type ReadyTrend, type TrendPoint } from '../utils/trendData'

interface LifecycleTrendChartProps { item: Item; events: ItemEvent[] }

function TrendTooltip({ active, payload, currency }: TooltipContentProps & { currency: string }) {
  if (!active || !payload.length) return null
  const point = payload[0]?.payload as TrendPoint | undefined
  const valueName = payload[0]?.name
  if (!point) return null
  const isInterval = valueName === '间隔天数'
  const valueLabel = valueName === '平均每次成本' ? '平均每次成本' : valueName === '平均每日成本' ? '平均每日成本' : '费用'
  return <div className="trend-tooltip"><strong>{formatDate(point.date)}</strong>
    {point.usageCount !== undefined && <span>累计使用：{point.usageCount}次</span>}
    <span>{isInterval ? `间隔：${point.value}天` : `${valueLabel}：${formatMoney(point.value, currency)}`}</span>
    {point.expiryDate && <span>新到期日：{formatDate(point.expiryDate)}</span>}
  </div>
}

function Summary({ trend, currency }: { trend: ReadyTrend; currency: string }) {
  if (trend.latest === undefined || trend.average === undefined) return null
  if (trend.kind === 'interval') return <p className="trend-summary">最近一次间隔：{trend.latest}天 · 平均间隔：{trend.average}天</p>
  return <p className="trend-summary">最近一次费用：{formatMoney(trend.latest, currency)} · 平均费用：{formatMoney(trend.average, currency)}</p>
}

export function LifecycleTrendChart({ item, events }: LifecycleTrendChartProps) {
  const trend = useMemo(() => {
    try { return buildLifecycleTrend(item, events) }
    catch { return { state: 'empty' as const, message: '趋势暂时无法生成，请稍后再试。' } }
  }, [events, item])
  if (trend.state === 'empty') return <article className="tracker-card trend-card trend-card--empty"><p>{trend.message}</p></article>
  const isInterval = trend.kind === 'interval'
  const valueName = isInterval ? '间隔天数' : trend.kind === 'usageCost' ? '平均每次成本' : trend.kind === 'ownershipCost' ? '平均每日成本' : '续期费用'
  return <article className="tracker-card trend-card">
    <div className="trend-card__head"><h3>{trend.title}</h3><span>当前规则：{ruleSummary(item.rules)}</span></div>
    <div className="trend-chart" role="img" aria-label={`${trend.title}折线图，共${trend.points.length}个数据点`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={trend.points} margin={{ top: 12, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
          <XAxis dataKey="xLabel" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} minTickGap={18} />
          <YAxis axisLine={false} tickLine={false} width={70} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={value => isInterval ? `${value}天` : formatCompactMoney(Number(value), item.currency)} />
          <Tooltip content={props => <TrendTooltip {...props} currency={item.currency} />} cursor={{ stroke: 'var(--line)', strokeWidth: 1 }} />
          {trend.referenceDays !== undefined && <ReferenceLine y={trend.referenceDays} stroke="var(--muted)" strokeDasharray="4 5" strokeOpacity={0.55} />}
          <Line type="monotone" dataKey="value" name={valueName} stroke="var(--green)" strokeWidth={2} dot={{ r: 3, fill: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
    <Summary trend={trend} currency={item.currency} />
  </article>
}

function formatCompactMoney(value: number, currency: string) {
  const formatted = Math.abs(value) >= 10_000 ? new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 }).format(value) : new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
  return `${formatted} ${currency}`
}
