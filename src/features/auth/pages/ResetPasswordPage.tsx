import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@/shared/lib/zodResolver'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthPageFrame } from '@/features/auth/components/AuthPageFrame'
import { FieldMessage, FormAlert } from '@/features/auth/components/FormMessages'
import { authErrorDetails, authErrorMessage } from '@/features/auth/api/errors'
import { useLogoutMutation, useUpdatePasswordMutation } from '@/features/auth/api/authApi'
import { readRecoverySession } from '@/features/auth/lib/recoveryHash'
import { clearLocalSession } from '@/features/auth/lib/session'
import { resetSchema, type ResetValues } from '@/features/auth/schemas'
import { useAppDispatch } from '@/shared/hooks/redux'

const RESET_NOTICE = 'Password updated. Sign in with your new password.'

export function ResetPasswordPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [updatePassword, { isLoading }] = useUpdatePasswordMutation()
  const [requestLogout] = useLogoutMutation()
  const parsed = readRecoverySession(location.hash)
  const [session, setSession] = useState(parsed)
  if (parsed && parsed.accessToken !== session?.accessToken) setSession(parsed)
  const ready = Boolean(session?.accessToken)
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirm: '' },
  })

  useEffect(() => {
    if (!readRecoverySession(location.hash)) return
    navigate('/auth/reset', { replace: true })
  }, [location.hash, navigate])

  const onSubmit = async (values: ResetValues) => {
    const accessToken = session?.accessToken
    if (!accessToken) {
      form.setError('root', { message: 'Open the reset link from your email to choose a new password.' })
      return
    }

    try {
      await updatePassword({ password: values.password, accessToken }).unwrap()
    } catch (error) {
      const { fieldErrors } = authErrorDetails(error)
      if (fieldErrors.password) form.setError('password', { message: fieldErrors.password })
      const message = authErrorMessage(error, 'Could not update password')
      form.setError('root', { message })
      return
    }

    try {
      await requestLogout({ accessToken }).unwrap()
    } catch {
      // The recovery session may already be gone. Local state is cleared next.
    }
    clearLocalSession(dispatch)
    navigate('/auth/login', { replace: true, state: { notice: RESET_NOTICE } })
  }

  return (
    <AuthPageFrame>
      <h1 className="text-2xl font-semibold mb-6">Choose a new password</h1>
      {ready ? (
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...form.register('password')}
            />
            <FieldMessage message={form.formState.errors.password?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              {...form.register('confirm')}
            />
            <FieldMessage message={form.formState.errors.confirm?.message} />
          </div>
          <FormAlert message={form.formState.errors.root?.message} />
          <Button disabled={isLoading} className="w-full" type="submit">
            {isLoading ? 'Saving...' : 'Update password'}
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          Open the reset link from your email to choose a new password.
        </p>
      )}
      <div className="mt-4 text-sm text-muted-foreground">
        <Link className="underline" to="/auth/login">
          Back to sign in
        </Link>
      </div>
    </AuthPageFrame>
  )
}
