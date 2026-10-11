import { Boxes, History, Plus, Radar, Settings, Undo2, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAppData } from '../hooks/useAppData'

export type MainPage = 'radar' | 'items' | 'add' | 'history' | 'settings'
export function Layout({ page, onNavigate, children }: { page: MainPage; onNavigate: (page: MainPage) => void; children: ReactNode }) {
  const { toast, dismissToast } = useAppData()
  const nav = [
    { id: 'radar' as const, label: '首页', icon: Radar },
    { id: 'items' as const, label: '物品', icon: Boxes },
    { id: 'add' as const, label: '添加', icon: Plus, special: true },
    { id: 'history' as const, label: '记录', icon: History },
    { id: 'settings' as const, label: '设置', icon: Settings },
  ]
  return <div className="app-shell"><main className="app-main">{children}</main><div className="app-rail"><div className="app-brand"><span className="app-brand__icon"><Boxes size={24} strokeWidth={1.8} aria-hidden="true" /></span><span className="app-brand__text" role="img" aria-label="Item Radar"><strong aria-hidden="true"><span>Item</span><span>Radar</span></strong></span></div><nav className="bottom-nav" aria-label="主导航">{nav.map(item => <button type="button" key={item.id} className={`${page === item.id ? 'active' : ''} ${item.special ? 'bottom-nav__add' : ''}`} onClick={() => onNavigate(item.id)} aria-current={page === item.id ? 'page' : undefined}><span className="bottom-nav__icon"><item.icon size={item.special ? 26 : 22} /></span><span>{item.label}</span></button>)}</nav></div>{toast && <div className={`toast toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}><span>{toast.message}</span>{toast.undo && <button onClick={() => { toast.undo?.(); dismissToast() }}><Undo2 size={15} />撤销</button>}<button className="toast__close" onClick={dismissToast} aria-label="关闭提示"><X size={17} /></button></div>}</div>
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <header className="page-header">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<div className="page-header__row"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div></header>
}
