import type { AppData, Item, ItemEvent } from '../models/types'
import { addInterval, dateOnly, nowIso, uid } from '../utils/date'

const ago = (days: number) => { const d = new Date(); d.setDate(d.getDate() - days); return dateOnly(d) }
const monthsAgo = (months: number) => { const d = new Date(); d.setMonth(d.getMonth() - months); return dateOnly(d) }
const created = nowIso()

function item(base: Pick<Item, 'name' | 'category' | 'purchaseDate' | 'purchasePrice' | 'trackers'>): Item {
  return { id: uid(), notes: '', createdAt: created, updatedAt: created, ...base }
}

export function createSampleData(): AppData {
  const purifier = item({ name: '空气净化器', category: '家电', purchaseDate: monthsAgo(8), purchasePrice: 32800, trackers: [
    { id: uid(), type: 'consumable', name: '滤芯', expectedLifeValue: 10, expectedLifeUnit: 'month', startedAt: monthsAgo(8), spareCount: 0, minimumSpareCount: 1 },
    { id: uid(), type: 'maintenance', name: '外壳清洁', intervalValue: 30, intervalUnit: 'day', lastCompletedAt: ago(35), remindBeforeDays: 5 },
    { id: uid(), type: 'warranty', warrantyEndsAt: addInterval(monthsAgo(8), 1, 'year'), remindBeforeDays: 30 },
    { id: uid(), type: 'value', mode: 'ownershipDays' },
  ] })
  const consoleItem = item({ name: '游戏机', category: '数码设备', purchaseDate: ago(420), purchasePrice: 50000, trackers: [
    { id: uid(), type: 'usage', usageCount: 37, lastUsedAt: ago(20), unusedWarningDays: 60 },
    { id: uid(), type: 'value', mode: 'usageCount' },
  ] })
  const camera = item({ name: '相机', category: '兴趣设备', purchaseDate: ago(500), purchasePrice: 200000, trackers: [
    { id: uid(), type: 'usage', usageCount: 12, lastUsedAt: ago(90), unusedWarningDays: 60 },
    { id: uid(), type: 'value', mode: 'usageCount' },
  ] })
  const contacts = item({ name: '隐形眼镜', category: '耗材', purchaseDate: ago(25), purchasePrice: 4200, trackers: [
    { id: uid(), type: 'consumable', name: '月抛镜片', expectedLifeValue: 30, expectedLifeUnit: 'day', startedAt: ago(25), spareCount: 1, minimumSpareCount: 1 },
  ] })
  const items = [purifier, consoleItem, camera, contacts]
  const events: ItemEvent[] = items.map(i => ({ id: uid(), itemId: i.id, type: 'created', occurredAt: created, description: `创建了${i.name}` }))
  return { version: 1, items, events, settings: { defaultRemindBeforeDays: 7, defaultUnusedWarningDays: 60 } }
}
