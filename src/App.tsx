import { useLayoutEffect, useRef, useState } from 'react'
import { Layout, type MainPage } from './components/Layout'
import { AddItemPage } from './pages/AddItemPage'
import { HistoryPage } from './pages/HistoryPage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { ItemsPage } from './pages/ItemsPage'
import { RadarPage } from './pages/RadarPage'
import { SettingsPage } from './pages/SettingsPage'
import { detailSourceFor } from './utils/navigation'

interface DetailContext { id: string; source: Exclude<MainPage, 'add' | 'settings'>; scrollY: number }

export default function App() {
  const [page, setPage] = useState<MainPage>('radar')
  const [detail, setDetail] = useState<DetailContext>()
  const restoreScrollRef = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    if (detail || restoreScrollRef.current === undefined) return
    const target = restoreScrollRef.current
    restoreScrollRef.current = undefined
    let restoreFrame = 0
    const frame = requestAnimationFrame(() => { restoreFrame = requestAnimationFrame(() => window.scrollTo({ top: target, behavior: 'auto' })) })
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(restoreFrame) }
  }, [detail, page])
  const navigate = (next: MainPage) => { setDetail(undefined); setPage(next); window.scrollTo({ top: 0, behavior: 'auto' }) }
  const openItem = (id: string, source = detailSourceFor(page)) => { setDetail({ id, source, scrollY: window.scrollY }); window.scrollTo({ top: 0, behavior: 'auto' }) }
  const back = () => {
    if (!detail) return
    const { source, scrollY } = detail
    setPage(source)
    setDetail(undefined)
    restoreScrollRef.current = scrollY
  }
  let content
  if (page === 'radar') content = <RadarPage onOpenItem={id => openItem(id, 'radar')} />
  else if (page === 'items') content = <ItemsPage onOpenItem={id => openItem(id, 'items')} />
  else if (page === 'add') content = <AddItemPage onCancel={() => navigate('items')} onCreated={id => { setPage('items'); openItem(id, 'items') }} />
  else if (page === 'history') content = <HistoryPage onOpenItem={id => openItem(id, 'history')} />
  else content = <SettingsPage />
  return <Layout page={page} onNavigate={navigate}><div hidden={!!detail}>{content}</div>{detail && <ItemDetailPage itemId={detail.id} onBack={back} />}</Layout>
}
