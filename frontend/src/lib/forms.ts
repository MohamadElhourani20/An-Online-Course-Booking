import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toApiError } from '../api/client'

/**
 * Copies Laravel validation errors (422 `errors`) onto the matching form fields.
 * Returns a general message when the error is not tied to a field.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: string[],
): string | null {
  const apiError = toApiError(error)
  let attached = false

  for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
    if (knownFields.includes(field) && messages[0]) {
      setError(field as Path<T>, { type: 'server', message: messages[0] })
      attached = true
    }
  }

  if (apiError.status === 422 && attached) return null
  return apiError.message
}
