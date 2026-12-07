const ALLOWED_PREFIXES = ['/app', '/projects']

export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null

  const path = value.split(/[?#]/)[0]
  if (path.startsWith('/auth')) return null

  const allowed = ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
  return allowed ? value : null
}
