import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../lib/api'

type Step = 'email' | 'code' | 'password' | 'done'

const STEPS: [Step, string][] = [['email', 'Email'], ['code', 'Code'], ['password', 'New password']]

export function passwordProblem(p: string) {
  if (p.length < 10) return 'Use at least 10 characters.'
  if (p.length > 128) return 'Use at most 128 characters.'
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Include at least one letter and one number.'
  return ''
}

export default function AdminPasswordReset({ onDone, onCancel, doneLabel = 'Back to login' }: { onDone: () => void; onCancel?: () => void; doneLabel?: string }) {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [token, setToken] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr('')
    try { await fn() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  const sendCode = () => run(async () => {
    const r = await api<{ message: string }>('/api/auth/admin/forgot-password', { body: { email: email.trim() } })
    setInfo(r.message); setCode(''); setWait(60); setStep('code')
  })

  const submitEmail = (e: FormEvent) => { e.preventDefault(); sendCode() }

  const submitCode = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code)) { setErr('Enter the 6-digit code from the email.'); return }
    run(async () => {
      const r = await api<{ resetToken: string }>('/api/auth/admin/verify-otp', { body: { email: email.trim(), code } })
      setToken(r.resetToken); setInfo(''); setStep('password')
    })
  }

  const submitPassword = (e: FormEvent) => {
    e.preventDefault()
    const p = passwordProblem(pw)
    if (p) { setErr(p); return }
    if (pw !== pw2) { setErr('The two passwords do not match.'); return }
    run(async () => {
      await api('/api/auth/admin/reset-password', { body: { resetToken: token, newPassword: pw } })
      setPw(''); setPw2(''); setToken(''); setStep('done')
    })
  }

  const idx = STEPS.findIndex(([s]) => s === step)

  if (step === 'done') return (
    <div className="space-y-4 text-center" role="status">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-700">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>
      </div>
      <h2 className="text-xl font-semibold">Password changed</h2>
      <p className="text-sm text-ink/70">All admin sessions were signed out. Log in again with your new password.</p>
      <button type="button" className="btn-primary w-full" onClick={onDone}>{doneLabel}</button>
    </div>
  )

  return (
    <div>
      <ol className="mb-5 flex items-center gap-2 text-xs" aria-label="Steps">
        {STEPS.map(([s, l], i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full font-semibold ${i < idx ? 'bg-green-600 text-white' : i === idx ? 'bg-maroon text-white' : 'bg-sand text-ink/60'}`} aria-current={i === idx ? 'step' : undefined}>{i < idx ? '✓' : i + 1}</span>
            <span className={i === idx ? 'font-medium text-ink' : 'text-ink/60'}>{l}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-sand" aria-hidden />}
          </li>
        ))}
      </ol>

      {err && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      {info && !err && <div role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{info}</div>}

      {step === 'email' && (
        <form onSubmit={submitEmail} className="space-y-4">
          <p className="text-sm text-ink/70">Enter the admin email address. We will send a 6-digit code to it.</p>
          <div><label className="label" htmlFor="rp-email">Admin email</label><input id="rp-email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending code...' : 'Send code'}</button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={submitCode} className="space-y-4">
          <p className="text-sm text-ink/70">Check <b>{email.trim()}</b> for the code. It is valid for 10 minutes.</p>
          <div><label className="label" htmlFor="rp-code">6-digit code</label>
            <input id="rp-code" className="input text-center font-mono text-2xl tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} autoFocus required /></div>
          <button className="btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? 'Checking...' : 'Verify code'}</button>
          <div className="flex justify-between text-sm">
            <button type="button" className="text-maroon underline disabled:text-ink/40 disabled:no-underline" onClick={() => { setStep('email'); setErr(''); setInfo('') }}>Change email</button>
            <button type="button" className="text-maroon underline disabled:text-ink/40 disabled:no-underline" disabled={busy || wait > 0} onClick={sendCode}>{wait > 0 ? `Resend in ${wait}s` : 'Resend code'}</button>
          </div>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={submitPassword} className="space-y-4">
          <p className="text-sm text-ink/70">Choose a new password: at least 10 characters with a letter and a number.</p>
          <div><label className="label" htmlFor="rp-pw">New password</label><input id="rp-pw" type={show ? 'text' : 'password'} className="input" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required /></div>
          <div><label className="label" htmlFor="rp-pw2">Confirm new password</label><input id="rp-pw2" type={show ? 'text' : 'password'} className="input" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-maroon" checked={show} onChange={(e) => setShow(e.target.checked)} />Show passwords</label>
          {!err && pw && passwordProblem(pw) && <p className="text-xs text-ink/60">{passwordProblem(pw)}</p>}
          {!err && pw2 && pw !== pw2 && <p className="text-xs text-red-700">Passwords do not match yet.</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : 'Set new password'}</button>
        </form>
      )}

      {onCancel && <button type="button" className="mt-4 w-full text-center text-sm text-ink/60 underline" onClick={onCancel}>Cancel</button>}
    </div>
  )
}
