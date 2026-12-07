import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppLayout } from '@/app/ui/AppLayout'
import { renderWithStore } from '@/test/utils'
import { emptyResponse, jsonResponse, requestAuth, requestUrl } from '@/test/http'

describe('AppLayout logout', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('loads the profile name and revokes the session before clearing it', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.includes('/auth/me')) {
        return jsonResponse({
          data: {
            user: { id: 'u1', email: 'tester@example.com' },
            profile: { first_name: 'Ada', last_name: 'Lovelace' },
          },
        })
      }
      if (url.includes('/auth/logout')) return emptyResponse(204)
      return jsonResponse({ error: { message: 'unexpected' } }, 500)
    })
    const user = userEvent.setup()
    const { store } = renderWithStore(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/app/projects" element={<div>Projects</div>} />
        </Route>
        <Route path="/auth/login" element={<div>Signed out</div>} />
      </Routes>,
      { route: '/app/projects' },
    )

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Logout' }))

    expect(await screen.findByText('Signed out')).toBeInTheDocument()
    await waitFor(() => expect(store.getState().auth.accessToken).toBeNull())
    const logoutCall = vi.mocked(fetch).mock.calls.find((call) => requestUrl(call[0]).includes('/auth/logout'))
    expect(logoutCall).toBeTruthy()
    expect(requestAuth(logoutCall![0], logoutCall![1])).toBe('Bearer test-token')
  })

  it('still clears the local session when logout fails', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (requestUrl(input).includes('/auth/logout')) {
        return jsonResponse({ error: { message: 'Authentication service unavailable' } }, 503)
      }
      return jsonResponse({
        data: { user: { id: 'u1', email: 'tester@example.com' }, profile: null },
      })
    })
    const user = userEvent.setup()
    const { store } = renderWithStore(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/app/projects" element={<div>Projects</div>} />
        </Route>
        <Route path="/auth/login" element={<div>Signed out</div>} />
      </Routes>,
      { route: '/app/projects' },
    )

    await user.click(screen.getByRole('button', { name: 'Logout' }))
    expect(await screen.findByText('Signed out')).toBeInTheDocument()
    expect(store.getState().auth.refreshToken).toBeNull()
  })
})
