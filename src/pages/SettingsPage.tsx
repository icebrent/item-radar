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
    if (!parsed.ok) app.showToast(parsed.reason === 'json' ? '导入失败：不是有效的 JSON 文件' : '导入失败：schema 与 Item Radar 不兼容', 'error')
    else setPendingImport(parsed.data)
    if (fileRef.current) fileRef.current.value = ''
  }
  return <div className="page"><PageHeader eyebrow="SETTINGS" title="设置" description="管理当前浏览器中的本地数据。" />
    <section className="settings-card"><h2>数据管理</h2><p>数据只保存在当前浏览器中。导出文件包含 schemaVersion、四个类型模板、物品和全部活动记录。</p><div className="settings-actions"><Button variant="secondary" onClick={() => downloadData(app.data)}><Download size={17} />导出 JSON</Button><Button variant="secondary" onClick={() => fileRef.current?.click()}><FileUp size={17} />导入 JSON</Button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => void importFile(event.target.files?.[0])} /></div></section>
    <section className="settings-card danger-zone"><h2>危险操作</h2><p>清空会删除用户对象与记录，但四种固定类型和四个内置模板会恢复默认。</p><Button variant="danger" onClick={() => setConfirming(true)}><Trash2 size={17} />清空全部数据</Button></section>
    {pendingImport && <ConfirmDialog title="导入并覆盖全部数据？" description={`这会原子替换当前 ${app.data.items.length} 个物品、${app.data.events.length} 条活动记录和四个内置模板。取消不会修改现有数据。`} danger confirmText="覆盖并导入" onClose={() => setPendingImport(undefined)} onConfirm={() => { app.importData(pendingImport); setPendingImport(undefined) }} />}
    {confirming && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(false)} onConfirm={() => { app.clearAll(); setConfirming(false) }} />}
  </div>
}
