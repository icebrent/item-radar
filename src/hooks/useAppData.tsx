import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { builtInTemplates } from '../models/lifecycle'
import type { AppData, ArchiveReason, Item, ItemEvent, LifecycleRecordInput, ObjectTemplate, Settings, Tracker } from '../models/types'
import { loadData, migrateData, saveData } from '../services/storage'
import { nowIso, today, uid } from '../utils/date'

type ToastKind = 'success' | 'error' | 'info'
interface Toast { id: string; message: string; kind: ToastKind; undo?: () => void }
interface AppContextValue {
  data: AppData; toast?: Toast
  showToast: (message: string, kind?: ToastKind, undo?: () => void) => void; dismissToast: () => void
  saveLifecycleRecord: (template: ObjectTemplate, input: LifecycleRecordInput, newTemplate?: boolean) => string
  updateTemplate: (template: ObjectTemplate) => void; archiveTemplate: (templateId: string) => void
  addItem: (item: Item) => void; updateItem: (item: Item, description?: string) => void
  addTracker: (itemId: string, tracker: Tracker) => void; updateTracker: (itemId: string, tracker: Tracker) => void; deleteTracker: (itemId: string, trackerId: string) => void
  completeMaintenance: (itemId: string, trackerId?: string) => void; replaceConsumable: (itemId: string, trackerId?: string) => boolean
  changeSpare: (itemId: string, trackerId: string | undefined, delta: number, label?: string) => void; useOnce: (itemId: string) => void; renewItem: (itemId: string) => void
  archiveItem: (itemId: string, reason: ArchiveReason) => void; restoreItem: (itemId: string) => void
  updateSettings: (settings: Settings) => void; importData: (value: unknown) => boolean; clearAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)
