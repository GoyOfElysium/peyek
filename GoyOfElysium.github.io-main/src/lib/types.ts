export type Kind = 'Tugas' | 'Materi' | 'Informasi'
export type Role = 'evaluator' | 'anggota'
export type Method = 'manual' | 'acak' | 'mandiri'

export interface User {
  id: string
  name: string
  email: string
  password: string
}
export interface FileRef {
  name: string
  size: number
  url?: string
  type?: string
}
export interface Announcement {
  id: string
  kind: Kind
  text: string
  deadline?: string
  file?: FileRef
  createdAt: string
  fresh?: boolean
}
export interface LogEntry {
  id: string
  date: string
  userId: string
  text: string
  attachment?: { kind: 'file' | 'link'; name: string; url?: string }
  createdAt: string
  comments: { id: string; userId: string; text: string; at: string }[]
}
export interface Submission {
  kind: 'file' | 'link'
  name: string
  url?: string
  size?: number
  at: string
  onTime: boolean
  submittedBy?: string
}
export interface Grade {
  scores: Record<string, number>
  total: number
  feedback: string
  published: boolean
  publishedAt?: string
  evaluatorId?: string
}
export interface Group {
  id: string
  name: string
  memberIds: string[]
  leaderId?: string
  logs: LogEntry[]
  submission?: Submission
  grade?: Grade
}
export interface Rubric {
  id: string
  label: string
  weight: number
}
export interface Project {
  id: string
  title: string
  description: string
  deadline: string
  createdAt: string
  rubric: Rubric[]
  attachments: FileRef[]
  groupsPublished: boolean
  method?: Method
  maxMembers: number
  groups: Group[]
}
export interface Klass {
  id: string
  name: string
  teacherId: string
  semester: string
  folder?: string
  code: string
  locked: boolean
  archived: boolean
  evaluatorIds: string[]
  memberIds: string[]
  announcements: Announcement[]
  projects: Project[]
  notifs?: Notif[]
}
export interface Notif {
  id: string
  userId: string
  text: string
  at: string
  read: boolean
}
export type Tab = 'beranda' | 'project' | 'anggota' | 'rekap' | 'pengaturan'
export type PTab = 'ringkasan' | 'kelompok' | 'logbook' | 'pengumpulan' | 'nilai'
export interface Nav {
  page: 'auth' | 'home' | 'class'
  authView: 'login' | 'register' | 'forgot' | 'reset'
  classId?: string
  tab: Tab
  projectId?: string
  ptab: PTab
}
