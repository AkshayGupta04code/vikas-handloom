import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

const TABS = [['/admin', 'Products', true], ['/admin/categories', 'Categories', false], ['/admin/previews', 'Preview rooms', false], ['/admin/settings', 'Shop settings', false]] as const

export default function AdminLayout() {
  const { session, logout } = useAuth()
  const nav = useNavigate()
  return (
    <div className="container-x py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Admin dashboard</h1>
        <div className="flex items-center gap-3 text-sm text-ink/70">
          <span>Signed in as <b>{session?.username}</b></span>
          <button className="btn-outline !py-1.5" onClick={async () => { await logout(); nav('/admin/login', { replace: true }) }}>Logout</button>
        </div>
      </div>
      <nav className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Admin">
        {TABS.map(([to, l, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `chip whitespace-nowrap !px-4 !py-2 text-sm ${isActive ? 'chip-on' : ''}`}>{l}</NavLink>)}
      </nav>
      <div className="mt-6"><Outlet /></div>
    </div>
  )
}
