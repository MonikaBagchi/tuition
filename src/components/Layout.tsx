import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Button } from './ui'

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/students', label: 'Students' },
  { to: '/batches', label: 'Batches' },
  { to: '/attendance', label: 'Attendance' },
  { to: '/fees', label: 'Fees' },
  { to: '/materials', label: 'Materials' },
  { to: '/share', label: 'Share' },
]

export function Layout() {
  const { signOut } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tuition Organizer</span>
          <Button variant="ghost" onClick={() => signOut()}>
            Sign out
          </Button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
