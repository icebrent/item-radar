import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LEGACY_CATEGORY, type AppData, type CreateItemInput, type Item, type ItemEvent, type LifecycleRecordInput, type LifecycleRules } from '../models/types'
import { clearData, isAppData, loadData, normalizeData, saveData } from '../services/storage'
import { nowIso, uid } from '../utils/date'
import { createItemEvent, eventDescription, eventMetadata, rebuildItemState, syncPurchasedEvent } from '../utils/events'

type ToastKind = 'success' | 'error' | 'info'
interface Toast { id: string; message: string; kind: ToastKind; undo?: () => void }
interface ActivityWriteOptions { itemCurrency?: string }
interface AppContextValue {
  data: AppData
  toast?: Toast
  showToast: (message: string, kind?: ToastKind, undo?: () => void) => void
  dismissToast: () => void
  createItem: (input: CreateItemInput) => string
  addActivity: (itemId: string, input: LifecycleRecordInput, options?: ActivityWriteOptions) => boolean
  updateItem: (item: Item) => void
  updateRules: (itemId: string, rules: LifecycleRules) => void
  updateEvent: (eventId: string, input: LifecycleRecordInput, options?: ActivityWriteOptions) => boolean
  deleteEvent: (eventId: string) => void
  deleteItem: (itemId: string) => void
  importData: (value: unknown) => boolean
  clearAll: () => boolean
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [toast, setToast] = useState<Toast>()
  const first = useRef(true)
  const alreadySaved = useRef<AppData | undefined>(undefined)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (alreadySaved.current === data) { alreadySaved.current = undefined; return }
    saveData(data)
  }, [data])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(undefined), toast.undo ? 8000 : 5000); return () => clearTimeout(timer) }, [toast])

  const showToast = useCallback((message: string, kind: ToastKind = 'success', undo?: () => void) => setToast({ id: uid(), message, kind, undo }), [])
  const makeEvent = (item: Item, input: LifecycleRecordInput): ItemEvent => {
    const stamp = nowIso()
    return createItemEvent(item, input, uid(), stamp)
  }

  const createItem = (input: CreateItemInput) => {
    const currency = input.currency.trim()
    if (!input.initialRecord) throw new Error('Initial lifecycle record is required')
    if (currency.length > 24 || ((input.purchasePrice !== undefined || input.initialRecord?.cost !== undefined) && !currency)) throw new Error('Invalid item currency')
    if (input.template.lifecycleType === 'durable' && !input.purchaseDate) throw new Error('Purchase date is required')
    const stamp = nowIso()
    let item: Item = {
      id: uid(), name: input.name, currency, category: LEGACY_CATEGORY, templateId: input.template.id, lifecycleType: input.template.lifecycleType,
      rules: input.rules, unit: input.unit, purchaseDate: input.purchaseDate, purchasePrice: input.purchasePrice, notes: input.notes,
      lifecycleState: { model: input.model, warrantyEndsAt: input.warrantyEndsAt }, createdAt: stamp, updatedAt: stamp,
    }
    const initialRecord = item.lifecycleType === 'durable' ? { date: item.purchaseDate!, cost: item.purchasePrice, notes: item.notes } : input.initialRecord
    const event = makeEvent(item, initialRecord)
    item = rebuildItemState(item, [event])
    setData(previous => ({ ...previous, items: [...previous.items, item], events: [event, ...previous.events] }))
    showToast('物品已创建')
    return item.id
  }

  const addActivity = (itemId: string, input: LifecycleRecordInput, options?: ActivityWriteOptions) => {
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item) return false
    if (item.lifecycleType === 'durable' && input.action === undefined) { showToast('请选择使用或维护操作', 'error'); return false }
    const currency = (options?.itemCurrency ?? item.currency).trim()
    if (currency.length > 24 || (input.cost !== undefined && !currency)) { showToast('填写费用时，请同时填写货币', 'error'); return false }
    if (item.lifecycleType === 'renewal' && !input.expiryDate) { showToast('请填写新的到期日期', 'error'); return false }
    const nextItem = { ...item, currency }
    const event = makeEvent(nextItem, input)
    setData(previous => { const events = [event, ...previous.events]; return { ...previous, events, items: previous.items.map(candidate => candidate.id === itemId ? { ...rebuildItemState({ ...candidate, currency }, events), updatedAt: nowIso() } : candidate) } })
    showToast('记录已保存')
    return true
  }

  const updateItem = (item: Item) => {
    const purchased = data.events.find(event => event.itemId === item.id && event.type === 'purchased')
    if (purchased && !item.purchaseDate) { showToast('购买日期不能为空', 'error'); return }
    const hasAmount = item.purchasePrice !== undefined || data.events.some(event => event.itemId === item.id && typeof event.metadata?.cost === 'number')
    if (item.currency.trim().length > 24 || (hasAmount && !item.currency.trim())) { showToast('请检查货币名称', 'error'); return }
    const stamp = nowIso()
    const normalized = { ...item, currency: item.currency.trim(), updatedAt: stamp }
    setData(previous => ({ ...previous, items: previous.items.map(candidate => candidate.id === item.id ? normalized : candidate), events: previous.events.map(event => syncPurchasedEvent(event, normalized, stamp)) }))
    showToast('物品属性已保存')
  }
  const updateRules = (itemId: string, rules: LifecycleRules) => {
    setData(previous => ({
      ...previous,
      items: previous.items.map(item => item.id === itemId ? { ...item, rules, lifecycleState: rules.kind === 'renewal' ? { ...item.lifecycleState, autoRenew: rules.autoRenew } : item.lifecycleState, updatedAt: nowIso() } : item),
    }))
    showToast('提醒设置已更新')
  }

  const updateEvent = (eventId: string, input: LifecycleRecordInput, options?: ActivityWriteOptions) => {
    const existing = data.events.find(event => event.id === eventId); const item = data.items.find(candidate => candidate.id === existing?.itemId)
    if (!existing || !item || existing.type === 'purchased') return false
    const currency = (options?.itemCurrency ?? item.currency).trim()
    if (currency.length > 24 || (input.cost !== undefined && !currency)) { showToast('填写费用时，请同时填写货币', 'error'); return false }
    if (existing.type === 'renewed' && !input.expiryDate) { showToast('请填写新的到期日期', 'error'); return false }
    const nextItem = { ...item, currency }
    const updated: ItemEvent = { ...existing, date: input.date, updatedAt: nowIso(), description: eventDescription(existing.type, input, nextItem), metadata: eventMetadata(input, existing.type) }
    setData(previous => {
      const events = previous.events.map(event => event.id === eventId ? updated : event)
      return { ...previous, events, items: previous.items.map(candidate => candidate.id === item.id ? { ...rebuildItemState({ ...candidate, currency }, events), updatedAt: nowIso() } : candidate) }
    })
    showToast('记录已更新')
    return true
  }

  const deleteEvent = (eventId: string) => {
    const target = data.events.find(event => event.id === eventId)
    if (!target || target.type === 'purchased') return
    setData(previous => {
      const events = previous.events.filter(event => event.id !== eventId)
      return { ...previous, events, items: previous.items.map(item => item.id === target.itemId ? { ...rebuildItemState(item, events), updatedAt: nowIso() } : item) }
    })
    showToast('记录已删除', 'info')
  }

  const deleteItem = (itemId: string) => {
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item) return
    const itemEvents = data.events.filter(event => event.itemId === itemId)
    setData(previous => ({ ...previous, items: previous.items.filter(candidate => candidate.id !== itemId), events: previous.events.filter(event => event.itemId !== itemId) }))
    showToast('物品及其记录已删除', 'info', () => setData(previous => ({ ...previous, items: previous.items.some(candidate => candidate.id === itemId) ? previous.items : [...previous.items, item], events: [...itemEvents.filter(saved => !previous.events.some(event => event.id === saved.id)), ...previous.events] })))
  }

  const importData = (value: unknown) => {
    if (!isAppData(value)) { showToast('这个备份文件无法使用。', 'error'); return false }
    const next = normalizeData(value)
    try { saveData(next) }
    catch { showToast('保存失败，原有数据未替换。请检查设备存储空间。', 'error'); return false }
    alreadySaved.current = next
    setData(next)
    showToast('备份已恢复')
    return true
  }
  const clearAll = () => {
    let result
    try { result = clearData() }
    catch { showToast('无法写入本地存储，原有数据未清空。', 'error'); return false }
    alreadySaved.current = result.data
    setData(result.data)
    if (result.legacyCleared) showToast('所有物品和记录已清空', 'info')
    else showToast('当前存档已清空，但未能清除旧版存档，请重试。', 'error')
    return true
  }
  const value = useMemo(() => ({ data, toast, showToast, dismissToast: () => setToast(undefined), createItem, addActivity, updateItem, updateRules, updateEvent, deleteEvent, deleteItem, importData, clearAll }), [data, toast, showToast])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppData() { const value = useContext(AppContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
