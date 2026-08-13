import type { Item, ItemEvent } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { today } from '../../utils/date'
import { eventInput, eventLabel } from '../../utils/events'
import { recordInput, validateRecord } from '../../utils/forms'

const blank = () => ({ date: today(), quantity: '', cost: '', notes: '', serviceProvider: '', expiryDate: '', autoRenew: false, action: 'usage' as 'usage' | 'maintenance' })

Page({
  data: { mode: 'edit', id: '', itemId: '', item: null as Item | null, event: null as ItemEvent | null, title: '编辑记录', currency: '', form: blank(), error: '', confirming: false, actionIndex: 0, actionOptions: ['使用一次', '已维护'], actionValues: ['usage', 'maintenance'] as Array<'usage' | 'maintenance'> },
  onLoad(query: Record<string, string>) {
    const data = itemRepository.load()
    const event = query.id ? data.events.find(candidate => candidate.id === query.id) : undefined
    if (event?.type === 'purchased') { wx.showToast({ title: '购买记录请在物品编辑中修改', icon: 'none' }); setTimeout(() => wx.navigateBack(), 0); return }
    const itemId = query.itemId ?? event?.itemId ?? ''
    const item = data.items.find(candidate => candidate.id === itemId)
    if (!item) return
    const original = event ? eventInput(event) : undefined
    const actionValues: Array<'usage' | 'maintenance'> = item.rules.kind !== 'durable' ? ['usage'] : [item.rules.trackUsage ? 'usage' : undefined, item.rules.trackMaintenance ? 'maintenance' : undefined].filter((value): value is 'usage' | 'maintenance' => !!value)
    const safeActions = actionValues.length ? actionValues : ['usage']
    const initialAction = original?.action ?? safeActions[0]
    this.setData({ mode: query.mode === 'new' ? 'new' : 'edit', id: event?.id ?? '', itemId, item, event: event ?? null, title: event ? `编辑${eventLabel(event.type)}` : `为“${item.name}”添加记录`, currency: item.currency, actionValues: safeActions, actionOptions: safeActions.map(value => value === 'usage' ? '使用一次' : '已维护'), actionIndex: Math.max(0, safeActions.indexOf(initialAction)), form: original ? { date: original.date, quantity: original.quantity === undefined ? '' : String(original.quantity), cost: original.cost === undefined ? '' : String(original.cost), notes: original.notes ?? '', serviceProvider: original.serviceProvider ?? '', expiryDate: original.expiryDate ?? '', autoRenew: original.autoRenew ?? false, action: initialAction } : { ...blank(), autoRenew: item.lifecycleState?.autoRenew ?? false, action: initialAction } })
    wx.setNavigationBarTitle({ title: event ? '编辑记录' : '添加记录' })
  },
  input(event: MiniProgramInputEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value, error: '' }) },
  inputCurrency(event: MiniProgramInputEvent) { this.setData({ currency: event.detail.value, error: '' }) },
  chooseDate(event: MiniProgramPickerEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value, error: '' }) },
  toggle(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value }) },
  chooseAction(event: MiniProgramPickerEvent) { const actionIndex = Number(event.detail.value); this.setData({ actionIndex, 'form.action': this.data.actionValues[actionIndex] }) },
  save() {
    const item = this.data.item
    if (!item) return
    const error = validateRecord(this.data.form, item.lifecycleType === 'renewal')
    if (error) return this.setData({ error })
    const input = recordInput(this.data.form)
    if (input.cost !== undefined && !this.data.currency.trim()) return this.setData({ error: '填写金额时，请同时填写货币' })
    const options = { itemCurrency: this.data.currency.trim() || undefined }
    const ok = this.data.mode === 'new' ? itemRepository.addActivity(item.id, input, options) : itemRepository.updateEvent(this.data.id, input, options)
    if (!ok) return this.setData({ error: '保存失败，请检查金额和货币' })
    wx.showToast({ title: '记录已保存', icon: 'success' })
    wx.navigateBack()
  },
  askDelete() { this.setData({ confirming: true }) },
  cancelDelete() { this.setData({ confirming: false }) },
  deleteEvent() { itemRepository.deleteEvent(this.data.id); wx.showToast({ title: '记录已删除', icon: 'success' }); wx.navigateBack() },
})
