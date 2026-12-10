import { z } from 'zod'

/** Same rules as the Laravel `Password::min(8)->letters()->mixedCase()->numbers()` rule. */
export const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[a-z]/, 'Include a lowercase letter.')
  .regex(/[A-Z]/, 'Include an uppercase letter.')
  .regex(/\d/, 'Include a number.')

export const emailRule = z
  .string()
  .min(1, 'Please enter your email address.')
  .email('Please enter a valid email address.')
