import { useEffect, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { Group, PTab, Project } from '../../lib/types'
import { Btn, Empty, Icon } from '../../components/ui'
import { fmtDateTime, projectStatus } from '../../lib/utils'
import { StatusBadge } from '../class/Projects'
import Ringkasan from './Ringkasan'
import Groups from './Groups'
import Logbook from './Logbook'
import Grading from './Grading'

const TABS: { id: PTab; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'kelompok', label: 'Kelompok' },
  { id: 'logbook', label: 'Logbook' },
  { id: 'pengumpulan', label: 'Pengumpulan' },
  { id: 'nilai', label: 'Penilaian' },
]

export interface PCtx { project: Project; group?: Group; isLeader: boolean }

export default function ProjectShell({ project }: { project: Project }) {
  const { isEval, user, state, navigate } = useClassCtx()
  const ptab = state.nav.ptab
  const mine = project.groups.find((g) => g.memberIds.includes(user!.id))
  const [sel, setSel] = useState<string>(project.groups[0]?.id ?? '')
  useEffect(() => { if (!project.groups.some((g) => g.id === sel)) setSel(project.groups[0]?.id ?? '') }, [project.groups, sel])
  const group = isEval ? project.groups.find((g) => g.id === sel) : mine
  const isLeader = !!group && group.leaderId === user!.id && !isEval
  const status = projectStatus(project, isEval ? null : mine)
  const needsGroup = ptab === 'logbook' || ptab === 'pengumpulan' || ptab === 'nilai'

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-bold leading-tight text-navy">{project.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted"><Icon n="clock" s={14} /> Tenggat {fmtDateTime(project.deadline)}</p>
        </div>
        <StatusBadge s={status} />
      </div>

      <div role="tablist" className="no-scrollbar mt-4 flex gap-2 overflow-x-auto border-b border-line pb-3">
        {TABS.map((t) => {
          const on = ptab === t.id
          return (
            <button key={t.id} role="tab" aria-selected={on} onClick={() => navigate({ ptab: t.id })} className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium transition ${on ? 'bg-blue text-white shadow' : 'bg-white text-blue hover:bg-blue-soft'}`}>{t.label}</button>
          )
        })}
      </div>

      {isEval && needsGroup && project.groups.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Pilih kelompok">
          <span className="mr-1 text-[12px] font-semibold text-muted">Kelompok:</span>
          {project.groups.map((g) => (
            <button key={g.id} onClick={() => setSel(g.id)} aria-pressed={sel === g.id} className={`h-8 rounded-full border px-3.5 text-xs font-semibold transition ${sel === g.id ? 'border-blue bg-blue-soft text-blue' : 'border-line bg-white text-muted hover:border-blue-mid'}`}>
              {g.name}{g.grade?.published && <Icon n="check" s={11} className="ml-1 inline text-green-deep" />}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5" key={ptab}>
        {ptab === 'ringkasan' && <Ringkasan project={project} />}
        {ptab === 'kelompok' && <Groups project={project} />}
        {needsGroup && !project.groupsPublished && (
          <Empty title="Kelompok belum dipublikasikan" text={isEval ? 'Atur dan publikasikan kelompok terlebih dahulu agar tugas, logbook, dan penilaian dapat dipakai.' : 'Evaluator belum memublikasikan kelompok untuk project ini.'} action={isEval && <Btn onClick={() => navigate({ ptab: 'kelompok' })}>Atur Kelompok</Btn>} />
        )}
        {needsGroup && project.groupsPublished && !group && (
          <Empty title={isEval ? 'Belum ada kelompok' : 'Anda belum tergabung di kelompok'} text={isEval ? 'Publikasikan kelompok pada tab Kelompok & Topik.' : project.method === 'mandiri' ? 'Pilih kelompok melalui tombol "Gabung Kelompok" pada tab Kelompok & Topik.' : 'Hubungi evaluator untuk ditempatkan di sebuah kelompok.'} action={<Btn onClick={() => navigate({ ptab: 'kelompok' })}>Buka Kelompok & Topik</Btn>} />
        )}
        {needsGroup && project.groupsPublished && group && (
          <>
            {ptab === 'logbook' && <Logbook project={project} group={group} />}
            {(ptab === 'pengumpulan' || ptab === 'nilai') && <Grading project={project} group={group} isLeader={isLeader} />}
          </>
        )}
      </div>
    </div>
  )
}
