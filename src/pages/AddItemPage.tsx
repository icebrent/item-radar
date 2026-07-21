import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleDollarSign, Clock3, PackagePlus, Repeat2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Button, Field } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { IntervalUnit, Item, ItemCategory, Tracker } from '../models/types'
import { nowIso, today, uid } from '../utils/date'

type Choice = Tracker['type']
const categories: ItemCategory[] = ['家电', '数码设备', '日用品', '耗材', '工具', '兴趣设备', '其他']
const choices: { id: Choice; title: string; description: string; icon: typeof Clock3 }[] = [
  { id: 'maintenance', title: '维护', description: '清洁、保养和定期检查', icon: Clock3 },
  { id: 'consumable', title: '耗材或补货', description: '使用进度和备用数量', icon: PackagePlus },
  { id: 'warranty', title: '保修或退货', description: '期限临近和过期提醒', icon: ShieldCheck },
  { id: 'usage', title: '使用次数', description: '使用频率和长期未用', icon: CheckCircle2 },
  { id: 'value', title: '持有价值', description: '每天或每次使用成本', icon: CircleDollarSign },
  { id: 'replacement', title: '更换周期', description: '预计寿命和换新提醒', icon: Repeat2 },
]

interface FormState {
  name: string; category: ItemCategory | ''; purchaseDate: string; purchasePrice: string; notes: string; selected: Choice[]
  maintenanceName: string; maintenanceInterval: string; maintenanceUnit: IntervalUnit; maintenanceLast: string; maintenanceRemind: string
  consumableName: string; consumableLife: string; consumableUnit: IntervalUnit; consumableStarted: string; spareCount: string; minimumSpare: string
  returnEndsAt: string; warrantyEndsAt: string; warrantyRemind: string
  usageCount: string; lastUsedAt: string; unusedDays: string
  valueMode: 'ownershipDays' | 'usageCount'
  replacementLife: string; replacementUnit: 'month' | 'year'; replacementRemind: string
}

const initial = (defaults: { defaultRemindBeforeDays: number; defaultUnusedWarningDays: number }): FormState => ({
  name: '', category: '', purchaseDate: '', purchasePrice: '', notes: '', selected: [],
  maintenanceName: '定期清洁', maintenanceInterval: '30', maintenanceUnit: 'day', maintenanceLast: today(), maintenanceRemind: String(defaults.defaultRemindBeforeDays),
  consumableName: '耗材', consumableLife: '30', consumableUnit: 'day', consumableStarted: today(), spareCount: '0', minimumSpare: '1',
  returnEndsAt: '', warrantyEndsAt: '', warrantyRemind: String(defaults.defaultRemindBeforeDays), usageCount: '0', lastUsedAt: '', unusedDays: String(defaults.defaultUnusedWarningDays),
  valueMode: 'ownershipDays', replacementLife: '3', replacementUnit: 'year', replacementRemind: '3',
})

