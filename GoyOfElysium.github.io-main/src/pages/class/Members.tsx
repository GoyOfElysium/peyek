import { useMemo, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import { Badge, Card, Confirm, Icon, Input, Pagination, Select, usePage } from '../../components/ui'

export default function Members() {
  const { klass, isEval, user, nameOf, removeMember } = useClassCtx()
  const withGroups = klass.projects.filter((p) => p.groupsPublished)
  const [pid, setPid] = useState(withGroups[0]?.id ?? klass.projects[0]?.id ?? '')
  const [q, setQ] = useState('')
  const [flt, setFlt] = useState<'semua' | 'sudah' | 'belum'>('semua')
  const [del, setDel] = useState<string | null>(null)
  const project = klass.projects.find((p) => p.id === pid)

  const rows = useMemo(() => {
    return klass.memberIds.map((id) => {
      const g = project?.groups.find((x) => x.memberIds.includes(id))
      return { id, name: nameOf(id), g }
    })
  }, [klass, project, nameOf])
  const sudah = rows.filter((r) => r.g).length
  const filtered = rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()) && (flt === 'semua' || (flt === 'sudah' ? r.g : !r.g)))
  // peserta saat ini selalu di atas
  filtered.sort((a, b) => (a.id === user!.id ? -1 : b.id === user!.id ? 1 : 0))
  const pg = usePage(filtered, 6)

  return (
    <div>
      <h2 className="text-[22px] font-bold text-navy">Anggota kelas</h2>
      <p className="mt-1 text-[13px] text-muted">{klass.memberIds.length + klass.evaluatorIds.length} anggota · {klass.evaluatorIds.length} evaluator · {klass.memberIds.length} peserta</p>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="!p-5">
            <h3 className="text-[17px] font-bold text-navy">Evaluator</h3>
            <p className="text-[12.5px] text-muted">Pengajar & penilai project</p>
            <ul className="mt-3 divide-y divide-line">
              {klass.evaluatorIds.map((id, i) => (
                <li key={id} className="py-3">
                  <p className="text-[14px] font-bold text-navy">{nameOf(id)}{id === user!.id && <span className="ml-1 text-xs font-medium text-muted">(Anda)</span>}</p>
                  <p className="text-[12px] text-muted">{i === 0 ? 'Pengajar utama' : 'Evaluator project'}</p>
                </li>
              ))}
            </ul>
          </Card>
          <section className="rounded-[20px] bg-blue-soft p-5">
            <h3 className="text-[17px] font-bold text-navy">Status kelompok</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div><p className="text-[28px] font-bold leading-none text-blue">{sudah}</p><p className="mt-1.5 text-[12px] text-navy">Sudah berkelompok</p></div>
              <div><p className="text-[28px] font-bold leading-none text-navy">{rows.length - sudah}</p><p className="mt-1.5 text-[12px] text-navy">Belum berkelompok</p></div>
            </div>
            <p className="mt-3 text-[11px] text-muted">Status mengikuti project yang dipilih.</p>
          </section>
        </div>

        <Card className="!p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-[17px] font-bold text-navy">Peserta</h3>
              <p className="text-[12.5px] text-muted">{klass.memberIds.length} peserta terdaftar di kelas</p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-44">
                <Icon n="search" s={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <Input aria-label="Cari peserta" placeholder="Cari peserta" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1) }} className="!h-9 !pl-9 text-[13px]" />
              </div>
              <Select aria-label="Filter status" value={flt} onChange={(e) => { setFlt(e.target.value as typeof flt); pg.setPage(1) }} className="!h-9 !w-auto text-[13px]">
                <option value="semua">Semua status</option><option value="sudah">Sudah berkelompok</option><option value="belum">Belum berkelompok</option>
              </Select>
            </div>
          </div>
          {klass.projects.length > 0 && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-blue-soft px-3 py-2 text-[13px] text-navy">
              <span className="shrink-0">Kelompok untuk:</span>
              <select aria-label="Pilih project" value={pid} onChange={(e) => setPid(e.target.value)} className="min-w-0 flex-1 cursor-pointer bg-transparent font-semibold outline-none">
                {klass.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
          )}
          <div className="mt-3">
            <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)_28px] gap-3 pb-2 text-[12px] text-muted sm:grid"><span>Nama peserta</span><span>Kelompok</span><span>Status kelompok</span><span /></div>
            {pg.slice.length === 0 && <p className="py-10 text-center text-sm text-muted">Tidak ada peserta yang cocok.</p>}
            {pg.slice.map((r) => {
              const you = r.id === user!.id
              return (
                <div key={r.id} className="grid items-center gap-x-3 gap-y-1 border-t border-line py-2.5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)_28px]">
                  <p className={`text-[14px] ${you ? 'font-bold' : 'font-medium'} text-navy`}>{r.name}{you && ' (Anda)'}</p>
                  <div className="leading-tight">
                    {r.g ? (<><p className="text-[13px] font-medium text-navy">{r.g.name}</p><p className="text-[10.5px] text-muted">{r.g.leaderId === r.id ? 'Ketua' : 'Anggota'}</p></>) : <span className="text-navy">—</span>}
                  </div>
                  <div><Badge tone={r.g ? 'green' : 'yellow'}>{r.g ? 'Sudah dapat kelompok' : 'Belum dapat kelompok'}</Badge></div>
                  {isEval ? <button aria-label={`Keluarkan ${r.name}`} onClick={() => setDel(r.id)} className="rounded p-1 text-muted hover:bg-canvas hover:text-danger"><Icon n="trash" s={15} /></button> : <span />}
                </div>
              )
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <p className="text-[12px] text-muted">Menampilkan {pg.from}–{pg.to} dari {filtered.length} peserta</p>
            <Pagination page={pg.page} pages={pg.pages} onPage={pg.setPage} />
          </div>
        </Card>
      </div>
      <Confirm open={!!del} danger title="Keluarkan peserta?" text={`${del ? nameOf(del) : ''} akan dikeluarkan dari kelas dan dari seluruh kelompok project.`} confirmLabel="Keluarkan" onConfirm={() => del && removeMember(klass.id, del)} onClose={() => setDel(null)} />
    </div>
  )
}
