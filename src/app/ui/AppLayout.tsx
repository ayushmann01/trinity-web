import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Button } from '@/shared/ui/button'
import { CommanLogo } from '@/shared/ui/CommanLogo'
import { useAppDispatch, useAppSelector } from '@/shared/hooks/redux'
import { useLogoutMutation, useMeQuery } from '@/features/auth/api/authApi'
import { clearLocalSession } from '@/features/auth/lib/session'

export function AppLayout() {
  const user = useAppSelector((s) => s.auth.user)
  const accessToken = useAppSelector((s) => s.auth.accessToken)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [requestLogout, { isLoading: signingOut }] = useLogoutMutation()
  useMeQuery(undefined, { skip: !accessToken })

  const onLogout = async () => {
    try {
      await requestLogout().unwrap()
    } catch {
      // Drop the local session even when the API is unreachable.
    }
    clearLocalSession(dispatch)
    navigate('/auth/login', { replace: true })
  }
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <CommanLogo />
            <nav className="flex gap-4">
              <NavLink
                to="/app/projects"
                className={({ isActive }) =>
                  [
                    'text-sm font-medium',
                    isActive ? 'text-foreground' : 'text-muted-foreground',
                  ].join(' ')
                }
              >
                Projects
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">{user?.name || user?.email}</div>
            <Button variant="outline" size="sm" onClick={onLogout} disabled={signingOut}>
              {signingOut ? 'Signing out...' : 'Logout'}
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-6 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
