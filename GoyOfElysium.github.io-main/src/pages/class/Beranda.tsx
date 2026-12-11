import { useCallback, useEffect, useRef, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { Announcement, FileRef, Kind } from '../../lib/types'
import { Btn, Card, Field, FileChip, FileDrop, FilePreview, Icon, Input, Select, Textarea } from '../../components/ui'
import { fmtDate, fmtTenggat, projectStatus, todayStr } from '../../lib/utils'

const KIND_STYLE: Record<Kind, { border: string; tag: string }> = {
  Materi: { border: 'border-blue', tag: 'text-blue' },
  Tugas: { border: 'border-orange', tag: 'text-orange' },
  Informasi: { border: 'border-green', tag: 'text-green-deep' },
}

function Metric({ n, title, sub, accent }: { n: string; title: string; sub: string; accent: 'orange' | 'blue' }) {
  return (
    <div className={`relative rounded-[14px] border-[1.5px] bg-white px-4 py-3 ${accent === 'orange' ? 'border-orange-soft' : 'border-blue-mid'}`}>
      <span className={`absolute left-0 top-3 h-8 w-[3px] rounded-sm ${accent === 'orange' ? 'bg-orange' : 'bg-blue'}`} />
      <div className="flex items-baseline gap-3">
        <span className="text-[19px] font-bold tabular-nums text-ink">{n}</span>
        <span className="text-[13px] font-bold text-ink">{title}</span>
      </div>
      <p className="mt-1 text-[11px] text-muted">{sub}</p>
    </div>
  )
}

export default function Beranda() {
  const { klass, isEval, user, postAnnouncement, toast } = useClassCtx()
  const [kind, setKind] = useState<Kind | ''>('')
  const [text, setText] = useState('')
  const [deadline, setDeadline] = useState('')
  const [file, setFile] = useState<FileRef | undefined>()
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [preview, setPreview] = useState<FileRef | null>(null)
  const feed = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ left: false, right: false })
  const measure = useCallback(() => {
    const el = feed.current
    if (!el) return
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }, [])
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure, klass.announcements.length])

  const publish = () => {
    const e: Record<string, string> = {}
    if (!kind) e.kind = 'Pilih tipe pengumuman.'
    if (!text.trim()) e.text = 'Deskripsi pengumuman wajib diisi.'
    if (kind === 'Tugas') {
      if (!deadline) e.deadline = 'Tanggal tenggat wajib diisi untuk tipe Tugas.'
      else if (deadline < todayStr()) e.deadline = 'Tenggat tidak boleh di masa lalu.'
    }
    setErrs(e)
    if (Object.keys(e).length) return
    const r = postAnnouncement(klass.id, { kind: kind as Kind, text, deadline, file })
    if (!r.ok) return toast(r.error!, 'error')
    setKind(''); setText(''); setDeadline(''); setFile(undefined)
    feed.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }

  // ---- metrik ----
  const focus = klass.projects.find((p) => p.groupsPublished && projectStatus(p) !== 'Selesai') ?? klass.projects.find((p) => p.groupsPublished)
  const allGroups = klass.projects.flatMap((p) => p.groups)
  const ungraded = allGroups.filter((g) => g.submission && !g.grade?.published).length
  const lateProjects = klass.projects.filter((p) => projectStatus(p) === 'Terlambat')
  const lateGroups = lateProjects.reduce((a, p) => a + p.groups.filter((g) => !g.submission).length, 0)
  const submitted = allGroups.filter((g) => g.submission).length
  const peserta = klass.memberIds.length

  const myGroups = klass.projects.flatMap((p) => p.groups.filter((g) => g.memberIds.includes(user!.id)))
  const tugasAnn = klass.announcements.filter((a) => a.kind === 'Tugas')
  const soon = tugasAnn.filter((a) => a.deadline && new Date(a.deadline).getTime() - Date.now() < 7 * 86400000 && new Date(a.deadline).getTime() > Date.now()).length
  const materi = klass.announcements.filter((a) => a.kind === 'Materi')
  const materiWeek = materi.filter((a) => Date.now() - new Date(a.createdAt).getTime() < 7 * 86400000).length
  const activeProjects = klass.projects.filter((p) => projectStatus(p, p.groups.find((g) => g.memberIds.includes(user!.id))) !== 'Selesai').length
  const mySubmitted = myGroups.filter((g) => g.submission).length
  const myLogs = myGroups.flatMap((g) => g.logs.filter((l) => l.userId === user!.id))
  const logWeek = myLogs.filter((l) => Date.now() - new Date(l.createdAt).getTime() < 7 * 86400000).length
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {isEval ? (
          <>
            <Metric accent="orange" n={pad(focus?.groups.length ?? 0)} title="Kelompok" sub={`${peserta} peserta bergabung`} />
            <Metric accent="orange" n={pad(ungraded)} title="Perlu Dinilai" sub="Hasil kerja menunggu evaluasi" />
            <Metric accent="blue" n={pad(lateProjects.length)} title="Proyek Terlambat" sub={`${lateGroups} kelompok belum mengumpulkan`} />
            <Metric accent="blue" n={pad(submitted)} title="Hasil Terkumpul" sub={`dari ${allGroups.length} kelompok-project`} />
          </>
        ) : (
          <>
            <Metric accent="orange" n={pad(tugasAnn.length)} title="Tugas Baru" sub={`${soon} mendekati tenggat`} />
            <Metric accent="orange" n={pad(activeProjects)} title="Proyek Aktif" sub={`${mySubmitted} dari ${myGroups.length} kelompok terkumpul`} />
            <Metric accent="blue" n={pad(materi.length)} title="Materi Baru" sub={`${materiWeek} materi baru minggu ini`} />
            <Metric accent="blue" n={pad(myLogs.length)} title="Log Harian" sub={logWeek ? `${logWeek} entri minggu ini` : 'Belum ada entri minggu ini'} />
          </>
        )}
      </div>

      {isEval && (
        <Card className="!p-6">
          <h2 className="border-b border-line pb-3 text-[18px] font-medium text-[#333]">Buat Pengumuman</h2>
          <div className="mt-4 grid gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,0.8fr)]">
            <div className="space-y-3">
              <Field label="Tipe Pengumuman" required error={errs.kind}>
                <Select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setErrs({}) }} className={kind ? '' : 'text-muted'}>
                  <option value="" disabled>Tugas/Materi/Informasi</option>
                  <option>Tugas</option><option>Materi</option><option>Informasi</option>
                </Select>
              </Field>
              <Field label="Tanggal Tenggat" required={kind === 'Tugas'} error={errs.deadline} hint={kind === 'Tugas' ? undefined : 'Aktif saat tipe Tugas dipilih'}>
                <Input type="date" min={todayStr()} disabled={kind !== 'Tugas'} value={deadline} onChange={(e) => { setDeadline(e.target.value); setErrs((x) => ({ ...x, deadline: '' })) }} />
              </Field>
            </div>
            <Field label="Deskripsi Pengumuman" required error={errs.text} className="flex flex-col">
              <Textarea rows={5} placeholder="Deskripsi" value={text} onChange={(e) => { setText(e.target.value); setErrs((x) => ({ ...x, text: '' })) }} className="min-h-[132px] resize-none border-black/80" />
            </Field>
            <div className="flex flex-col gap-3">
              <FileDrop file={file} onChange={setFile} hint="PDF, JPG, PNG, DOCX, PPTX · maks. 25 MB" />
              <Btn size="lg" onClick={publish} className="w-full">Publikasikan</Btn>
            </div>
          </div>
        </Card>
      )}

      <Card className="!p-6">
        <h2 className="border-b border-line pb-3 text-[18px] font-medium text-[#333]">Pengumuman & Materi</h2>
        {klass.announcements.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Belum ada pengumuman. {isEval ? 'Buat pengumuman pertama di atas.' : 'Evaluator belum memublikasikan apa pun.'}</p>
        ) : (
          <div className="relative mt-5">
            <div ref={feed} onScroll={measure} className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-1">
              {klass.announcements.map((a) => <AnnCard key={a.id} a={a} onPreview={setPreview} />)}
            </div>
            {edge.left && (
              <>
                <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white from-40% to-transparent" />
                <button aria-label="Geser ke kiri" onClick={() => feed.current?.scrollBy({ left: -340, behavior: 'smooth' })} className="anim-fade absolute left-0 top-1/2 -translate-y-1/2 rounded-full bg-white p-1.5 text-blue shadow-md ring-1 ring-line transition hover:bg-blue-soft"><Icon n="back" s={18} /></button>
              </>
            )}
            {edge.right && (
              <>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white from-40% to-transparent" />
                <button aria-label="Geser ke kanan" onClick={() => feed.current?.scrollBy({ left: 340, behavior: 'smooth' })} className="anim-fade absolute right-0 top-1/2 -translate-y-1/2 rounded-full bg-white p-1.5 text-blue shadow-md ring-1 ring-line transition hover:bg-blue-soft"><Icon n="right" s={18} /></button>
              </>
            )}
          </div>
        )}
      </Card>
      <FilePreview file={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

function AnnCard({ a, onPreview }: { a: Announcement; onPreview: (f: FileRef) => void }) {
  const st = KIND_STYLE[a.kind]
  return (
    <article className={`${a.fresh ? 'anim-slide' : ''} flex h-[200px] w-[300px] shrink-0 flex-col rounded-[18px] border bg-white px-4 pb-3 pt-3.5 sm:w-[330px] ${st.border}`}>
      <h3 className="border-b border-[#edf1f6] pb-2.5 text-[15px] font-bold text-ink-2">{a.kind}</h3>
      <p className="mt-3 line-clamp-3 flex-1 text-[13px] leading-[1.5] text-ink-2">{a.text}</p>
      <div className="flex items-end justify-between gap-2 border-t border-[#edf1f6] pt-2.5">
        <div className="flex min-w-0 max-w-[68%] flex-col gap-1.5">
          {a.file && <FileChip f={a.file} onOpen={() => onPreview(a.file!)} />}
          {a.deadline && <span className="rounded-lg bg-[#fff2df] px-3 py-1.5 text-center text-[11px] font-semibold text-danger">{fmtTenggat(a.deadline)}</span>}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[9px] text-[#637086]">Diunggah pada</p>
          <p className="text-[11px] font-semibold text-ink-2">{fmtDate(a.createdAt)}</p>
        </div>
      </div>
    </article>
  )
}
