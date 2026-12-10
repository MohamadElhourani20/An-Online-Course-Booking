import { describe, expect, it } from 'vitest'
import { emailRule, passwordRule } from './validation'

describe('passwordRule (mirrors the Laravel rule)', () => {
  it('accepts a strong password', () => {
    expect(passwordRule.safeParse('Password@123').success).toBe(true)
  })

  it.each([
    ['short', 'Ab1'],
    ['no uppercase', 'password123'],
    ['no lowercase', 'PASSWORD123'],
    ['no number', 'PasswordOnly'],
  ])('rejects a password with %s', (_name, value) => {
    expect(passwordRule.safeParse(value).success).toBe(false)
  })
})

describe('emailRule', () => {
  it('accepts valid and rejects invalid addresses', () => {
    expect(emailRule.safeParse('student1@example.com').success).toBe(true)
    expect(emailRule.safeParse('not-an-email').success).toBe(false)
    expect(emailRule.safeParse('').success).toBe(false)
  })
})
