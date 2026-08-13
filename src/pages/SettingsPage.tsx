import { ClipboardCopy, FileUp, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { AppData } from '../models/types'
import { downloadData, parseItemRadarImport } from '../services/storage'
import { encodeBackupCode } from '../utils/backupCode'

export function SettingsPage() {
  const app = useAppData()
  const [confirming, setConfirming] = useState(false)
  const [pendingImport, setPendingImport] = useState<AppData>()
  const [exportCode, setExportCode] = useState('')
  const [importCode, setImportCode] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => {
    if (!file) return
    const parsed = parseItemRadarImport(await file.text())
    if (!parsed.ok) app.showToast('这个备份文件无法使用，可能不是家物拾记的备份，或来自不兼容的旧版本。', 'error')
    else setPendingImport(parsed.data)
    if (fileRef.current) fileRef.current.value = ''
  }
  const prepareImport = (text: string) => {
    const parsed = parseItemRadarImport(text)
    if (!parsed.ok) app.showToast(parsed.reason === 'checksum' ? '备份码不完整或已损坏，请重新复制。' : '这个备份无法使用，可能不是家物拾记的备份，或来自不兼容的旧版本。', 'error')
    else setPendingImport(parsed.data)
  }
  const generateCode = async () => {
    const code = encodeBackupCode(app.data)
    setExportCode(code)
    try { await navigator.clipboard.writeText(code); app.showToast('备份码已复制') }
    catch { app.showToast('备份码已生成，请长按或全选复制。', 'info') }
  }
  return <div className="page"><PageHeader title="设置" />
    <section className="settings-card"><h2>数据与备份</h2><div className="settings-stats"><div><strong>{app.data.items.length}</strong><span>个物品</span></div><div><strong>{app.data.events.length}</strong><span>条记录</span></div></div><p>数据只保存在当前浏览器。备份码可在 Web 和微信之间复制使用。</p>
      <div className="backup-block"><Button variant="secondary" onClick={() => void generateCode()}><ClipboardCopy size={17} />导出备份码</Button>{exportCode && <textarea className="backup-code" readOnly value={exportCode} aria-label="导出的备份码" onFocus={event => event.currentTarget.select()} />}</div>
      <div className="backup-block"><label className="field"><span className="field__label">导入备份码</span><textarea className="backup-code" rows={4} value={importCode} onChange={event => setImportCode(event.target.value)} placeholder="粘贴以 IR1. 开头的备份码" /></label><Button disabled={!importCode.trim()} onClick={() => prepareImport(importCode)}>导入备份码</Button></div>
      <details className="legacy-backup"><summary>兼容旧 JSON 备份</summary><p>旧版 JSON 文件仍可导入，也可以下载一份兼容文件。</p><div className="settings-actions"><Button variant="ghost" onClick={() => fileRef.current?.click()}><FileUp size={16} />导入 JSON</Button><Button variant="ghost" onClick={() => downloadData(app.data)}>下载 JSON</Button></div><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => void importFile(event.target.files?.[0])} /></details>
    </section>
    <section className="settings-card danger-zone"><h2>清空数据</h2><p>删除当前保存的所有物品和记录。</p><div className="danger-zone__action"><Button variant="danger" onClick={() => setConfirming(true)}><Trash2 size={17} />清空全部数据</Button></div></section>
    {pendingImport && <ConfirmDialog title="从备份恢复数据？" description="导入后将用备份中的数据替换当前保存的物品和记录。" danger confirmText="确认导入" onClose={() => setPendingImport(undefined)} onConfirm={() => { app.importData(pendingImport); setPendingImport(undefined); setImportCode('') }} />}
    {confirming && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(false)} onConfirm={() => { app.clearAll(); setConfirming(false) }} />}
  </div>
}
