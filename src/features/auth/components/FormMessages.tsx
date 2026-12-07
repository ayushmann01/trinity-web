export function FieldMessage({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-sm text-destructive">{message}</p>
}

export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  )
}

export function FormStatus({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p className="text-sm" role="status">
      {message}
    </p>
  )
}
