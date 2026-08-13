import type { LifecycleTrend } from '../../utils/trendData'
import { formatMoney } from '../../utils/date'

const emptyTrend: LifecycleTrend = { state: 'empty', message: '' }

Component({
  properties: { trend: { type: Object, value: emptyTrend }, currency: { type: String, value: '' } },
  data: { summary: '' },
  observers: { 'trend,currency': function (trend: LifecycleTrend, currency: string) { const self = this as any; self.setData({ summary: summarize(trend, currency) }); if (trend?.state === 'ready') setTimeout(() => self.draw(), 0) } },
  lifetimes: { ready() { const self = this as any; if (self.data.trend.state === 'ready') self.draw() } },
  methods: {
    draw() {
      const self = this as any
      const trend = self.data.trend as LifecycleTrend
      if (trend.state !== 'ready' || !trend.points.length) return
      self.createSelectorQuery().select('#trend-canvas').fields({ node: true, size: true }).exec((result: Array<{ node: any; width: number; height: number }>) => {
        const target = result[0]
        if (!target?.node || !target.width || !target.height) return
        const canvas = target.node; const dpr = wx.getWindowInfo?.().pixelRatio || 1
        canvas.width = target.width * dpr; canvas.height = target.height * dpr
        const context = canvas.getContext('2d'); context.scale(dpr, dpr)
        drawTrend(context, target.width, target.height, trend, self.data.currency)
      })
    },
  },
})

function summarize(trend: LifecycleTrend, currency: string) {
  if (trend.state !== 'ready' || trend.latest === undefined || trend.average === undefined) return ''
  return trend.kind === 'interval' ? `最近一次间隔：${trend.latest}天 · 平均间隔：${trend.average}天` : `最近一次费用：${formatMoney(trend.latest, currency)} · 平均费用：${formatMoney(trend.average, currency)}`
}

function drawTrend(context: any, width: number, height: number, trend: Extract<LifecycleTrend, { state: 'ready' }>, currency: string) {
  const padding = { top: 14, right: 12, bottom: 30, left: 66 }
  const plotWidth = Math.max(1, width - padding.left - padding.right); const plotHeight = Math.max(1, height - padding.top - padding.bottom)
  const values = trend.points.map(point => point.value); if (trend.referenceDays !== undefined) values.push(trend.referenceDays)
  let min = Math.min(...values); let max = Math.max(...values)
  if (min === max) { min = Math.max(0, min - 1); max += 1 }
  else { const margin = (max - min) * 0.1; min = Math.max(0, min - margin); max += margin }
  const x = (index: number) => padding.left + (trend.points.length === 1 ? plotWidth / 2 : index * plotWidth / (trend.points.length - 1))
  const y = (value: number) => padding.top + (max - value) / (max - min) * plotHeight
  context.clearRect(0, 0, width, height); context.font = '10px sans-serif'; context.fillStyle = '#78847d'; context.strokeStyle = '#dce5df'; context.lineWidth = 1
  for (let tick = 0; tick < 4; tick += 1) {
    const ratio = tick / 3; const value = max - ratio * (max - min); const position = padding.top + ratio * plotHeight
    context.beginPath(); context.moveTo(padding.left, position); context.lineTo(width - padding.right, position); context.stroke()
    context.textAlign = 'right'; context.textBaseline = 'middle'; context.fillText(formatAxis(value, trend.kind === 'interval', currency), padding.left - 7, position)
  }
  if (trend.referenceDays !== undefined) { context.save(); context.setLineDash([4, 5]); context.strokeStyle = '#78847d'; context.globalAlpha = .55; context.beginPath(); context.moveTo(padding.left, y(trend.referenceDays)); context.lineTo(width - padding.right, y(trend.referenceDays)); context.stroke(); context.restore() }
  context.strokeStyle = '#187348'; context.lineWidth = 2; context.lineJoin = 'round'; context.lineCap = 'round'; context.beginPath()
  trend.points.forEach((point, index) => { if (index === 0) context.moveTo(x(index), y(point.value)); else context.lineTo(x(index), y(point.value)) }); context.stroke()
  trend.points.forEach((point, index) => { context.beginPath(); context.fillStyle = '#fff'; context.strokeStyle = '#187348'; context.lineWidth = 2; context.arc(x(index), y(point.value), 3, 0, Math.PI * 2); context.fill(); context.stroke() })
  context.fillStyle = '#78847d'; context.font = '10px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'top'
  const indexes = trend.points.length <= 4 ? trend.points.map((_, index) => index) : [0, Math.round((trend.points.length - 1) / 2), trend.points.length - 1]
  indexes.forEach(index => context.fillText(trend.points[index].xLabel, x(index), height - padding.bottom + 9))
}

function formatAxis(value: number, interval: boolean, currency: string) {
  const rounded = Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 10) / 10
  if (interval) return `${rounded}天`
  if (Math.abs(rounded) >= 10000) return `${Math.round(rounded / 100) / 100}万${currency}`
  return `${rounded}${currency}`
}
