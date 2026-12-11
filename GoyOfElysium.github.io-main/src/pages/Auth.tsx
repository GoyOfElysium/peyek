import { useState, type FormEvent } from 'react'
import { useStore } from '../lib/store'
import { DARREN, WARGI } from '../lib/data'
import { Icon } from '../components/ui'
import { Logo } from '../components/Shell'

const field = 'h-12 w-full rounded-[14px] bg-gradient-to-r from-[rgba(174,198,255,0.2)] to-[rgba(104,119,153,0.2)] px-5 text-base font-medium text-ink placeholder:text-[#a7b6d2] outline-none transition focus:ring-2 focus:ring-blue/40'

function Err({ children }: { children?: string }) {
  return children ? <p role="alert" className="-mt-1 px-2 text-[13px] font-medium text-danger">{children}</p> : null
}

function DiscordIcon() {
  return (
    <span className="relative inline-block h-[18px] w-[18px]">
      <img src="/assets/discord-bg.svg" alt="" className="absolute inset-0 size-full" />
      <span className="absolute inset-[20.37%_10.94%_20.08%_10.94%]" style={{ WebkitMaskImage: 'url(/assets/discord-mask.svg)', maskImage: 'url(/assets/discord-mask.svg)', WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}>
        <img src="/assets/discord-glyph.svg" alt="" className="absolute inset-0 size-full" />
      </span>
    </span>
  )
}

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())

