type ErrorDetails = {
  message?: string
  formErrors: string[]
  fieldErrors: Record<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
}

export function authErrorDetails(error: unknown): ErrorDetails {
  const data = isRecord(error) && isRecord(error.data) ? error.data : null
  const details = data && isRecord(data.details) ? data.details : null
  const fieldErrors: Record<string, string> = {}

  if (details && isRecord(details.fieldErrors)) {
    for (const [key, value] of Object.entries(details.fieldErrors)) {
      if (typeof value === 'string' && value.trim()) {
        fieldErrors[key] = value
      } else {
        const first = stringList(value)[0]
        if (first) fieldErrors[key] = first
      }
    }
  }

  return {
    message: data && typeof data.message === 'string' ? data.message : undefined,
    formErrors: details ? stringList(details.formErrors) : [],
    fieldErrors,
  }
}

export function authErrorMessage(error: unknown, fallback: string): string {
  const { message, formErrors, fieldErrors } = authErrorDetails(error)
  if (formErrors[0]) return formErrors[0]
  if (message && message !== 'Validation failed') return message
  return Object.values(fieldErrors)[0] || message || fallback
}
