import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@/shared/lib/zodResolver'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { Link } from 'react-router-dom'
import { AuthPageFrame } from '@/features/auth/components/AuthPageFrame'
import { FieldMessage, FormAlert, FormStatus } from '@/features/auth/components/FormMessages'
import { authErrorMessage } from '@/features/auth/api/errors'
import { useForgotPasswordMutation } from '@/features/auth/api/authApi'
import { forgotSchema, type ForgotValues } from '@/features/auth/schemas'
import { toast } from 'sonner'

const SENT = 'If that email exists, reset instructions were sent'

export function ForgotPasswordPage() {
  const [forgot, { isLoading }] = useForgotPasswordMutation()
  const [sent, setSent] = useState(false)
  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: ForgotValues) => {
    setSent(false)
    try {
      await forgot(values).unwrap()
      setSent(true)
      toast.success(SENT)
    } catch (error) {
      const message = authErrorMessage(error, 'Failed to request reset')
      form.setError('root', { message })
      toast.error(message)
    }
  }

  return (
    <AuthPageFrame>
      <h1 className="text-2xl font-semibold mb-6">Forgot password</h1>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormStatus message={sent ? SENT : null} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          <FieldMessage message={form.formState.errors.email?.message} />
        </div>
        <FormAlert message={form.formState.errors.root?.message} />
        <Button disabled={isLoading} className="w-full" type="submit">
          {isLoading ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>
      <div className="mt-4 text-sm text-muted-foreground">
        <Link className="underline" to="/auth/login">
          Back to sign in
        </Link>
      </div>
    </AuthPageFrame>
  )
}
