import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Card } from '../../components/ui/Layout'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'
import { dashboardPath } from '../../lib/utils'
import { passwordRule } from '../../lib/validation'

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(120, 'The name is too long.'),
    email: z
      .string()
      .min(1, 'Please enter your email address.')
      .email('Please enter a valid email address.'),
    role: z.enum(['student', 'instructor']),
    headline: z.string().max(120, 'Keep the headline under 120 characters.').optional(),
    password: passwordRule,
    password_confirmation: z.string().min(1, 'Please repeat the password.'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
type FormValues = z.infer<typeof registerSchema>

export default function Register() {
  useDocumentTitle('Create an account')
  const { register: signUp } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'student' },
  })

  const role = useWatch({ control, name: 'role' })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      const user = await signUp({
        ...values,
        headline: values.role === 'instructor' ? values.headline : undefined,
      })
      toast.success('Your account has been created.')
      navigate(dashboardPath[user.role], { replace: true })
    } catch (e) {
      setFormError(
        applyServerErrors(e, setError, ['name', 'email', 'password', 'role', 'headline']),
      )
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <h1 className="mb-2 text-center text-3xl font-bold">Create your account</h1>
      <p className="mb-6 text-center text-sm text-slate-600">
        Join as a student to book courses or as an instructor to teach.
      </p>
      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError && <Alert kind="error">{formError}</Alert>}
          <Input
            label="Full name"
            autoComplete="name"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={errors.email?.message}
            {...register('email')}
          />
          <Select
            label="I want to join as"
            required
            error={errors.role?.message}
            {...register('role')}
          >
            <option value="student">Student – book courses</option>
            <option value="instructor">Instructor – publish courses</option>
          </Select>
          {role === 'instructor' && (
            <Input
              label="Professional headline"
              hint="For example: Senior software engineer"
              error={errors.headline?.message}
              {...register('headline')}
            />
          )}
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters with upper and lower case letters and a number."
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            error={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Create account
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-navy-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
