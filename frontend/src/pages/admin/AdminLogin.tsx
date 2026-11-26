import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import AdminPasswordReset from '../../components/AdminPasswordReset'

export default function AdminLogin() {
  const { login, session, logoutReason, clearReason } = useAuth()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  const [u, setU] = useState(''); const [p, setP] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  if (session?.role === 'ADMIN') return <Navigate to={from?.startsWith('/admin') ? from : '/admin'} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setNotice(''); clearReason()
    try { await login(u.trim(), p); nav(from?.startsWith('/admin') ? from : '/admin', { replace: true }) }
    catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="container-x grid place-items-center py-14">
      <div className="card w-full max-w-md p-8 animate-fadeUp">
        {mode === 'login' ? (
          <>
            <h1 className="text-3xl font-bold text-maroon">Admin login</h1>
            <p className="mt-1 text-sm text-ink/70">For the shop owner only.</p>
            {(logoutReason || err) && <div role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err || logoutReason}</div>}
            {notice && !err && <div role="status" className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</div>}
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div><label className="label" htmlFor="u">Username</label><input id="u" className="input" autoComplete="username" autoCapitalize="none" value={u} onChange={(e) => setU(e.target.value)} required /></div>
              <div><label className="label" htmlFor="p">Password</label><input id="p" type="password" className="input" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /></div>
              <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>
            </form>
            <button type="button" className="mt-4 w-full text-center text-sm text-maroon underline" onClick={() => { setMode('reset'); setErr(''); setNotice(''); clearReason() }}>Forgot password?</button>
          </>
        ) : (
          <>
            <h1 className="mb-5 text-2xl font-bold text-maroon">Reset admin password</h1>
            <AdminPasswordReset onDone={() => { setMode('login'); setP(''); setNotice('Password changed. Log in with your new password.') }} onCancel={() => setMode('login')} />
          </>
        )}
      </div>
    </div>
  )
}
