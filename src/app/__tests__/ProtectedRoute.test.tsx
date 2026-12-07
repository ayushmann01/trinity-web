import { Route, Routes, useSearchParams } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ProtectedRoute } from '@/app/ProtectedRoute'
import { renderWithStore } from '@/test/utils'

function LoginProbe() {
  const [params] = useSearchParams()
  return <div>Login {params.get('from')}</div>
}

describe('ProtectedRoute', () => {
  it('sends signed-out visitors to login and keeps the requested path', () => {
    const { getByText } = renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/app/projects/:projectId" element={<div>Project</div>} />
        </Route>
        <Route path="/auth/login" element={<LoginProbe />} />
      </Routes>,
      {
        route: '/app/projects/deep-link-check',
        preloadedState: { auth: { accessToken: null, refreshToken: null, user: null } },
      },
    )

    expect(getByText('Login /app/projects/deep-link-check')).toBeInTheDocument()
  })

  it('renders the page when an access token is stored', () => {
    const { getByText } = renderWithStore(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/app/projects" element={<div>Projects</div>} />
        </Route>
      </Routes>,
      { route: '/app/projects' },
    )

    expect(getByText('Projects')).toBeInTheDocument()
  })
})
