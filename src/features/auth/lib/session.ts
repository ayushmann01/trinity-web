import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'
import { logout } from '@/features/auth/state/authSlice'
import { baseApi } from '@/shared/api/baseApi'

export function clearLocalSession(dispatch: ThunkDispatch<unknown, unknown, UnknownAction>) {
  dispatch(logout())
  dispatch(baseApi.util.resetApiState())
}
