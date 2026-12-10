import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { instructorApi, publicApi } from '../../api/services'
import type { Course } from '../../api/types'
import { CourseStatusBadge } from '../../components/course/CourseBits'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Alert, ErrorState, Spinner } from '../../components/ui/Feedback'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/Form'
import { Card, CardHeader, PageHeader } from '../../components/ui/Layout'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'

const MAX_IMAGE = 2 * 1024 * 1024

const intField = (label: string, min: number, max: number) =>
  z
    .string()
    .regex(/^\d+$/, `${label} must be a whole number.`)
    .refine(
      (v) => Number(v) >= min && Number(v) <= max,
      `${label} must be between ${min} and ${max}.`,
    )

const schema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, 'The title must have at least 5 characters.')
      .max(150, 'The title is too long.'),
    summary: z
      .string()
      .trim()
      .min(10, 'The summary must have at least 10 characters.')
      .max(300, 'Keep the summary under 300 characters.'),
    description: z
      .string()
      .trim()
      .min(30, 'The description must have at least 30 characters.')
      .max(10000),
    category_id: z.string().min(1, 'Please choose a category.'),
    language_id: z.string().min(1, 'Please choose a language.'),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    start_date: z.string().min(1, 'Please choose a start date.'),
    end_date: z.string().min(1, 'Please choose an end date.'),
    duration_hours: intField('Duration', 1, 1000),
    capacity: intField('Capacity', 1, 10000),
    enrollment_open: z.boolean(),
  })
  .refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, {
    path: ['end_date'],
    message: 'The end date cannot be before the start date.',
  })
type FormValues = z.infer<typeof schema>

const fields = [
  'title',
  'summary',
  'description',
  'category_id',
  'language_id',
  'level',
  'start_date',
  'end_date',
  'duration_hours',
  'capacity',
  'enrollment_open',
  'image',
]

const today = () => new Date().toISOString().slice(0, 10)

function toDefaults(c?: Course): FormValues {
  return {
    title: c?.title ?? '',
    summary: c?.summary ?? '',
    description: c?.description ?? '',
    category_id: c?.category ? String(c.category.id) : '',
    language_id: c?.language ? String(c.language.id) : '',
    level: c?.level ?? 'beginner',
    start_date: c?.start_date ?? '',
    end_date: c?.end_date ?? '',
    duration_hours: c ? String(c.duration_hours) : '',
    capacity: c ? String(c.capacity) : '',
    enrollment_open: c?.enrollment_open ?? true,
  }
}

