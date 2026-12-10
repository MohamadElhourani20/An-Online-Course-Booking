import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { User } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Alert, EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { applyServerErrors } from '../../lib/forms'
import { capitalize, formatDateTime } from '../../lib/utils'
import { emailRule, passwordRule } from '../../lib/validation'

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter a name.').max(120),
  email: emailRule,
  role: z.enum(['student', 'instructor', 'admin']),
  phone: z
    .string()
    .regex(/^[0-9+()\-\s]{6,30}$/, 'Enter a valid phone number.')
    .or(z.literal('')),
  password: z.string(),
})
type FormValues = z.infer<typeof schema>

function UserForm({
  user,
  onSaved,
  onClose,
}: {
  user: User | null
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
    resolver: zodResolver(
      schema.refine((v) => (user && !v.password) || passwordRule.safeParse(v.password).success, {
        path: ['password'],
        message: 'Use 8+ characters with upper and lower case letters and a number.',
      }),
    ),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'student',
      phone: user?.phone ?? '',
      password: '',
    },
  })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    const payload = {
      ...values,
      password: values.password || undefined,
      phone: values.phone || undefined,
    }
    try {
      if (user) await adminApi.updateUser(user.id, payload)
      else await adminApi.createUser(payload)
      toast.success(user ? 'User updated.' : 'User created.')
      onSaved()
    } catch (e) {
      setFormError(applyServerErrors(e, setError, ['name', 'email', 'role', 'phone', 'password']))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && <Alert kind="error">{formError}</Alert>}
      <Input label="Full name" required error={errors.name?.message} {...register('name')} />
      <Input
        label="Email"
        type="email"
        required
        error={errors.email?.message}
        {...register('email')}
      />
      <Select label="Role" required error={errors.role?.message} {...register('role')}>
        <option value="student">Student</option>
        <option value="instructor">Instructor</option>
        <option value="admin">Administrator</option>
      </Select>
      <Input label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
      <Input
        label={user ? 'New password (leave empty to keep)' : 'Password'}
        type="password"
        autoComplete="new-password"
        required={!user}
        error={errors.password?.message}
        {...register('password')}
      />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {user ? 'Save changes' : 'Create user'}
        </Button>
      </div>
    </form>
  )
}

type Pending = { kind: 'suspend' | 'reactivate' | 'delete'; user: User }

export default function AdminUsers() {
  useDocumentTitle('Users')
  const toast = useToast()
  const { user: me } = useAuth()
  const [page, setPage] = useState(1)
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [editing, setEditing] = useState<User | 'new' | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  const { data, loading, error, reload } = useAsync(
    () => adminApi.users({ page, role, status, search: debounced }),
    [page, role, status, debounced],
  )

  async function confirm() {
    if (!pending) return
    try {
      if (pending.kind === 'suspend') await adminApi.suspendUser(pending.user.id)
      if (pending.kind === 'reactivate') await adminApi.reactivateUser(pending.user.id)
      if (pending.kind === 'delete') await adminApi.deleteUser(pending.user.id)
      toast.success('Done.')
      setPending(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setPending(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Users"
        description="Create, edit, suspend and remove accounts."
        actions={
          <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" />}>
            New user
          </Button>
        }
      />
      <Card>
        <div className="grid gap-4 border-b border-navy-100 p-4 sm:grid-cols-3">
          <Input
            label="Search"
            type="search"
            placeholder="Name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          <Select
            label="Role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="instructor">Instructors</option>
            <option value="admin">Administrators</option>
          </Select>
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>

        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.data.length > 0 ? (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className={th}>Name</th>
                    <th className={th}>Role</th>
                    <th className={th}>Status</th>
                    <th className={th}>Last login</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((u) => (
                    <tr key={u.id}>
                      <td className={td}>
                        <p className="font-medium text-navy-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className={td}>
                        <Badge
                          tone={
                            u.role === 'admin' ? 'red' : u.role === 'instructor' ? 'teal' : 'navy'
                          }
                        >
                          {capitalize(u.role)}
                        </Badge>
                      </td>
                      <td className={td}>
                        <Badge tone={u.status === 'active' ? 'green' : 'yellow'}>
                          {capitalize(u.status)}
                        </Badge>
                      </td>
                      <td className={td}>
                        {u.last_login_at ? formatDateTime(u.last_login_at) : 'Never'}
                      </td>
                      <td className={td}>
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditing(u)}
                            aria-label={`Edit ${u.name}`}
                            icon={<Pencil className="size-3.5" />}
                          >
                            Edit
                          </Button>
                          {u.id !== me?.id &&
                            (u.status === 'active' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPending({ kind: 'suspend', user: u })}
                                aria-label={`Suspend ${u.name}`}
                                icon={<UserX className="size-3.5" />}
                              >
                                Suspend
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPending({ kind: 'reactivate', user: u })}
                                aria-label={`Reactivate ${u.name}`}
                                icon={<UserCheck className="size-3.5" />}
                              >
                                Reactivate
                              </Button>
                            ))}
                          {u.id !== me?.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPending({ kind: 'delete', user: u })}
                              aria-label={`Delete ${u.name}`}
                            >
                              <Trash2 className="size-3.5 text-red-600" aria-hidden />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState title="No users found" description="Try different filters." />
        )}
      </Card>

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Create user' : 'Edit user'}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <UserForm
            key={editing === 'new' ? 'new' : editing.id}
            user={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              void reload()
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending
            ? {
                suspend: 'Suspend account',
                reactivate: 'Reactivate account',
                delete: 'Delete account',
              }[pending.kind]
            : ''
        }
        danger={pending?.kind !== 'reactivate'}
        confirmLabel={pending ? capitalize(pending.kind) : 'Confirm'}
        message={
          pending && (
            <>
              <p className="mb-2 font-medium">{pending.user.name}</p>
              <p>
                {pending.kind === 'suspend' &&
                  'The user will be signed out and will not be able to log in until reactivated.'}
                {pending.kind === 'reactivate' && 'The user will be able to log in again.'}
                {pending.kind === 'delete' &&
                  'The account will be removed and any confirmed bookings of this student will be cancelled. Instructors with confirmed bookings on their courses cannot be deleted.'}
              </p>
            </>
          )
        }
        onConfirm={confirm}
        onClose={() => setPending(null)}
      />
    </div>
  )
}
