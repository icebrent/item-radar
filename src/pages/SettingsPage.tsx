import { Download, FileUp, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { AppData } from '../models/types'
import { downloadData, isAppData, parseItemRadarImport } from '../services/storage'
import { encodeBackupCode, MAX_BACKUP_CODE_CHARS, MAX_GZIP_BYTES } from '../utils/backupCode'

export function SettingsPage() {
  const app = useAppData()
  const [confirming, setConfirming] = useState(false)
  const [pendingImport, setPendingImport] = useState<AppData>()
  const [exportCode, setExportCode] = useState('')
  const [importCode, setImportCode] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const importFile = async (file?: File) => {
    if (!file || busy) return
    setBusy(true)
    try {
      if (file.size > MAX_BACKUP_CODE_CHARS) throw new Error('size')
      const header = new Uint8Array(await file.slice(0, 2).arrayBuffer())
      const gzip = header[0] === 31 && header[1] === 139
      if (gzip && file.size > MAX_GZIP_BYTES) throw new Error('size')
      const parsed = await parseItemRadarImport(gzip ? new Uint8Array(await file.arrayBuffer()) : await file.text())
      if (!parsed.ok) app.showToast('备份文件已损坏、超出容量限制或格式不兼容。', 'error')
      else setPendingImport(parsed.data)
    } catch { app.showToast('无法读取备份文件，或文件超出容量限制。', 'error') }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = '' }
  }
  const prepareImport = async (text: string) => {
    if (busy) return
    setBusy(true)
    try {
      const parsed = await parseItemRadarImport(text)
      if (!parsed.ok) app.showToast(parsed.reason === 'size' ? '备份超出容量限制。' : '备份码已损坏或格式不兼容，请重新复制。', 'error')
      else setPendingImport(parsed.data)
    } finally { setBusy(false) }
  }
  const generateCode = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (!isAppData(app.data)) throw new Error('schema')
      const code = await encodeBackupCode(app.data)
      setExportCode(code)
      try { await navigator.clipboard.writeText(code); app.showToast('备份码已复制') }
      catch { app.showToast('备份码已生成，请长按或全选复制。', 'info') }
    } catch { app.showToast('备份生成失败，数据无效或超出容量限制。', 'error') }
    finally { setBusy(false) }
  }
  const downloadBackup = async () => {
    if (busy) return
    setBusy(true)
    try { await downloadData(app.data); app.showToast('备份文件已生成') }
    catch { app.showToast('备份文件生成失败。', 'error') }
    finally { setBusy(false) }
  }
  const confirmClear = () => {
    setConfirming(false)
    if (busy || !app.clearAll()) return
    setPendingImport(undefined)
    setImportCode('')
    setExportCode('')
    if (fileRef.current) fileRef.current.value = ''
  }
  return <div className="page page--form"><PageHeader title="设置" />
    <section className="settings-card backup-panel" aria-labelledby="backup-title">
      <span className="settings-kicker settings-kicker--badge">LOCAL DATA</span>
      <h2 id="backup-title">数据备份</h2>
      <p>备份包含物品、记录与模板，可在 Web 和微信之间迁移。迁移码包含个人数据，未经加密，请勿公开分享。</p>
      <Button disabled={busy} onClick={() => void generateCode()}><Download size={17} />导出备份</Button>
      {exportCode && <div className="backup-export"><textarea className="backup-code" readOnly value={exportCode} aria-label="导出的备份码" onFocus={event => event.currentTarget.select()} /><Button variant="secondary" disabled={busy} onClick={() => void downloadBackup()}><Download size={17} />下载备份文件</Button></div>}
      <div className="backup-restore">
        <label className="field"><span className="field__label">恢复备份</span><textarea className="backup-code" rows={4} maxLength={MAX_BACKUP_CODE_CHARS} value={importCode} onChange={event => setImportCode(event.target.value)} placeholder="粘贴 B1I 迁移码" aria-describedby="backup-restore-hint" /></label>
        <p id="backup-restore-hint" className="backup-hint">读取与校验不会修改当前数据；确认恢复后才会覆盖。</p>
        <div className="settings-actions"><Button variant="secondary" disabled={busy || !importCode.trim()} onClick={() => void prepareImport(importCode)}><FileUp size={17} />检查并恢复</Button><Button variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}><FileUp size={17} />选择备份文件</Button></div>
      </div>
      <input ref={fileRef} type="file" accept="application/gzip,.gz,.txt" hidden onChange={event => void importFile(event.target.files?.[0])} />
    </section>
    <section className="settings-card danger-zone" aria-labelledby="danger-title"><span className="settings-kicker">DANGER ZONE</span><h2 id="danger-title">危险操作</h2><p>清空当前浏览器保存的所有物品、记录与模板设置，恢复为初始状态。</p><div className="danger-zone__action"><Button variant="danger" disabled={busy} onClick={() => setConfirming(true)}><Trash2 size={17} />清空所有数据</Button></div></section>
    {pendingImport && <ConfirmDialog title="从备份恢复数据？" description={`备份包含 ${pendingImport.items.length} 个物品、${pendingImport.events.length} 条记录和 ${pendingImport.templates.length} 个模板。确认后替换当前全部数据。`} danger confirmText="确认导入" onClose={() => setPendingImport(undefined)} onConfirm={() => { if (app.importData(pendingImport)) { setPendingImport(undefined); setImportCode(''); setExportCode('') } }} />}
    {confirming && <ConfirmDialog title="清空全部数据？" description="此操作无法撤销。请先导出备份，以免丢失重要记录。" danger confirmText="全部清空" onClose={() => setConfirming(false)} onConfirm={confirmClear} />}
  </div>
}
