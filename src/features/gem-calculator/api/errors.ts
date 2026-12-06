import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'

type ErrorBody = {
  message?: string
  details?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function calculatorErrorStatus(error: unknown): number | null {
  if (!isRecord(error)) return null
  const status = error.status
  return typeof status === 'number' ? status : null
}

export function calculatorErrorBody(error: unknown): ErrorBody | null {
  if (!isRecord(error)) return null
  const data = error.data
  if (!isRecord(data)) return null
  return {
    message: typeof data.message === 'string' ? data.message : undefined,
    details: data.details,
  }
}

export function calculatorErrorMessage(error: unknown, fallback = 'Request failed'): string {
  return calculatorErrorBody(error)?.message || fallback
}

/** Field errors from a 400, keyed by var_key. */
export function calculatorFieldErrors(error: unknown): Record<string, string> {
  const details = calculatorErrorBody(error)?.details
  if (!isRecord(details)) return {}
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(details)) {
    if (typeof value === 'string' && value.trim()) out[key] = value
  }
  return out
}

export function isCalculatorStaleError(error: unknown): boolean {
  return calculatorErrorStatus(error) === 409
}

export function isCalculatorNothingToApplyError(error: unknown): boolean {
  return calculatorErrorStatus(error) === 422
}

export function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return isRecord(error) && 'status' in error
}