function EditorForm({ course }: { course?: Course }) {
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useAsync(() => publicApi.categories(), [])
  const languages = useAsync(() => publicApi.languages(), [])
  const [file, setFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  // Published courses only allow schedule / capacity / enrollment changes (same rule as the API).
  const locked = course?.status === 'published'
  const pending = course?.status === 'pending'

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toDefaults(course) })

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  function onFile(f: File | undefined) {
    setFileError(null)
    if (!f) return setFile(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      setFileError('The image must be a JPG, PNG or WebP file.')
      return setFile(null)
    }
    if (f.size > MAX_IMAGE) {
      setFileError('The image must not be larger than 2 MB.')
      return setFile(null)
    }
    setFile(f)
    setRemoveImage(false)
  }

  async function onSubmit(values: FormValues) {
    setFormError(null)
    const body = new FormData()
    for (const [key, value] of Object.entries(values)) {
      if (typeof value === 'boolean') body.append(key, value ? '1' : '0')
      else body.append(key, value)
    }
    if (file) body.append('image', file)
    if (removeImage && !file) body.append('remove_image', '1')

    try {
      const saved = course
        ? await instructorApi.update(course.id, body)
        : await instructorApi.create(body)
      toast.success(
        course
          ? 'Course updated.'
          : 'Course created as a draft. Submit it for approval when ready.',
      )
      navigate(`/instructor/courses?highlight=${saved.id}`)
    } catch (e) {
      setFormError(applyServerErrors(e, setError, fields))
    }
  }

  const shownImage = preview ?? (!removeImage ? course?.image_url : null)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {formError && <Alert kind="error">{formError}</Alert>}
      {course?.status === 'rejected' && course.rejection_reason && (
        <Alert kind="warning">
          <strong>Rejected by the administrator:</strong> {course.rejection_reason}. Edit the course
          and submit it again.
        </Alert>
      )}
      {locked && (
        <Alert kind="info">
          This course is published. You can change its schedule, capacity and enrollment status.
          Unpublish it to edit the other details.
        </Alert>
      )}
      {pending && (
        <Alert kind="info">This course is awaiting approval and cannot be edited right now.</Alert>
      )}

      <Card>
        <CardHeader title="Course details" />
        <fieldset disabled={locked || pending} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Input
            label="Title"
            required
            className="sm:col-span-2"
            error={errors.title?.message}
            {...register('title')}
          />
          <Textarea
            label="Short summary"
            required
            rows={2}
            className="sm:col-span-2"
            hint="Shown on the course card (max 300 characters)."
            error={errors.summary?.message}
            {...register('summary')}
          />
          <Textarea
            label="Full description"
            required
            rows={7}
            className="sm:col-span-2"
            error={errors.description?.message}
            {...register('description')}
          />
          <Select
            label="Category"
            required
            error={errors.category_id?.message}
            {...register('category_id')}
          >
            <option value="">Select…</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            label="Language"
            required
            error={errors.language_id?.message}
            {...register('language_id')}
          >
            <option value="">Select…</option>
            {languages.data?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
          <Select label="Level" required error={errors.level?.message} {...register('level')}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
          <Input
            label="Duration (hours)"
            type="number"
            min={1}
            inputMode="numeric"
            required
            error={errors.duration_hours?.message}
            {...register('duration_hours')}
          />
        </fieldset>
      </Card>

      <Card>
        <CardHeader title="Schedule and capacity" />
        <fieldset disabled={pending} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Input
            label="Start date"
            type="date"
            min={course ? undefined : today()}
            required
            error={errors.start_date?.message}
            {...register('start_date')}
          />
          <Input
            label="End date"
            type="date"
            required
            error={errors.end_date?.message}
            {...register('end_date')}
          />
          <Input
            label="Capacity (seats)"
            type="number"
            min={1}
            inputMode="numeric"
            required
            error={errors.capacity?.message}
            {...register('capacity')}
          />
          <div className="flex items-end pb-2">
            <Checkbox label="Enrollment is open" {...register('enrollment_open')} />
          </div>
        </fieldset>
      </Card>

      <Card>
        <CardHeader title="Course image" />
        <fieldset disabled={locked || pending} className="space-y-3 p-4 sm:p-5">
          {shownImage && (
            <img
              src={shownImage}
              alt="Course preview"
              className="h-40 w-full max-w-sm rounded-lg object-cover"
            />
          )}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-navy-200 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-navy-50">
              <ImagePlus className="size-4" aria-hidden />
              {shownImage ? 'Replace image' : 'Upload image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
            {(course?.image_url || file) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setFile(null)
                  setRemoveImage(true)
                }}
                icon={<Trash2 className="size-4" />}
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            JPG, PNG or WebP · max 2 MB · at least 300 × 150 px.
          </p>
          {fileError && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {fileError}
            </p>
          )}
        </fieldset>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" loading={isSubmitting} disabled={pending}>
          {course ? 'Save changes' : 'Create course'}
        </Button>
        <ButtonLink to="/instructor/courses" variant="outline" size="lg">
          Cancel
        </ButtonLink>
      </div>
    </form>
  )
}

export default function CourseEditor() {
  const { id } = useParams()
  const editing = Boolean(id)
  useDocumentTitle(editing ? 'Edit course' : 'New course')
  const { data, loading, error, reload } = useAsync(
    () => (id ? instructorApi.course(id) : Promise.resolve(undefined)),
    [id],
  )

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={editing ? 'Edit course' : 'Create a course'}
        description={
          editing
            ? undefined
            : 'New courses start as drafts. Submit them for approval when you are ready.'
        }
        actions={data ? <CourseStatusBadge status={data.status} /> : undefined}
      />
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <EditorForm key={data?.id ?? 'new'} course={data} />
      )}
    </div>
  )
}
