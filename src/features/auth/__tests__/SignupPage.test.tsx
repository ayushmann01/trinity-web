import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SignupPage } from '@/features/auth/pages/SignupPage'
import { renderWithStore } from '@/test/utils'
import { jsonResponse, requestBody, requestUrl } from '@/test/http'

const loggedOut = { auth: { accessToken: null, refreshToken: null, user: null } }

function renderSignup() {
  return renderWithStore(
    <Routes>
      <Route path="/auth/signup" element={<SignupPage />} />
      <Route path="/app/projects" element={<div>Projects list</div>} />
    </Routes>,
    { route: '/auth/signup', preloadedState: loggedOut },
  )
}

describe('SignupPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('requires a first name before calling the API', async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(await screen.findByText('Enter your first name')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('posts first name, email, and password, and omits a blank last name', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(
        {
          error: {
            message: 'Validation failed',
            details: { formErrors: ["Unrecognized key(s) in object: 'name'"], fieldErrors: {} },
          },
        },
        400,
      ),
    )
    const user = userEvent.setup()
    renderSignup()

    await user.type(screen.getByLabelText('First name'), 'Ada')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Unrecognized key(s) in object: 'name'")
    const [input, init] = vi.mocked(fetch).mock.calls[0]
    expect(requestUrl(input)).toContain('/auth/signup')
    expect(await requestBody(input, init)).toEqual({
      first_name: 'Ada',
      email: 'ada@example.com',
      password: 'password123',
    })
    expect(screen.queryByText('Projects list')).not.toBeInTheDocument()
  })

  it('stays on the page and shows the confirm-email message when there is no session', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(
        {
          data: {
            user: { id: 'u1', email: 'ada@example.com' },
            session: null,
            profile: { first_name: 'Ada' },
            message: 'Account created. Confirm your email before signing in if confirmation is enabled in Supabase.',
          },
        },
        201,
      ),
    )
    const user = userEvent.setup()
    const { store } = renderSignup()

    await user.type(screen.getByLabelText('First name'), 'Ada')
    await user.type(screen.getByLabelText('Last name'), 'Lovelace')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(
      await screen.findByText(
        'Account created. Confirm your email before signing in if confirmation is enabled in Supabase.',
      ),
    ).toBeInTheDocument()
    expect(store.getState().auth.accessToken).toBeNull()
    expect(screen.queryByText('Projects list')).not.toBeInTheDocument()
    const [input, init] = vi.mocked(fetch).mock.calls[0]
    expect(await requestBody(input, init)).toMatchObject({ last_name: 'Lovelace' })
  })

  it('enters the app when signup returns a session', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (requestUrl(input).includes('/auth/me')) {
        return jsonResponse({
          data: {
            user: { id: 'u1', email: 'ada@example.com' },
            profile: { first_name: 'Ada', last_name: 'Lovelace' },
          },
        })
      }
      return jsonResponse(
        {
          data: {
            user: { id: 'u1', email: 'ada@example.com' },
            session: { accessToken: 'access-1', refreshToken: 'refresh-1' },
            profile: { first_name: 'Ada', last_name: 'Lovelace' },
            message: 'Signed up',
          },
        },
        201,
      )
    })
    const user = userEvent.setup()
    const { store } = renderSignup()

    await user.type(screen.getByLabelText('First name'), 'Ada')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(await screen.findByText('Projects list')).toBeInTheDocument()
    expect(store.getState().auth.accessToken).toBe('access-1')
    expect(store.getState().auth.user?.name).toBe('Ada Lovelace')
  })
})
