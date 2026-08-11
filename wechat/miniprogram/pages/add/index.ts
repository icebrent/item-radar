import { defaultRules, lifecycleOptions, lifecycleTypes, ruleSummary } from '../../models/lifecycle'
import type { Item, ItemCategory, LifecycleRules, LifecycleType } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { today } from '../../utils/date'
import { optionalNumber, recordInput, validateRecord, validateRules } from '../../utils/forms'

const categoryFor = (type: LifecycleType): ItemCategory => type === 'consumable' ? '耗材' : type === 'durable' ? '数码设备' : '其他'
const blankForm = () => ({ date: today(), cost: '', notes: '', quantity: '', serviceProvider: '', expiryDate: '', autoRenew: false, warrantyEndsAt: '', model: '', purchasePrice: '', action: 'usage' as 'usage' | 'maintenance' })
Page({
  data: { items: [] as Item[], objectOptions: ['＋ 添加新物品'], actionOptions: ['使用一次', '已维护'], unitOptions: ['天', '周', '月', '年'], lifeUnitOptions: ['月', '年'], usageModeOptions: ['持续使用型', '主动使用型'], valueModeOptions: ['按持有天数', '按使用次数'], objectIndex: 0, isNew: true, name: '', type: 'consumable' as LifecycleType, typeOptions: lifecycleOptions, typeIndex: 0, rules: defaultRules('consumable') as LifecycleRules, rulesSummary: ruleSummary(defaultRules('consumable')), rulesOpen: false, unit: '份', form: blankForm(), typeInfo: lifecycleTypes.consumable, error: '' },
  onShow() { const items = [...itemRepository.load().items].sort((a, b) => a.name.localeCompare(b.name)); this.setData({ items, objectOptions: ['＋ 添加新物品', ...items.map(item => item.name)] }) },
  chooseObject(event: MiniProgramPickerEvent) { const index = Number(event.detail.value); const item = index ? this.data.items[index - 1] : undefined; const action = item?.rules.kind === 'durable' && item.rules.trackMaintenance && !item.rules.trackUsage ? 'maintenance' : 'usage'; this.setData({ objectIndex: index, isNew: !item, form: { ...blankForm(), autoRenew: item?.lifecycleState?.autoRenew ?? false, action }, typeInfo: item ? lifecycleTypes[item.lifecycleType] : lifecycleTypes[this.data.type], error: '' }) },
  chooseType(event: MiniProgramPickerEvent) { const index = Number(event.detail.value); const type = this.data.typeOptions[index].value; const rules = defaultRules(type); this.setData({ typeIndex: index, type, rules, rulesSummary: ruleSummary(rules), typeInfo: lifecycleTypes[type], form: blankForm(), rulesOpen: false, error: '' }) },
  input(event: MiniProgramInputEvent & MiniProgramTapEvent) { const field = event.currentTarget.dataset.field; this.setData({ [field]: event.detail.value, error: '' }) },
  formInput(event: MiniProgramInputEvent & MiniProgramTapEvent) { const field = event.currentTarget.dataset.field; this.setData({ [`form.${field}`]: event.detail.value, error: '' }) },
  chooseDate(event: MiniProgramPickerEvent & MiniProgramTapEvent) { const field = event.currentTarget.dataset.field; this.setData({ [`form.${field}`]: event.detail.value, error: '' }) },
  toggle(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { const field = event.currentTarget.dataset.field; this.setData({ [`form.${field}`]: event.detail.value }) },
  chooseAction(event: MiniProgramPickerEvent) { this.setData({ 'form.action': Number(event.detail.value) === 0 ? 'usage' : 'maintenance' }) },
  toggleRules() { this.setData({ rulesOpen: !this.data.rulesOpen }) },
  ruleNumber(event: MiniProgramInputEvent & MiniProgramTapEvent) { const key = event.currentTarget.dataset.field; const value = Number(event.detail.value); const rules = { ...this.data.rules, [key]: Number.isFinite(value) ? value : 0 } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleSwitch(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { const key = event.currentTarget.dataset.field; const rules = { ...this.data.rules, [key]: event.detail.value, ...(key === 'trackUsage' && event.detail.value ? { valueMode: 'usageCount' } : {}) } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUnit(event: MiniProgramPickerEvent & MiniProgramTapEvent) { const units = ['day', 'week', 'month', 'year']; const key = event.currentTarget.dataset.field; const rules = { ...this.data.rules, [key]: units[Number(event.detail.value)] } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleLifeUnit(event: MiniProgramPickerEvent) { const rules = { ...this.data.rules, expectedLifeUnit: Number(event.detail.value) === 0 ? 'month' : 'year' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUsageMode(event: MiniProgramPickerEvent) { const active = Number(event.detail.value) === 1; const rules = { ...this.data.rules, usageMode: active ? 'active' : 'continuous', trackUsage: active, valueMode: active ? 'usageCount' : 'ownershipDays' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleValueMode(event: MiniProgramPickerEvent) { const rules = { ...this.data.rules, valueMode: Number(event.detail.value) === 0 ? 'ownershipDays' : 'usageCount' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  submit() {
    const item = this.data.isNew ? undefined : this.data.items[this.data.objectIndex - 1]; const activeType = item?.lifecycleType ?? this.data.type; const activeRules = item?.rules ?? this.data.rules; const name = this.data.name.trim()
    if (this.data.isNew && !name) return this.setData({ error: '请输入物品名称' })
    if (this.data.isNew && this.data.items.some(candidate => candidate.name.trim().toLowerCase() === name.toLowerCase())) return this.setData({ error: '已有同名物品，请直接选择它记录活动' })
    const validation = validateRecord(this.data.form, activeType === 'renewal'); if (validation) return this.setData({ error: validation })
    if (this.data.isNew && activeType === 'consumable' && !this.data.unit.trim()) return this.setData({ error: '请输入固定数量单位' })
    if (this.data.form.purchasePrice && (!(Number(this.data.form.purchasePrice) >= 0) || !Number.isFinite(Number(this.data.form.purchasePrice)))) return this.setData({ error: '购买价格不能小于 0' })
    if (this.data.isNew) { const rulesError = validateRules(this.data.rules); if (rulesError) return this.setData({ error: rulesError }) }
    if (!this.data.isNew && activeType === 'durable' && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance) return this.setData({ error: '该物品尚未开启使用或维护追踪，请先在详情中编辑规则' })
    let id: string
    if (item) { if (!itemRepository.addActivity(item.id, recordInput(this.data.form))) return this.setData({ error: '活动记录保存失败，请检查必填字段' }); id = item.id } else { const data = itemRepository.load(); const template = data.templates.find(candidate => candidate.lifecycleType === activeType); if (!template) return this.setData({ error: '找不到对应的类型模板' }); const input = recordInput(this.data.form); id = itemRepository.createItem({ name, category: categoryFor(activeType), template, rules: this.data.rules, unit: activeType === 'consumable' ? this.data.unit.trim() : undefined, purchaseDate: activeType === 'durable' ? this.data.form.date : undefined, purchasePrice: activeType === 'durable' ? optionalNumber(this.data.form.purchasePrice) : undefined, notes: activeType === 'durable' ? this.data.form.notes.trim() || undefined : undefined, model: activeType === 'durable' ? this.data.form.model.trim() || undefined : undefined, warrantyEndsAt: activeType === 'durable' ? this.data.form.warrantyEndsAt || undefined : undefined, initialRecord: activeType === 'durable' ? undefined : input }) }
    this.setData({ objectIndex: 0, isNew: true, name: '', type: 'consumable', typeIndex: 0, rules: defaultRules('consumable'), rulesSummary: ruleSummary(defaultRules('consumable')), form: blankForm(), error: '' })
    wx.showToast({ title: item ? '记录已保存' : '物品已创建', icon: 'success' }); wx.switchTab({ url: '/pages/items/index', success: () => setTimeout(() => wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(id)}&source=items` }), 50) })
  },
})
