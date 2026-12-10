import { expect, type Page } from '@playwright/test'

/** Fictional demo accounts created by `php artisan db:seed` (see docs/INSTALLATION_GUIDE.md). */
export const demo = {
  password: 'Password@123',
  admin: 'admin@example.com',
  instructor: 'instructor1@example.com',
  student: 'student1@example.com',
  suspended: 'suspended@example.com',
}

export async function login(page: Page, email: string, password = demo.password) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  // wait until the login finished (success redirects away from /login; failures are asserted by the caller)
  await Promise.race([
    page.waitForURL((url) => !url.pathname.startsWith('/login')),
    page.getByRole('alert').first().waitFor(),
  ])
}

export async function logout(page: Page) {
  await page
    .getByRole('button', { name: /log out/i })
    .first()
    .click()
  await expect(page).toHaveURL('/')
}

/** YYYY-MM-DD, `days` from today (local time). */
export function isoDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const uniqueSuffix = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`
