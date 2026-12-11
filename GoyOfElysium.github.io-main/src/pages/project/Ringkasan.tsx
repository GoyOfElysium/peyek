import { useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { FileRef, Project } from '../../lib/types'
import { Card, DownloadBtn, FilePreview, Icon, ProgressBar } from '../../components/ui'
import { fmtDateTime, fmtSize } from '../../lib/utils'

export default function Ringkasan({ project }: { project: Project }) {
  const { isEval } = useClassCtx()
  const [preview, setPreview] = useState<FileRef | null>(null)
  const ms = new Date(project.deadline).getTime() - Date.now()
  const days = Math.ceil(Math.abs(ms) / 86400000)
  const submitted = project.groups.filter((g) => g.submission).length
  const graded = project.groups.filter((g) => g.grade?.published).length
  void graded
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Card className="!p-6">
          <h3 className="text-[17px] font-bold text-navy">Deskripsi project</h3>
          <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{project.description}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-blue-soft p-3.5">
              <p className="text-[11px] font-bold tracking-wide text-muted">TENGGAT</p>
              <p className="mt-1 text-[15px] font-bold text-navy">{fmtDateTime(project.deadline)}</p>
              <p className={`mt-0.5 text-[12px] font-medium ${ms < 0 ? 'text-danger' : 'text-blue'}`}>{ms < 0 ? `Lewat ${days} hari` : days === 0 ? 'Hari ini' : `${days} hari lagi`}</p>
            </div>
            <div className="rounded-xl bg-blue-soft p-3.5">
              <p className="text-[11px] font-bold tracking-wide text-muted">KELOMPOK</p>
              <p className="mt-1 text-[15px] font-bold text-navy">{project.groupsPublished ? `${project.groups.length} kelompok aktif` : 'Belum dipublikasikan'}</p>
              <p className="mt-0.5 text-[12px] text-muted">{project.groupsPublished ? `Maks. ${project.maxMembers} anggota per kelompok` : 'Menunggu pengaturan evaluator'}</p>
            </div>
          </div>
          {isEval && project.groupsPublished && (
            <p className="mt-3 text-[13px] text-muted">{submitted} dari {project.groups.length} kelompok sudah mengumpulkan · {graded} nilai dipublikasikan</p>
          )}
        </Card>
        <Card className="!p-6">
          <h3 className="text-[17px] font-bold text-navy">Lampiran</h3>
          {project.attachments.length === 0 ? <p className="mt-2 text-sm text-muted">Tidak ada lampiran untuk project ini.</p> : (
            <ul className="mt-3 divide-y divide-line">
              {project.attachments.map((f) => (
                <li key={f.name} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-soft text-blue"><Icon n="file" s={17} /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold text-navy">{f.name}</p><p className="text-[12px] text-muted">{fmtSize(f.size)}</p></div>
                  <button onClick={() => setPreview(f)} className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-blue" aria-label={`Pratinjau ${f.name}`}><Icon n="eye" s={17} /></button>
                  <DownloadBtn file={f} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="!p-6 self-start">
        <h3 className="text-[17px] font-bold text-navy">Rubrik penilaian</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">Bobot tiap kriteria (total 100%)</p>
        <ul className="mt-4 space-y-4">
          {project.rubric.map((r) => (
            <li key={r.id}>
              <div className="mb-1.5 flex items-baseline justify-between"><span className="text-[13.5px] font-medium text-navy">{r.label}</span><b className="text-[15px] text-blue">{r.weight}%</b></div>
              <ProgressBar pct={r.weight} />
            </li>
          ))}
        </ul>
      </Card>
      <FilePreview file={preview} onClose={() => setPreview(null)} />
    </div>
  )
}