export default function Auth() {
  const { state, navigate, login, loginAs, register, resetPassword, toast } = useStore()
  const view = state.nav.authView
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<{ email?: string; pw?: string; pw2?: string; form?: string }>({})

  const go = (v: typeof view) => {
    setErr({})
    setPw('')
    setPw2('')
    navigate({ authView: v })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const er: typeof err = {}
    if (!email.trim()) er.email = 'Email wajib diisi.'
    else if (!emailOk(email)) er.email = 'Format email tidak valid.'
    if (view !== 'forgot') {
      if (!pw) er.pw = 'Kata sandi wajib diisi.'
      else if (pw.length < 6) er.pw = 'Kata sandi minimal 6 karakter.'
      if ((view === 'register' || view === 'reset') && pw2 !== pw) er.pw2 = 'Konfirmasi kata sandi tidak cocok.'
    }
    if (Object.keys(er).length) return setErr(er)

    setErr({})
    setLoading(true)
    try {
      if (view === 'login') {
        const r = await login(email, pw)
        if (!r.ok) setErr({ form: r.error })
      } else if (view === 'register') {
        const r = await register(email, pw)
        if (!r.ok) setErr({ form: r.error })
      } else if (view === 'forgot') {
        toast(`Tautan pengaturan ulang dikirim ke ${email.trim()}.`)
        go('reset')
      } else {
        const r = await resetPassword(email, pw)
        if (!r.ok) setErr({ form: r.error })
        else go('login')
      }
    } finally {
      setLoading(false)
    }
  }

  const title = { login: '', register: 'Buat Akun Baru', forgot: 'Lupa Kata Sandi?', reset: 'Atur Kata Sandi Baru' }[view]
  const sub = { login: '', register: 'Daftar untuk mulai memantau project kelasmu', forgot: 'Kami akan mengirim tautan melalui email', reset: 'Masukkan kata sandi baru untuk akunmu' }[view]
  const cta = { login: 'Masuk', register: 'Daftar', forgot: 'Lanjut', reset: 'Simpan & Masuk' }[view]
  const social = view === 'login' || view === 'register'

  return (
    <div className="relative flex min-h-[calc(100vh-0px)] flex-col items-center bg-canvas px-5 pb-12 pt-10">
      {view !== 'login' && (
        <button onClick={() => go(view === 'reset' ? 'forgot' : 'login')} className="absolute left-5 top-6 flex items-center gap-3 text-lg font-medium text-ink-2 hover:text-blue sm:left-12">
          <Icon n="back" s={22} className="text-blue" /> Kembali
        </button>
      )}
      <Logo className={`${view === 'register' ? 'w-[190px]' : 'w-[230px]'} mt-4 select-none`} />
      {title && (
        <div className="mt-8 text-center">
          <h1 className="text-[26px] font-bold text-ink-2">{title}</h1>
          <p className="mt-1 text-[15px] text-muted">{sub}</p>
        </div>
      )}
      <form onSubmit={submit} noValidate className={`flex w-full max-w-[352px] flex-col gap-4 ${title ? 'mt-7' : 'mt-14'}`}>
        <input aria-label="Email" type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <Err>{err.email}</Err>
        {view !== 'forgot' && (
          <>
            <input aria-label="Kata sandi" type="password" autoComplete={view === 'login' ? 'current-password' : 'new-password'} placeholder={view === 'login' ? 'Kata sandi' : 'Kata sandi baru'} value={pw} onChange={(e) => setPw(e.target.value)} className={field} />
            <Err>{err.pw}</Err>
          </>
        )}
        {(view === 'register' || view === 'reset') && (
          <>
            <input aria-label="Ulangi kata sandi" type="password" autoComplete="new-password" placeholder="Ulangi kata sandi" value={pw2} onChange={(e) => setPw2(e.target.value)} className={field} />
            <Err>{err.pw2}</Err>
          </>
        )}
        <Err>{err.form}</Err>
        <button type="submit" disabled={loading} className="h-12 rounded-[14px] bg-gradient-to-b from-orange to-[#cc3300] text-lg font-bold text-white shadow-[0_6px_4px_rgba(0,0,0,0.25)] transition hover:brightness-110 active:translate-y-px disabled:opacity-60">
          {loading ? 'Memproses...' : cta}
        </button>

        {social && (
          <>
            <div className="flex items-center gap-3 text-[15px] font-bold text-[#444]">
              <span className="h-px flex-1 bg-[#444]/70" /> Atau <span className="h-px flex-1 bg-[#444]/70" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => toast('Masuk dengan Google belum tersedia di prototipe ini.', 'info')} className="flex h-[34px] items-center justify-center gap-2 rounded-[6px] bg-[#d9d9d9] text-[11px] font-medium text-[#444] shadow-[0_2px_2px_rgba(0,0,0,0.2)] hover:bg-[#cfcfcf]">
                <img src="/assets/google.svg" alt="" className="h-4 w-4" /> Lanjutkan dengan Google
              </button>
              <button type="button" onClick={() => toast('Masuk dengan Discord belum tersedia di prototipe ini.', 'info')} className="flex h-[34px] items-center justify-center gap-2 rounded-[6px] bg-[#d9d9d9] text-[11px] font-medium text-[#444] shadow-[0_2px_2px_rgba(0,0,0,0.2)] hover:bg-[#cfcfcf]">
                <DiscordIcon /> Lanjutkan dengan Discord
              </button>
            </div>
          </>
        )}
      </form>

      <div className="mt-8 space-y-2 text-center text-[13px] font-medium tracking-wide text-black">
        {view === 'login' && (
          <>
            <p>Lupa kata sandi? <button onClick={() => go('forgot')} className="text-blue hover:underline">Atur ulang kata sandi</button></p>
            <p>Belum punya akun? <button onClick={() => go('register')} className="text-blue hover:underline">Buat Akun</button></p>
          </>
        )}
        {view === 'register' && <p>Sudah punya akun? <button onClick={() => go('login')} className="text-blue hover:underline">Masuk</button></p>}
      </div>

      {view === 'login' && (
        <div className="mt-8 w-full max-w-[352px] rounded-2xl border border-dashed border-blue-mid bg-white/70 p-4">
          <p className="text-[11px] font-bold tracking-[0.12em] text-muted">AKUN DEMO — MASUK CEPAT</p>
          <div className="mt-3 grid gap-2">
            <button onClick={() => loginAs(DARREN)} className="flex items-center justify-between rounded-xl bg-blue-soft px-4 py-2.5 text-left transition hover:bg-blue-mid/50">
              <span><span className="block text-sm font-bold text-navy">Darren Jason Watkins Jr</span><span className="text-xs text-muted">Evaluator · darren@sippek.id</span></span>
              <Icon n="right" className="text-blue" />
            </button>
            <button onClick={() => loginAs(WARGI)} className="flex items-center justify-between rounded-xl bg-blue-soft px-4 py-2.5 text-left transition hover:bg-blue-mid/50">
              <span><span className="block text-sm font-bold text-navy">Wargi Jabar</span><span className="text-xs text-muted">Peserta · Ketua Kelompok 01 · wargi@sippek.id</span></span>
              <Icon n="right" className="text-blue" />
            </button>
          </div>
          <p className="mt-3 text-[11px] text-muted">Kata sandi demo: evaluator123 / peserta123</p>
        </div>
      )}
    </div>
  )
}