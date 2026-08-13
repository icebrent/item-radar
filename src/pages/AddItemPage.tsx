import { ArrowLeft, Check, ChevronDown, Plus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { LifecycleRulesFields } from '../components/LifecycleRulesEditor'
import { Button, Field, HelpButton } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { defaultRules, lifecycleOrder, lifecycleTypes, ruleSummary } from '../models/lifecycle'
import type { Item, LifecycleRecordInput, LifecycleRules, LifecycleType } from '../models/types'
import { createBlankAddItemForm, createNewItemDraft, initialRecordForNewItem, type AddItemForm } from '../utils/addItemDraft'
import { existingItemStep, initialAddStep, newItemStep, previousAddStep, type AddStep } from '../utils/addFlow'

const moneyFieldLabel = (label: string, currency: string) => currency.trim() ? `${label}（${currency.trim()}）` : label

export function AddItemPage({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const app = useAppData()
  const items = useMemo(() => [...app.data.items].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')), [app.data.items])
  const [step, setStep] = useState<AddStep>(initialAddStep)
  const [draft, setDraft] = useState(createNewItemDraft)
  const { name, currency, recordCurrency, type, rules, unit, form, rulesOpen, error, errorField } = draft
  const setName = (value: string) => setDraft(previous => ({ ...previous, name: value }))
  const setCurrency = (value: string) => setDraft(previous => ({ ...previous, currency: value }))
  const setRecordCurrency = (value: string) => setDraft(previous => ({ ...previous, recordCurrency: value }))
  const setRules = (value: LifecycleRules) => setDraft(previous => ({ ...previous, rules: value }))
  const setUnit = (value: string) => setDraft(previous => ({ ...previous, unit: value }))
  const setForm = (value: AddItemForm | ((previous: AddItemForm) => AddItemForm)) => setDraft(previous => ({ ...previous, form: typeof value === 'function' ? value(previous.form) : value }))
  const setRulesOpen = (value: boolean | ((previous: boolean) => boolean)) => setDraft(previous => ({ ...previous, rulesOpen: typeof value === 'function' ? value(previous.rulesOpen) : value }))
  const setError = (value: string) => setDraft(previous => ({ ...previous, error: value }))
  const setErrorField = (value: string) => setDraft(previous => ({ ...previous, errorField: value }))
  const nameRef = useRef<HTMLInputElement>(null); const dateRef = useRef<HTMLInputElement>(null); const costRef = useRef<HTMLInputElement>(null); const purchasePriceRef = useRef<HTMLInputElement>(null); const quantityRef = useRef<HTMLInputElement>(null); const expiryRef = useRef<HTMLInputElement>(null); const unitRef = useRef<HTMLInputElement>(null); const currencyRef = useRef<HTMLInputElement>(null)
  const isNew = step.kind === 'new'
  const item = step.kind === 'existing' ? items.find(candidate => candidate.id === step.itemId) : undefined
  const activeType = item?.lifecycleType ?? type
  const activeRules = item?.rules ?? rules
  const activeCurrency = item ? (item.currency || recordCurrency) : currency
  const enteredAmount = isNew ? (activeType === 'durable' ? form.purchasePrice !== '' : form.cost !== '') : form.cost !== ''
  const clearFieldError = (field: string) => { if (errorField === field) { setError(''); setErrorField('') } }
  const set = <K extends keyof AddItemForm>(key: K, value: AddItemForm[K]) => { setForm(previous => ({ ...previous, [key]: value })); clearFieldError(key) }
  const beginNew = () => { setDraft(createNewItemDraft()); setStep(newItemStep()) }
  const beginExisting = (selected: Item) => { setStep(existingItemStep(selected.id)); setRecordCurrency(selected.currency); setForm({ ...createBlankAddItemForm(), autoRenew: selected.lifecycleState?.autoRenew ?? false, action: selected.rules.kind === 'durable' && selected.rules.trackMaintenance && !selected.rules.trackUsage ? 'maintenance' : 'usage' }); setError(''); setErrorField('') }
  const goBack = () => { if (step.kind === 'choose') onCancel(); else { setStep(previousAddStep()); setRecordCurrency(''); setError(''); setErrorField('') } }
  const changeType = (next: LifecycleType) => setDraft(previous => ({ ...previous, type: next, rules: defaultRules(next), form: createBlankAddItemForm(), rulesOpen: false }))
  const recordInput = (): LifecycleRecordInput => ({ date: form.date, cost: form.cost === '' ? undefined : Number(form.cost), notes: form.notes.trim() || undefined, quantity: form.quantity === '' ? undefined : Number(form.quantity), serviceProvider: form.serviceProvider.trim() || undefined, expiryDate: form.expiryDate || undefined, autoRenew: form.autoRenew, action: form.action })
  const fail = (message: string, field: string, ref?: React.RefObject<HTMLElement | null>) => { setError(message); setErrorField(field); ref?.current?.focus(); return false }
  const submit = () => {
    const trimmed = name.trim(); const trimmedCurrency = currency.trim(); const activeTrimmedCurrency = item ? (item.currency || recordCurrency).trim() : trimmedCurrency
    if (isNew && !trimmed) { fail('请输入物品名称', 'name', nameRef); return }
    if (isNew && items.some(candidate => candidate.name.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())) { fail('已有同名物品，请返回并选择它添加记录', 'name', nameRef); return }
    if (!form.date) { fail('请选择本次日期', 'date', dateRef); return }
    if (form.quantity !== '' && (!(Number(form.quantity) > 0) || !Number.isFinite(Number(form.quantity)))) { fail('补货数量必须大于 0，或留空', 'quantity', quantityRef); return }
    if (isNew && type === 'consumable' && !unit.trim()) { fail('请输入数量单位', 'unit', unitRef); return }
    if (activeType === 'renewal' && !form.expiryDate) { fail('请填写当前到期日期', 'expiryDate', expiryRef); return }
    if (form.cost !== '' && (!(Number(form.cost) >= 0) || !Number.isFinite(Number(form.cost)))) { fail('费用不能小于 0', 'cost', costRef); return }
    if (form.purchasePrice !== '' && (!(Number(form.purchasePrice) >= 0) || !Number.isFinite(Number(form.purchasePrice)))) { fail('购买价格不能小于 0', 'purchasePrice', purchasePriceRef); return }
    if (enteredAmount && !activeTrimmedCurrency) { fail('填写金额时，请同时填写货币', 'currency', currencyRef); return }
    if (!isNew && activeType === 'durable' && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance) { fail('这个物品尚未开启使用或维护记录，请先在详情中调整提醒设置', 'form'); return }
    if (item) { if (app.addActivity(item.id, recordInput(), { itemCurrency: recordCurrency.trim() || undefined })) onCreated(item.id); return }
    const template = app.data.templates.find(candidate => candidate.lifecycleType === type)
    if (!template) { fail('暂时无法创建这个物品，请稍后再试', 'form'); return }
    const initialRecord = initialRecordForNewItem(type, form)
    const id = app.createItem({ name: trimmed, currency: trimmedCurrency, template, rules, unit: type === 'consumable' ? unit.trim() : undefined, purchaseDate: type === 'durable' ? form.date : undefined, purchasePrice: type === 'durable' && form.purchasePrice !== '' ? Number(form.purchasePrice) : undefined, notes: type === 'durable' ? form.notes.trim() || undefined : undefined, model: type === 'durable' ? form.model.trim() || undefined : undefined, warrantyEndsAt: type === 'durable' ? form.warrantyEndsAt || undefined : undefined, initialRecord })
    setDraft(createNewItemDraft())
    setStep(initialAddStep())
    onCreated(id)
  }

  if (step.kind === 'choose') return <div className="page form-page quick-add"><header className="form-header"><Button variant="ghost" onClick={goBack}><ArrowLeft size={18} />返回</Button><span>添加</span><small /></header><section className="form-section object-picker"><div className="form-title"><h1>你想记录什么？</h1></div><button className="object-choice object-choice--new" type="button" onClick={beginNew}><Plus size={20} /><span><strong>添加新物品</strong><small>第一次记录这个物品</small></span></button>{items.length > 0 && <><h2>已有物品</h2><div className="object-choice-list">{items.map(candidate => <button className="object-choice" type="button" key={candidate.id} onClick={() => beginExisting(candidate)}><span><strong>{candidate.name}</strong><small>{lifecycleTypes[candidate.lifecycleType].name}</small></span></button>)}</div></>}</section></div>

  return <div className="page form-page quick-add"><header className="form-header"><Button variant="ghost" onClick={goBack}><ArrowLeft size={18} />返回</Button><span>{isNew ? '添加新物品' : `为“${item?.name}”添加记录`}</span><small /></header>
    <section className="form-section"><div className="form-title"><h1>{isNew ? '添加新物品' : `为“${item?.name}”添加记录`}</h1></div>
      {isNew && <div className="identity-row"><Field label="物品名称" required error={errorField === 'name' ? error : undefined}><input ref={nameRef} value={name} maxLength={60} onChange={event => { setName(event.target.value); clearFieldError('name') }} placeholder="请输入名称" /></Field><div className="field type-field"><div className="field__label"><label htmlFor="new-item-lifecycle-type">物品类型</label><em>必填</em><HelpButton label="了解物品类型" title="怎样选择物品类型"><p><strong>需要补货：</strong>会慢慢用完的东西。<br /><strong>定期要做：</strong>隔一段时间再做一次的事情。<br /><strong>长期使用：</strong>会长期持有、可能需要维护的物品。<br /><strong>到期要办：</strong>有明确到期时间的事项。</p></HelpButton></div><select id="new-item-lifecycle-type" value={type} onChange={event => changeType(event.target.value as LifecycleType)}>{lifecycleOrder.map(id => <option value={id} key={id}>{lifecycleTypes[id].name}</option>)}</select></div></div>}
      {isNew && <div className="field-label-with-help"><Field label="货币" required={enteredAmount} hint="填写金额时必填" error={errorField === 'currency' ? error : undefined}><input ref={currencyRef} value={currency} maxLength={24} onChange={event => { setCurrency(event.target.value); clearFieldError('currency') }} placeholder="例如：日元、人民币、USD" /></Field><HelpButton label="了解物品货币" title="货币如何使用"><p>没有记录金额时可以留空。填写金额后，这个物品的费用、统计和趋势都会使用这里的货币名称，不会联网换算。</p></HelpButton></div>}
      <div className="record-fields"><h2>{activeType === 'durable' && isNew ? '物品信息' : '本次记录'}</h2><Field label={lifecycleTypes[activeType].dateLabel} required error={errorField === 'date' ? error : undefined}><input ref={dateRef} type="date" value={form.date} onInput={event => set('date', event.currentTarget.value)} /></Field>
        {activeType === 'consumable' && <div className="field-row"><Field label="本次补货数量" error={errorField === 'quantity' ? error : undefined}><input ref={quantityRef} type="number" min="0.01" step="any" value={form.quantity} onChange={event => set('quantity', event.target.value)} placeholder="可选" /></Field>{isNew ? <Field label="数量单位" required error={errorField === 'unit' ? error : undefined}><input ref={unitRef} maxLength={8} value={unit} onChange={event => { setUnit(event.target.value); clearFieldError('unit') }} placeholder="袋、盒、卷、包" /></Field> : <Field label="数量单位"><input value={item?.unit ?? ''} disabled /></Field>}</div>}
        {activeType === 'recurringActivity' && <Field label="地点或服务商"><input value={form.serviceProvider} onChange={event => set('serviceProvider', event.target.value)} placeholder="可选" /></Field>}
        {activeType === 'durable' && isNew && <><div className="field-row"><Field label={moneyFieldLabel('购买价格', activeCurrency)} error={errorField === 'purchasePrice' ? error : undefined}><input ref={purchasePriceRef} type="number" min="0" step="any" value={form.purchasePrice} onChange={event => set('purchasePrice', event.target.value)} placeholder="可选" /></Field><Field label="型号"><input value={form.model} onChange={event => set('model', event.target.value)} placeholder="可选" /></Field></div><Field label="保修截止日期"><input type="date" value={form.warrantyEndsAt} onInput={event => set('warrantyEndsAt', event.currentTarget.value)} /></Field></>}
        {activeType === 'durable' && !isNew && activeRules.kind === 'durable' && (activeRules.trackUsage || activeRules.trackMaintenance) && <Field label="本次操作"><select value={form.action} onChange={event => set('action', event.target.value as AddItemForm['action'])}>{activeRules.trackUsage && <option value="usage">使用一次</option>}{activeRules.trackMaintenance && <option value="maintenance">已维护</option>}</select></Field>}
        {activeType === 'durable' && !isNew && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance && <p className="inline-hint">这个物品尚未开启使用或维护记录。请先进入详情调整提醒设置。</p>}
        {activeType === 'renewal' && <><Field label="新的到期日期" required error={errorField === 'expiryDate' ? error : undefined}><input ref={expiryRef} type="date" value={form.expiryDate} onInput={event => set('expiryDate', event.currentTarget.value)} /></Field><label className="check-field"><input type="checkbox" checked={form.autoRenew} onChange={event => set('autoRenew', event.target.checked)} /><span>自动续期</span></label></>}
        {!isNew && item && !item.currency && activeType !== 'durable' && <Field label="货币" required={enteredAmount} hint="填写金额时必填" error={errorField === 'currency' ? error : undefined}><input ref={currencyRef} value={recordCurrency} maxLength={24} onChange={event => { setRecordCurrency(event.target.value); clearFieldError('currency') }} placeholder="例如：日元、人民币、USD" /></Field>}
        {activeType !== 'durable' && <Field label={moneyFieldLabel('本次费用', activeCurrency)} error={errorField === 'cost' ? error : undefined}><input ref={costRef} type="number" min="0" step="any" value={form.cost} onChange={event => set('cost', event.target.value)} placeholder="可选" /></Field>}
        <Field label="备注"><textarea rows={3} maxLength={500} value={form.notes} onChange={event => set('notes', event.target.value)} placeholder="可选" /></Field></div>
      {isNew && <div className="rules-panel"><button type="button" className="rules-toggle" aria-expanded={rulesOpen} aria-controls="new-item-rules" onClick={() => setRulesOpen(open => !open)}><span><strong>提醒设置</strong><small>{ruleSummary(rules)}</small></span><ChevronDown size={18} className={rulesOpen ? 'open' : ''} /></button>{rulesOpen && <div className="rules-fields" id="new-item-rules"><LifecycleRulesFields rules={rules} onChange={setRules} /></div>}</div>}
      {!isNew && <div className="rules-panel"><strong>提醒设置</strong><p>{ruleSummary(activeRules)}</p></div>}
      {error && errorField === 'form' && <p className="form-error">{error}</p>}
    </section><div className="form-footer"><Button onClick={submit}><Check size={18} />保存</Button></div>
  </div>
}
