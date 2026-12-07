import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { renderWithStore } from '@/test/utils'
import { emptyResponse, jsonResponse, requestAuth, requestBody, requestUrl } from '@/test/http'

const loggedOut = { auth: { accessToken: null, refreshToken: null, user: null } }

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('asks for the email link when the hash has no tokens', () => {
    renderWithStore(
      <Routes>
        <Route path="/auth/reset" element={<ResetPasswordPage />} />
      </Routes>,
      { route: '/auth/reset', preloadedState: loggedOut },
    )

    expect(screen.getByText(/Open the reset link from your email/)).toBeInTheDocument()
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
  })

  it('updates the password with the recovery bearer token, then returns to sign in', async () => {
    const calls: string[] = []
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      const url = requestUrl(input)
      calls.push(`${url} ${requestAuth(input, init)}`)
      if (url.includes('/auth/update-password')) {
        expect(await requestBody(input, init)).toEqual({ password: 'newpassword1' })
        return jsonResponse({ data: { user: { id: 'u1', email: 'ada@example.com' } } })
      }
      if (url.includes('/auth/logout')) return emptyResponse(204)
      return jsonResponse({ error: { message: 'unexpected' } }, 500)
    })
    const user = userEvent.setup()
    const { store } = renderWithStore(
      <Routes>
        <Route path="/auth/reset" element={<ResetPasswordPage />} />
        <Route path="/auth/login" element={<LoginPage />} />
      </Routes>,
      {
        route: '/auth/reset#access_token=access-1&refresh_token=refresh-1&type=recovery',
        preloadedState: loggedOut,
      },
    )

    expect(await screen.findByLabelText('New password')).toBeInTheDocument()
    expect(store.getState().auth.accessToken).toBeNull()
    expect(store.getState().auth.refreshToken).toBeNull()

    await user.type(screen.getByLabelText('New password'), 'newpassword1')
    await user.type(screen.getByLabelText('Confirm password'), 'newpassword1')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Password updated. Sign in with your new password.',
    )
    await waitFor(() => expect(store.getState().auth.accessToken).toBeNull())
    expect(store.getState().auth.refreshToken).toBeNull()
    expect(calls.some((call) => call.includes('/auth/update-password') && call.includes('Bearer access-1'))).toBe(
      true,
    )
    expect(calls.some((call) => call.includes('/auth/logout') && call.includes('Bearer access-1'))).toBe(true)
  })

  it('does not submit when the confirmation does not match', async () => {
    const user = userEvent.setup()
    renderWithStore(
      <Routes>
        <Route path="/auth/reset" element={<ResetPasswordPage />} />
      </Routes>,
      {
        route: '/auth/reset#access_token=access-1&refresh_token=refresh-1&type=recovery',
        preloadedState: loggedOut,
      },
    )

    await user.type(await screen.findByLabelText('New password'), 'newpassword1')
    await user.type(screen.getByLabelText('Confirm password'), 'different1')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
})
