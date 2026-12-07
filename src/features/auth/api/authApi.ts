import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'
import { baseApi } from '@/shared/api/baseApi'
import { setTokens, setUser, type AuthUser } from '@/features/auth/state/authSlice'

export type LoginRequest = { email: string; password: string }
export type SignupRequest = {
  first_name: string
  last_name?: string
  email: string
  password: string
}
type ForgotRequest = { email: string }
type UpdatePasswordRequest = { password: string }

type AuthSession = {
  accessToken?: string
  refreshToken?: string
} | null

type AuthUserPayload = {
  id: string
  email?: string | null
  name?: string
}

type ProfilePayload = {
  name?: string | null
  first_name?: string | null
  last_name?: string | null
} | null

export type AuthResponse = {
  user?: AuthUserPayload | null
  session?: AuthSession
  accessToken?: string
  refreshToken?: string
  profile?: ProfilePayload
  message?: string
}

type MeResponse = {
  user?: AuthUserPayload
  profile?: ProfilePayload
  id?: string
  email?: string
  name?: string
}

export function profileDisplayName(profile: ProfilePayload | undefined): string | undefined {
  if (!profile) return undefined
  const parts = [profile.first_name, profile.last_name]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
  if (parts.length > 0) return parts.join(' ')
  if (typeof profile.name === 'string' && profile.name.trim()) return profile.name.trim()
  return undefined
}

export function readSession(
  data: AuthResponse | undefined,
): { accessToken: string; refreshToken: string } | null {
  const accessToken = data?.session?.accessToken ?? data?.accessToken
  const refreshToken = data?.session?.refreshToken ?? data?.refreshToken
  if (!accessToken || !refreshToken) return null
  return { accessToken, refreshToken }
}

function userFromResponse(data: AuthResponse | MeResponse | undefined): AuthUser | null {
  const user = data && 'user' in data ? data.user : undefined
  const profile = data && 'profile' in data ? data.profile : undefined
  if (user?.id && user.email) {
    return {
      id: user.id,
      email: user.email,
      name: profileDisplayName(profile) ?? user.name,
    }
  }
  if (data && 'id' in data && data.id && data.email) {
    return { id: data.id, email: data.email, name: data.name }
  }
  return null
}

function storeSession(
  data: AuthResponse | undefined,
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
) {
  const tokens = readSession(data)
  if (!tokens) return
  dispatch(setTokens(tokens))
  const user = userFromResponse(data)
  if (user) dispatch(setUser(user))
  dispatch(authApi.endpoints.me.initiate(undefined, { forceRefetch: true }))
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          storeSession(data, dispatch)
        } catch {
          // The page shows the error.
        }
      },
    }),
    signup: build.mutation<AuthResponse, SignupRequest>({
      query: (body) => ({ url: '/auth/signup', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          storeSession(data, dispatch)
        } catch {
          // The page shows the error.
        }
      },
    }),
    forgotPassword: build.mutation<{ message?: string }, ForgotRequest>({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    updatePassword: build.mutation<{ user?: AuthUserPayload }, UpdatePasswordRequest & { accessToken?: string }>({
      query: ({ password, accessToken }) => ({
        url: '/auth/update-password',
        method: 'POST',
        body: { password },
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      }),
    }),
    logout: build.mutation<null, { accessToken?: string } | void>({
      query: (arg) => ({
        url: '/auth/logout',
        method: 'POST',
        headers:
          arg && typeof arg === 'object' && arg.accessToken
            ? { Authorization: `Bearer ${arg.accessToken}` }
            : undefined,
      }),
    }),
    me: build.query<AuthUser, void>({
      query: () => ({ url: '/auth/me' }),
      providesTags: ['Me'],
      transformResponse: (data: MeResponse): AuthUser => {
        return (
          userFromResponse(data) ?? {
            id: data?.user?.id ?? data?.id ?? '',
            email: data?.user?.email ?? data?.email ?? '',
            name: profileDisplayName(data?.profile) ?? data?.user?.name ?? data?.name,
          }
        )
      },
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          if (data.id && data.email) dispatch(setUser(data))
        } catch {
          // A 401 is handled by the refresh flow.
        }
      },
    }),
  }),
  overrideExisting: false,
})

export const {
  useLoginMutation,
  useSignupMutation,
  useForgotPasswordMutation,
  useUpdatePasswordMutation,
  useLogoutMutation,
  useMeQuery,
} = authApi
