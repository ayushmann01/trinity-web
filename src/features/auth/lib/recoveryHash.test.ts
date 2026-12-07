import { describe, expect, it } from 'vitest'
import { readRecoverySession } from '@/features/auth/lib/recoveryHash'

describe('readRecoverySession', () => {
  it('reads the supabase recovery hash', () => {
    expect(
      readRecoverySession('#access_token=access-1&refresh_token=refresh-1&type=recovery'),
    ).toEqual({ accessToken: 'access-1', refreshToken: 'refresh-1' })
  })

  it('returns null when the access token is missing', () => {
    expect(readRecoverySession('')).toBeNull()
    expect(readRecoverySession('#type=recovery')).toBeNull()
  })
})
