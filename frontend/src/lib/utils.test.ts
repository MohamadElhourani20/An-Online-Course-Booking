import { describe, expect, it } from 'vitest'
import {
  capitalize,
  dashboardPath,
  formatDate,
  humanize,
  initials,
  parseDate,
  safeRedirect,
} from './utils'

describe('safeRedirect', () => {
  it('accepts relative in-app paths', () => {
    expect(safeRedirect('/courses/intro?x=1')).toBe('/courses/intro?x=1')
  })

  it.each(['https://evil.example', '//evil.example', 'javascript:alert(1)', '', null, undefined])(
    'rejects %s (open redirect protection)',
    (value) => {
      expect(safeRedirect(value as string | null | undefined)).toBeNull()
    },
  )
})

describe('dates', () => {
  it('parses plain dates as local dates (no timezone shift)', () => {
    const d = parseDate('2027-03-05')
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2027, 2, 5])
  })

  it('formats dates and handles empty values', () => {
    expect(formatDate('2027-03-05')).toBe('5 Mar 2027')
    expect(formatDate(null)).toBe('—')
  })
})

describe('text helpers', () => {
  it('capitalises and humanises', () => {
    expect(capitalize('student')).toBe('Student')
    expect(humanize('course.approved')).toBe('Course approved')
  })

  it('builds initials from the first two words', () => {
    expect(initials('Amina Said Khan')).toBe('AS')
    expect(initials('  ')).toBe('')
  })

  it('maps each role to its dashboard', () => {
    expect(dashboardPath).toEqual({
      student: '/student',
      instructor: '/instructor',
      admin: '/admin',
    })
  })
})
