import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { Category } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Alert, EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Input, Textarea } from '../../components/ui/Form'
import { Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter a name (at least 2 characters).')
    .max(80, 'The name is too long.'),
  description: z.string().max(255, 'Keep the description under 255 characters.'),
})
type FormValues = z.infer<typeof schema>

function CategoryForm({
  category,
  onSaved,
  onClose,
}: {
  category: Category | null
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
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await adminApi.saveCategory(
        { name: values.name, description: values.description || undefined },
        category?.id,
      )
      toast.success(category ? 'Category updated.' : 'Category created.')
      onSaved()
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['name', 'description']))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && <Alert kind="error">{formError}</Alert>}
      <Input label="Name" required error={errors.name?.message} {...register('name')} />
      <Textarea
        label="Description"
        rows={3}
        error={errors.description?.message}
        {...register('description')}
      />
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

export default function AdminCategories() {
  useDocumentTitle('Categories')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => adminApi.categories(), [])
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  async function remove() {
    if (!deleting) return
    try {
      await adminApi.deleteCategory(deleting.id)
      toast.success('Category deleted.')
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
        title="Categories"
        description="Group courses by subject."
        actions={
          <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" />}>
            New category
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
                  <th className={th}>Description</th>
                  <th className={th}>Courses</th>
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {data.map((c) => (
                  <tr key={c.id}>
                    <td className={`${td} font-medium text-navy-900`}>{c.name}</td>
                    <td className={td}>{c.description ?? '—'}</td>
                    <td className={td}>{c.courses_count ?? 0}</td>
                    <td className={td}>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(c)}
                          aria-label={`Edit ${c.name}`}
                          icon={<Pencil className="size-3.5" />}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleting(c)}
                          aria-label={`Delete ${c.name}`}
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
          <EmptyState title="No categories yet" />
        )}
      </Card>

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'New category' : 'Edit category'}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <CategoryForm
            key={editing === 'new' ? 'new' : editing.id}
            category={editing === 'new' ? null : editing}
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
        title="Delete category"
        danger
        confirmLabel="Delete"
        message={
          <>
            <p className="mb-2 font-medium">{deleting?.name}</p>
            <p>Categories that still contain courses cannot be deleted.</p>
          </>
        }
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
