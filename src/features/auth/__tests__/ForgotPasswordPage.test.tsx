import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { renderWithStore } from '@/test/utils'
import { jsonResponse, requestUrl } from '@/test/http'

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('blocks an invalid email before the request', async () => {
    const user = userEvent.setup()
    renderWithStore(
      <Routes>
        <Route path="/auth/forgot" element={<ForgotPasswordPage />} />
      </Routes>,
      {
        route: '/auth/forgot',
        preloadedState: { auth: { accessToken: null, refreshToken: null, user: null } },
      },
    )

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the sent message after a 200', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({
        data: { message: 'If that email is registered, a password reset link has been sent.' },
      }),
    )
    const user = userEvent.setup()
    renderWithStore(
      <Routes>
        <Route path="/auth/forgot" element={<ForgotPasswordPage />} />
      </Routes>,
      {
        route: '/auth/forgot',
        preloadedState: { auth: { accessToken: null, refreshToken: null, user: null } },
      },
    )

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If that email exists, reset instructions were sent',
    )
    expect(requestUrl(vi.mocked(fetch).mock.calls[0][0])).toContain('/auth/forgot-password')
  })
})
