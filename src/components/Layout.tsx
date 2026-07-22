import { Boxes, History, Plus, Radar, Settings, Undo2 } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useAppData } from '../hooks/useAppData'

export type MainPage = 'radar' | 'items' | 'add' | 'history' | 'settings'
export function Layout({ page, viewKey, onNavigate, children }: { page: MainPage; viewKey: string; onNavigate: (page: MainPage) => void; children: ReactNode }) {
  const { toast, dismissToast } = useAppData()
  const mainRef = useRef<HTMLElement>(null)
  const scrollToTop = () => mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  useLayoutEffect(scrollToTop, [viewKey])
  const nav = [
    { id: 'radar' as const, label: '雷达', icon: Radar },
    { id: 'items' as const, label: '物品', icon: Boxes },
    { id: 'add' as const, label: '添加', icon: Plus, special: true },
    { id: 'history' as const, label: '记录', icon: History },
    { id: 'settings' as const, label: '设置', icon: Settings },
  ]
  return <div className="app-shell"><main className="app-main" ref={mainRef}>{children}</main><nav className="bottom-nav" aria-label="主导航">{nav.map(n => <button type="button" key={n.id} className={`${page === n.id ? 'active' : ''} ${n.special ? 'bottom-nav__add' : ''}`} onClick={() => { scrollToTop(); onNavigate(n.id) }}><span className="bottom-nav__icon"><n.icon size={n.special ? 26 : 22} /></span><span>{n.label}</span></button>)}</nav>{toast && <div className={`toast toast--${toast.kind}`} role="status"><span>{toast.message}</span>{toast.undo && <button onClick={() => { toast.undo?.(); dismissToast() }}><Undo2 size={15} />撤销</button>}<button className="toast__close" onClick={dismissToast} aria-label="关闭">×</button></div>}</div>
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <header className="page-header">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<div className="page-header__row"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div></header>
}
