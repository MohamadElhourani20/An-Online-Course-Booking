import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Feedback'
import { Checkbox, Input } from '../../components/ui/Form'
import { Card } from '../../components/ui/Layout'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'
import { dashboardPath, safeRedirect } from '../../lib/utils'

const schema = z.object({
  email: z
    .string()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
  remember: z.boolean().optional(),
})
type FormValues = z.infer<typeof schema>

export default function Login() {
  useDocumentTitle('Log in')
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { remember: false } })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      const user = await login(values)
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`)
      navigate(safeRedirect(params.get('redirect')) ?? dashboardPath[user.role], { replace: true })
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['email', 'password']))
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <h1 className="mb-2 text-center text-3xl font-bold">Log in</h1>
      <p className="mb-6 text-center text-sm text-slate-600">
        Access your courses, bookings and dashboard.
      </p>
      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError && <Alert kind="error">{formError}</Alert>}
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex items-center justify-between">
            <Checkbox label="Remember me" {...register('remember')} />
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-navy-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Log in
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{' '}
        <Link to="/register" className="font-semibold text-navy-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
