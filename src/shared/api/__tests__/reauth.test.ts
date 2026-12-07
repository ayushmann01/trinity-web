import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '@/features/auth/api/authApi'
import { projectsApi } from '@/features/projects/api/projectsApi'
import { setupStore } from '@/app/store'
import { jsonResponse, requestUrl } from '@/test/http'

describe('refresh flow', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('shares one refresh across two unauthorized requests and retries them', async () => {
    let refreshes = 0
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.includes('/auth/refresh')) {
        refreshes += 1
        await new Promise((resolve) => setTimeout(resolve, 30))
        return jsonResponse({
          data: {
            session: { accessToken: 'new-access', refreshToken: 'new-refresh' },
          },
        })
      }
      const request = input instanceof Request ? input : null
      if (request?.headers.get('Authorization') === 'Bearer new-access') {
        return jsonResponse({ data: { items: [], total: 0, limit: 10, offset: 0 } })
      }
      return jsonResponse({ error: { message: 'Invalid or expired access token' } }, 401)
    })

    const store = setupStore({
      auth: { accessToken: 'old-access', refreshToken: 'refresh-1', user: null },
    })
    await Promise.all([
      store.dispatch(projectsApi.endpoints.listProjects.initiate({ page: 1 })),
      store.dispatch(projectsApi.endpoints.listProjects.initiate({ page: 2 })),
    ])

    expect(refreshes).toBe(1)
    expect(store.getState().auth.accessToken).toBe('new-access')
    expect(store.getState().auth.refreshToken).toBe('new-refresh')
  })

  it('clears the session when refresh fails and does not refresh a failed login', async () => {
    const urls: string[] = []
    vi.mocked(fetch).mockImplementation(async (input) => {
      urls.push(requestUrl(input))
      return jsonResponse({ error: { message: 'Invalid or expired refresh token' } }, 401)
    })

    const store = setupStore({
      auth: { accessToken: null, refreshToken: 'stale-refresh', user: null },
    })
    await store.dispatch(authApi.endpoints.login.initiate({ email: 'ada@example.com', password: 'password123' }))

    expect(urls.some((url) => url.includes('/auth/refresh'))).toBe(false)
    expect(store.getState().auth.refreshToken).toBe('stale-refresh')

    urls.length = 0
    store.dispatch({ type: 'auth/setTokens', payload: { accessToken: 'old', refreshToken: 'stale-refresh' } })
    await store.dispatch(projectsApi.endpoints.listProjects.initiate({ page: 3 }))

    expect(urls.some((url) => url.includes('/auth/refresh'))).toBe(true)
    expect(store.getState().auth.accessToken).toBeNull()
    expect(store.getState().auth.refreshToken).toBeNull()
  })

  it('maps first and last name from the profile', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({
        data: {
          user: { id: 'u1', email: 'ada@example.com' },
          profile: { first_name: 'Ada', last_name: 'Lovelace' },
        },
      }),
    )
    const store = setupStore({
      auth: { accessToken: 'access-1', refreshToken: 'refresh-1', user: null },
    })
    await store.dispatch(authApi.endpoints.me.initiate())

    expect(store.getState().auth.user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
    })
  })
})
