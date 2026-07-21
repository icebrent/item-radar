import { Download, FileUp, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { downloadData } from '../services/storage'

export function SettingsPage() {
  const app = useAppData(); const [confirming, setConfirming] = useState(false); const fileRef = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => { if (!file) return; if (!confirm('导入会覆盖当前所有数据。确认继续吗？')) { if (fileRef.current) fileRef.current.value = ''; return } try { app.importData(JSON.parse(await file.text()) as unknown) } catch { app.showToast('导入失败：不是有效的 JSON 文件', 'error') } if (fileRef.current) fileRef.current.value = '' }
  return <div className="page"><PageHeader eyebrow="SETTINGS" title="设置" description="管理当前浏览器中的本地数据。" />
    <section className="settings-card"><h2>数据管理</h2><p>数据只保存在当前浏览器中。导出文件包含 schemaVersion、四个类型模板、物品和全部活动记录。</p><div className="settings-actions"><Button variant="secondary" onClick={() => downloadData(app.data)}><Download size={17} />导出 JSON</Button><Button variant="secondary" onClick={() => fileRef.current?.click()}><FileUp size={17} />导入 JSON</Button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => void importFile(e.target.files?.[0])} /></div></section>
    <section className="settings-card danger-zone"><h2>危险操作</h2><p>清空会删除用户对象与记录，但四种固定类型和四个内置模板会恢复默认。</p><Button variant="danger" onClick={() => setConfirming(true)}><Trash2 size={17} />清空全部数据</Button></section>
    {confirming && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(false)} onConfirm={() => { app.clearAll(); setConfirming(false) }} />}
  </div>
}
