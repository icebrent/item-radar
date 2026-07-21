import { Field } from './ui'
import type { DurableRules, LifecycleRules } from '../models/types'

export function LifecycleRulesFields({ rules, onChange }: { rules: LifecycleRules; onChange: (rules: LifecycleRules) => void }) {
  const number = (value: string, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback
  if (rules.kind === 'consumable') return <>
    <div className="field-row"><Field label="预计一批可使用多久"><input type="number" min="1" value={rules.cycleValue} onChange={e => onChange({ ...rules, cycleValue: number(e.target.value, 30) })} /></Field><Field label="周期单位"><select value={rules.cycleUnit} onChange={e => onChange({ ...rules, cycleUnit: e.target.value as typeof rules.cycleUnit })}><option value="day">天</option><option value="week">周</option><option value="month">月</option></select></Field></div>
    <div className="field-row"><Field label="最低安全库存"><input type="number" min="0" value={rules.minimumStock} onChange={e => onChange({ ...rules, minimumStock: number(e.target.value, 1) })} /></Field><Field label="库存单位"><input maxLength={8} value={rules.stockUnit} onChange={e => onChange({ ...rules, stockUnit: e.target.value })} /></Field></div>
    <Field label="提前提醒天数"><input type="number" min="0" value={rules.remindBeforeDays} onChange={e => onChange({ ...rules, remindBeforeDays: number(e.target.value, 5) })} /></Field>
  </>
  if (rules.kind === 'recurringActivity') return <>
    <div className="field-row"><Field label="建议周期"><input type="number" min="1" value={rules.cycleValue} onChange={e => onChange({ ...rules, cycleValue: number(e.target.value, 30) })} /></Field><Field label="周期单位"><UnitSelect value={rules.cycleUnit} onChange={cycleUnit => onChange({ ...rules, cycleUnit })} /></Field></div>
    <Field label="提前提醒天数"><input type="number" min="0" value={rules.remindBeforeDays} onChange={e => onChange({ ...rules, remindBeforeDays: number(e.target.value, 7) })} /></Field>
    <Check label="允许“稍后提醒”" checked={rules.allowSnooze} onChange={allowSnooze => onChange({ ...rules, allowSnooze })} />
  </>
  if (rules.kind === 'durable') return <DurableFields rules={rules} onChange={onChange} />
  return <>
    <Field label="提前提醒天数"><input type="number" min="0" value={rules.remindBeforeDays} onChange={e => onChange({ ...rules, remindBeforeDays: number(e.target.value, 30) })} /></Field>
    <Check label="循环续期" checked={rules.recurring} onChange={recurring => onChange({ ...rules, recurring })} />
    {rules.recurring && <div className="field-row"><Field label="默认续期周期"><input type="number" min="1" value={rules.renewalCycleValue} onChange={e => onChange({ ...rules, renewalCycleValue: number(e.target.value, 1) })} /></Field><Field label="周期单位"><UnitSelect value={rules.renewalCycleUnit} onChange={renewalCycleUnit => onChange({ ...rules, renewalCycleUnit })} /></Field></div>}
    <Check label="自动续期" checked={rules.autoRenew} onChange={autoRenew => onChange({ ...rules, autoRenew })} />
  </>
}

function DurableFields({ rules, onChange }: { rules: DurableRules; onChange: (rules: LifecycleRules) => void }) {
  const number = (v: string, fallback: number) => Number.isFinite(Number(v)) ? Number(v) : fallback
  const setMode = (usageMode: DurableRules['usageMode']) => onChange({ ...rules, usageMode, trackUsage: usageMode === 'active', valueMode: usageMode === 'active' ? 'usageCount' : 'ownershipDays' })
  return <>
    <Field label="使用方式"><select value={rules.usageMode} onChange={e => setMode(e.target.value as DurableRules['usageMode'])}><option value="continuous">持续使用型</option><option value="active">主动使用型</option></select></Field>
    <div className="field-row"><Field label="预计使用寿命"><input type="number" min="1" value={rules.expectedLifeValue} onChange={e => onChange({ ...rules, expectedLifeValue: number(e.target.value, 5) })} /></Field><Field label="寿命单位"><select value={rules.expectedLifeUnit} onChange={e => onChange({ ...rules, expectedLifeUnit: e.target.value as DurableRules['expectedLifeUnit'] })}><option value="month">月</option><option value="year">年</option></select></Field></div>
    <Field label="提前换新提醒（月）"><input type="number" min="0" value={rules.replacementRemindMonths} onChange={e => onChange({ ...rules, replacementRemindMonths: number(e.target.value, 6) })} /></Field>
    <Check label="追踪维护" checked={rules.trackMaintenance} onChange={trackMaintenance => onChange({ ...rules, trackMaintenance })} />
    {rules.trackMaintenance && <div className="field-row"><Field label="维护周期"><input type="number" min="1" value={rules.maintenanceCycleValue} onChange={e => onChange({ ...rules, maintenanceCycleValue: number(e.target.value, 6) })} /></Field><Field label="周期单位"><UnitSelect value={rules.maintenanceCycleUnit} onChange={maintenanceCycleUnit => onChange({ ...rules, maintenanceCycleUnit })} /></Field></div>}
    <Check label="追踪使用次数" checked={rules.trackUsage} onChange={trackUsage => onChange({ ...rules, trackUsage, valueMode: trackUsage ? 'usageCount' : rules.valueMode })} />
    <Field label="长期未使用提醒（天）"><input type="number" min="1" value={rules.unusedWarningDays} onChange={e => onChange({ ...rules, unusedWarningDays: number(e.target.value, 60) })} /></Field>
    <Field label="价值计算方式"><select value={rules.valueMode} onChange={e => onChange({ ...rules, valueMode: e.target.value as DurableRules['valueMode'] })}><option value="ownershipDays">按持有天数</option><option value="usageCount">按使用次数</option></select></Field>
  </>
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) { return <label className="check-field"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{label}</span></label> }
function UnitSelect({ value, onChange }: { value: 'day' | 'week' | 'month' | 'year'; onChange: (value: 'day' | 'week' | 'month' | 'year') => void }) { return <select value={value} onChange={e => onChange(e.target.value as typeof value)}><option value="day">天</option><option value="week">周</option><option value="month">月</option><option value="year">年</option></select> }
