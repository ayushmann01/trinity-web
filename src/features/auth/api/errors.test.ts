import { describe, expect, it } from 'vitest'
import { authErrorDetails, authErrorMessage } from '@/features/auth/api/errors'

describe('auth errors', () => {
  it('reads the unwrapped message and zod field arrays', () => {
    const error = {
      status: 400,
      data: {
        message: 'Validation failed',
        details: {
          formErrors: [],
          fieldErrors: { password: ['String must contain at least 8 character(s)'] },
        },
      },
    }

    expect(authErrorDetails(error).fieldErrors).toEqual({
      password: 'String must contain at least 8 character(s)',
    })
    expect(authErrorMessage(error, 'Login failed')).toBe(
      'String must contain at least 8 character(s)',
    )
  })

  it('prefers a form-level message such as an unknown key', () => {
    const error = {
      status: 400,
      data: {
        message: 'Validation failed',
        details: { formErrors: ["Unrecognized key(s) in object: 'name'"], fieldErrors: {} },
      },
    }

    expect(authErrorMessage(error, 'Signup failed')).toBe("Unrecognized key(s) in object: 'name'")
  })

  it('shows invalid credentials instead of the generic fallback', () => {
    const error = { status: 400, data: { message: 'Invalid login credentials' } }
    expect(authErrorMessage(error, 'Login failed')).toBe('Invalid login credentials')
  })
})
