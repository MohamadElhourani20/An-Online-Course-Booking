import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { authApi } from '../../api/services'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Feedback'
import { Input } from '../../components/ui/Form'
import { Card } from '../../components/ui/Layout'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'

const schema = z.object({
  email: z
    .string()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.'),
})
type FormValues = z.infer<typeof schema>

export default function ForgotPassword() {
  useDocumentTitle('Forgot password')
  const [done, setDone] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit({ email }: FormValues) {
    setFormError(null)
    try {
      const res = await authApi.forgotPassword(email)
      setDone(res.message)
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['email']))
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <h1 className="mb-2 text-center text-3xl font-bold">Forgot your password?</h1>
      <p className="mb-6 text-center text-sm text-slate-600">
        Enter your email address and we will send you a link to choose a new password.
      </p>
      <Card className="p-6">
        {done ? (
          <Alert kind="success">{done}</Alert>
        ) : (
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
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Send reset link
            </Button>
          </form>
        )}
      </Card>
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-semibold text-navy-700 hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  )
}
