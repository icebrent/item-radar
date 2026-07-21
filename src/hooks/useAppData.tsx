import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, CreateItemInput, Item, ItemEvent, LifecycleRecordInput, LifecycleRules, Settings } from '../models/types'
import { freshData, isAppData, loadData, saveData } from '../services/storage'
import { nowIso, uid } from '../utils/date'
import { eventDescription, eventMetadata, eventTypeFor, rebuildItemState } from '../utils/events'

type ToastKind = 'success' | 'error' | 'info'
interface Toast { id: string; message: string; kind: ToastKind; undo?: () => void }
interface AppContextValue {
  data: AppData
  toast?: Toast
  showToast: (message: string, kind?: ToastKind, undo?: () => void) => void
  dismissToast: () => void
  createItem: (input: CreateItemInput) => string
  addActivity: (itemId: string, input: LifecycleRecordInput) => boolean
  updateItem: (item: Item) => void
  updateRules: (itemId: string, rules: LifecycleRules) => void
  updateEvent: (eventId: string, input: LifecycleRecordInput) => boolean
  deleteEvent: (eventId: string) => void
  deleteItem: (itemId: string) => void
  updateSettings: (settings: Settings) => void
  importData: (value: unknown) => boolean
  clearAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [toast, setToast] = useState<Toast>()
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } saveData(data) }, [data])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(undefined), 5000); return () => clearTimeout(timer) }, [toast])

  const showToast = useCallback((message: string, kind: ToastKind = 'success', undo?: () => void) => setToast({ id: uid(), message, kind, undo }), [])
  const makeEvent = (item: Item, input: LifecycleRecordInput): ItemEvent => {
    const stamp = nowIso(); const type = eventTypeFor(item, input)
    return { id: uid(), itemId: item.id, type, date: input.date, createdAt: stamp, updatedAt: stamp, description: eventDescription(type, input, item), metadata: eventMetadata(input) }
  }

  const createItem = (input: CreateItemInput) => {
    const stamp = nowIso()
    let item: Item = {
      id: uid(), name: input.name, category: input.category, templateId: input.template.id, lifecycleType: input.template.lifecycleType,
      rules: input.rules, unit: input.unit, purchaseDate: input.purchaseDate, purchasePrice: input.purchasePrice, notes: input.notes,
      lifecycleState: { model: input.model, warrantyEndsAt: input.warrantyEndsAt }, createdAt: stamp, updatedAt: stamp,
    }
    const event = input.initialRecord ? makeEvent(item, input.initialRecord) : undefined
    if (event) item = rebuildItemState(item, [event])
    setData(previous => ({ ...previous, items: [...previous.items, item], events: event ? [event, ...previous.events] : previous.events }))
    showToast('物品已创建')
    return item.id
  }

  const addActivity = (itemId: string, input: LifecycleRecordInput) => {
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item) return false
    if (item.lifecycleType === 'renewal' && !input.expiryDate) { showToast('请填写新的到期日期', 'error'); return false }
    const event = makeEvent(item, input)
    setData(previous => { const events = [event, ...previous.events]; return { ...previous, events, items: previous.items.map(candidate => candidate.id === itemId ? { ...rebuildItemState(candidate, events), updatedAt: nowIso() } : candidate) } })
    showToast('活动记录已保存')
    return true
  }

  const updateItem = (item: Item) => { setData(previous => ({ ...previous, items: previous.items.map(candidate => candidate.id === item.id ? { ...item, updatedAt: nowIso() } : candidate) })); showToast('物品属性已保存') }
  const updateRules = (itemId: string, rules: LifecycleRules) => { setData(previous => ({ ...previous, items: previous.items.map(item => item.id === itemId ? { ...item, rules, updatedAt: nowIso() } : item) })); showToast('物品规则已更新') }

  const updateEvent = (eventId: string, input: LifecycleRecordInput) => {
    const existing = data.events.find(event => event.id === eventId); const item = data.items.find(candidate => candidate.id === existing?.itemId)
    if (!existing || !item) return false
    if (existing.type === 'renewed' && !input.expiryDate) { showToast('请填写新的到期日期', 'error'); return false }
    const updated: ItemEvent = { ...existing, date: input.date, updatedAt: nowIso(), description: eventDescription(existing.type, input, item), metadata: eventMetadata(input) }
    setData(previous => {
      const events = previous.events.map(event => event.id === eventId ? updated : event)
      return { ...previous, events, items: previous.items.map(candidate => candidate.id === item.id ? { ...rebuildItemState(candidate, events), updatedAt: nowIso() } : candidate) }
    })
    showToast('活动记录已更新')
    return true
  }

  const deleteEvent = (eventId: string) => {
    const target = data.events.find(event => event.id === eventId)
    if (!target) return
    setData(previous => {
      const events = previous.events.filter(event => event.id !== eventId)
      return { ...previous, events, items: previous.items.map(item => item.id === target.itemId ? { ...rebuildItemState(item, events), updatedAt: nowIso() } : item) }
    })
    showToast('活动记录已删除', 'info')
  }

  const deleteItem = (itemId: string) => {
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item) return
    const itemEvents = data.events.filter(event => event.itemId === itemId)
    setData(previous => ({ ...previous, items: previous.items.filter(candidate => candidate.id !== itemId), events: previous.events.filter(event => event.itemId !== itemId) }))
    showToast('物品及其活动记录已删除', 'info', () => setData(previous => ({ ...previous, items: previous.items.some(candidate => candidate.id === itemId) ? previous.items : [...previous.items, item], events: [...itemEvents.filter(saved => !previous.events.some(event => event.id === saved.id)), ...previous.events] })))
  }

  const updateSettings = (settings: Settings) => { setData(previous => ({ ...previous, settings })); showToast('设置已保存') }
  const importData = (value: unknown) => { if (!isAppData(value)) { showToast('导入失败：只支持当前测试版数据格式', 'error'); return false } setData(value); showToast('数据导入成功'); return true }
  const clearAll = () => { setData(freshData()); showToast('用户数据已清空，四个类型模板已保留', 'info') }
  const value = useMemo(() => ({ data, toast, showToast, dismissToast: () => setToast(undefined), createItem, addActivity, updateItem, updateRules, updateEvent, deleteEvent, deleteItem, updateSettings, importData, clearAll }), [data, toast, showToast])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppData() { const value = useContext(AppContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
