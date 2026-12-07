import { describe, expect, it } from 'vitest'
import { safeReturnPath } from '@/features/auth/lib/returnPath'

describe('safeReturnPath', () => {
  it('keeps in-app project and app paths, including a query string', () => {
    expect(safeReturnPath('/app/projects/abc?tab=scorecard')).toBe('/app/projects/abc?tab=scorecard')
    expect(safeReturnPath('/projects/new')).toBe('/projects/new')
  })

  it('drops external, protocol-relative, and auth paths', () => {
    expect(safeReturnPath('https://evil.example/app')).toBeNull()
    expect(safeReturnPath('//evil.example/app')).toBeNull()
    expect(safeReturnPath('/auth/login')).toBeNull()
    expect(safeReturnPath('/settings')).toBeNull()
    expect(safeReturnPath(null)).toBeNull()
  })
})
