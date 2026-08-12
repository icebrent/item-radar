import { Download, FileUp, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { AppData } from '../models/types'
import { downloadData, parseItemRadarImport } from '../services/storage'

export function SettingsPage() {
  const app = useAppData()
  const [confirming, setConfirming] = useState(false)
  const [pendingImport, setPendingImport] = useState<AppData>()
  const fileRef = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => {
    if (!file) return
    const parsed = parseItemRadarImport(await file.text())
    if (!parsed.ok) app.showToast('这个备份文件无法使用，可能不是家物拾记的备份，或来自不兼容的旧版本。', 'error')
    else setPendingImport(parsed.data)
    if (fileRef.current) fileRef.current.value = ''
  }
  return <div className="page"><PageHeader title="设置" />
    <section className="settings-card"><h2>数据与备份</h2><p>数据只保存在当前浏览器。你可以导出备份，也可以从备份恢复。</p><div className="settings-actions"><Button variant="secondary" onClick={() => downloadData(app.data)}><Download size={17} />导出备份</Button><Button variant="secondary" onClick={() => fileRef.current?.click()}><FileUp size={17} />导入备份</Button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => void importFile(event.target.files?.[0])} /></div></section>
    <section className="settings-card danger-zone"><h2>清空数据</h2><p>删除当前保存的所有物品和记录。</p><Button variant="danger" onClick={() => setConfirming(true)}><Trash2 size={17} />清空全部数据</Button></section>
    {pendingImport && <ConfirmDialog title="从备份恢复数据？" description="导入后会用备份中的数据替换当前保存的物品和记录。" danger confirmText="确认导入" onClose={() => setPendingImport(undefined)} onConfirm={() => { app.importData(pendingImport); setPendingImport(undefined) }} />}
    {confirming && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(false)} onConfirm={() => { app.clearAll(); setConfirming(false) }} />}
  </div>
}
