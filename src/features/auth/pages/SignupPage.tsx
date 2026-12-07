import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@/shared/lib/zodResolver'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { Link, useNavigate } from 'react-router-dom'
import { AuthPageFrame } from '@/features/auth/components/AuthPageFrame'
import { FieldMessage, FormAlert, FormStatus } from '@/features/auth/components/FormMessages'
import { authErrorDetails, authErrorMessage } from '@/features/auth/api/errors'
import { readSession, useSignupMutation, type SignupRequest } from '@/features/auth/api/authApi'
import { signupSchema, type SignupValues } from '@/features/auth/schemas'
import { toast } from 'sonner'

const CONFIRM_FALLBACK = 'Account created. Confirm your email before signing in.'

export function SignupPage() {
  const [signup, { isLoading }] = useSignupMutation()
  const navigate = useNavigate()
  const [confirmMessage, setConfirmMessage] = useState('')
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { first_name: '', last_name: '', email: '', password: '' },
  })

  const onSubmit = async (values: SignupValues) => {
    setConfirmMessage('')
    const body: SignupRequest = {
      first_name: values.first_name,
      email: values.email,
      password: values.password,
    }
    if (values.last_name) body.last_name = values.last_name

    try {
      const data = await signup(body).unwrap()
      if (readSession(data)) {
        toast.success('Account created')
        navigate('/app/projects', { replace: true })
        return
      }
      setConfirmMessage(data.message || CONFIRM_FALLBACK)
    } catch (error) {
      const { fieldErrors } = authErrorDetails(error)
      if (fieldErrors.email) form.setError('email', { message: fieldErrors.email })
      if (fieldErrors.password) form.setError('password', { message: fieldErrors.password })
      if (fieldErrors.first_name) form.setError('first_name', { message: fieldErrors.first_name })
      if (fieldErrors.last_name) form.setError('last_name', { message: fieldErrors.last_name })
      const message = authErrorMessage(error, 'Signup failed')
      if (!fieldErrors.email && !fieldErrors.password && !fieldErrors.first_name && !fieldErrors.last_name) {
        form.setError('root', { message })
      }
      toast.error(message)
    }
  }

  return (
    <AuthPageFrame>
      <h1 className="text-2xl font-semibold mb-6">Create an account</h1>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormStatus message={confirmMessage} />
        <div className="space-y-2">
          <Label htmlFor="first_name">First name</Label>
          <Input id="first_name" autoComplete="given-name" {...form.register('first_name')} />
          <FieldMessage message={form.formState.errors.first_name?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="last_name">Last name</Label>
          <Input id="last_name" autoComplete="family-name" {...form.register('last_name')} />
          <FieldMessage message={form.formState.errors.last_name?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          <FieldMessage message={form.formState.errors.email?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...form.register('password')}
          />
          <FieldMessage message={form.formState.errors.password?.message} />
        </div>
        <FormAlert message={form.formState.errors.root?.message} />
        <Button disabled={isLoading} className="w-full" type="submit">
          {isLoading ? 'Creating...' : 'Sign up'}
        </Button>
      </form>
      <div className="mt-4 text-sm text-muted-foreground">
        Have an account?{' '}
        <Link className="underline" to="/auth/login">
          Sign in
        </Link>
      </div>
    </AuthPageFrame>
  )
}
