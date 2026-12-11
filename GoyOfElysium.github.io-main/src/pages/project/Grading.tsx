import { useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { FileRef, Group, Project } from '../../lib/types'
import { Avatar, Badge, Btn, Card, Field, FileDrop, Icon, Input, ProgressBar, Textarea } from '../../components/ui'
import { calcTotal, contribution, downloadMock, fmtDateLong, fmtDateTime, fmtNum, timeAgo } from '../../lib/utils'

export default function Grading({ project, group, isLeader }: { project: Project; group: Group; isLeader: boolean }) {
  const { isEval } = useClassCtx()
  return isEval ? <EvalGrading key={group.id} project={project} group={group} /> : <MemberGrading project={project} group={group} isLeader={isLeader} />
}

function SubmissionStatus({ g }: { g: Group }) {
  if (!g.submission) return <Badge tone="gray" dot={false}>Belum mengumpulkan</Badge>
  return <Badge tone={g.submission.onTime ? 'green' : 'red'}>{g.submission.onTime ? 'Diserahkan Tepat Waktu' : 'Diserahkan Terlambat'}</Badge>
}

function SubmissionView({ g }: { g: Group }) {
  const s = g.submission
  if (!s) return <p className="rounded-xl bg-canvas px-4 py-5 text-center text-[13px] text-muted">Kelompok ini belum mengumpulkan hasil project.</p>
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-soft text-blue"><Icon n={s.kind === 'link' ? 'link' : 'file'} /></span>
      <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold text-navy">{s.name}</p><p className="text-[11.5px] text-muted">Dikirim {fmtDateTime(s.at)}</p></div>
      <Btn size="sm" variant="ghost" onClick={() => (s.kind === 'link' ? window.open(s.url, '_blank', 'noopener') : downloadMock(s.name, s.url))}>{s.kind === 'link' ? 'Buka' : 'Unduh'}</Btn>
    </div>
  )
}

