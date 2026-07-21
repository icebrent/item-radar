import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppData, ArchiveReason, Item, ItemEvent, Settings, Tracker } from '../models/types'
import { createSampleData } from '../data/sampleData'
import { isAppData, loadData, saveData } from '../services/storage'
import { nowIso, today, uid } from '../utils/date'

type ToastKind = 'success' | 'error' | 'info'
interface Toast { id: string; message: string; kind: ToastKind; undo?: () => void }
interface AppContextValue {
  data: AppData
  toast?: Toast
  showToast: (message: string, kind?: ToastKind, undo?: () => void) => void
  dismissToast: () => void
  addItem: (item: Item) => void
  updateItem: (item: Item, description?: string) => void
  addTracker: (itemId: string, tracker: Tracker) => void
  updateTracker: (itemId: string, tracker: Tracker) => void
  deleteTracker: (itemId: string, trackerId: string) => void
  completeMaintenance: (itemId: string, trackerId: string) => void
  replaceConsumable: (itemId: string, trackerId: string) => boolean
  changeSpare: (itemId: string, trackerId: string, delta: number, label?: string) => void
  useOnce: (itemId: string) => void
  archiveItem: (itemId: string, reason: ArchiveReason) => void
  restoreItem: (itemId: string) => void
  updateSettings: (settings: Settings) => void
  importData: (value: unknown) => boolean
  resetSamples: () => void
  clearAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [toast, setToast] = useState<Toast>()
  useEffect(() => saveData(data), [data])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(undefined), 3800); return () => clearTimeout(timer) }, [toast])

  const showToast = useCallback((message: string, kind: ToastKind = 'success', undo?: () => void) => setToast({ id: uid(), message, kind, undo }), [])
  const event = (itemId: string, type: ItemEvent['type'], description: string, trackerId?: string, metadata?: Record<string, unknown>): ItemEvent => ({ id: uid(), itemId, trackerId, type, occurredAt: nowIso(), description, metadata })
  const mutateItem = (itemId: string, mutate: (item: Item) => Item, newEvent?: ItemEvent) => setData(prev => ({ ...prev, items: prev.items.map(i => i.id === itemId ? { ...mutate(i), updatedAt: nowIso() } : i), events: newEvent ? [newEvent, ...prev.events] : prev.events }))

  const addItem = (item: Item) => { setData(p => ({ ...p, items: [...p.items, item], events: [event(item.id, 'created', `创建了${item.name}`), ...p.events] })); showToast('物品已创建') }
  const updateItem = (item: Item, description = '编辑了物品信息') => { setData(p => ({ ...p, items: p.items.map(i => i.id === item.id ? { ...item, updatedAt: nowIso() } : i), events: [event(item.id, 'edited', description), ...p.events] })); showToast('更改已保存') }
  const addTracker = (itemId: string, tracker: Tracker) => { mutateItem(itemId, i => ({ ...i, trackers: [...i.trackers, tracker] }), event(itemId, 'edited', '添加了追踪项目', tracker.id)); showToast('追踪项目已添加') }
  const updateTracker = (itemId: string, tracker: Tracker) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.id === tracker.id ? tracker : t) }), event(itemId, 'edited', '更新了追踪设置', tracker.id)); showToast('设置已更新') }
  const deleteTracker = (itemId: string, trackerId: string) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.filter(t => t.id !== trackerId) }), event(itemId, 'edited', '删除了追踪项目', trackerId)); showToast('追踪项目已删除', 'info') }
  const completeMaintenance = (itemId: string, trackerId: string) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'maintenance' ? { ...t, lastCompletedAt: today() } : t) }), event(itemId, 'maintenance', '完成了维护', trackerId)); showToast('维护已完成，下次日期已更新') }
  const replaceConsumable = (itemId: string, trackerId: string) => { const item = data.items.find(i => i.id === itemId); const tracker = item?.trackers.find(t => t.id === trackerId); if (!tracker || tracker.type !== 'consumable') return false; mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'consumable' ? { ...t, startedAt: today(), spareCount: Math.max(0, t.spareCount - 1) } : t) }), event(itemId, 'replacement', `更换了${tracker.name}`, trackerId)); showToast('耗材已更换，使用周期已重置'); return true }
  const changeSpare = (itemId: string, trackerId: string, delta: number, label?: string) => { mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.id === trackerId && t.type === 'consumable' ? { ...t, spareCount: Math.max(0, t.spareCount + delta) } : t) }), event(itemId, 'restock', label ?? (delta > 0 ? '备用数量加一' : '备用数量减一'), trackerId)); showToast(label ?? '备用数量已更新') }
  const useOnce = (itemId: string) => {
    const before = data.items.find(i => i.id === itemId)
    if (!before) return
    const previousUsage = before.trackers.filter(t => t.type === 'usage').map(t => ({ id: t.id, usageCount: t.usageCount, lastUsedAt: t.lastUsedAt }))
    const usageEvent = event(itemId, 'usage', '使用一次')
    mutateItem(itemId, i => ({ ...i, trackers: i.trackers.map(t => t.type === 'usage' ? { ...t, usageCount: t.usageCount + 1, lastUsedAt: today() } : t) }), usageEvent)
    showToast('已记录使用一次', 'success', () => {
      setData(p => ({
        ...p,
        items: p.items.map(i => i.id !== itemId ? i : { ...i, trackers: i.trackers.map(t => {
          if (t.type !== 'usage') return t
          const previous = previousUsage.find(snapshot => snapshot.id === t.id)
          return previous ? { ...t, usageCount: previous.usageCount, lastUsedAt: previous.lastUsedAt } : t
        }) }),
        events: p.events.filter(e => e.id !== usageEvent.id),
      }))
      showToast('已撤销使用记录', 'info')
    })
  }
  const archiveItem = (itemId: string, reason: ArchiveReason) => { mutateItem(itemId, i => ({ ...i, archivedAt: nowIso(), archiveReason: reason }), event(itemId, 'archived', `归档物品：${reason}`)); showToast('物品已归档') }
  const restoreItem = (itemId: string) => { mutateItem(itemId, i => { const { archivedAt: _a, archiveReason: _r, ...rest } = i; return rest }); setData(p => ({ ...p, events: [event(itemId, 'restored', '恢复了物品'), ...p.events] })); showToast('物品已恢复') }
  const updateSettings = (settings: Settings) => { setData(p => ({ ...p, settings })); showToast('设置已保存') }
  const importData = (value: unknown) => { if (!isAppData(value)) { showToast('导入失败：文件结构不正确', 'error'); return false } setData(value); showToast('数据导入成功'); return true }
  const resetSamples = () => { setData(createSampleData()); showToast('示例数据已恢复') }
  const clearAll = () => { setData(p => ({ ...p, items: [], events: [] })); showToast('全部数据已清空', 'info') }

  const value = useMemo(() => ({ data, toast, showToast, dismissToast: () => setToast(undefined), addItem, updateItem, addTracker, updateTracker, deleteTracker, completeMaintenance, replaceConsumable, changeSpare, useOnce, archiveItem, restoreItem, updateSettings, importData, resetSamples, clearAll }), [data, toast, showToast])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppData() { const value = useContext(AppContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
