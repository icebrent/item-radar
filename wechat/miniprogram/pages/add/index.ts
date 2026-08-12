import { defaultRules, lifecycleOptions, lifecycleTypes, ruleSummary } from '../../models/lifecycle'
import type { Item, ItemCategory, LifecycleRules, LifecycleType } from '../../models/types'
import { itemRepository } from '../../services/itemRepository'
import { DEFAULT_CURRENCY } from '../../services/storage'
import { today } from '../../utils/date'
import { optionalNumber, recordInput, validateRecord, validateRules } from '../../utils/forms'
import { existingItemStep, initialAddStep, newItemStep, previousAddStep, type AddStep } from '../../utils/addFlow'

const categoryFor = (type: LifecycleType): ItemCategory => type === 'consumable' ? '耗材' : type === 'durable' ? '数码设备' : '其他'
const blankForm = () => ({ date: today(), cost: '', notes: '', quantity: '', serviceProvider: '', expiryDate: '', autoRenew: false, warrantyEndsAt: '', model: '', purchasePrice: '', action: 'usage' as 'usage' | 'maintenance' })

Page({
  data: {
    step: initialAddStep() as AddStep,
    items: [] as Item[],
    selectedItem: null as Item | null,
    selectedId: '',
    actionOptions: ['使用一次', '已维护'],
    actionValues: ['usage', 'maintenance'] as Array<'usage' | 'maintenance'>,
    unitOptions: ['天', '周', '月', '年'],
    lifeUnitOptions: ['月', '年'],
    usageModeOptions: ['持续使用', '按次使用'],
    valueModeOptions: ['按持有天数', '按使用次数'],
    name: '',
    currency: DEFAULT_CURRENCY,
    recordCurrency: '',
    type: 'consumable' as LifecycleType,
    typeOptions: lifecycleOptions,
    typeIndex: 0,
    rules: defaultRules('consumable') as LifecycleRules,
    rulesSummary: ruleSummary(defaultRules('consumable')),
    rulesOpen: false,
    unit: '份',
    form: blankForm(),
    typeInfo: lifecycleTypes.consumable,
    error: '',
    helpOpen: false,
    helpTitle: '',
    helpDescription: '',
  },
  onShow() {
    const items = [...itemRepository.load().items].sort((a, b) => a.name.localeCompare(b.name))
    this.setData({ items, selectedItem: null, step: initialAddStep(), selectedId: '', error: '' })
  },
  beginNew() {
    this.setData({ step: newItemStep(), selectedId: '', currency: DEFAULT_CURRENCY, recordCurrency: '', form: blankForm(), error: '' })
  },
  beginExisting(event: MiniProgramTapEvent) {
    const selectedId = event.currentTarget.dataset.id
    const item = this.data.items.find(candidate => candidate.id === selectedId)
    if (!item) return
    const actionValues: Array<'usage' | 'maintenance'> = item.rules.kind !== 'durable' ? ['usage'] : [item.rules.trackUsage ? 'usage' : undefined, item.rules.trackMaintenance ? 'maintenance' : undefined].filter((value): value is 'usage' | 'maintenance' => !!value)
    const safeActions = actionValues.length ? actionValues : ['usage']
    const action = safeActions[0]
    this.setData({ step: existingItemStep(), selectedId, selectedItem: item, recordCurrency: item.currency, actionValues: safeActions, actionOptions: safeActions.map(value => value === 'usage' ? '使用一次' : '已维护'), form: { ...blankForm(), autoRenew: item.lifecycleState?.autoRenew ?? false, action }, typeInfo: lifecycleTypes[item.lifecycleType], error: '' })
  },
  backToChoose() { this.setData({ step: previousAddStep(), selectedId: '', selectedItem: null, recordCurrency: '', error: '' }) },
  showCurrencyHelp() { this.setData({ helpOpen: true, helpTitle: '货币如何使用', helpDescription: '没有记录金额时可以留空。填写金额后，这个物品的费用、统计和趋势都会使用这里的货币名称，不会联网换算。' }) },
  showTypeHelp() { this.setData({ helpOpen: true, helpTitle: '怎样选择物品类型', helpDescription: '需要补货：会慢慢用完的东西。定期要做：隔一段时间再做一次的事情。长期使用：会长期持有、可能需要维护的物品。到期要办：有明确到期时间的事项。' }) },
  closeHelp() { this.setData({ helpOpen: false }) },
  chooseType(event: MiniProgramPickerEvent) {
    const index = Number(event.detail.value)
    const type = this.data.typeOptions[index].value
    const rules = defaultRules(type)
    this.setData({ typeIndex: index, type, rules, rulesSummary: ruleSummary(rules), typeInfo: lifecycleTypes[type], form: blankForm(), rulesOpen: false, error: '' })
  },
  input(event: MiniProgramInputEvent & MiniProgramTapEvent) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value, error: '' }) },
  formInput(event: MiniProgramInputEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value, error: '' }) },
  chooseDate(event: MiniProgramPickerEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value, error: '' }) },
  toggle(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { this.setData({ [`form.${event.currentTarget.dataset.field}`]: event.detail.value }) },
  chooseAction(event: MiniProgramPickerEvent) { this.setData({ 'form.action': this.data.actionValues[Number(event.detail.value)] }) },
  toggleRules() { this.setData({ rulesOpen: !this.data.rulesOpen }) },
  ruleNumber(event: MiniProgramInputEvent & MiniProgramTapEvent) { const key = event.currentTarget.dataset.field; const value = Number(event.detail.value); const rules = { ...this.data.rules, [key]: Number.isFinite(value) ? value : 0 } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleSwitch(event: MiniProgramSwitchEvent & MiniProgramTapEvent) { const key = event.currentTarget.dataset.field; const rules = { ...this.data.rules, [key]: event.detail.value, ...(key === 'trackUsage' && event.detail.value ? { valueMode: 'usageCount' } : {}) } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUnit(event: MiniProgramPickerEvent & MiniProgramTapEvent) { const units = ['day', 'week', 'month', 'year']; const key = event.currentTarget.dataset.field; const rules = { ...this.data.rules, [key]: units[Number(event.detail.value)] } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleLifeUnit(event: MiniProgramPickerEvent) { const rules = { ...this.data.rules, expectedLifeUnit: Number(event.detail.value) === 0 ? 'month' : 'year' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleUsageMode(event: MiniProgramPickerEvent) { const active = Number(event.detail.value) === 1; const rules = { ...this.data.rules, usageMode: active ? 'active' : 'continuous', trackUsage: active, valueMode: active ? 'usageCount' : 'ownershipDays' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  ruleValueMode(event: MiniProgramPickerEvent) { const rules = { ...this.data.rules, valueMode: Number(event.detail.value) === 0 ? 'ownershipDays' : 'usageCount' } as LifecycleRules; this.setData({ rules, rulesSummary: ruleSummary(rules) }) },
  submit() {
    const item = this.data.step === 'existing' ? this.data.items.find(candidate => candidate.id === this.data.selectedId) : undefined
    const activeType = item?.lifecycleType ?? this.data.type
    const activeRules = item?.rules ?? this.data.rules
    const name = this.data.name.trim()
    const currency = this.data.currency.trim()
    if (this.data.step === 'new' && !name) return this.setData({ error: '请输入物品名称' })
    if (this.data.step === 'new' && this.data.items.some(candidate => candidate.name.trim().toLowerCase() === name.toLowerCase())) return this.setData({ error: '已有同名物品，请返回并选择它添加记录' })
    const validation = validateRecord(this.data.form, activeType === 'renewal')
    if (validation) return this.setData({ error: validation })
    if (this.data.step === 'new' && activeType === 'consumable' && !this.data.unit.trim()) return this.setData({ error: '请输入数量单位' })
    if (this.data.form.purchasePrice && (!(Number(this.data.form.purchasePrice) >= 0) || !Number.isFinite(Number(this.data.form.purchasePrice)))) return this.setData({ error: '购买价格不能小于 0' })
    const hasEnteredAmount = this.data.step === 'new' ? (activeType === 'durable' ? this.data.form.purchasePrice !== '' : this.data.form.cost !== '') : this.data.form.cost !== ''
    const activeCurrency = item ? (item.currency || this.data.recordCurrency).trim() : currency
    if (hasEnteredAmount && !activeCurrency) return this.setData({ error: '填写金额时，请同时填写货币' })
    if (this.data.step === 'new') { const rulesError = validateRules(this.data.rules); if (rulesError) return this.setData({ error: rulesError }) }
    if (item && activeType === 'durable' && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance) return this.setData({ error: '这个物品尚未开启使用或维护记录，请先在详情中调整提醒设置' })
    let id: string
    if (item) {
      if (!itemRepository.addActivity(item.id, recordInput(this.data.form), { itemCurrency: this.data.recordCurrency.trim() || undefined })) return this.setData({ error: '记录保存失败，请检查金额和货币' })
      id = item.id
    } else {
      const template = itemRepository.load().templates.find(candidate => candidate.lifecycleType === activeType)
      if (!template) return this.setData({ error: '暂时无法创建这个物品，请稍后再试' })
      const input = recordInput(this.data.form)
      id = itemRepository.createItem({ name, currency, category: categoryFor(activeType), template, rules: this.data.rules, unit: activeType === 'consumable' ? this.data.unit.trim() : undefined, purchaseDate: activeType === 'durable' ? this.data.form.date : undefined, purchasePrice: activeType === 'durable' ? optionalNumber(this.data.form.purchasePrice) : undefined, notes: activeType === 'durable' ? this.data.form.notes.trim() || undefined : undefined, model: activeType === 'durable' ? this.data.form.model.trim() || undefined : undefined, warrantyEndsAt: activeType === 'durable' ? this.data.form.warrantyEndsAt || undefined : undefined, initialRecord: activeType === 'durable' ? undefined : input })
    }
    wx.showToast({ title: item ? '记录已保存' : '物品已创建', icon: 'success' })
    wx.switchTab({ url: '/pages/items/index', success: () => setTimeout(() => wx.navigateTo({ url: `/pages/item-detail/index?id=${encodeURIComponent(id)}&source=items` }), 50) })
  },
})
