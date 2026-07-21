import { Download, FileUp, RotateCcw, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog, Field } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import { downloadData } from '../services/storage'

type Confirmation = 'clear' | 'samples' | null
export function SettingsPage() {
  const app = useAppData(); const [settings, setSettings] = useState(app.data.settings); const [confirming, setConfirming] = useState<Confirmation>(null); const fileRef = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => {
    if (!file) return
    if (!confirm('导入会覆盖当前所有数据。确认继续吗？')) { if (fileRef.current) fileRef.current.value = ''; return }
    try { const parsed: unknown = JSON.parse(await file.text()); app.importData(parsed) } catch { app.showToast('导入失败：不是有效的 JSON 文件', 'error') }
    if (fileRef.current) fileRef.current.value = ''
  }
  return <div className="page"><PageHeader eyebrow="PREFERENCES" title="设置" description="提醒偏好和本地数据管理。" /><section className="settings-card"><h2>默认提醒</h2><p>只应用于之后新建的追踪项目，不会覆盖已有设置。</p><div className="field-row"><Field label="默认提前提醒天数"><input type="number" min="0" max="365" value={settings.defaultRemindBeforeDays} onChange={e => setSettings(s => ({ ...s, defaultRemindBeforeDays: Math.max(0, Number(e.target.value)) }))} /></Field><Field label="默认长期未使用提醒天数"><input type="number" min="1" max="3650" value={settings.defaultUnusedWarningDays} onChange={e => setSettings(s => ({ ...s, defaultUnusedWarningDays: Math.max(1, Number(e.target.value)) }))} /></Field></div><Button onClick={() => app.updateSettings(settings)}>保存默认设置</Button></section><section className="settings-card"><h2>数据管理</h2><p>数据只保存在当前浏览器中。建议定期导出备份。</p><div className="settings-actions"><Button variant="secondary" onClick={() => downloadData(app.data)}><Download size={17} />导出 JSON</Button><Button variant="secondary" onClick={() => fileRef.current?.click()}><FileUp size={17} />导入 JSON</Button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => void importFile(e.target.files?.[0])} /><Button variant="secondary" onClick={() => setConfirming('samples')}><RotateCcw size={17} />恢复示例数据</Button></div></section><section className="settings-card danger-zone"><h2>危险操作</h2><p>清空后当前浏览器中的所有物品和记录都会删除。</p><Button variant="danger" onClick={() => setConfirming('clear')}><Trash2 size={17} />清空全部数据</Button></section>{confirming === 'clear' && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(null)} onConfirm={() => { app.clearAll(); setConfirming(null) }} />}{confirming === 'samples' && <ConfirmDialog title="恢复示例数据？" description="当前数据将被四个示例物品和对应历史记录替换。" confirmText="恢复示例" onClose={() => setConfirming(null)} onConfirm={() => { app.resetSamples(); setConfirming(null) }} />}</div>
}
