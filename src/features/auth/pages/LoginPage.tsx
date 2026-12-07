import { useForm } from 'react-hook-form'
import { zodResolver } from '@/shared/lib/zodResolver'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { AuthPageFrame } from '@/features/auth/components/AuthPageFrame'
import { FieldMessage, FormAlert, FormStatus } from '@/features/auth/components/FormMessages'
import { authErrorDetails, authErrorMessage } from '@/features/auth/api/errors'
import { readSession, useLoginMutation } from '@/features/auth/api/authApi'
import { loginSchema, type LoginValues } from '@/features/auth/schemas'
import { safeReturnPath } from '@/features/auth/lib/returnPath'
import { toast } from 'sonner'

export function LoginPage() {
  const [login, { isLoading }] = useLoginMutation()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const notice =
    location.state && typeof location.state === 'object' && 'notice' in location.state
      ? String((location.state as { notice?: unknown }).notice ?? '')
      : ''
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginValues) => {
    try {
      const data = await login(values).unwrap()
      if (!readSession(data)) {
        const message = data.message || 'Sign-in did not return a session'
        form.setError('root', { message })
        toast.error(message)
        return
      }
      toast.success('Welcome back')
      navigate(safeReturnPath(searchParams.get('from')) ?? '/app/projects', { replace: true })
    } catch (error) {
      const { fieldErrors } = authErrorDetails(error)
      if (fieldErrors.email) form.setError('email', { message: fieldErrors.email })
      if (fieldErrors.password) form.setError('password', { message: fieldErrors.password })
      const message = authErrorMessage(error, 'Login failed')
      if (!fieldErrors.email && !fieldErrors.password) form.setError('root', { message })
      toast.error(message)
    }
  }

  return (
    <AuthPageFrame>
      <h1 className="text-2xl font-semibold mb-6">Sign in</h1>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormStatus message={notice} />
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
            autoComplete="current-password"
            {...form.register('password')}
          />
          <FieldMessage message={form.formState.errors.password?.message} />
        </div>
        <FormAlert message={form.formState.errors.root?.message} />
        <Button disabled={isLoading} className="w-full" type="submit">
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-4 text-sm text-muted-foreground">
        <Link className="underline" to="/auth/forgot">
          Forgot password?
        </Link>
      </div>
      <div className="mt-2 text-sm text-muted-foreground">
        No account?{' '}
        <Link className="underline" to="/auth/signup">
          Sign up
        </Link>
      </div>
    </AuthPageFrame>
  )
}