const categoryFor = (type: ObjectTemplate['lifecycleType']): Item['category'] => type === 'consumable' ? '耗材' : type === 'durable' ? '数码设备' : '其他'
const eventAt = (date?: string) => date ? `${date}T12:00:00.000Z` : nowIso()

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData); const [toast, setToast] = useState<Toast>(); const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } if (!data.migrationError) saveData(data) }, [data])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(undefined), 3800); return () => clearTimeout(timer) }, [toast])
  const showToast = useCallback((message: string, kind: ToastKind = 'success', undo?: () => void) => setToast({ id: uid(), message, kind, undo }), [])
  const makeEvent = (itemId: string, type: ItemEvent['type'], description: string, templateId?: string, trackerId?: string, metadata?: Record<string, unknown>, date?: string): ItemEvent => ({ id: uid(), itemId, templateId, trackerId, type, occurredAt: eventAt(date), description, metadata })
  const mutateItem = (itemId: string, mutate: (item: Item) => Item, newEvent?: ItemEvent) => setData(prev => ({ ...prev, items: prev.items.map(i => i.id === itemId ? { ...mutate(i), updatedAt: nowIso() } : i), events: newEvent ? [newEvent, ...prev.events] : prev.events }))

  const saveLifecycleRecord = (template: ObjectTemplate, input: LifecycleRecordInput, newTemplate = false) => {
    const stamp = nowIso(); const existing = data.items.find(i => i.templateId === template.id && !i.archivedAt); const itemId = existing?.id ?? uid(); const isFirst = !existing
    const base: Item = existing ?? { id: itemId, templateId: template.id, name: template.name, lifecycleType: template.lifecycleType, category: categoryFor(template.lifecycleType), createdAt: stamp, updatedAt: stamp, trackers: [], lifecycleState: {} }
    let item: Item = { ...base, name: template.name, templateId: template.id, lifecycleType: template.lifecycleType, notes: input.notes || base.notes, updatedAt: stamp, lifecycleState: { ...base.lifecycleState, lastActionAt: input.date } }
    let type: ItemEvent['type'] = 'completed'; let description = '已完成'; const metadata: Record<string, unknown> = { date: input.date }
    if (input.cost !== undefined) metadata.cost = input.cost; if (input.notes) metadata.notes = input.notes
    if (template.lifecycleType === 'consumable') {
      const rules = template.defaultRules.kind === 'consumable' ? template.defaultRules : null; const quantity = input.quantity ?? 1; const previous = base.lifecycleState?.stockQuantity ?? 0
      item.lifecycleState = { ...item.lifecycleState, stockQuantity: input.currentStock ?? previous + quantity, stockUnit: input.stockUnit ?? rules?.stockUnit ?? '份' }
      type = 'restock'; description = `已补货 ${quantity}${item.lifecycleState.stockUnit}`; metadata.quantity = quantity; metadata.stock = item.lifecycleState.stockQuantity
    } else if (template.lifecycleType === 'recurringActivity') {
      type = 'completed'; description = '已完成'; if (input.serviceProvider) { metadata.serviceProvider = input.serviceProvider; item.lifecycleState = { ...item.lifecycleState, serviceProvider: input.serviceProvider } }
    } else if (template.lifecycleType === 'durable') {
      item = { ...item, purchaseDate: base.purchaseDate ?? input.date, purchasePrice: base.purchasePrice ?? input.purchasePrice ?? input.cost, lifecycleState: { ...item.lifecycleState, warrantyEndsAt: input.warrantyEndsAt ?? base.lifecycleState?.warrantyEndsAt, model: input.model ?? base.lifecycleState?.model, location: input.location ?? base.lifecycleState?.location } }
      type = input.action === 'maintenance' ? 'maintenance' : input.action === 'usage' ? 'usage' : isFirst ? 'created' : 'edited'; description = type === 'maintenance' ? '已维护' : type === 'usage' ? '使用一次' : isFirst ? '记录购买信息' : '更新基本信息'
    } else {
      item.lifecycleState = { ...item.lifecycleState, expiryDate: input.expiryDate, autoRenew: input.autoRenew ?? (template.defaultRules.kind === 'renewal' && template.defaultRules.autoRenew) }
      type = 'renewed'; description = `已续期${input.expiryDate ? `，到期日 ${input.expiryDate}` : ''}`; metadata.expiryDate = input.expiryDate
    }
    const actionEvent = makeEvent(itemId, type, description, template.id, undefined, metadata, input.date)
    const createdEvent = isFirst && actionEvent.type !== 'created' ? makeEvent(itemId, 'created', `创建对象“${template.name}”`, template.id) : undefined
    setData(prev => ({ ...prev, templates: newTemplate && !prev.templates.some(t => t.id === template.id) ? [...prev.templates, template] : prev.templates, items: existing ? prev.items.map(i => i.id === itemId ? item : i) : [...prev.items, item], events: [actionEvent, ...(createdEvent ? [createdEvent] : []), ...prev.events] }))
    showToast(isFirst ? '对象已创建，首次记录已保存' : '本次记录已追加到历史'); return itemId
  }

  const updateTemplate = (template: ObjectTemplate) => { setData(p => ({ ...p, templates: p.templates.map(t => t.id === template.id ? { ...template, lifecycleType: t.lifecycleType, name: t.isBuiltIn ? t.name : template.name, updatedAt: nowIso() } : t) })); showToast('默认规则已更新，历史记录未修改') }
  const archiveTemplate = (templateId: string) => { setData(p => ({ ...p, templates: p.templates.map(t => t.id === templateId && !t.isBuiltIn ? { ...t, archivedAt: nowIso() } : t) })); showToast('对象模板已归档，历史记录已保留', 'info') }
  const addItem = (item: Item) => { setData(p => ({ ...p, items: [...p.items, item], events: [makeEvent(item.id, 'created', `创建物品“${item.name}”`, item.templateId), ...p.events] })); showToast('物品已创建') }
  const updateItem = (item: Item, description = '编辑了物品信息') => { setData(p => ({ ...p, items: p.items.map(i => i.id === item.id ? { ...item, updatedAt: nowIso() } : i), events: [makeEvent(item.id, 'edited', description, item.templateId), ...p.events] })); showToast('更改已保存') }
  const addTracker = (itemId: string, tracker: Tracker) => { mutateItem(itemId, i => ({ ...i, trackers: [...i.trackers, tracker] }), makeEvent(itemId, 'edited', '添加了追踪项目', undefined, tracker.id)); showToast('追踪项目已添加') }
  const updateTracker = (itemId: string, tracker: Tracker) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.id === tracker.id ? tracker : t) }), makeEvent(itemId, 'edited', '更新了追踪设置', undefined, tracker.id)); showToast('设置已更新') }
  const deleteTracker = (itemId: string, trackerId: string) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.filter(t => t.id !== trackerId) }), makeEvent(itemId, 'edited', '删除了追踪项目', undefined, trackerId)); showToast('追踪项目已删除', 'info') }
  const completeMaintenance = (itemId: string, trackerId?: string) => { const item = data.items.find(i => i.id === itemId); if (!item) return; mutateItem(itemId, i => ({ ...i, lifecycleState: { ...i.lifecycleState, lastActionAt: today() }, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'maintenance' ? { ...t, lastCompletedAt: today() } : t) }), makeEvent(itemId, item.lifecycleType === 'recurringActivity' ? 'completed' : 'maintenance', item.lifecycleType === 'recurringActivity' ? '已完成' : '已维护', item.templateId, trackerId, { date: today() }, today())); showToast(item.lifecycleType === 'recurringActivity' ? '完成记录已保存' : '维护记录已保存') }
  const replaceConsumable = (itemId: string, trackerId?: string) => { const item = data.items.find(i => i.id === itemId); if (!item) return false; const tracker = item.trackers.find(t => t.id === trackerId); mutateItem(itemId, i => ({ ...i, lifecycleState: { ...i.lifecycleState, lastActionAt: today() }, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'consumable' ? { ...t, startedAt: today(), spareCount: Math.max(0, t.spareCount - 1) } : t) }), makeEvent(itemId, 'replacement', `更换了${tracker?.type === 'consumable' ? tracker.name : item.name}`, item.templateId, trackerId, { date: today() }, today())); showToast('更换记录已保存'); return true }
  const changeSpare = (itemId: string, trackerId: string | undefined, delta: number, label?: string) => { const item = data.items.find(i => i.id === itemId); if (!item) return; mutateItem(itemId, i => ({ ...i, lifecycleState: { ...i.lifecycleState, stockQuantity: Math.max(0, (i.lifecycleState?.stockQuantity ?? 0) + delta), lastActionAt: delta > 0 ? today() : i.lifecycleState?.lastActionAt }, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'consumable' ? { ...t, spareCount: Math.max(0, t.spareCount + delta) } : t) }), makeEvent(itemId, delta > 0 ? 'restock' : 'stockAdjusted', label ?? '库存已调整', item.templateId, trackerId, { quantity: delta }, today())); showToast(label ?? '库存已更新') }
  const useOnce = (itemId: string) => { const item = data.items.find(i => i.id === itemId); if (!item) return; mutateItem(itemId, i => ({ ...i, lifecycleState: { ...i.lifecycleState, lastActionAt: today() }, trackers: i.trackers.map(t => t.type === 'usage' ? { ...t, usageCount: t.usageCount + 1, lastUsedAt: today() } : t) }), makeEvent(itemId, 'usage', '使用一次', item.templateId, undefined, { date: today() }, today())); showToast('使用记录已保存') }
  const renewItem = (itemId: string) => { const item = data.items.find(i => i.id === itemId); const template = data.templates.find(t => t.id === item?.templateId); if (!item || !template || template.defaultRules.kind !== 'renewal') return; const current = item.lifecycleState?.expiryDate ?? today(); const d = new Date(`${current}T12:00:00`); const r = template.defaultRules; if (r.renewalCycleUnit === 'day') d.setDate(d.getDate() + r.renewalCycleValue); if (r.renewalCycleUnit === 'week') d.setDate(d.getDate() + r.renewalCycleValue * 7); if (r.renewalCycleUnit === 'month') d.setMonth(d.getMonth() + r.renewalCycleValue); if (r.renewalCycleUnit === 'year') d.setFullYear(d.getFullYear() + r.renewalCycleValue); const expiryDate = d.toISOString().slice(0, 10); mutateItem(itemId, i => ({ ...i, lifecycleState: { ...i.lifecycleState, expiryDate, lastActionAt: today() } }), makeEvent(itemId, 'renewed', `已续期，到期日 ${expiryDate}`, item.templateId, undefined, { expiryDate }, today())); showToast('续期记录已保存') }
  const archiveItem = (itemId: string, reason: ArchiveReason) => { const item = data.items.find(i => i.id === itemId); mutateItem(itemId, i => ({ ...i, archivedAt: nowIso(), archiveReason: reason }), makeEvent(itemId, 'archived', `归档物品：${reason}`, item?.templateId)); if (item?.templateId) archiveTemplate(item.templateId); showToast('物品已归档') }
  const restoreItem = (itemId: string) => { const item = data.items.find(i => i.id === itemId); setData(p => ({ ...p, items: p.items.map(i => { if (i.id !== itemId) return i; const { archivedAt: _a, archiveReason: _r, ...rest } = i; return rest }), templates: p.templates.map(t => t.id === item?.templateId ? { ...t, archivedAt: undefined } : t), events: [makeEvent(itemId, 'restored', '恢复了物品', item?.templateId), ...p.events] })); showToast('物品已恢复') }
  const updateSettings = (settings: Settings) => { setData(p => ({ ...p, settings })); showToast('设置已保存') }
  const importData = (value: unknown) => { const migrated = migrateData(value); if (!migrated) { showToast('导入失败：文件格式不受支持', 'error'); return false } setData(migrated); showToast('数据导入成功'); return true }
  const clearAll = () => { setData(p => ({ ...p, migrationError: undefined, items: [], events: [], templates: builtInTemplates() })); showToast('用户数据已清空，内置模板已恢复', 'info') }
  const value = useMemo(() => ({ data, toast, showToast, dismissToast: () => setToast(undefined), saveLifecycleRecord, updateTemplate, archiveTemplate, addItem, updateItem, addTracker, updateTracker, deleteTracker, completeMaintenance, replaceConsumable, changeSpare, useOnce, renewItem, archiveItem, restoreItem, updateSettings, importData, clearAll }), [data, toast, showToast])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
export function useAppData() { const value = useContext(AppContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
