import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { authApi } from '../../api/services'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Feedback'
import { Input } from '../../components/ui/Form'
import { Card } from '../../components/ui/Layout'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'
import { passwordRule } from '../../lib/validation'

const schema = z
  .object({
    password: passwordRule,
    password_confirmation: z.string().min(1, 'Please repeat the password.'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
type FormValues = z.infer<typeof schema>

export default function ResetPassword() {
  useDocumentTitle('Reset password')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const toast = useToast()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await authApi.resetPassword({ token, email, ...values })
      toast.success('Your password has been reset. You can now log in.')
      navigate('/login', { replace: true })
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['password']))
    }
  }

  if (!token || !email) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Alert kind="error">
          This password reset link is incomplete. Please request a new one from the{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            forgot password page
          </Link>
          .
        </Alert>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <h1 className="mb-6 text-center text-3xl font-bold">Choose a new password</h1>
      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError && <Alert kind="error">{formError}</Alert>}
          <p className="text-sm text-slate-600">
            Account: <strong>{email}</strong>
          </p>
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters with upper and lower case letters and a number."
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            error={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Reset password
          </Button>
        </form>
      </Card>
    </div>
  )
}
