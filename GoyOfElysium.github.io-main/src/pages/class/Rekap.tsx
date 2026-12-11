import { useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { Group, Project } from '../../lib/types'
import { Badge, Btn, Card, Modal, Pagination, ProgressBar, usePage } from '../../components/ui'
import { fmtDateLong, fmtNum, fmtSize } from '../../lib/utils'

type PS = 'pub' | 'draft' | 'none'
const projState = (p: Project): PS => {
  const gs = p.groups
  if (gs.length && gs.every((g) => g.grade?.published)) return 'pub'
  if (gs.some((g) => g.grade)) return 'draft'
  return 'none'
}

export default function Rekap() {
  const { isEval } = useClassCtx()
  return isEval ? <EvaluatorRekap /> : <MemberRekap />
}

function EvaluatorRekap() {
  const { klass, nameOf } = useClassCtx()
  const projects = [...klass.projects].reverse()
  const states = projects.map(projState)
  const pg = usePage(klass.memberIds, 6)
  const cell = (p: Project, uid: string) => {
    const g = p.groups.find((x) => x.memberIds.includes(uid))
    if (!g) return <span className="text-muted">—</span>
    if (g.grade?.published) return <span className="text-[16px] font-bold text-blue">{fmtNum(g.grade.total)}</span>
    if (g.grade) return <span className="text-[16px] font-bold text-[#8a4b08]" title="Draf, belum terbit">{fmtNum(g.grade.total)}</span>
    if (!g.submission) return <span className="text-[12px] font-semibold text-muted">Belum kumpul</span>
    return <span className="text-muted">—</span>
  }
  return (
    <div>
      <h2 className="text-[22px] font-bold text-navy">Rekap Nilai</h2>
      <p className="mt-1 text-[13px] text-muted">Khusus evaluator · Pantau nilai seluruh peserta di semua project.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [projects.length, 'Total project'],
          [states.filter((s) => s === 'pub').length, 'Dipublikasikan'],
          [states.filter((s) => s === 'draft').length, 'Draf nilai'],
          [states.filter((s) => s === 'none').length, 'Belum dinilai'],
        ].map(([n, l]) => (
          <div key={l as string} className="flex items-center gap-4 rounded-[14px] border border-line bg-white px-4 py-3"><span className="text-[22px] font-bold text-blue">{n}</span><span className="text-[13px] font-medium text-navy">{l}</span></div>
        ))}
      </div>
      <Card className="mt-4 !p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[17px] font-bold text-navy">Matriks nilai peserta</h3>
          <p className="text-[12px] text-muted">{klass.memberIds.length} peserta · Skala 0–100</p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="align-top">
                <th className="w-[26%] pb-3 pr-3 text-[13px] font-bold text-navy">Nama peserta</th>
                {projects.map((p, i) => (
                  <th key={p.id} className="px-2 pb-3 text-center text-[12.5px] font-bold leading-tight text-navy">
                    <span className="block">{p.title}</span>
                    <span className="mt-1.5 inline-block"><Badge dot={false} tone={states[i] === 'pub' ? 'green' : 'yellow'}>{states[i] === 'pub' ? 'Dipublikasikan' : states[i] === 'draft' ? 'Draf · Belum terbit' : 'Belum dinilai'}</Badge></span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pg.slice.map((id) => (
                <tr key={id} className="border-t border-line">
                  <td className="py-2.5 pr-3 text-[13.5px] font-medium text-navy">{nameOf(id)}</td>
                  {projects.map((p) => <td key={p.id} className="px-2 py-2.5 text-center">{cell(p, id)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {klass.memberIds.length === 0 && <p className="py-8 text-center text-sm text-muted">Belum ada peserta di kelas ini.</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-[12px] text-muted">Menampilkan {pg.from}–{pg.to} dari {klass.memberIds.length} peserta</p>
          <Pagination page={pg.page} pages={pg.pages} onPage={pg.setPage} />
        </div>
      </Card>
    </div>
  )
}

function MemberRekap() {
  const { klass, user } = useClassCtx()
  const [detail, setDetail] = useState<{ p: Project; g: Group } | null>(null)
  const rows = klass.projects.map((p) => ({ p, g: p.groups.find((x) => x.memberIds.includes(user!.id)) }))
  const pub = rows.filter((r) => r.g?.grade?.published).length
  return (
    <div>
      <h2 className="text-[22px] font-bold text-navy">Rekap Nilai</h2>
      <p className="mt-1 text-[13px] text-muted">{user!.name} · {klass.name}</p>
      <p className="mt-4 rounded-[10px] bg-blue-soft px-4 py-3 text-[13px] text-navy">{pub} dari {rows.length} nilai sudah dipublikasikan. Hanya nilai yang diterbitkan pengajar yang dapat Anda lihat.</p>
      <Card className="mt-4 !p-5">
        <div className="hidden grid-cols-[minmax(0,1fr)_190px_70px_130px] gap-4 border-b border-line pb-2 text-[12px] text-muted md:grid"><span>Project</span><span>Status nilai</span><span>Nilai</span><span /></div>
        {rows.length === 0 && <p className="py-8 text-center text-sm text-muted">Belum ada project di kelas ini.</p>}
        {rows.map(({ p, g }) => {
          const pubd = g?.grade?.published
          return (
            <div key={p.id} className="grid items-center gap-x-4 gap-y-2 border-b border-line py-3.5 last:border-0 md:grid-cols-[minmax(0,1fr)_190px_70px_130px]">
              <div>
                <p className="text-[15.5px] font-bold text-navy">{p.title}</p>
                <p className="mt-0.5 text-[12px] text-muted">{pubd ? `Nilai terbit · ${fmtDateLong(g!.grade!.publishedAt!)}` : g?.grade ? 'Menunggu publikasi nilai dari pengajar.' : !g ? 'Anda belum tergabung di kelompok untuk project ini.' : 'Penilaian project belum tersedia.'}</p>
              </div>
              <div><Badge dot={false} tone={pubd ? 'green' : 'yellow'}>{pubd ? 'Dipublikasikan' : g?.grade ? 'Belum dipublikasikan' : 'Belum dinilai'}</Badge></div>
              <p className="text-[18px] font-bold text-blue">{pubd ? fmtNum(g!.grade!.total) : <span className="text-muted">—</span>}</p>
              <div>{pubd && <Btn size="sm" variant="ghost" onClick={() => setDetail({ p, g: g! })}>Lihat detail</Btn>}</div>
            </div>
          )
        })}
      </Card>
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.p.title ?? ''} subtitle={detail ? `${detail.g.name} · Nilai akhir ${fmtNum(detail.g.grade!.total)}` : ''} width={500}>
        {detail && (
          <div className="space-y-3">
            {detail.p.rubric.map((r) => (
              <div key={r.id}>
                <div className="mb-1 flex justify-between text-[13px]"><span className="font-medium text-navy">{r.label} <span className="text-muted">({r.weight}%)</span></span><b className="text-blue">{detail.g.grade!.scores[r.id]}</b></div>
                <ProgressBar pct={detail.g.grade!.scores[r.id]} />
              </div>
            ))}
            <div className="rounded-xl bg-blue-soft p-3"><p className="text-xs font-bold text-navy">Umpan balik evaluator</p><p className="mt-1 text-[13px] text-ink-2">{detail.g.grade!.feedback || '—'}</p></div>
            {detail.g.submission && <p className="text-xs text-muted">Pengumpulan: {detail.g.submission.name}{detail.g.submission.size ? ` (${fmtSize(detail.g.submission.size)})` : ''}</p>}
          </div>
        )}
      </Modal>
    </div>
  )
}
