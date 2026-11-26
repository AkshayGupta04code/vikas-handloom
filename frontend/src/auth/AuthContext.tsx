import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, clearImageCache, clearSession, loadSession, login as apiLogin, setUnauthorizedHandler, type Session } from '../lib/api'

interface Ctx {
  session: Session | null
  logoutReason: string | null
  login: (u: string, p: string) => Promise<Session>
  logout: (reason?: string) => Promise<void>
  clearReason: () => void
}
const AuthCtx = createContext<Ctx>(null as never)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [logoutReason, setReason] = useState<string | null>(null)

  const finish = useCallback((reason?: string) => {
    clearSession(); clearImageCache(); setSession(null)
    if (reason) setReason(reason)
  }, [])

  const logout = useCallback(async (reason?: string) => {
    if (loadSession()) { try { await api('/api/auth/logout', { method: 'POST', body: {} }) } catch { /* already invalid */ } }
    finish(reason)
  }, [finish])

  useEffect(() => setUnauthorizedHandler(() => finish('Your admin session has ended. Please log in again.')), [finish])

  useEffect(() => {
    if (!session) return
    const ms = new Date(session.expiresAt).getTime() - (Date.now() + session.clockSkewMs)
    const t = setTimeout(() => finish('Your admin session has ended. Please log in again.'), Math.max(0, ms))
    return () => clearTimeout(t)
  }, [session, finish])

  useEffect(() => { if (session) api('/api/auth/me').catch(() => {}) }, [])  // eslint-disable-line

  const value = useMemo<Ctx>(() => ({
    session,
    logoutReason,
    login: async (u, p) => { const s = await apiLogin(u, p); setReason(null); setSession(s); return s },
    logout, clearReason: () => setReason(null),
  }), [session, logoutReason, logout])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}
