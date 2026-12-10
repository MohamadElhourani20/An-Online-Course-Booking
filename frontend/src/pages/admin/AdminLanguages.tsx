import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { Language } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Alert, EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Checkbox, Input } from '../../components/ui/Form'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter a name.').max(60),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2,3}(-[a-z]{2,4})?$/, 'Use a language code such as "en" or "pt-br".'),
  is_active: z.boolean(),
})
type FormValues = z.infer<typeof schema>

function LanguageForm({
  language,
  onSaved,
  onClose,
}: {
  language: Language | null
  onSaved: () => void
  onClose: () => void
}) {
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: language?.name ?? '',
      code: language?.code ?? '',
      is_active: language?.is_active ?? true,
    },
  })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await adminApi.saveLanguage(values, language?.id)
      toast.success(language ? 'Language updated.' : 'Language created.')
      onSaved()
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['name', 'code', 'is_active']))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && <Alert kind="error">{formError}</Alert>}
      <Input label="Name" required error={errors.name?.message} {...register('name')} />
      <Input
        label="Code"
        required
        hint="ISO code, e.g. en, fr, ar"
        error={errors.code?.message}
        {...register('code')}
      />
      <Checkbox label="Available for new courses" {...register('is_active')} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  )
}

export default function AdminLanguages() {
  useDocumentTitle('Languages')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => adminApi.languages(), [])
  const [editing, setEditing] = useState<Language | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Language | null>(null)

  async function remove() {
    if (!deleting) return
    try {
      await adminApi.deleteLanguage(deleting.id)
      toast.success('Language deleted.')
      setDeleting(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setDeleting(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Languages"
        description="Languages in which courses can be taught."
        actions={
          <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" />}>
            New language
          </Button>
        }
      />
      <Card>
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.length > 0 ? (
          <TableWrap>
            <table className="w-full">
              <thead className="bg-navy-50">
                <tr>
                  <th className={th}>Name</th>
                  <th className={th}>Code</th>
                  <th className={th}>Status</th>
                  <th className={th}>Courses</th>
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {data.map((l) => (
                  <tr key={l.id}>
                    <td className={`${td} font-medium text-navy-900`}>{l.name}</td>
                    <td className={td}>{l.code}</td>
                    <td className={td}>
                      <Badge tone={l.is_active ? 'green' : 'gray'}>
                        {l.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className={td}>{l.courses_count ?? 0}</td>
                    <td className={td}>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(l)}
                          aria-label={`Edit ${l.name}`}
                          icon={<Pencil className="size-3.5" />}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleting(l)}
                          aria-label={`Delete ${l.name}`}
                        >
                          <Trash2 className="size-3.5 text-red-600" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <EmptyState title="No languages yet" />
        )}
      </Card>

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'New language' : 'Edit language'}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <LanguageForm
            key={editing === 'new' ? 'new' : editing.id}
            language={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              void reload()
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete language"
        danger
        confirmLabel="Delete"
        message={
          <>
            <p className="mb-2 font-medium">{deleting?.name}</p>
            <p>Languages used by courses cannot be deleted – deactivate them instead.</p>
          </>
        }
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
