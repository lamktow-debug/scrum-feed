import { Bell, BookOpen, Database, Flag, Layers, Moon, Palette, Power, Sun, Monitor, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import { useApp } from '../store'
import { Switch } from './ui'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'
import { parseMdCards } from '@shared/mdcards'
import { accentOf } from '../lib/appearance'
import type { ThemeMode } from '@shared/types'

function Row({ icon, title, desc, children }: { icon: ReactNode; title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b py-4">
      <span className="flex shrink-0 text-primary">{icon}</span>
      <div className="flex-1">
        <div className="font-medium">{title}</div>
        {desc && <div className="text-[13.5px] text-muted-foreground">{desc}</div>}
      </div>
      {children}
    </div>
  )
}
function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string, ReactNode][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex rounded-lg bg-muted p-0.5 text-[13px] font-medium" role="group" aria-label={label}>
      {options.map(([k, l, icon]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`flex items-center gap-1.5 rounded-md px-3 py-1 ${value === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
          {icon} {l}
        </button>
      ))}
    </div>
  )
}

export function SettingsView() {
  const progress = useApp((s) => s.progress)
  const { updateSettings, showToast, importProgress, setAppearanceOpen } = useApp.getState()
  const st = progress.settings
  const setTime = (i: number, v: string) => {
    if (!v) return
    const t = [...st.notifyTimes]
    t[i] = v
    updateSettings({ notifyTimes: t })
  }
  const doExport = async () => {
    await window.api.saveProgress(progress)
    const r = await window.api.exportProgress()
    if (r.ok) showToast('Đã xuất tiến độ')
  }
  const doImport = async () => {
    const r = await window.api.importProgress()
    if (r.ok && r.progress) {
      importProgress(r.progress)
      showToast('Đã nhập tiến độ')
    } else if (r.error) showToast(`Không nhập được: ${r.error}`)
  }
  const doChooseBackup = async () => {
    const dir = await window.api.chooseBackupDir()
    if (dir) updateSettings({ backupDir: dir, backupEnabled: true })
  }
  const doBackupNow = async () => {
    await window.api.saveProgress(useApp.getState().progress)
    const r = await window.api.backupNow()
    showToast(r.ok ? 'Đã sao lưu' : `Không sao lưu được: ${r.error ?? ''}`)
  }
  const doImportCards = async () => {
    const f = await window.api.openCardsFile()
    if (!f.ok || !f.text) return
    let raw: unknown[] = []
    const errs: string[] = []
    if (/\.json$/i.test(f.name ?? '')) {
      try {
        const j = JSON.parse(f.text)
        raw = Array.isArray(j) ? j : []
        if (!Array.isArray(j)) errs.push('File JSON phải là một mảng thẻ')
      } catch {
        errs.push('JSON không hợp lệ')
      }
    } else {
      const r = parseMdCards(f.text)
      raw = r.cards
      errs.push(...r.errors)
    }
    if (errs.length) return showToast(`Không nhập được (${errs.length} lỗi): ${errs[0]}`)
    const r = useApp.getState().importUserCards(raw)
    showToast(r.errors.length ? `Không nhập được (${r.errors.length} lỗi): ${r.errors[0]}` : `Đã nhập ${r.added} thẻ riêng`)
  }
  const ic = 'size-[19px]'
  return (
    <>
      <PageHeader title="Cài đặt" />
      <PageBody narrow>
        <Row icon={<BookOpen className={ic} />} title="Tự động mở sách" desc="Mở PDF khi thẻ có nguồn">
          <Switch checked={st.autoOpenPdf} onChange={(v) => updateSettings({ autoOpenPdf: v })} label="Tự động mở PDF" testId="autoopen-toggle-settings" />
        </Row>
        <Row icon={<Flag className={ic} />} title="Giải thích bài kiểm tra" desc="Đổi được ngay trong từng bài">
          <Seg label="Giải thích bài kiểm tra" value={st.examExplain} onChange={(v) => updateSettings({ examExplain: v })} options={[['instant', 'Ngay', <Zap key="z" className="size-3.5" />], ['end', 'Cuối bài', <Flag key="f" className="size-3.5" />]]} />
        </Row>
        <Row icon={<Layers className={ic} />} title="Chế độ phiên mặc định" desc="Nhanh khoảng 12 thẻ, Chuẩn khoảng 40 thẻ">
          <Seg label="Chế độ phiên" value={st.sessionMode} onChange={(v) => updateSettings({ sessionMode: v })} options={[['quick', 'Nhanh', <Zap key="z" className="size-3.5" />], ['standard', 'Chuẩn', <Layers key="l" className="size-3.5" />]]} />
        </Row>
        <Row icon={<Layers className={ic} />} title="Thuật toán ôn tập" desc="FSRS dự đoán lúc bạn sắp quên chính xác hơn SM-2. Đổi thuật toán không làm mất tiến độ cũ.">
          <Seg label="Thuật toán ôn tập" value={st.srsAlgorithm} onChange={(v) => updateSettings({ srsAlgorithm: v })} options={[['fsrs', 'FSRS', null], ['sm2', 'SM-2', null]]} />
        </Row>
        <Row icon={<Bell className={ic} />} title="Nhắc ôn" desc="Theo giờ cố định và khi thẻ đến hạn nhiều">
          <Switch checked={st.notifyEnabled} onChange={(v) => updateSettings({ notifyEnabled: v })} label="Bật thông báo" />
        </Row>
        <Row icon={<span className="size-[19px]" />} title="Giờ nhắc">
          <div className="flex gap-2">
            {[0, 1].map((i) => (
              <input key={i} type="time" aria-label={`Giờ nhắc ${i + 1}`} className="rounded-md border bg-card px-2 py-1 text-sm" value={st.notifyTimes[i] ?? (i ? '20:30' : '12:15')} onChange={(e) => setTime(i, e.target.value)} />
            ))}
          </div>
        </Row>
        <Row icon={<span className="size-[19px]" />} title="Ngưỡng thẻ đến hạn" desc="Nhắc khi số thẻ đến hạn từ mức này trở lên">
          <input type="number" min={1} max={200} aria-label="Ngưỡng thẻ đến hạn" className="w-20 rounded-md border bg-card px-2 py-1 text-sm" value={st.notifyDueThreshold} onChange={(e) => updateSettings({ notifyDueThreshold: Math.max(1, Number(e.target.value) || 1) })} />
        </Row>
        <Row icon={<Power className={ic} />} title="Khởi động cùng macOS" desc="Mặc định tắt">
          <Switch checked={st.launchAtLogin} onChange={(v) => updateSettings({ launchAtLogin: v })} label="Khởi động cùng macOS" />
        </Row>
        <Row icon={<Sun className={ic} />} title="Chế độ sáng tối" desc="Theo hệ thống hoặc chọn cố định">
          <Seg<ThemeMode> label="Chế độ sáng tối" value={st.themeMode} onChange={(v) => updateSettings({ themeMode: v })} options={[['light', 'Sáng', <Sun key="s" className="size-3.5" />], ['dark', 'Tối', <Moon key="m" className="size-3.5" />], ['system', 'Tự động', <Monitor key="t" className="size-3.5" />]]} />
        </Row>
        <Row icon={<Palette className={ic} />} title="Màu sắc và hiển thị" desc={`Màu nhấn: ${accentOf(st.appearance.accent).name}. Bộ có sẵn hoặc tùy chỉnh từng phần`}>
          <Button type="button" variant="outline" size="sm" data-testid="open-appearance" onClick={() => setAppearanceOpen(true)}>
            Thiết lập
          </Button>
        </Row>
        <Row icon={<Database className={ic} />} title="Tiến độ học" desc="Lưu trên máy này, sao lưu bằng file JSON">
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={doExport}>Xuất</Button>
            <Button type="button" variant="outline" size="sm" onClick={doImport}>Nhập</Button>
          </div>
        </Row>
        <Row icon={<Database className={ic} />} title="Sao lưu tự động" desc={st.backupDir ? `Mỗi ngày một file trong: ${st.backupDir} (giữ 30 file gần nhất)` : 'Chọn một thư mục để sao lưu tiến độ mỗi ngày'}>
          <div className="flex items-center gap-2">
            <Switch checked={st.backupEnabled} onChange={(v) => updateSettings({ backupEnabled: v })} label="Bật sao lưu tự động" testId="backup-toggle" />
            <Button type="button" variant="outline" size="sm" data-testid="backup-choose" onClick={doChooseBackup}>Chọn thư mục</Button>
            <Button type="button" variant="outline" size="sm" data-testid="backup-now" disabled={!st.backupDir} onClick={doBackupNow}>Sao lưu ngay</Button>
          </div>
        </Row>
        <Row icon={<Layers className={ic} />} title="Bộ thẻ riêng" desc={`Nhập thẻ của bạn từ file Markdown hoặc JSON (định dạng trong docs/CARD-FORMAT.md). Hiện có ${progress.userCards?.length ?? 0} thẻ riêng. Quote không được đối chiếu với PDF lúc nhập; nếu không tìm thấy, sách chỉ mở đúng trang.`}>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" data-testid="import-cards" onClick={doImportCards}>Nhập thẻ</Button>
            <Button type="button" variant="outline" size="sm" disabled={!progress.userCards?.length} onClick={() => useApp.getState().clearUserCards()}>Xoá hết</Button>
          </div>
        </Row>
        <h3 className="mb-1 mt-8 text-sm font-semibold">Giới thiệu nguồn</h3>
        <p className="text-sm text-muted-foreground">
          Nội dung dựa trên Scrum Guide 2020 bản tiếng Việt, giấy phép CC BY-SA 4.0, dịch bởi Đoàn Nguyễn Minh Tuệ. Thẻ gắn nhãn "Ngoài sách" là kiến thức bổ sung, không nằm trong Scrum Guide.
        </p>
      </PageBody>
    </>
  )
}
