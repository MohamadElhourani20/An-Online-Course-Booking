import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { authApi } from '../../api/services'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Feedback'
import { Input, Textarea } from '../../components/ui/Form'
import { Card, CardHeader, PageHeader } from '../../components/ui/Layout'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'
import { emailRule, passwordRule } from '../../lib/validation'

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: emailRule,
  phone: z
    .string()
    .regex(/^[0-9+()\-\s]{6,30}$/, 'Enter a valid phone number.')
    .or(z.literal('')),
  bio: z.string().max(2000, 'The bio is too long.'),
  headline: z.string().max(120),
  expertise: z.string().max(255),
  website: z.string().url('Enter a full URL, e.g. https://example.com').or(z.literal('')),
})
type ProfileValues = z.infer<typeof profileSchema>

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Please enter your current password.'),
    password: passwordRule,
    password_confirmation: z.string().min(1, 'Please repeat the new password.'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
type PasswordValues = z.infer<typeof passwordSchema>

function ProfileForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const isInstructor = user?.role === 'instructor'

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      bio: user?.bio ?? '',
      headline: user?.instructor_profile?.headline ?? '',
      expertise: user?.instructor_profile?.expertise ?? '',
      website: user?.instructor_profile?.website ?? '',
    },
  })

  async function onSubmit(values: ProfileValues) {
    setFormError(null)
    try {
      const payload = isInstructor
        ? values
        : { name: values.name, email: values.email, phone: values.phone, bio: values.bio }
      setUser(await authApi.updateProfile(payload))
      toast.success('Your profile has been updated.')
    } catch (e) {
      setFormError(
        applyServerErrors(e, setError, [
          'name',
          'email',
          'phone',
          'bio',
          'headline',
          'expertise',
          'website',
        ]),
      )
    }
  }

  return (
    <Card>
      <CardHeader title="Personal information" />
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
      >
        {formError && (
          <Alert kind="error" className="sm:col-span-2">
            {formError}
          </Alert>
        )}
        <Input label="Full name" required error={errors.name?.message} {...register('name')} />
        <Input
          label="Email"
          type="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <Input label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        {isInstructor && (
          <Input
            label="Professional headline"
            error={errors.headline?.message}
            {...register('headline')}
          />
        )}
        {isInstructor && (
          <Input label="Expertise" error={errors.expertise?.message} {...register('expertise')} />
        )}
        {isInstructor && (
          <Input
            label="Website"
            type="url"
            error={errors.website?.message}
            {...register('website')}
          />
        )}
        <Textarea
          label="About me"
          className="sm:col-span-2"
          error={errors.bio?.message}
          {...register('bio')}
        />
        <div className="sm:col-span-2">
          <Button type="submit" loading={isSubmitting}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  )
}

function PasswordForm() {
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) })

  async function onSubmit(values: PasswordValues) {
    setFormError(null)
    try {
      await authApi.updatePassword(values)
      toast.success('Your password has been changed.')
      reset()
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['current_password', 'password']))
    }
  }

  return (
    <Card>
      <CardHeader title="Change password" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-4 sm:p-5">
        {formError && <Alert kind="error">{formError}</Alert>}
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.current_password?.message}
          {...register('current_password')}
        />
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
        <Button type="submit" loading={isSubmitting}>
          Update password
        </Button>
      </form>
    </Card>
  )
}

export default function Profile() {
  useDocumentTitle('My profile')
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="My profile" description="Update your personal details and password." />
      <ProfileForm />
      <PasswordForm />
    </div>
  )
}
