import { expect, test } from '@playwright/test'
import { demo, login } from './helpers'

test.describe('public website', () => {
  test('home page shows real statistics and featured courses', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('book your seat')
    await expect(page.getByRole('region', { name: 'Platform statistics' })).toContainText(
      'Published courses',
    )
    await expect(page.getByRole('heading', { name: 'Newest courses' })).toBeVisible()
    await expect(page.locator('article').first()).toBeVisible()
  })

  test('course catalogue supports search, filters and an empty state', async ({ page }) => {
    await page.goto('/courses')
    await expect(page.locator('article').first()).toBeVisible()

    await page.getByLabel('Search').fill('python')
    await expect(page).toHaveURL(/search=python/)
    await expect(page.locator('article').first()).toContainText(/python/i)

    await page.getByLabel('Search').fill('zzzz-no-such-course')
    await expect(page.getByText('No courses match your search')).toBeVisible()

    await page.getByRole('button', { name: 'Clear all filters' }).click()
    await expect(page.locator('article').first()).toBeVisible()
  })

  test('unpublished courses are not reachable by guests', async ({ page }) => {
    await page.goto('/courses/this-course-does-not-exist')
    await expect(page.getByText(/does not exist or is no longer available/i)).toBeVisible()
  })

  test('newsletter subscription validates and stores the e-mail', async ({ page }) => {
    await page.goto('/')
    const email = page.getByLabel('Email address')
    await email.fill('invalid')
    await page.getByRole('button', { name: 'Subscribe' }).click()
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible()

    await email.fill(`e2e-${Date.now()}@example.com`)
    await page.getByRole('button', { name: 'Subscribe' }).click()
    await expect(page.getByRole('status').filter({ hasText: /subscri|thank/i })).toBeVisible()
  })

  test('unknown URLs show the 404 page', async ({ page }) => {
    await page.goto('/definitely/not/a/page')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })

  test('mobile layout: the menu opens and navigates', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page
      .getByRole('navigation', { name: 'Mobile' })
      .getByRole('link', { name: 'Courses' })
      .click()
    await expect(page).toHaveURL(/\/courses$/)
    // no horizontal scrolling on a phone
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
})

test.describe('authentication and access control', () => {
  test('wrong password shows an error and stays on the login page', async ({ page }) => {
    await login(page, demo.student, 'Wrong-Password1')
    await expect(page.getByText(/invalid email or password/i).first()).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('suspended accounts cannot log in', async ({ page }) => {
    await login(page, demo.suspended)
    await expect(page.getByText(/suspended/i).first()).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('guests are redirected to login and sent back after signing in', async ({ page }) => {
    await page.goto('/student/bookings')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fstudent%2Fbookings/)
    await page.getByLabel('Email').fill(demo.student)
    await page.getByLabel('Password').fill(demo.password)
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await expect(page).toHaveURL(/\/student\/bookings$/)
    await expect(page.getByRole('heading', { name: 'My bookings' })).toBeVisible()
  })

  test('a student cannot open the admin or instructor areas', async ({ page }) => {
    await login(page, demo.student)
    await expect(page).toHaveURL(/\/student$/)
    await page.goto('/admin/users')
    await expect(page.getByText(/do not have access/i)).toBeVisible()
    await page.goto('/instructor/courses')
    await expect(page.getByText(/do not have access/i)).toBeVisible()
  })

  test('the API rejects a student calling an admin endpoint (403)', async ({ page }) => {
    await login(page, demo.student)
    await expect(page).toHaveURL(/\/student$/)
    const status = await page.evaluate(
      async () =>
        (await fetch('/api/admin/users', { headers: { Accept: 'application/json' } })).status,
    )
    expect(status).toBe(403)
  })

  test('logging out ends the session', async ({ page }) => {
    await login(page, demo.student)
    await expect(page).toHaveURL(/\/student$/)
    await page
      .getByRole('button', { name: /log out/i })
      .first()
      .click()
    await expect(page).toHaveURL('/')
    await page.goto('/student')
    await expect(page).toHaveURL(/\/login/)
  })
})
