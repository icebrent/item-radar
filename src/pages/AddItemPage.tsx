import { ArrowLeft, Check, ChevronDown, Edit3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { LifecycleRulesFields } from '../components/LifecycleRulesEditor'
import { Button, Field } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { defaultRules, lifecycleOrder, lifecycleTypes, ruleSummary } from '../models/lifecycle'
import type { LifecycleRecordInput, LifecycleRules, LifecycleType, ObjectTemplate } from '../models/types'
import { nowIso, today, uid } from '../utils/date'

const NEW = '__new__'
interface Form { date: string; cost: string; notes: string; quantity: string; stockUnit: string; currentStock: string; serviceProvider: string; expiryDate: string; autoRenew: boolean; warrantyEndsAt: string; model: string; location: string; action: 'record' | 'usage' | 'maintenance' }
const blank = (): Form => ({ date: today(), cost: '', notes: '', quantity: '1', stockUnit: '份', currentStock: '', serviceProvider: '', expiryDate: '', autoRenew: false, warrantyEndsAt: '', model: '', location: '', action: 'record' })
const formFor = (template?: ObjectTemplate, hasItem = false): Form => { const form = blank(); const rules = template?.defaultRules; if (rules?.kind === 'consumable') form.stockUnit = rules.stockUnit; if (rules?.kind === 'renewal') form.autoRenew = rules.autoRenew; if (rules?.kind === 'durable' && hasItem) form.action = rules.trackUsage ? 'usage' : rules.trackMaintenance ? 'maintenance' : 'record'; return form }

export function AddItemPage({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const app = useAppData(); const templates = useMemo(() => app.data.templates.filter(t => !t.archivedAt).sort((a, b) => Number(b.isBuiltIn) - Number(a.isBuiltIn) || a.name.localeCompare(b.name, 'zh-CN')), [app.data.templates])
  const firstTemplate = templates[0]; const [selectedId, setSelectedId] = useState(firstTemplate?.id ?? NEW); const [newName, setNewName] = useState(''); const [newType, setNewType] = useState<LifecycleType>('consumable'); const [newRules, setNewRules] = useState<LifecycleRules>(defaultRules('consumable')); const [form, setForm] = useState<Form>(() => formFor(firstTemplate, !!firstTemplate && app.data.items.some(i => i.templateId === firstTemplate.id && !i.archivedAt))); const [rulesOpen, setRulesOpen] = useState(false); const [editingRules, setEditingRules] = useState(false); const [error, setError] = useState('')
  const isNew = selectedId === NEW; const selected = templates.find(t => t.id === selectedId); const type = isNew ? newType : selected?.lifecycleType ?? 'consumable'; const rules = isNew ? newRules : selected?.defaultRules ?? defaultRules(type); const item = selected ? app.data.items.find(i => i.templateId === selected.id && !i.archivedAt) : undefined
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(p => ({ ...p, [key]: value }))
  const choose = (id: string) => { const next = templates.find(t => t.id === id); setSelectedId(id); setNewName(''); setNewType('consumable'); setNewRules(defaultRules('consumable')); setForm(formFor(next, !!next && app.data.items.some(i => i.templateId === next.id && !i.archivedAt))); setRulesOpen(id === NEW); setEditingRules(false); setError('') }
  const changeType = (next: LifecycleType) => { setNewType(next); setNewRules(defaultRules(next)); setForm(blank()); setRulesOpen(true) }
  const submit = () => {
    const name = isNew ? newName.trim() : selected?.name ?? ''; if (!name) { setError('请输入新对象名称'); return }
    if (isNew && templates.some(t => t.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())) { setError('已有同名对象，请返回并直接选择它'); return }
    if (type === 'renewal' && !form.expiryDate) { setError('请填写当前到期日期'); return }
    const cost = form.cost === '' ? undefined : Number(form.cost); if (cost !== undefined && cost < 0) { setError('费用不能小于 0'); return }
    const template: ObjectTemplate = isNew ? { id: uid(), name, lifecycleType: type, defaultRules: newRules, createdAt: nowIso(), updatedAt: nowIso(), isBuiltIn: false } : selected!
    const input: LifecycleRecordInput = { date: form.date, cost, notes: form.notes.trim() || undefined, quantity: Number(form.quantity) || 1, stockUnit: form.stockUnit || '份', currentStock: form.currentStock === '' ? undefined : Number(form.currentStock), serviceProvider: form.serviceProvider.trim() || undefined, expiryDate: form.expiryDate || undefined, autoRenew: form.autoRenew, purchasePrice: cost, warrantyEndsAt: form.warrantyEndsAt || undefined, model: form.model.trim() || undefined, location: form.location.trim() || undefined, action: form.action }
    onCreated(app.saveLifecycleRecord(template, input, isNew))
  }
  return <div className="page form-page quick-add"><header className="form-header"><Button variant="ghost" onClick={onCancel}><ArrowLeft size={18} />取消</Button><span>快速录入</span><small>单页</small></header>
    <section className="form-section"><div className="form-title"><span>NEW RECORD</span><h1>记录这一次</h1><p>选择已有对象即可沿用规则；新对象只需设置一次。</p></div>
      <div className="identity-row"><Field label="对象名称" required>{isNew ? <><input autoFocus value={newName} maxLength={60} onChange={e => setNewName(e.target.value)} placeholder="请输入名称" /><button type="button" className="text-link" onClick={() => choose(templates[0]?.id ?? NEW)}>返回选择已有对象</button></> : <select value={selectedId} onChange={e => choose(e.target.value)}>{templates.map(t => <option value={t.id} key={t.id}>{t.name}</option>)}<option value={NEW}>＋ 新增对象</option></select>}</Field>
        <Field label="生命周期类型" required><select value={type} disabled={!isNew} onChange={e => changeType(e.target.value as LifecycleType)}>{lifecycleOrder.map(id => <option value={id} key={id}>{lifecycleTypes[id].name}</option>)}</select>{!isNew && <small>此类型继承自“{selected?.name}”的既有设置</small>}</Field></div>
      {!isNew && <button type="button" className="new-object-link" onClick={() => choose(NEW)}>＋ 新增对象</button>}
      <div className="type-info"><strong>{lifecycleTypes[type].description}</strong><span>{lifecycleTypes[type].examples}</span></div>
      <div className="record-fields"><h2>本次数据</h2><Field label={lifecycleTypes[type].dateLabel} required><input type="date" value={form.date} onChange={e => set('date', e.target.value)} /></Field>
        {type === 'consumable' && <><div className="field-row"><Field label="本次补货数量"><input type="number" min="0.01" step="any" value={form.quantity} onChange={e => set('quantity', e.target.value)} /></Field><Field label="数量单位"><input maxLength={8} value={form.stockUnit} onChange={e => set('stockUnit', e.target.value)} placeholder="袋、盒、卷、包" /></Field></div><Field label="当前剩余库存"><input type="number" min="0" step="any" value={form.currentStock} onChange={e => set('currentStock', e.target.value)} placeholder="可选；留空则按补货量增加" /></Field></>}
        {type === 'recurringActivity' && <Field label="地点或服务商"><input value={form.serviceProvider} onChange={e => set('serviceProvider', e.target.value)} placeholder="可选" /></Field>}
        {type === 'durable' && item && <Field label="本次操作"><select value={form.action} onChange={e => set('action', e.target.value as Form['action'])}>{rules.kind === 'durable' && rules.trackUsage && <option value="usage">使用一次</option>}{rules.kind === 'durable' && rules.trackMaintenance && <option value="maintenance">已维护</option>}<option value="record">编辑基本信息</option></select></Field>}
        {type === 'durable' && (!item || form.action === 'record') && <><Field label="购买价格"><input type="number" min="0" value={form.cost} onChange={e => set('cost', e.target.value)} placeholder="可选" /></Field><div className="field-row"><Field label="保修截止日期"><input type="date" value={form.warrantyEndsAt} onChange={e => set('warrantyEndsAt', e.target.value)} /></Field><Field label="型号"><input value={form.model} onChange={e => set('model', e.target.value)} placeholder="可选" /></Field></div><Field label="放置位置或用途"><input value={form.location} onChange={e => set('location', e.target.value)} placeholder="可选" /></Field></>}
        {type === 'renewal' && <><Field label="当前到期日期" required><input type="date" value={form.expiryDate} onChange={e => set('expiryDate', e.target.value)} /></Field><label className="check-field"><input type="checkbox" checked={form.autoRenew} onChange={e => set('autoRenew', e.target.checked)} /><span>自动续期</span></label></>}
        {type !== 'durable' && <Field label={type === 'consumable' ? '本次购买价格' : '本次费用'}><input type="number" min="0" value={form.cost} onChange={e => set('cost', e.target.value)} placeholder="可选" /></Field>}
        <Field label="备注"><textarea rows={3} maxLength={500} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="可选" /></Field></div>
      <div className="rules-panel"><button type="button" className="rules-toggle" onClick={() => setRulesOpen(v => !v)}><span><strong>当前规则</strong><small>{isNew ? '新对象将使用以下默认设置' : `使用“${selected?.name}”的默认设置`}</small></span><ChevronDown size={18} className={rulesOpen ? 'open' : ''} /></button><p>{ruleSummary(rules)}</p>{rulesOpen && (isNew ? <div className="rules-fields"><LifecycleRulesFields rules={newRules} onChange={setNewRules} /></div> : <Button variant="secondary" onClick={() => setEditingRules(true)}><Edit3 size={16} />编辑默认规则</Button>)}</div>
      {error && <p className="form-error">{error}</p>}
    </section><div className="form-footer"><Button onClick={submit}><Check size={18} />保存本次记录</Button></div>
    {editingRules && selected && <RuleModal template={selected} onClose={() => setEditingRules(false)} onSave={next => { app.updateTemplate(next); setEditingRules(false) }} />}
  </div>
}

function RuleModal({ template, onClose, onSave }: { template: ObjectTemplate; onClose: () => void; onSave: (template: ObjectTemplate) => void }) { const [rules, setRules] = useState(template.defaultRules); return <div className="modal-backdrop"><form className="modal editor-modal" onSubmit={e => { e.preventDefault(); onSave({ ...template, defaultRules: rules }) }}><h3>编辑“{template.name}”的默认规则</h3><p>修改后将用于这个对象今后的状态计算。历史记录不会被修改。</p><LifecycleRulesFields rules={rules} onChange={setRules} /><div className="modal__actions"><Button type="button" variant="secondary" onClick={onClose}>取消</Button><Button type="submit">保存规则</Button></div></form></div> }
