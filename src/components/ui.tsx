import { cloneElement, isValidElement, useId, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { AlertCircle, Camera, Coffee, Gamepad2, Headphones, Package, Plug, ShoppingBag, Sparkles, Wrench, X } from 'lucide-react'
import type { ItemCategory, LifecycleType, Severity } from '../models/types'
import { lifecycleTypes } from '../models/lifecycle'
import { severityLabel } from '../utils/status'
import { useModalDialog } from '../hooks/useModalDialog'

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  return <button className={`button button--${variant} ${className}`} {...props} />
}

export function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Sparkles size={24} /></div><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>
}

export function CategoryIcon({ category, size = 22 }: { category: ItemCategory; size?: number }) {
  const props = { size, strokeWidth: 1.8 }
  if (category === '家电') return <Plug {...props} />
  if (category === '数码设备') return <Headphones {...props} />
  if (category === '耗材') return <ShoppingBag {...props} />
  if (category === '工具') return <Wrench {...props} />
  if (category === '兴趣设备') return <Camera {...props} />
  if (category === '日用品') return <Coffee {...props} />
  return <Package {...props} />
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`severity severity--${severity}`}><span />{severityLabel[severity]}</span>
}

export function LifecycleTag({ type }: { type: LifecycleType }) { return <span className={`tag lifecycle-tag lifecycle-tag--${type}`}>{lifecycleTypes[type].name}</span> }

export function Field({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  const errorId = useId()
  const control = error && isValidElement(children) ? cloneElement(children as ReactElement<Record<string, unknown>>, { 'aria-invalid': true, 'aria-describedby': errorId }) : children
  return <label className={`field ${error ? 'field--error' : ''}`}><span className="field__label">{label}{required && <em>必填</em>}</span>{control}{hint && <small>{hint}</small>}{error && <small className="field__error" id={errorId}><AlertCircle size={14} />{error}</small>}</label>
}

export function SegmentedTabs<T extends string>({ options, value, onChange, ariaLabel = '页面分类' }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; ariaLabel?: string }) {
  return <div className="segmented-scroll" role="tablist" aria-label={ariaLabel}>{options.map(option => <button type="button" role="tab" aria-selected={value === option.value} className={value === option.value ? 'active' : ''} key={option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}</div>
}

export function ConfirmDialog({ title, description, confirmText = '确认', danger, children, onConfirm, onClose }: { title: string; description?: string; confirmText?: string; danger?: boolean; children?: ReactNode; onConfirm: () => void; onClose: () => void }) {
  const { dialogRef, titleId } = useModalDialog(onClose)
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-modal-dialog><h3 id={titleId}>{title}</h3>{description && <p>{description}</p>}{children}<div className="modal__actions"><Button variant="secondary" onClick={onClose}>取消</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmText}</Button></div></section></div>
}

export function HelpButton({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <><button type="button" className="help-button" aria-label={label} title={label} onClick={() => setOpen(true)}>?</button>{open && <InfoDialog title={title} onClose={() => setOpen(false)}>{children}</InfoDialog>}</>
}

export function InfoDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const { dialogRef, titleId } = useModalDialog(onClose)
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section ref={dialogRef} className="modal info-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-modal-dialog><div className="info-dialog__head"><h3 id={titleId}>{title}</h3><IconButton label="关闭帮助" onClick={onClose}><X size={18} /></IconButton></div><div className="info-dialog__content">{children}</div><div className="modal__actions"><Button onClick={onClose}>知道了</Button></div></section></div>
}

export function CostIcon({ name }: { name: string }) {
  if (name.includes('游戏')) return <Gamepad2 size={22} />
  return <CategoryIcon category="其他" />
}
