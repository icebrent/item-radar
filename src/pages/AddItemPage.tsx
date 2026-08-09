import { ArrowLeft, Check, ChevronDown } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { LifecycleRulesFields } from '../components/LifecycleRulesEditor'
import { Button, Field } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { defaultRules, lifecycleOrder, lifecycleTypes, ruleSummary } from '../models/lifecycle'
import type { Item, ItemCategory, LifecycleRecordInput, LifecycleRules, LifecycleType } from '../models/types'
import { today } from '../utils/date'

const NEW = '__new__'
interface Form { date: string; cost: string; notes: string; quantity: string; serviceProvider: string; expiryDate: string; autoRenew: boolean; warrantyEndsAt: string; model: string; purchasePrice: string; action: 'usage' | 'maintenance' }
const blank = (): Form => ({ date: today(), cost: '', notes: '', quantity: '', serviceProvider: '', expiryDate: '', autoRenew: false, warrantyEndsAt: '', model: '', purchasePrice: '', action: 'usage' })
const categoryFor = (type: LifecycleType): ItemCategory => type === 'consumable' ? '耗材' : type === 'durable' ? '数码设备' : '其他'

export function AddItemPage({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const app = useAppData(); const items = useMemo(() => [...app.data.items].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')), [app.data.items])
  const [selectedId, setSelectedId] = useState(NEW); const [name, setName] = useState(''); const [type, setType] = useState<LifecycleType>('consumable'); const [rules, setRules] = useState<LifecycleRules>(defaultRules('consumable')); const [unit, setUnit] = useState('份'); const [form, setForm] = useState(blank); const [rulesOpen, setRulesOpen] = useState(false); const [error, setError] = useState('')
  const [errorField, setErrorField] = useState('')
  const nameRef = useRef<HTMLInputElement>(null); const dateRef = useRef<HTMLInputElement>(null); const costRef = useRef<HTMLInputElement>(null); const quantityRef = useRef<HTMLInputElement>(null); const expiryRef = useRef<HTMLInputElement>(null); const unitRef = useRef<HTMLInputElement>(null)
  const isNew = selectedId === NEW; const item = items.find(candidate => candidate.id === selectedId); const activeType = item?.lifecycleType ?? type; const activeRules = item?.rules ?? rules
  const clearFieldError = (field: string) => { if (errorField === field) { setError(''); setErrorField('') } }
  const set = <K extends keyof Form>(key: K, value: Form[K]) => { setForm(previous => ({ ...previous, [key]: value })); clearFieldError(key) }
  const choose = (id: string) => { const next = items.find(candidate => candidate.id === id); setSelectedId(id); setForm({ ...blank(), autoRenew: next?.lifecycleState?.autoRenew ?? false, action: next?.rules.kind === 'durable' && next.rules.trackMaintenance && !next.rules.trackUsage ? 'maintenance' : 'usage' }); setError('') }
  const changeType = (next: LifecycleType) => { setType(next); setRules(defaultRules(next)); setForm(blank()); setRulesOpen(false) }
  const recordInput = (): LifecycleRecordInput => ({ date: form.date, cost: form.cost === '' ? undefined : Number(form.cost), notes: form.notes.trim() || undefined, quantity: form.quantity === '' ? undefined : Number(form.quantity), serviceProvider: form.serviceProvider.trim() || undefined, expiryDate: form.expiryDate || undefined, autoRenew: form.autoRenew, action: form.action })
  const fail = (message: string, field: string, ref?: React.RefObject<HTMLElement | null>) => { setError(message); setErrorField(field); ref?.current?.focus(); return false }
  const submit = () => {
    const trimmed = name.trim()
    if (isNew && !trimmed) { fail('请输入物品名称', 'name', nameRef); return }
    if (isNew && items.some(candidate => candidate.name.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())) { fail('已有同名物品，请直接选择它记录活动', 'name', nameRef); return }
    if (!form.date) { fail('请选择本次日期', 'date', dateRef); return }
    if (form.quantity !== '' && (!(Number(form.quantity) > 0) || !Number.isFinite(Number(form.quantity)))) { fail('补货数量必须大于 0，或留空', 'quantity', quantityRef); return }
    if (isNew && type === 'consumable' && !unit.trim()) { fail('请输入固定数量单位', 'unit', unitRef); return }
    if (activeType === 'renewal' && !form.expiryDate) { fail('请填写当前到期日期', 'expiryDate', expiryRef); return }
    if (form.cost !== '' && (!(Number(form.cost) >= 0) || !Number.isFinite(Number(form.cost)))) { fail('费用不能小于 0', 'cost', costRef); return }
    if (!isNew && activeType === 'durable' && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance) { fail('该物品尚未开启使用或维护追踪，请先在详情中编辑规则', 'form'); return }
    if (!isNew && item) { if (app.addActivity(item.id, recordInput())) onCreated(item.id); return }
    const template = app.data.templates.find(candidate => candidate.lifecycleType === type); if (!template) { fail('找不到对应的类型模板', 'form'); return }
    const input = recordInput()
    const id = app.createItem({
      name: trimmed, category: categoryFor(type), template, rules, unit: type === 'consumable' ? unit.trim() : undefined,
      purchaseDate: type === 'durable' ? form.date : undefined,
      purchasePrice: type === 'durable' && form.purchasePrice !== '' ? Number(form.purchasePrice) : undefined,
      notes: type === 'durable' ? form.notes.trim() || undefined : undefined,
      model: type === 'durable' ? form.model.trim() || undefined : undefined,
      warrantyEndsAt: type === 'durable' ? form.warrantyEndsAt || undefined : undefined,
      initialRecord: type === 'durable' ? undefined : input,
    })
    onCreated(id)
  }
  return <div className="page form-page quick-add"><header className="form-header"><Button variant="ghost" onClick={onCancel}><ArrowLeft size={18} />取消</Button><span>{isNew ? '添加物品' : '记录活动'}</span><small>单页</small></header>
    <section className="form-section"><div className="form-title"><span>{isNew ? 'NEW ITEM' : 'NEW RECORD'}</span><h1>{isNew ? '建立一个物品' : `记录“${item?.name}”`}</h1><p>四个模板只提供初始规则；创建后，规则完全属于这个物品。</p></div>
      <Field label="操作对象" required><select value={selectedId} onChange={event => choose(event.target.value)}><option value={NEW}>＋ 添加新物品</option>{items.map(candidate => <option value={candidate.id} key={candidate.id}>{candidate.name}</option>)}</select></Field>
      {isNew && <div className="identity-row"><Field label="物品名称" required error={errorField === 'name' ? error : undefined}><input ref={nameRef} value={name} maxLength={60} onChange={event => { setName(event.target.value); clearFieldError('name') }} placeholder="请输入名称" /></Field><Field label="生命周期模板" required><select value={type} onChange={event => changeType(event.target.value as LifecycleType)}>{lifecycleOrder.map(id => <option value={id} key={id}>{lifecycleTypes[id].name}</option>)}</select></Field></div>}
      <div className="type-info"><strong>{lifecycleTypes[activeType].description}</strong><span>{lifecycleTypes[activeType].examples}</span></div>
      <div className="record-fields"><h2>{activeType === 'durable' && isNew ? '物品属性' : '本次数据'}</h2><Field label={lifecycleTypes[activeType].dateLabel} required error={errorField === 'date' ? error : undefined}><input ref={dateRef} type="date" value={form.date} onInput={event => set('date', event.currentTarget.value)} /></Field>
        {activeType === 'consumable' && <><div className="field-row"><Field label="本次补货数量" hint="可留空；留空记录不参与平均数量计算" error={errorField === 'quantity' ? error : undefined}><input ref={quantityRef} type="number" min="0.01" step="any" value={form.quantity} onChange={event => set('quantity', event.target.value)} /></Field>{isNew ? <Field label="固定数量单位" required error={errorField === 'unit' ? error : undefined}><input ref={unitRef} maxLength={8} value={unit} onChange={event => { setUnit(event.target.value); clearFieldError('unit') }} placeholder="袋、盒、卷、包" /></Field> : <Field label="固定数量单位"><input value={item?.unit ?? ''} disabled /></Field>}</div></>}
        {activeType === 'recurringActivity' && <Field label="地点或服务商"><input value={form.serviceProvider} onChange={event => set('serviceProvider', event.target.value)} placeholder="可选" /></Field>}
        {activeType === 'durable' && isNew && <><div className="field-row"><Field label="购买价格"><input type="number" min="0" value={form.purchasePrice} onChange={event => set('purchasePrice', event.target.value)} placeholder="可选" /></Field><Field label="型号"><input value={form.model} onChange={event => set('model', event.target.value)} placeholder="可选" /></Field></div><Field label="保修截止日期"><input type="date" value={form.warrantyEndsAt} onInput={event => set('warrantyEndsAt', event.currentTarget.value)} /></Field></>}
        {activeType === 'durable' && !isNew && activeRules.kind === 'durable' && (activeRules.trackUsage || activeRules.trackMaintenance) && <Field label="本次操作"><select value={form.action} onChange={event => set('action', event.target.value as Form['action'])}>{activeRules.trackUsage && <option value="usage">使用一次</option>}{activeRules.trackMaintenance && <option value="maintenance">已维护</option>}</select></Field>}
        {activeType === 'durable' && !isNew && activeRules.kind === 'durable' && !activeRules.trackUsage && !activeRules.trackMaintenance && <p className="inline-hint">该物品尚未开启使用或维护追踪。请先进入详情编辑规则。</p>}
        {activeType === 'renewal' && <><Field label="新的到期日期" required error={errorField === 'expiryDate' ? error : undefined}><input ref={expiryRef} type="date" value={form.expiryDate} onInput={event => set('expiryDate', event.currentTarget.value)} /></Field><label className="check-field"><input type="checkbox" checked={form.autoRenew} onChange={event => set('autoRenew', event.target.checked)} /><span>自动续期</span></label></>}
        {activeType !== 'durable' && <Field label={activeType === 'consumable' ? '本次购买价格' : '本次费用'} error={errorField === 'cost' ? error : undefined}><input ref={costRef} type="number" min="0" value={form.cost} onChange={event => set('cost', event.target.value)} placeholder="可选" /></Field>}
        <Field label="备注"><textarea rows={3} maxLength={500} value={form.notes} onChange={event => set('notes', event.target.value)} placeholder="可选" /></Field></div>
      {isNew && <div className="rules-panel"><button type="button" className="rules-toggle" aria-expanded={rulesOpen} aria-controls="new-item-rules" onClick={() => setRulesOpen(open => !open)}><span><strong>初始规则</strong><small>创建后成为该物品的独立规则</small></span><ChevronDown size={18} className={rulesOpen ? 'open' : ''} /></button><p>{ruleSummary(rules)}</p>{rulesOpen && <div className="rules-fields" id="new-item-rules"><LifecycleRulesFields rules={rules} onChange={setRules} /></div>}</div>}
      {!isNew && <div className="rules-panel"><strong>当前规则</strong><p>{ruleSummary(activeRules)}</p><small className="muted">如需调整，请进入物品详情编辑规则。</small></div>}
      {error && errorField === 'form' && <p className="form-error">{error}</p>}
    </section><div className="form-footer"><Button onClick={submit}><Check size={18} />{isNew ? '创建物品' : '保存活动记录'}</Button></div>
  </div>
}