export function AddItemPage({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const { data, addItem } = useAppData(); const [step, setStep] = useState(1); const [form, setForm] = useState<FormState>(() => initial(data.settings)); const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(p => ({ ...p, [key]: value }))
  const number = (value: string, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback
  const validate = () => {
    const next: Record<string, string> = {}
    if (step === 1) { if (!form.name.trim()) next.name = '请输入物品名称'; if (!form.category) next.category = '请选择物品类别'; if (form.purchasePrice && number(form.purchasePrice) < 0) next.purchasePrice = '价格不能小于 0' }
    if (step === 2 && form.selected.length === 0) next.selected = '请至少选择一项追踪内容'
    if (step === 3) {
      if (form.selected.includes('maintenance') && (!form.maintenanceName.trim() || number(form.maintenanceInterval) <= 0)) next.maintenance = '请填写维护名称和有效周期'
      if (form.selected.includes('consumable') && (!form.consumableName.trim() || number(form.consumableLife) <= 0)) next.consumable = '请填写耗材名称和有效周期'
      if (form.selected.includes('warranty') && !form.returnEndsAt && !form.warrantyEndsAt) next.warranty = '请至少填写一个期限'
      if (form.selected.includes('replacement') && number(form.replacementLife) <= 0) next.replacement = '预计寿命必须大于 0'
      if (form.selected.includes('value') && !form.purchasePrice) next.value = '计算持有价值需要购买价格'
      if (form.selected.includes('value') && !form.purchaseDate && form.valueMode === 'ownershipDays') next.value = '按持有天数计算需要购买日期'
    }
    setErrors(next); return Object.keys(next).length === 0
  }
  const next = () => { if (validate()) setStep(s => Math.min(3, s + 1)) }
  const create = () => {
    if (!validate()) return
    const trackers: Tracker[] = []
    if (form.selected.includes('maintenance')) trackers.push({ id: uid(), type: 'maintenance', name: form.maintenanceName.trim(), intervalValue: number(form.maintenanceInterval, 30), intervalUnit: form.maintenanceUnit, lastCompletedAt: form.maintenanceLast || today(), remindBeforeDays: number(form.maintenanceRemind, 7) })
    if (form.selected.includes('consumable')) trackers.push({ id: uid(), type: 'consumable', name: form.consumableName.trim(), expectedLifeValue: number(form.consumableLife, 30), expectedLifeUnit: form.consumableUnit, startedAt: form.consumableStarted || today(), spareCount: number(form.spareCount), minimumSpareCount: number(form.minimumSpare, 1) })
    if (form.selected.includes('warranty')) trackers.push({ id: uid(), type: 'warranty', returnEndsAt: form.returnEndsAt || undefined, warrantyEndsAt: form.warrantyEndsAt || undefined, remindBeforeDays: number(form.warrantyRemind, 7) })
    if (form.selected.includes('usage')) trackers.push({ id: uid(), type: 'usage', usageCount: number(form.usageCount), lastUsedAt: form.lastUsedAt || undefined, unusedWarningDays: number(form.unusedDays, 60) })
    if (form.selected.includes('value')) trackers.push({ id: uid(), type: 'value', mode: form.valueMode })
    if (form.selected.includes('replacement')) trackers.push({ id: uid(), type: 'replacement', expectedLifeValue: number(form.replacementLife, 3), expectedLifeUnit: form.replacementUnit, remindBeforeValue: number(form.replacementRemind, 3) })
    const stamp = nowIso(); const item: Item = { id: uid(), name: form.name.trim(), category: form.category as ItemCategory, purchaseDate: form.purchaseDate || undefined, purchasePrice: form.purchasePrice ? number(form.purchasePrice) : undefined, notes: form.notes.trim() || undefined, createdAt: stamp, updatedAt: stamp, trackers }
    addItem(item); onCreated(item.id)
  }
  return <div className="page form-page"><header className="form-header"><Button variant="ghost" onClick={step === 1 ? onCancel : () => setStep(s => s - 1)}><ArrowLeft size={18} />{step === 1 ? '取消' : '上一步'}</Button><span>添加物品</span><small>{step} / 3</small></header><div className="stepper" aria-label={`第 ${step} 步，共 3 步`}><span className={step >= 1 ? 'active' : ''} /><span className={step >= 2 ? 'active' : ''} /><span className={step >= 3 ? 'active' : ''} /></div>{step === 1 && <section className="form-section"><div className="form-title"><span>第一步</span><h1>先认识这个物品</h1><p>只填写以后会帮助你判断状态的信息。</p></div><Field label="物品名称" required error={errors.name}><input autoFocus maxLength={60} value={form.name} onChange={e => set('name', e.target.value)} placeholder="例如：客厅空气净化器" /></Field><Field label="物品类别" required error={errors.category}><select value={form.category} onChange={e => set('category', e.target.value as ItemCategory)}><option value="">请选择类别</option>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><div className="field-row"><Field label="购买日期"><input type="date" value={form.purchaseDate} max={today()} onChange={e => set('purchaseDate', e.target.value)} /></Field><Field label="购买价格（日元）" error={errors.purchasePrice}><input type="number" min="0" max="100000000" value={form.purchasePrice} onChange={e => set('purchasePrice', e.target.value)} placeholder="可选" /></Field></div><Field label="备注"><textarea maxLength={500} rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="型号、放置位置或其他必要信息" /></Field></section>}{step === 2 && <section className="form-section"><div className="form-title"><span>第二步</span><h1>你想追踪这个物品的什么？</h1><p>可以多选。没有选择的内容不会要求填写。</p></div><div className="choice-grid">{choices.map(choice => { const selected = form.selected.includes(choice.id); return <button type="button" aria-pressed={selected} className={selected ? 'selected' : ''} key={choice.id} onClick={() => set('selected', selected ? form.selected.filter(v => v !== choice.id) : [...form.selected, choice.id])}><choice.icon size={22} /><span><strong>{choice.title}</strong><small>{choice.description}</small></span>{selected && <Check size={18} />}</button> })}</div>{errors.selected && <p className="form-error">{errors.selected}</p>}</section>}{step === 3 && <section className="form-section"><div className="form-title"><span>第三步</span><h1>设置追踪规则</h1><p>以后可在物品详情中继续添加或修改。</p></div>{form.selected.includes('maintenance') && <TrackerSection title="维护" error={errors.maintenance}><Field label="维护项目名称"><input value={form.maintenanceName} onChange={e => set('maintenanceName', e.target.value)} /></Field><div className="field-row"><Field label="周期"><input type="number" min="1" max="999" value={form.maintenanceInterval} onChange={e => set('maintenanceInterval', e.target.value)} /></Field><Field label="周期单位"><UnitSelect value={form.maintenanceUnit} onChange={v => set('maintenanceUnit', v)} /></Field></div><div className="field-row"><Field label="上次完成日期"><input type="date" max={today()} value={form.maintenanceLast} onChange={e => set('maintenanceLast', e.target.value)} /></Field><Field label="提前多少天提醒"><input type="number" min="0" max="365" value={form.maintenanceRemind} onChange={e => set('maintenanceRemind', e.target.value)} /></Field></div></TrackerSection>}{form.selected.includes('consumable') && <TrackerSection title="耗材或补货" error={errors.consumable}><Field label="耗材名称"><input value={form.consumableName} onChange={e => set('consumableName', e.target.value)} /></Field><div className="field-row"><Field label="预计使用周期"><input type="number" min="1" max="999" value={form.consumableLife} onChange={e => set('consumableLife', e.target.value)} /></Field><Field label="周期单位"><UnitSelect value={form.consumableUnit} onChange={v => set('consumableUnit', v)} /></Field></div><Field label="当前开始使用日期"><input type="date" max={today()} value={form.consumableStarted} onChange={e => set('consumableStarted', e.target.value)} /></Field><div className="field-row"><Field label="备用数量"><input type="number" min="0" max="999" value={form.spareCount} onChange={e => set('spareCount', e.target.value)} /></Field><Field label="最低备用数量"><input type="number" min="0" max="999" value={form.minimumSpare} onChange={e => set('minimumSpare', e.target.value)} /></Field></div></TrackerSection>}{form.selected.includes('warranty') && <TrackerSection title="保修或退货" error={errors.warranty}><Field label="退货截止日期"><input type="date" value={form.returnEndsAt} onChange={e => set('returnEndsAt', e.target.value)} /></Field><Field label="保修截止日期"><input type="date" value={form.warrantyEndsAt} onChange={e => set('warrantyEndsAt', e.target.value)} /></Field><Field label="提前多少天提醒"><input type="number" min="0" max="365" value={form.warrantyRemind} onChange={e => set('warrantyRemind', e.target.value)} /></Field></TrackerSection>}{form.selected.includes('usage') && <TrackerSection title="使用次数"><div className="field-row"><Field label="当前使用次数"><input type="number" min="0" max="1000000" value={form.usageCount} onChange={e => set('usageCount', e.target.value)} /></Field><Field label="长期未使用提醒天数"><input type="number" min="1" max="3650" value={form.unusedDays} onChange={e => set('unusedDays', e.target.value)} /></Field></div><Field label="最近使用日期"><input type="date" max={today()} value={form.lastUsedAt} onChange={e => set('lastUsedAt', e.target.value)} /></Field></TrackerSection>}{form.selected.includes('value') && <TrackerSection title="持有价值" error={errors.value}><Field label="价值计算模式"><select value={form.valueMode} onChange={e => set('valueMode', e.target.value as FormState['valueMode'])}><option value="ownershipDays">按持有天数</option><option value="usageCount">按使用次数</option></select></Field><p className="inline-hint">使用第一步填写的购买价格{form.valueMode === 'ownershipDays' ? '和购买日期' : '以及使用次数'}计算。</p></TrackerSection>}{form.selected.includes('replacement') && <TrackerSection title="更换周期" error={errors.replacement}><div className="field-row"><Field label="预计使用寿命"><input type="number" min="1" max="100" value={form.replacementLife} onChange={e => set('replacementLife', e.target.value)} /></Field><Field label="寿命单位"><select value={form.replacementUnit} onChange={e => set('replacementUnit', e.target.value as 'month' | 'year')}><option value="month">月</option><option value="year">年</option></select></Field></div><Field label={`提前提醒（${form.replacementUnit === 'year' ? '年' : '月'}）`}><input type="number" min="0" max="100" value={form.replacementRemind} onChange={e => set('replacementRemind', e.target.value)} /></Field></TrackerSection>}</section>}<div className="form-footer">{step < 3 ? <Button onClick={next}>继续<ArrowRight size={18} /></Button> : <Button onClick={create}><Check size={18} />创建物品</Button>}</div></div>
}

function TrackerSection({ title, error, children }: { title: string; error?: string; children: React.ReactNode }) { return <fieldset className="tracker-form"><legend>{title}</legend>{children}{error && <p className="form-error">{error}</p>}</fieldset> }
function UnitSelect({ value, onChange }: { value: IntervalUnit; onChange: (value: IntervalUnit) => void }) { return <select value={value} onChange={e => onChange(e.target.value as IntervalUnit)}><option value="day">天</option><option value="week">周</option><option value="month">月</option><option value="year">年</option></select> }
