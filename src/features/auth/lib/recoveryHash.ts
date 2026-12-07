export function readRecoverySession(hash: string): { accessToken: string; refreshToken: string } | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return null

  const params = new URLSearchParams(raw)
  const accessToken = params.get('access_token') || params.get('accessToken') || ''
  const refreshToken = params.get('refresh_token') || params.get('refreshToken') || ''
  if (!accessToken) return null
  return { accessToken, refreshToken }
}
