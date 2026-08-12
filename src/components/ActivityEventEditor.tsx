import { useRef, useState } from 'react'
import { useModalDialog } from '../hooks/useModalDialog'
import type { Item, ItemEvent, LifecycleRecordInput } from '../models/types'
import { formatDate } from '../utils/date'
import { eventInput, eventLabel } from '../utils/events'
import { Button, ConfirmDialog, Field } from './ui'

const moneyFieldLabel = (label: string, currency: string) => currency.trim() ? `${label}（${currency.trim()}）` : label

export function ActivityEventEditor({ item, event, onClose, onSave, onDelete }: { item: Item; event: ItemEvent; onClose: () => void; onSave: (input: LifecycleRecordInput, options?: { itemCurrency?: string }) => boolean; onDelete: () => void }) {
  const original = eventInput(event)
  const [value, setValue] = useState({ date: original.date, quantity: original.quantity === undefined ? '' : String(original.quantity), cost: original.cost === undefined ? '' : String(original.cost), notes: original.notes ?? '', serviceProvider: original.serviceProvider ?? '', expiryDate: original.expiryDate ?? '', autoRenew: original.autoRenew ?? false })
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [currency, setCurrency] = useState(item.currency)
  const dateRef = useRef<HTMLInputElement>(null); const quantityRef = useRef<HTMLInputElement>(null); const costRef = useRef<HTMLInputElement>(null); const expiryRef = useRef<HTMLInputElement>(null); const currencyRef = useRef<HTMLInputElement>(null)
  const { dialogRef, titleId } = useModalDialog<HTMLFormElement>(onClose, dateRef)
  const submit = () => {
    if (!value.date) { setError('请选择本次日期'); dateRef.current?.focus(); return }
    const quantity = value.quantity === '' ? undefined : Number(value.quantity); const cost = value.cost === '' ? undefined : Number(value.cost)
    if (quantity !== undefined && (!(quantity > 0) || !Number.isFinite(quantity))) { setError('数量必须大于 0，或留空'); quantityRef.current?.focus(); return }
    if (event.type === 'renewed' && !value.expiryDate) { setError('请填写新的到期日期'); expiryRef.current?.focus(); return }
    if (cost !== undefined && (!(cost >= 0) || !Number.isFinite(cost))) { setError('费用不能小于 0'); costRef.current?.focus(); return }
    if (cost !== undefined && !currency.trim()) { setError('填写金额时，请同时填写货币'); currencyRef.current?.focus(); return }
    if (onSave({ date: value.date, quantity, cost, notes: value.notes.trim() || undefined, serviceProvider: value.serviceProvider.trim() || undefined, expiryDate: value.expiryDate || undefined, autoRenew: value.autoRenew, action: event.type === 'maintenance' ? 'maintenance' : event.type === 'usage' ? 'usage' : undefined }, { itemCurrency: currency.trim() || undefined })) onClose()
  }
  return <>
    <div className="modal-backdrop" role="presentation" onMouseDown={mouseEvent => { if (mouseEvent.target === mouseEvent.currentTarget) onClose() }}><form ref={dialogRef} className="modal editor-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-modal-dialog onSubmit={submitEvent => { submitEvent.preventDefault(); submit() }}><h3 id={titleId}>编辑记录</h3><p>{eventLabel(event.type)} · {item.name}</p><Field label="本次日期" required error={!value.date && error ? error : undefined}><input ref={dateRef} type="date" value={value.date} onInput={change => { const date = change.currentTarget.value; setValue(current => ({ ...current, date })) }} /></Field>
      {event.type === 'restock' && <div className="field-row"><Field label="补货数量" hint="可留空" error={error.startsWith('数量') ? error : undefined}><input ref={quantityRef} type="number" min="0.01" step="any" value={value.quantity} onChange={change => setValue(current => ({ ...current, quantity: change.target.value }))} /></Field><Field label="固定单位"><input value={item.unit ?? ''} disabled /></Field></div>}
      {event.type === 'completed' && <Field label="地点或服务商"><input value={value.serviceProvider} onChange={change => setValue(current => ({ ...current, serviceProvider: change.target.value }))} /></Field>}
      {event.type === 'renewed' && <><Field label="新的到期日期" required error={!value.expiryDate && error ? error : undefined}><input ref={expiryRef} type="date" value={value.expiryDate} onInput={change => { const expiryDate = change.currentTarget.value; setValue(current => ({ ...current, expiryDate })) }} /></Field><label className="check-field"><input type="checkbox" checked={value.autoRenew} onChange={change => setValue(current => ({ ...current, autoRenew: change.target.checked }))} /><span>自动续期</span></label></>}
      {(event.type === 'restock' || event.type === 'completed' || event.type === 'renewed') && <>{!item.currency && <Field label="货币" required={value.cost !== ''} hint="填写金额时必填" error={error.includes('货币') ? error : undefined}><input ref={currencyRef} value={currency} maxLength={24} onChange={change => { setError(''); setCurrency(change.target.value) }} placeholder="例如：日元、人民币、USD" /></Field>}<Field label={moneyFieldLabel('本次费用', currency)} error={error.startsWith('费用') ? error : undefined}><input ref={costRef} type="number" min="0" step="any" value={value.cost} onChange={change => { setError(''); setValue(current => ({ ...current, cost: change.target.value })) }} /></Field></>}
      <Field label="本次备注"><textarea rows={3} maxLength={500} value={value.notes} onChange={change => setValue(current => ({ ...current, notes: change.target.value }))} /></Field>{error && !['请选择本次日期', '数量必须大于 0，或留空', '费用不能小于 0', '请填写新的到期日期', '填写金额时，请同时填写货币'].includes(error) && <p className="form-error">{error}</p>}<div className="modal__actions modal__actions--split"><Button type="button" variant="danger" onClick={() => setConfirming(true)}>删除记录</Button><span /><Button type="button" variant="secondary" onClick={onClose}>取消</Button><Button type="submit">保存</Button></div></form></div>
    {confirming && <ConfirmDialog title={`删除 ${formatDate(event.date)}的“${eventLabel(event.type)}”记录？`} confirmText="删除记录" danger onClose={() => setConfirming(false)} onConfirm={() => { onDelete(); setConfirming(false); onClose() }} />}
  </>
}
