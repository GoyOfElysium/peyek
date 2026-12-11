import { useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { FileRef, Rubric } from '../../lib/types'
import { Badge, Btn, Empty, Field, FileDrop, Icon, Input, Modal, Textarea } from '../../components/ui'
import { fmtDate, fmtTime, fmtSize, projectStatus, uid } from '../../lib/utils'

export function StatusBadge({ s }: { s: 'Selesai' | 'Berjalan' | 'Terlambat' }) {
  return <Badge tone={s === 'Selesai' ? 'green' : s === 'Berjalan' ? 'yellow' : 'red'}>{s}</Badge>
}

export default function Projects() {
  const { klass, isEval, user, navigate } = useClassCtx()
  const [open, setOpen] = useState(false)
  const rows = klass.projects.map((p) => {
    const g = p.groups.find((x) => x.memberIds.includes(user!.id))
    return { p, status: projectStatus(p, isEval ? null : g) }
  })
  const done = rows.filter((r) => r.status === 'Selesai').length

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold text-navy">Daftar Project</h2>
          <p className="mt-1 text-[13px] text-muted">{rows.length} project · {rows.length - done} belum selesai · {done} selesai</p>
        </div>
        {isEval && <Btn onClick={() => setOpen(true)} disabled={klass.archived}><Icon n="plus" s={16} /> Buat Project Baru</Btn>}
      </div>

      {rows.length === 0 ? (
        <div className="mt-5"><Empty title="Belum ada project" text={isEval ? 'Buat project pertama untuk kelas ini.' : 'Evaluator belum membuat project.'} action={isEval && <Btn onClick={() => setOpen(true)}>+ Buat Project Baru</Btn>} /></div>
      ) : (
        <div className="mt-5">
          <div className="hidden grid-cols-[minmax(0,1fr)_150px_140px_120px] gap-4 px-4 pb-2 text-[12px] text-muted md:grid">
            <span>Project & deskripsi</span><span>Status</span><span>Tenggat</span><span />
          </div>
          <ul className="space-y-2.5">
            {rows.map(({ p, status }) => (
              <li key={p.id}>
                <button onClick={() => navigate({ projectId: p.id, ptab: 'ringkasan' })} className="group grid w-full gap-3 rounded-[14px] border border-transparent bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(33,61,124,0.05)] transition hover:border-blue-mid hover:shadow-md md:grid-cols-[minmax(0,1fr)_150px_140px_120px] md:items-center md:gap-4">
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold text-navy">{p.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-muted">{p.description}</p>
                  </div>
                  <div><StatusBadge s={status} /></div>
                  <div>
                    <p className="text-[14px] font-medium text-navy">{fmtDate(p.deadline)}</p>
                    <p className="text-[12px] text-muted">{fmtTime(p.deadline)}</p>
                  </div>
                  <span className="flex h-9 items-center justify-center rounded-full border border-line px-4 text-[12px] font-medium text-blue transition group-hover:border-blue group-hover:bg-blue group-hover:text-white">Lihat project</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <NewProject open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function NewProject({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { klass, createProject, toast } = useClassCtx()
  const blank = (): Rubric[] => [
    { id: uid('r'), label: 'Isi & Analisis', weight: 30 },
    { id: uid('r'), label: 'Kreativitas Ide', weight: 25 },
    { id: uid('r'), label: 'Kerja Sama Tim', weight: 20 },
    { id: uid('r'), label: 'Kualitas Laporan & Presentasi', weight: 25 },
  ]
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [deadline, setDeadline] = useState('')
  const [rubric, setRubric] = useState<Rubric[]>(blank)
  const [files, setFiles] = useState<FileRef[]>([])
  const [draft, setDraft] = useState<FileRef | undefined>()
  const [err, setErr] = useState<Record<string, string>>({})
  const sum = rubric.reduce((a, r) => a + (Number(r.weight) || 0), 0)

  const reset = () => { setTitle(''); setDesc(''); setDeadline(''); setRubric(blank()); setFiles([]); setErr({}) }
  const submit = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Judul project wajib diisi.'
    if (!desc.trim()) e.desc = 'Deskripsi project wajib diisi.'
    if (!deadline) e.deadline = 'Tenggat wajib diisi.'
    else if (new Date(deadline).getTime() < Date.now()) e.deadline = 'Tenggat tidak boleh di masa lalu.'
    if (rubric.some((r) => !r.label.trim())) e.rubric = 'Nama kriteria rubrik wajib diisi.'
    else if (sum !== 100) e.rubric = `Total bobot harus 100% (saat ini ${sum}%).`
    setErr(e)
    if (Object.keys(e).length) return
    const r = createProject(klass.id, { title, description: desc, deadline, rubric, attachments: files })
    if (!r.ok) return toast(r.error!, 'error')
    reset(); onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Buat Project Baru" subtitle={`Kelas ${klass.name}`} width={640}>
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-4">
        <Field label="Judul project" required error={err.title}><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Kampanye Digital UMKM" /></Field>
        <Field label="Deskripsi" required error={err.desc}><Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Jelaskan tujuan, ruang lingkup, dan hasil yang diharapkan." /></Field>
        <Field label="Tenggat pengumpulan" required error={err.deadline}><Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink-2">Rubrik penilaian (bobot %)<span className="text-danger">*</span></span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${sum === 100 ? 'bg-[#e8f7ec] text-[#1b7a35]' : 'bg-[#fdebe9] text-danger'}`}>Total {sum}%</span>
          </div>
          <div className="space-y-2">
            {rubric.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2">
                <Input aria-label={`Kriteria ${i + 1}`} value={r.label} onChange={(e) => setRubric((x) => x.map((y) => (y.id === r.id ? { ...y, label: e.target.value } : y)))} className="h-10 flex-1" />
                <Input aria-label={`Bobot ${i + 1}`} type="number" min={0} max={100} value={r.weight} onChange={(e) => setRubric((x) => x.map((y) => (y.id === r.id ? { ...y, weight: Number(e.target.value) } : y)))} className="h-10 !w-20 text-center" />
                <button type="button" aria-label="Hapus kriteria" disabled={rubric.length <= 1} onClick={() => setRubric((x) => x.filter((y) => y.id !== r.id))} className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-danger disabled:opacity-30"><Icon n="trash" s={16} /></button>
              </div>
            ))}
          </div>
          {err.rubric && <p className="mt-1 text-xs font-medium text-danger">{err.rubric}</p>}
          <button type="button" onClick={() => setRubric((x) => [...x, { id: uid('r'), label: '', weight: 0 }])} className="mt-2 text-xs font-semibold text-blue hover:underline">+ Tambah kriteria</button>
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-ink-2">Lampiran (opsional)</span>
          {files.map((f, i) => (
            <div key={i} className="mb-1.5 flex items-center gap-2 rounded-lg bg-[#f6f8fc] px-3 py-1.5 text-xs font-semibold text-blue">
              <Icon n="file" s={14} /><span className="flex-1 truncate">{f.name}</span><span className="font-normal text-muted">{fmtSize(f.size)}</span>
              <button type="button" aria-label="Hapus lampiran" onClick={() => setFiles((x) => x.filter((_, k) => k !== i))} className="text-muted hover:text-danger"><Icon n="x" s={14} /></button>
            </div>
          ))}
          <FileDrop file={draft} onChange={(f) => { if (f) { setFiles((x) => [...x, f]); setDraft(undefined) } }} label="Tambah lampiran" />
        </div>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Btn type="button" variant="ghost" onClick={onClose}>Batal</Btn>
          <Btn type="submit">Simpan Project</Btn>
        </div>
      </form>
    </Modal>
  )
}
