import { useState } from 'react'
import { useClassCtx } from '../lib/store'
import type { Tab } from '../lib/types'
import { Avatar, Icon } from '../components/ui'
import { NotifBell } from '../components/Shell'
import { CreateClassModal, JoinClassModal } from '../components/ClassModals'
import Beranda from './class/Beranda'
import Projects from './class/Projects'
import Members from './class/Members'
import Rekap from './class/Rekap'
import Settings from './class/Settings'
import ProjectShell from './project/ProjectShell'

const TABS: { id: Tab; label: string; icon: 'cap' | 'chart' | 'users' | 'medal' | 'gear'; evalOnly?: boolean }[] = [
  { id: 'beranda', label: 'Beranda Kelas', icon: 'cap' },
  { id: 'project', label: 'Daftar Project', icon: 'chart' },
  { id: 'anggota', label: 'Anggota', icon: 'users' },
  { id: 'rekap', label: 'Rekap Nilai', icon: 'medal' },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'gear', evalOnly: true },
]

export default function ClassShell() {
  const { klass, isEval, user, state, myClasses, navigate, toast, nameOf, setClassFolder } = useClassCtx()
  const curFolder = state.classFolders[`${user!.id}:${klass.id}`] ?? klass.semester
  const { nav } = state
  const [create, setCreate] = useState(false)
  const [join, setJoin] = useState(false)
  const [menu, setMenu] = useState(false)
  const project = nav.projectId ? klass.projects.find((p) => p.id === nav.projectId) : undefined
  const inProject = nav.tab === 'project' && !!project
  const tab = TABS.find((t) => t.id === nav.tab)!

  const back = () => {
    if (inProject) navigate({ projectId: undefined })
    else navigate({ page: 'home' })
  }
  const copy = () => {
    navigator.clipboard?.writeText(klass.code).catch(() => {})
    toast(`Kode kelas ${klass.code} disalin ke papan klip.`)
  }

  const Sidebar = (
    <div className="mx-[14px] mt-4 rounded-[20px] bg-blue p-[14px] pb-4 text-white">
      <button onClick={() => navigate({ page: 'home' })} className="flex h-[33px] w-full items-center justify-center gap-2 rounded-[11px] bg-white/20 text-[13px] font-medium shadow-[0_2px_2px_rgba(0,0,0,0.25)] transition hover:bg-white/30">
        <Icon n="home" s={15} /> Beranda
      </button>
      <button onClick={() => setCreate(true)} className="mt-2 flex h-[33px] w-full items-center justify-center gap-2 rounded-[11px] bg-white/20 text-[13px] font-medium shadow-[0_2px_2px_rgba(0,0,0,0.25)] transition hover:bg-white/30">
        <Icon n="users" s={15} /> Kelas Baru +
      </button>
      <button onClick={() => setJoin(true)} className="mt-2 h-7 w-full rounded-[9px] text-[11px] font-semibold text-blue-mid underline-offset-2 hover:underline">Gabung dengan kode</button>
      <div className="my-2 h-px bg-white/40" />
      <div className="space-y-2">
        {myClasses.map((k) => {
          const on = k.id === klass.id
          return (
            <button key={k.id} onClick={() => { navigate({ classId: k.id, tab: 'beranda', projectId: undefined }); setMenu(false) }} className={`flex h-[32px] w-full items-center justify-center rounded-[11px] px-2 text-center text-[11px] leading-tight transition ${on ? 'bg-blue-mid font-medium text-blue' : 'border border-blue-mid font-extrabold text-white hover:bg-white/15'}`}>
              <span className="line-clamp-1">{k.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="lg:flex">
      <aside className={`${menu ? 'block' : 'hidden'} z-30 border-r border-[#687799] bg-white pb-5 lg:sticky lg:top-11 lg:block lg:h-[calc(100vh-44px)] lg:w-[181px] lg:shrink-0 lg:overflow-y-auto`}>
        <div className="flex justify-center pt-5"><img src="/assets/logo-mini.svg" alt="PTM" className="h-10 w-10" /></div>
        {Sidebar}
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-16 pt-5 sm:px-8 lg:px-[30px]">
        <div className="mx-auto max-w-[1100px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 text-[13px]">
              <button onClick={() => setMenu((m) => !m)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-blue lg:hidden" aria-label="Menu kelas"><Icon n="folder" s={16} /></button>
              <button onClick={back} aria-label="Kembali" className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[5px] bg-blue text-white transition hover:brightness-110">
                <Icon n="back" s={11} />
              </button>
              <nav className="flex min-w-0 flex-wrap items-center gap-1.5 text-black" aria-label="Jejak navigasi">
                <button onClick={() => navigate({ tab: 'beranda', projectId: undefined })} className="hover:text-blue">{klass.name}</button>
                <Icon n="right" s={11} />
                {inProject ? (
                  <>
                    <button onClick={() => navigate({ projectId: undefined })} className="hover:text-blue">Daftar Project</button>
                    <Icon n="right" s={11} />
                    <b className="truncate">{project!.title}</b>
                  </>
                ) : (
                  <b>{tab.label}</b>
                )}
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <NotifBell compact />
              <div className="text-right leading-tight">
                <p className="text-[14px] font-semibold text-navy">{user!.name}</p>
                <p className="text-[11px] font-medium text-navy">{isEval ? 'Evaluator' : 'Peserta'}</p>
              </div>
              <Avatar name={user!.name} size={34} />
            </div>
          </div>

          <div className={`mt-4 rounded-[20px] bg-blue/40 px-6 pt-4 ${klass.archived ? 'opacity-90' : ''}`} style={{ minHeight: 126 }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-[34px] font-bold leading-tight text-navy">{klass.name}</h1>
                <p className="mt-1 text-[13px] font-medium text-navy">{nameOf(klass.teacherId)}</p>
              </div>
              {klass.archived && <span className="mt-2 rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-navy">Diarsipkan</span>}
            </div>
            {!isEval && (
              <div className="flex items-center justify-end gap-2 pb-3 pt-3 text-[12px] font-medium text-navy">
                <Icon n="folder" s={14} />
                <label htmlFor="folder-kelas">Folder kelas:</label>
                <select id="folder-kelas" value={curFolder} onChange={(e) => setClassFolder(klass.id, e.target.value)} className="cursor-pointer rounded-lg border border-white/60 bg-white/70 px-2 py-1 text-[12px] font-semibold outline-none focus:bg-white">
                  {state.folders.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
            )}
            {isEval && (
              <div className="flex items-center justify-end gap-2 pb-3 pt-3 text-[13px] font-bold text-navy">
                {klass.locked && <span className="flex items-center gap-1 rounded-full bg-white/60 px-2 py-0.5 text-[11px]"><Icon n="lock" s={11} /> Terkunci</span>}
                <span className="tracking-wide">{klass.code}</span>
                <button onClick={copy} aria-label="Salin kode kelas" className="rounded p-1 transition hover:bg-white/50"><Icon n="copy" s={14} /></button>
              </div>
            )}
          </div>

          {!inProject && (
            <div role="tablist" className="mt-5 flex flex-wrap gap-2.5">
              {TABS.filter((t) => !t.evalOnly || isEval).map((t) => {
                const on = nav.tab === t.id
                return (
                  <button key={t.id} role="tab" aria-selected={on} onClick={() => navigate({ tab: t.id, projectId: undefined })} className={`flex h-[42px] items-center gap-2 rounded-full border px-5 text-[13px] transition ${on ? 'border-blue bg-blue text-white shadow' : 'border-blue bg-blue-soft text-blue hover:bg-blue-mid/40'}`}>
                    <Icon n={t.icon} s={15} /> {t.label}
                  </button>
                )
              })}
            </div>
          )}

          <div className="mt-5" key={`${nav.tab}-${nav.projectId ?? ''}`}>
            {inProject ? <ProjectShell project={project!} /> : nav.tab === 'beranda' ? <Beranda /> : nav.tab === 'project' ? <Projects /> : nav.tab === 'anggota' ? <Members /> : nav.tab === 'rekap' ? <Rekap /> : isEval ? <Settings /> : <Beranda />}
          </div>
        </div>
      </main>
      <CreateClassModal open={create} onClose={() => setCreate(false)} />
      <JoinClassModal open={join} onClose={() => setJoin(false)} />
    </div>
  )
}
