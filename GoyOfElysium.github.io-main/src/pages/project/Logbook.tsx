import { useMemo, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { Group, LogEntry, Project } from '../../lib/types'
import { Avatar, Btn, Card, Field, FileDrop, Icon, Input, ProgressBar, Textarea } from '../../components/ui'
import type { FileRef } from '../../lib/types'
import { contribution, downloadMock, fmtDateLong, fmtDate, todayStr, timeAgo } from '../../lib/utils'

const dayLabel = (d: string) => {
  const t = todayStr()
  const y = new Date(Date.now() - 86400000)
  const ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`
  if (d === t) return 'Hari ini'
  if (d === ys) return 'Kemarin'
  return fmtDateLong(`${d}T12:00:00`)
}

export default function Logbook({ project, group }: { project: Project; group: Group }) {
  const { klass, isEval, nameOf, addLog, addComment, toast } = useClassCtx()
  const [date, setDate] = useState(todayStr())
  const [text, setText] = useState('')
  const [mode, setMode] = useState<'file' | 'link'>('file')
  const [file, setFile] = useState<FileRef | undefined>()
  const [link, setLink] = useState('')
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [comment, setComment] = useState<Record<string, string>>({})

  const grouped = useMemo(() => {
    const sorted = [...group.logs].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
    const map = new Map<string, LogEntry[]>()
    sorted.forEach((l) => map.set(l.date, [...(map.get(l.date) ?? []), l]))
    return [...map.entries()]
  }, [group.logs])
  const contrib = contribution(group)
  const days = new Set(group.logs.map((l) => l.date)).size
  const maxEntries = Math.max(1, ...group.memberIds.map((m) => group.logs.filter((l) => l.userId === m).length))

  const submit = () => {
    const e: Record<string, string> = {}
    if (!date) e.date = 'Tanggal wajib diisi.'
    else if (date > todayStr()) e.date = 'Tanggal tidak boleh melewati hari ini.'
    if (text.trim().length < 10) e.text = 'Deskripsi aktivitas minimal 10 karakter.'
    if (mode === 'link' && link.trim() && !/^https?:\/\/\S+\.\S+/i.test(link.trim())) e.link = 'Tautan harus diawali http:// atau https://'
    setErrs(e)
    if (Object.keys(e).length) return
    const attachment = mode === 'file' ? (file ? { kind: 'file' as const, name: file.name, url: file.url } : undefined) : link.trim() ? { kind: 'link' as const, name: link.trim().replace(/^https?:\/\//, ''), url: link.trim() } : undefined
    const r = addLog(klass.id, project.id, group.id, { date, text, attachment })
    if (!r.ok) return toast(r.error!, 'error')
    setText(''); setFile(undefined); setLink('')
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_280px]">
      {/* Kiri: form */}
      <Card className="!p-5 self-start">
        <h3 className="text-[17px] font-bold text-navy">Catat aktivitas</h3>
        {isEval ? (
          <p className="mt-2 text-[13px] leading-relaxed text-muted">Anda masuk sebagai evaluator. Pantau aktivitas {group.name} pada linimasa dan berikan komentar pada setiap entri.</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit() }} className="mt-4 space-y-3.5" noValidate>
            <Field label="Tanggal aktivitas" required error={errs.date}><Input type="date" max={todayStr()} value={date} onChange={(e) => { setDate(e.target.value); setErrs((x) => ({ ...x, date: '' })) }} /></Field>
            <Field label="Deskripsi aktivitas" required error={errs.text} hint={`${text.trim().length} karakter`}><Textarea rows={4} value={text} onChange={(e) => { setText(e.target.value); setErrs((x) => ({ ...x, text: '' })) }} placeholder="Apa yang Anda kerjakan hari ini?" /></Field>
            <div>
              <div className="mb-1.5 flex items-center justify-between"><span className="text-[13px] font-medium text-ink-2">Lampiran (opsional)</span>
                <span className="inline-flex rounded-full bg-canvas p-0.5 text-[11px] font-semibold">{(['file', 'link'] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full px-2.5 py-0.5 ${mode === m ? 'bg-white text-blue shadow-sm' : 'text-muted'}`}>{m === 'file' ? 'File' : 'Tautan'}</button>)}</span>
              </div>
              {mode === 'file' ? <FileDrop file={file} onChange={setFile} compact /> : <Field error={errs.link}><Input aria-label="Tautan lampiran" value={link} onChange={(e) => { setLink(e.target.value); setErrs((x) => ({ ...x, link: '' })) }} placeholder="https://" /></Field>}
            </div>
            <Btn type="submit" size="lg" className="w-full">Simpan aktivitas</Btn>
          </form>
        )}
      </Card>

      {/* Tengah: linimasa */}
      <div className="min-w-0 xl:order-none">
        <div className="mb-3 flex items-baseline justify-between"><h3 className="text-[17px] font-bold text-navy">Linimasa aktivitas</h3><span className="text-[12px] text-muted">{group.logs.length} entri</span></div>
        {grouped.length === 0 && <div className="rounded-2xl border border-dashed border-blue-mid bg-blue-soft/40 px-6 py-12 text-center"><p className="font-bold text-navy">Belum ada aktivitas</p><p className="mt-1 text-sm text-muted">{isEval ? 'Kelompok ini belum mencatat logbook.' : 'Catat aktivitas pertama Anda melalui formulir di samping.'}</p></div>}
        <div className="space-y-5">
          {grouped.map(([d, entries]) => (
            <section key={d}>
              <h4 className="mb-2 flex items-center gap-2 text-[12px] font-bold tracking-wide text-muted"><span className="h-2 w-2 rounded-full bg-blue" />{dayLabel(d).toUpperCase()}</h4>
              <ul className="ml-1 space-y-3 border-l-2 border-blue-soft pl-4">
                {entries.map((l) => (
                    <li key={l.id} className="anim-pop rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(33,61,124,0.05)]">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={nameOf(l.userId)} size={30} />
                        <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[13.5px] font-bold text-navy">{nameOf(l.userId)}</p><p className="text-[11px] text-muted">{timeAgo(l.createdAt)}</p></div>
                      </div>
                      <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-2">{l.text}</p>
                      {l.attachment && (
                        <button onClick={() => l.attachment!.kind === 'link' ? window.open(l.attachment!.url, '_blank', 'noopener') : downloadMock(l.attachment!.name, l.attachment!.url)} className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-lg bg-[#f6f8fc] px-3 py-1.5 text-xs font-semibold text-blue hover:bg-blue-soft"><Icon n={l.attachment.kind === 'link' ? 'link' : 'download'} s={13} /><span className="truncate">{l.attachment.name}</span></button>
                      )}
                      {l.comments.length > 0 && (
                        <ul className="mt-3 space-y-2 border-t border-line pt-3">
                          {l.comments.map((c) => (
                            <li key={c.id} className="rounded-xl bg-[#fff6e6] px-3 py-2"><p className="text-[11px] font-bold text-[#9a5b00]">Komentar evaluator · {nameOf(c.userId).split(' ')[0]} · {fmtDate(c.at)}</p><p className="mt-0.5 text-[13px] text-ink-2">{c.text}</p></li>
                          ))}
                        </ul>
                      )}
                      {isEval && (
                        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = addComment(klass.id, project.id, group.id, l.id, comment[l.id] ?? ''); if (!r.ok) toast(r.error!, 'error'); else setComment((c) => ({ ...c, [l.id]: '' })) }}>
                          <Input aria-label="Komentar evaluator" placeholder="Tulis komentar evaluator…" value={comment[l.id] ?? ''} onChange={(e) => setComment((c) => ({ ...c, [l.id]: e.target.value }))} className="!h-9 text-[13px]" />
                          <Btn type="submit" size="sm" className="!h-9">Kirim</Btn>
                        </form>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {/* Kanan: ringkasan kontribusi */}
      <Card className="!p-5 self-start lg:col-span-2 xl:col-span-1 xl:order-none">
        <h3 className="text-[17px] font-bold text-navy">Ringkasan kontribusi</h3>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[[group.logs.length, 'Entri'], [days, 'Hari aktif'], [group.memberIds.length, 'Anggota']].map(([n, l]) => (
            <div key={l as string} className="rounded-xl bg-blue-soft py-2.5"><p className="text-[20px] font-bold tabular-nums text-blue">{n}</p><p className="text-[10.5px] text-muted">{l}</p></div>
          ))}
        </div>
        <ul className="mt-4 space-y-3.5">
          {group.memberIds.map((m) => {
            const n = group.logs.filter((l) => l.userId === m).length
            const c = contrib.find((x) => x.id === m)!
            return (
              <li key={m}>
                <div className="flex items-center gap-2"><Avatar name={nameOf(m)} size={24} /><span className="min-w-0 flex-1 truncate text-[13px] font-medium text-navy">{nameOf(m)}</span><b className="text-[12px] text-blue">{n} entri</b></div>
                <div className="mt-1.5"><ProgressBar pct={(n / maxEntries) * 100} h="h-1.5" /></div>
                <p className="mt-1 text-[11px] text-muted">Indeks kontribusi tugas <b className="text-navy">{c.pct}%</b></p>
              </li>
            )
          })}
        </ul>
        {group.logs.length > 0 && <p className="mt-4 border-t border-line pt-3 text-[11.5px] text-muted">Entri terakhir: {timeAgo([...group.logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0].createdAt)}</p>}
      </Card>
    </div>
  )
}