/* ------------------------------------------------------------- Peserta */
function MemberGrading({ project, group, isLeader }: { project: Project; group: Group; isLeader: boolean }) {
  const { klass, submitDeliverable, toast } = useClassCtx()
  const [mode, setMode] = useState<'file' | 'link'>('file')
  const [file, setFile] = useState<FileRef | undefined>()
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const gr = group.grade
  const late = Date.now() > new Date(project.deadline).getTime()
  const locked = !!gr?.published

  const send = () => {
    setErr('')
    if (mode === 'file') {
      if (!file) return setErr('Pilih file hasil project terlebih dahulu (maks. 25 MB).')
      const r = submitDeliverable(klass.id, project.id, group.id, { kind: 'file', name: file.name, url: file.url, size: file.size })
      if (!r.ok) return setErr(r.error!)
      setFile(undefined)
    } else {
      if (!/^https?:\/\/\S+\.\S+/i.test(link.trim())) return setErr('Masukkan tautan valid yang diawali http:// atau https://')
      const r = submitDeliverable(klass.id, project.id, group.id, { kind: 'link', name: link.trim().replace(/^https?:\/\//, ''), url: link.trim() })
      if (!r.ok) return setErr(r.error!)
      setLink('')
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="!p-6">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[18px] font-bold text-navy">Pengumpulan hasil project</h3><SubmissionStatus g={group} /></div>
        <p className="mt-1 text-[12.5px] text-muted">Tenggat {fmtDateTime(project.deadline)}{late && !group.submission && ' · sudah lewat, pengumpulan akan ditandai Terlambat'}</p>
        <div className="mt-4"><SubmissionView g={group} /></div>
        {isLeader ? (
          locked ? <p className="mt-4 rounded-lg bg-canvas px-3 py-2 text-[12.5px] text-muted">Nilai sudah dipublikasikan, pengumpulan terkunci.</p> : (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-3 inline-flex rounded-full bg-canvas p-1">{(['file', 'link'] as const).map((m) => <button key={m} onClick={() => { setMode(m); setErr('') }} className={`rounded-full px-4 py-1 text-[13px] font-semibold ${mode === m ? 'bg-blue text-white shadow' : 'text-muted'}`}>{m === 'file' ? 'Unggah file' : 'Tautan eksternal'}</button>)}</div>
              {mode === 'file' ? <FileDrop file={file} onChange={(f) => { setFile(f); setErr('') }} hint="PDF, DOCX, PPTX, ZIP · maks. 25 MB" accept=".pdf,.docx,.pptx,.zip,.jpg,.jpeg,.png" label="Pilih file hasil project" /> : <Field label="Tautan hasil project"><Input value={link} onChange={(e) => { setLink(e.target.value); setErr('') }} placeholder="https://drive.google.com/…" /></Field>}
              {err && <p role="alert" className="mt-2 text-xs font-medium text-danger">{err}</p>}
              <Btn className="mt-4 w-full" size="lg" onClick={send}>{group.submission ? 'Kirim Ulang Hasil Project' : 'Kumpulkan Hasil Project'}</Btn>
              <p className="mt-2 text-center text-[11.5px] text-muted">Status Tepat Waktu / Terlambat ditentukan otomatis dari waktu pengiriman.</p>
            </div>
          )
        ) : <p className="mt-4 rounded-lg bg-blue-soft px-3 py-2 text-[12.5px] text-navy">Hanya Ketua Kelompok yang dapat mengumpulkan hasil project.</p>}
      </Card>

      <div className="space-y-4">

        <Card className={`!p-6 ${locked ? 'border-2 border-green/60' : ''}`}>
          <h3 className="text-[18px] font-bold text-navy">Nilai akhir</h3>
          {locked ? (
            <div className="mt-3">
              <div className="flex items-end gap-3"><span className="text-[54px] font-bold leading-none tabular-nums text-blue">{fmtNum(gr!.total)}</span><span className="pb-1.5 text-[13px] text-muted">/ 100 · terbit {fmtDateLong(gr!.publishedAt!)}</span></div>
              <ul className="mt-4 space-y-2.5">
                {project.rubric.map((r) => <li key={r.id}><div className="mb-1 flex justify-between text-[12.5px]"><span className="text-navy">{r.label} <span className="text-muted">({r.weight}%)</span></span><b className="text-blue">{gr!.scores[r.id]}</b></div><ProgressBar pct={gr!.scores[r.id]} h="h-1.5" /></li>)}
              </ul>
              <div className="mt-4 rounded-xl bg-blue-soft p-3"><p className="text-[11.5px] font-bold text-navy">Umpan balik evaluator</p><p className="mt-1 text-[13px] text-ink-2">{gr!.feedback}</p></div>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-canvas px-4 py-5"><Icon n="lock" className="text-muted" /><p className="text-[13px] text-muted">{gr ? 'Nilai sudah disimpan sebagai draf dan menunggu publikasi evaluator.' : 'Nilai belum dipublikasikan oleh evaluator.'}</p></div>
          )}
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- Evaluator */
function EvalGrading({ project, group }: { project: Project; group: Group }) {
  const { klass, nameOf, saveGrade, toast } = useClassCtx()
  const init: Record<string, string> = {}
  project.rubric.forEach((r) => (init[r.id] = group.grade ? String(group.grade.scores[r.id] ?? '') : ''))
  const [scores, setScores] = useState(init)
  const [feedback, setFeedback] = useState(group.grade?.feedback ?? '')
  const [err, setErr] = useState('')
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s))
  const parsed: Record<string, number> = {}
  project.rubric.forEach((r) => (parsed[r.id] = num(scores[r.id])))
  const valid = project.rubric.every((r) => !Number.isNaN(parsed[r.id]) && parsed[r.id] >= 0 && parsed[r.id] <= 100)
  const total = calcTotal(Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, Number.isNaN(v) ? 0 : Math.min(100, Math.max(0, v))])), project.rubric)
  const contrib = contribution(group)
  const logs = [...group.logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const save = (publish: boolean) => {
    if (!valid) return setErr('Isi semua nilai rubrik dengan angka 0–100.')
    if (publish && !group.submission) { toast('Kelompok belum mengumpulkan hasil. Nilai tetap dapat dipublikasikan.', 'info') }
    const r = saveGrade(klass.id, project.id, group.id, parsed, feedback, publish)
    if (!r.ok) return setErr(r.error!)
    setErr('')
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Kiri */}
      <div className="space-y-4">
        <Card className="!p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[16px] font-bold text-navy">Hasil yang dikumpulkan · {group.name}</h3><SubmissionStatus g={group} /></div>
          <div className="mt-3"><SubmissionView g={group} /></div>
        </Card>
        <Card className="!p-5">
          <h3 className="text-[16px] font-bold text-navy">Ringkasan logbook</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">{group.logs.length} entri aktivitas · {new Set(group.logs.map((l) => l.date)).size} hari aktif{logs[0] && ` · terakhir ${timeAgo(logs[0].createdAt)}`}</p>
          <ul className="mt-3 space-y-2">
            {logs.slice(0, 3).map((l) => <li key={l.id} className="rounded-lg bg-canvas px-3 py-2 text-[12.5px] text-ink-2"><b className="text-navy">{nameOf(l.userId).split(' ')[0]}:</b> {l.text}</li>)}
            {logs.length === 0 && <li className="text-[12.5px] text-muted">Belum ada aktivitas tercatat.</li>}
          </ul>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="!p-5">
            <h3 className="text-[16px] font-bold text-navy">Indeks kontribusi</h3>
            <ul className="mt-3 space-y-2.5">{contrib.map((c) => <li key={c.id}><div className="flex justify-between text-[12.5px]"><span className="truncate text-navy">{nameOf(c.id).split(' ')[0]}</span><b className="text-blue">{c.pct}%</b></div><ProgressBar pct={c.pct} h="h-1.5" color="bg-orange" /></li>)}</ul>
          </Card>
        </div>
      </div>

      {/* Kanan */}
      <Card className="!p-6 self-start border-2 border-blue-mid/60">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[18px] font-bold text-navy">Penilaian rubrik</h3>{group.grade && <Badge tone={group.grade.published ? 'green' : 'yellow'}>{group.grade.published ? 'Dipublikasikan' : 'Draf tersimpan'}</Badge>}</div>
        <ul className="mt-4 space-y-3">
          {project.rubric.map((r) => {
            const v = num(scores[r.id])
            const bad = scores[r.id] !== '' && (Number.isNaN(v) || v < 0 || v > 100)
            return (
              <li key={r.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1"><p className="text-[13.5px] font-medium text-navy">{r.label}</p><p className="text-[11.5px] text-muted">Bobot {r.weight}% · kontribusi {fmtNum(Number.isNaN(v) ? 0 : (Math.min(100, Math.max(0, v)) * r.weight) / 100)} poin</p></div>
                <Input aria-label={`Nilai ${r.label}`} type="number" inputMode="decimal" min={0} max={100} placeholder="0–100" value={scores[r.id]} onChange={(e) => { setScores((s) => ({ ...s, [r.id]: e.target.value })); setErr('') }} className={`!h-10 !w-24 text-center font-bold ${bad ? '!border-danger' : ''}`} />
              </li>
            )
          })}
        </ul>
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-blue px-5 py-4 text-white">
          <div><p className="text-[11px] font-bold tracking-wider text-white/70">NILAI AKHIR (0–100)</p><p className="text-[12px] text-white/70">Σ nilai × bobot rubrik</p></div>
          <p className="text-[44px] font-bold leading-none tabular-nums">{fmtNum(total)}</p>
        </div>
        <Field label="Umpan balik untuk kelompok" required className="mt-4"><Textarea rows={4} value={feedback} onChange={(e) => { setFeedback(e.target.value); setErr('') }} placeholder="Tulis ringkasan kekuatan dan saran perbaikan." /></Field>
        {err && <p role="alert" className="mt-3 rounded-lg bg-[#fdebe9] px-3 py-2 text-[12.5px] font-medium text-danger">{err}</p>}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Btn variant="ghost" className="sm:w-36" onClick={() => save(false)}>Simpan Draf</Btn>
          <Btn size="lg" className="flex-1" onClick={() => save(true)}><Icon n="check" s={16} /> Simpan & Publikasikan Nilai</Btn>
        </div>
        {group.grade?.published && <p className="mt-3 text-center text-[11.5px] text-muted">Nilai terakhir diterbitkan {fmtDateLong(group.grade.publishedAt!)} dan terlihat oleh anggota kelompok.</p>}
      </Card>
    </div>
  )
}
