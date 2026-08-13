import { ruleSummary } from '../../models/lifecycle'
import type { Item, LifecycleRules } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { optionalNumber, validateRules } from '../../utils/forms'
import { itemHasAmount } from '../../utils/money'

Page({
  data: {
    id: '', item: null as Item | null, name: '', currency: '', hasAmount: false, hasEventAmount: false, hasPurchaseEvent: false, confirmingCurrency: false,
    unit: '', purchaseDate: '', purchasePrice: '', model: '', warrantyEndsAt: '', notes: '',
    unitOptions: ['天', '周', '月', '年'], lifeUnitOptions: ['月', '年'], usageModeOptions: ['持续使用', '按次使用'], valueModeOptions: ['按持有天数', '按使用次数'],
    rules: null as LifecycleRules | null, rulesSummary: '', error: '',
  },
  onLoad(query: Record<string, string>) { this.setData({ id: query.id ?? '' }); this.load() },
  load() {
    const data = itemRepository.load()
    const item = data.items.find(candidate => candidate.id === this.data.id)
    if (!item) return
    this.setData({ item, name: item.name, currency: item.currency, hasAmount: itemHasAmount(item, data.events), hasEventAmount: data.events.some(event => event.itemId === item.id && typeof event.metadata?.cost === 'number'), hasPurchaseEvent: data.events.some(event => event.itemId === item.id && event.type === 'purchased'), unit: item.unit ?? '', purchaseDate: item.purchaseDate ?? '', purchasePrice: item.purchasePrice === undefined ? '' : String(item.purchasePrice), model: item.lifecycleState?.model ?? '', warrantyEndsAt: item.lifecycleState?.warrantyEndsAt ?? '', notes: item.notes ?? '', rules: { ...item.rules }, rulesSummary: ruleSummary(item.rules) })
  },
  input(event: MiniProgramInputEvent & MiniProgramTapEvent) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value, error: '' }) },
  chooseDate(event: MiniProgramPickerEvent & MiniProgramTapEvent) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }) },
  ruleNumber(event: MiniProgramInputEvent & MiniProgramTapEvent) { if (!this.data.rules) return; const rules = { ...this.data.rules, [event.currentTarget.dataset.field]: Number(event.detail.value) } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleSwitch(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { if (!this.data.rules) return; const key = event.currentTarget.dataset.field; const rules = { ...this.data.rules, [key]: event.detail.value, ...(key === 'trackUsage' && event.detail.value ? { valueMode: 'usageCount' } : {}) } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUnit(event: MiniProgramPickerEvent & MiniProgramTapEvent) { if (!this.data.rules) return; const units = ['day', 'week', 'month', 'year']; const rules = { ...this.data.rules, [event.currentTarget.dataset.field]: units[Number(event.detail.value)] } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleLifeUnit(event: MiniProgramPickerEvent) { if (!this.data.rules) return; const rules = { ...this.data.rules, expectedLifeUnit: Number(event.detail.value) === 0 ? 'month' : 'year' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUsageMode(event: MiniProgramPickerEvent) { if (!this.data.rules) return; const active = Number(event.detail.value) === 1; const rules = { ...this.data.rules, usageMode: active ? 'active' : 'continuous', trackUsage: active, valueMode: active ? 'usageCount' : 'ownershipDays' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleValueMode(event: MiniProgramPickerEvent) { if (!this.data.rules) return; const rules = { ...this.data.rules, valueMode: Number(event.detail.value) === 0 ? 'ownershipDays' : 'usageCount' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  save() {
    const item = this.data.item; const rules = this.data.rules; const name = this.data.name.trim(); const currency = this.data.currency.trim()
    if (!item || !rules) return
    if (!name) return this.setData({ error: '请输入物品名称' })
    if (this.data.hasPurchaseEvent && !this.data.purchaseDate) return this.setData({ error: '购买日期不能为空' })
    const purchasePrice = optionalNumber(this.data.purchasePrice)
    if (purchasePrice !== undefined && (!(purchasePrice >= 0) || !Number.isFinite(purchasePrice))) return this.setData({ error: '购买价格不能小于 0' })
    const nextHasAmount = this.data.hasEventAmount || purchasePrice !== undefined
    if (nextHasAmount && !currency) return this.setData({ error: '填写金额时，请同时填写货币' })
    const rulesError = validateRules(rules)
    if (rulesError) return this.setData({ error: rulesError })
    if (this.data.hasAmount && nextHasAmount && currency !== item.currency) return this.setData({ confirmingCurrency: true })
    this.persist()
  },
  persist() {
    const item = this.data.item; const rules = this.data.rules
    if (!item || !rules) return
    itemRepository.updateItem({ ...item, name: this.data.name.trim(), currency: this.data.currency.trim(), unit: item.lifecycleType === 'consumable' ? this.data.unit.trim() || undefined : item.unit, purchaseDate: item.lifecycleType === 'durable' ? this.data.purchaseDate || undefined : item.purchaseDate, purchasePrice: item.lifecycleType === 'durable' ? optionalNumber(this.data.purchasePrice) : item.purchasePrice, notes: this.data.notes.trim() || undefined, lifecycleState: { ...item.lifecycleState, model: this.data.model.trim() || undefined, warrantyEndsAt: this.data.warrantyEndsAt || undefined } })
    itemRepository.updateRules(item.id, rules)
    wx.showToast({ title: '物品已保存', icon: 'success' })
    wx.navigateBack()
  },
  cancelCurrency() { this.setData({ confirmingCurrency: false }) },
  confirmCurrency() { this.setData({ confirmingCurrency: false }); this.persist() },
})
