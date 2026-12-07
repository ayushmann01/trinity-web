import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { renderWithStore } from '@/test/utils'
import { jsonResponse, requestUrl } from '@/test/http'

const loggedOut = { auth: { accessToken: null, refreshToken: null, user: null } }

function renderLogin(route = '/auth/login') {
  return renderWithStore(
    <Routes>
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/app/projects" element={<div>Projects list</div>} />
      <Route path="/app/projects/:projectId" element={<div>Project page</div>} />
    </Routes>,
    { route, preloadedState: loggedOut },
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('shows a password length error without calling the API', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the server field error for a password the API rejects', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(
        {
          error: {
            message: 'Validation failed',
            details: {
              formErrors: [],
              fieldErrors: { password: ['String must contain at least 8 character(s)'] },
            },
          },
        },
        400,
      ),
    )
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password1')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('String must contain at least 8 character(s)')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalled()
    expect(screen.queryByText('Projects list')).not.toBeInTheDocument()
  })

  it('shows invalid credentials and stays on the form', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: { message: 'Invalid login credentials' } }, 400),
    )
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email'), 'nobody@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
    expect(screen.queryByText('Projects list')).not.toBeInTheDocument()
  })

  it('stores the session and returns to the requested project', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.includes('/auth/me')) {
        return jsonResponse({
          data: { user: { id: 'u1', email: 'ada@example.com' }, profile: { first_name: 'Ada' } },
        })
      }
      return jsonResponse({
        data: {
          user: { id: 'u1', email: 'ada@example.com' },
          session: { accessToken: 'access-1', refreshToken: 'refresh-1' },
        },
      })
    })
    const user = userEvent.setup()
    const { store } = renderLogin('/auth/login?from=%2Fapp%2Fprojects%2Fabc')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Project page')).toBeInTheDocument()
    await waitFor(() => expect(store.getState().auth.accessToken).toBe('access-1'))
    expect(store.getState().auth.refreshToken).toBe('refresh-1')
  })

  it('ignores an external return path', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (requestUrl(input).includes('/auth/me')) {
        return jsonResponse({ data: { user: { id: 'u1', email: 'ada@example.com' }, profile: null } })
      }
      return jsonResponse({
        data: {
          user: { id: 'u1', email: 'ada@example.com' },
          session: { accessToken: 'access-1', refreshToken: 'refresh-1' },
        },
      })
    })
    const user = userEvent.setup()
    renderLogin('/auth/login?from=https%3A%2F%2Fevil.example%2Fapp')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Projects list')).toBeInTheDocument()
  })

  it('does not refresh when login itself is rejected', async () => {
    const urls: string[] = []
    vi.mocked(fetch).mockImplementation(async (input) => {
      urls.push(requestUrl(input))
      return jsonResponse({ error: { message: 'Invalid or expired access token' } }, 401)
    })
    const user = userEvent.setup()
    renderWithStore(
      <Routes>
        <Route path="/auth/login" element={<LoginPage />} />
      </Routes>,
      {
        route: '/auth/login',
        preloadedState: { auth: { accessToken: null, refreshToken: 'stale-refresh', user: null } },
      },
    )

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired access token')
    expect(urls.some((url) => url.includes('/auth/refresh'))).toBe(false)
  })
})
