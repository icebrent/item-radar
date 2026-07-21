import { useState } from 'react'
import type { Item, ItemEvent, LifecycleRecordInput } from '../models/types'
import { formatDate } from '../utils/date'
import { eventInput, eventLabel } from '../utils/events'
import { Button, ConfirmDialog, Field } from './ui'

export function ActivityEventEditor({ item, event, onClose, onSave, onDelete }: { item: Item; event: ItemEvent; onClose: () => void; onSave: (input: LifecycleRecordInput) => boolean; onDelete: () => void }) {
  const original = eventInput(event)
  const [value, setValue] = useState({ date: original.date, quantity: original.quantity === undefined ? '' : String(original.quantity), cost: original.cost === undefined ? '' : String(original.cost), notes: original.notes ?? '', serviceProvider: original.serviceProvider ?? '', expiryDate: original.expiryDate ?? '', autoRenew: original.autoRenew ?? false })
  const [confirming, setConfirming] = useState(false); const [error, setError] = useState('')
  const submit = () => {
    if (!value.date) { setError('请选择本次日期'); return }
    const quantity = value.quantity === '' ? undefined : Number(value.quantity); const cost = value.cost === '' ? undefined : Number(value.cost)
    if (quantity !== undefined && (!(quantity > 0) || !Number.isFinite(quantity))) { setError('数量必须大于 0，或留空'); return }
    if (cost !== undefined && (!(cost >= 0) || !Number.isFinite(cost))) { setError('费用不能小于 0'); return }
    if (event.type === 'renewed' && !value.expiryDate) { setError('请填写新的到期日期'); return }
    if (onSave({ date: value.date, quantity, cost, notes: value.notes.trim() || undefined, serviceProvider: value.serviceProvider.trim() || undefined, expiryDate: value.expiryDate || undefined, autoRenew: value.autoRenew, action: event.type === 'maintenance' ? 'maintenance' : event.type === 'usage' ? 'usage' : undefined })) onClose()
  }
  return <><div className="modal-backdrop"><form className="modal editor-modal" onSubmit={submitEvent => { submitEvent.preventDefault(); submit() }}><h3>编辑活动记录</h3><p>{eventLabel(event.type)} · {item.name}</p><Field label="本次日期" required><input type="date" value={value.date} onInput={change => { const date = change.currentTarget.value; setValue(current => ({ ...current, date })) }} /></Field>
    {event.type === 'restock' && <div className="field-row"><Field label="补货数量" hint="可留空"><input type="number" min="0.01" step="any" value={value.quantity} onChange={change => setValue(current => ({ ...current, quantity: change.target.value }))} /></Field><Field label="固定单位"><input value={item.unit ?? ''} disabled /></Field></div>}
    {event.type === 'completed' && <Field label="地点或服务商"><input value={value.serviceProvider} onChange={change => setValue(current => ({ ...current, serviceProvider: change.target.value }))} /></Field>}
    {event.type === 'renewed' && <><Field label="新的到期日期" required><input type="date" value={value.expiryDate} onInput={change => { const expiryDate = change.currentTarget.value; setValue(current => ({ ...current, expiryDate })) }} /></Field><label className="check-field"><input type="checkbox" checked={value.autoRenew} onChange={change => setValue(current => ({ ...current, autoRenew: change.target.checked }))} /><span>自动续期</span></label></>}
    {(event.type === 'restock' || event.type === 'completed' || event.type === 'renewed') && <Field label="本次费用"><input type="number" min="0" value={value.cost} onChange={change => setValue(current => ({ ...current, cost: change.target.value }))} /></Field>}
    <Field label="本次备注"><textarea rows={3} maxLength={500} value={value.notes} onChange={change => setValue(current => ({ ...current, notes: change.target.value }))} /></Field>{error && <p className="form-error">{error}</p>}<div className="modal__actions modal__actions--split"><Button type="button" variant="danger" onClick={() => setConfirming(true)}>删除记录</Button><span /><Button type="button" variant="secondary" onClick={onClose}>取消</Button><Button type="submit">保存</Button></div></form></div>
    {confirming && <ConfirmDialog title={`删除 ${formatDate(event.date)}的“${eventLabel(event.type)}”记录？`} confirmText="删除记录" danger onClose={() => setConfirming(false)} onConfirm={() => { onDelete(); setConfirming(false); onClose() }} />}</>
}
