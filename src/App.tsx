import { useState } from 'react'
import { Layout, type MainPage } from './components/Layout'
import { AddItemPage } from './pages/AddItemPage'
import { HistoryPage } from './pages/HistoryPage'
import { ItemDetailPage } from './pages/ItemDetailPage'
import { ItemsPage } from './pages/ItemsPage'
import { RadarPage } from './pages/RadarPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  const [page, setPage] = useState<MainPage>('radar'); const [detailId, setDetailId] = useState<string>()
  const navigate = (next: MainPage) => { setDetailId(undefined); setPage(next) }
  const openItem = (id: string) => setDetailId(id)
  let content
  if (detailId) content = <ItemDetailPage itemId={detailId} onBack={() => { setDetailId(undefined); setPage('items') }} />
  else if (page === 'radar') content = <RadarPage onOpenItem={openItem} />
  else if (page === 'items') content = <ItemsPage onOpenItem={openItem} />
  else if (page === 'add') content = <AddItemPage onCancel={() => navigate('items')} onCreated={openItem} />
  else if (page === 'history') content = <HistoryPage onOpenItem={openItem} />
  else content = <SettingsPage />
  return <Layout page={page} viewKey={detailId ? `detail:${detailId}` : page} onNavigate={navigate}>{content}</Layout>
}
