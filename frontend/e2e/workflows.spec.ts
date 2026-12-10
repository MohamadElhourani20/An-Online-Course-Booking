import { expect, test, type Browser, type Page } from '@playwright/test'
import { demo, isoDate, login, uniqueSuffix } from './helpers'

/**
 * The three role workflows of the system, executed end to end against the real
 * API and database. The tests run in order and share one new course:
 *
 *   instructor creates + submits  ->  admin approves  ->  instructor publishes
 *   ->  new student registers, books and cancels.
 */
test.describe.configure({ mode: 'serial' })

const suffix = uniqueSuffix()
const courseTitle = `E2E Workflow Course ${suffix}`
const studentEmail = `e2e.student.${suffix}@example.com`

async function asUser<T>(browser: Browser, email: string, fn: (page: Page) => Promise<T>) {
  const context = await browser.newContext()
  const page = await context.newPage()
  try {
    await login(page, email)
    return await fn(page)
  } finally {
    await context.close()
  }
}

test('instructor: creates a course (validation first) and submits it for approval', async ({
  browser,
}) => {
  await asUser(browser, demo.instructor, async (page) => {
    await expect(page).toHaveURL(/\/instructor$/)
    await expect(page.getByRole('heading', { name: /welcome/i })).toBeVisible()

    await page.goto('/instructor/courses/new')
    // client-side validation
    await page.getByRole('button', { name: 'Create course' }).click()
    await expect(page.getByText('The title must have at least 5 characters.')).toBeVisible()
    await expect(page.getByText('Please choose a category.')).toBeVisible()

    await page.getByLabel('Title').fill(courseTitle)
    await page
      .getByLabel('Short summary')
      .fill('A course created by the automated end to end test.')
    await page
      .getByLabel('Full description')
      .fill('This description is long enough to satisfy the validation rules of the form.')
    await page.getByLabel('Category').selectOption({ index: 1 })
    await page.getByLabel('Language').selectOption({ index: 1 })
    await page.getByLabel('Level').selectOption('intermediate')
    await page.getByLabel('Duration (hours)').fill('12')
    await page.getByLabel('Start date').fill(isoDate(20))
    await page.getByLabel('End date').fill(isoDate(50))
    await page.getByLabel('Capacity (seats)').fill('2')
    await page.getByRole('button', { name: 'Create course' }).click()

    await expect(page).toHaveURL(/\/instructor\/courses\?highlight=/)
    const row = page.getByRole('row').filter({ hasText: courseTitle })
    await expect(row).toContainText('Draft')

    await row.getByRole('button', { name: 'Submit' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click()
    await expect(row).toContainText('Pending approval')
    // a pending course is locked: no Edit button
    await expect(row.getByRole('link', { name: /^Edit/ })).toHaveCount(0)
  })
})

test('the course is NOT visible to the public before approval', async ({ page }) => {
  await page.goto(`/courses?search=${encodeURIComponent(courseTitle)}`)
  await expect(page.getByText('No courses match your search')).toBeVisible()
})

test('admin: rejects with a reason, then approves after the instructor resubmits', async ({
  browser,
}) => {
  await asUser(browser, demo.admin, async (page) => {
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible()

    await page.goto('/admin/courses?status=pending')
    const row = page.getByRole('row').filter({ hasText: courseTitle })
    await expect(row).toBeVisible()

    // reject (reason is mandatory)
    await row.getByRole('button', { name: `Reject ${courseTitle}` }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Reject course' }).click()
    await expect(dialog.getByText('Please enter at least 5 characters.')).toBeVisible()
    await dialog.getByLabel(/reason/i).fill('Please add more detail to the description.')
    await dialog.getByRole('button', { name: 'Reject course' }).click()
    await expect(page.getByRole('row').filter({ hasText: courseTitle })).toHaveCount(0)
  })

  // the instructor sees the reason and re-submits
  await asUser(browser, demo.instructor, async (page) => {
    await page.goto('/instructor/courses')
    const row = page.getByRole('row').filter({ hasText: courseTitle })
    await expect(row).toContainText('Rejected')
    await expect(row).toContainText('Please add more detail to the description.')
    await row.getByRole('button', { name: 'Submit' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click()
    await expect(row).toContainText('Pending approval')
  })

  await asUser(browser, demo.admin, async (page) => {
    await page.goto('/admin/courses?status=pending')
    const row = page.getByRole('row').filter({ hasText: courseTitle })
    await row.getByRole('button', { name: `Approve ${courseTitle}` }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click()
    await page.getByLabel('Status').selectOption('approved')
    await expect(page.getByRole('row').filter({ hasText: courseTitle })).toContainText('Approved')
  })
})

test('instructor: publishes the approved course and it appears in the catalogue', async ({
  browser,
  page,
}) => {
  await asUser(browser, demo.instructor, async (p) => {
    await p.goto('/instructor/courses')
    const row = p.getByRole('row').filter({ hasText: courseTitle })
    await expect(row).toContainText('Approved')
    await row.getByRole('button', { name: 'Publish' }).click()
    await p.getByRole('dialog').getByRole('button', { name: 'Publish' }).click()
    await expect(row).toContainText('Published')
  })

  await page.goto(`/courses?search=${encodeURIComponent(courseTitle)}`)
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article')).toContainText('0/2 enrolled')
})

test('student: registers, books the course, is blocked from a duplicate, and cancels', async ({
  page,
  browser,
}) => {
  // register with validation
  await page.goto('/register')
  await page.getByLabel('Full name').fill('E2E Student')
  await page.getByLabel('Email').fill(studentEmail)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('weak')
  await page.getByLabel('Confirm password').fill('weak')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible()
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('Password@123')
  await page.getByLabel('Confirm password').fill('Password@123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/student$/)

  // find and book the course
  await page.goto(`/courses?search=${encodeURIComponent(courseTitle)}`)
  await page.locator('article').getByRole('link', { name: courseTitle }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(courseTitle)
  await page.getByRole('button', { name: 'Book my seat' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page.getByText('Booking confirmed')).toBeVisible()
  const reference =
    (await page.getByText(/^Reference:/).textContent())?.replace('Reference:', '').trim() ?? ''
  expect(reference).toMatch(/^BK-[A-Z0-9]{8}$/)

  // the booking is in the history and the seat counter went up
  await page.goto('/student/bookings')
  const row = page.getByRole('row').filter({ hasText: reference })
  await expect(row).toContainText(courseTitle)
  await expect(row).toContainText('confirmed')

  // duplicate booking is rejected by the API (the UI no longer offers the button)
  const duplicate = await page.evaluate(async (title) => {
    const list = await (await fetch(`/api/courses?search=${encodeURIComponent(title)}`)).json()
    const xsrf = decodeURIComponent(
      document.cookie
        .split('; ')
        .find((c) => c.startsWith('XSRF-TOKEN='))
        ?.split('=')[1] ?? '',
    )
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-XSRF-TOKEN': xsrf,
      },
      body: JSON.stringify({ course_id: list.data[0].id }),
    })
    return { status: res.status, body: await res.json() }
  }, courseTitle)
  expect(duplicate.status).toBe(409)

  // a second student takes the last seat; a third is refused (capacity = 2)
  for (const email of [demo.student, 'student2@example.com']) {
    await asUser(browser, email, async (p) => {
      await p.goto(`/courses?search=${encodeURIComponent(courseTitle)}`)
      await p.locator('article').getByRole('link', { name: courseTitle }).click()
      const book = p.getByRole('button', { name: 'Book my seat' })
      if (email === demo.student) {
        await book.click()
        await p.getByRole('dialog').getByRole('button', { name: 'Confirm booking' }).click()
        await expect(p.getByText('Booking confirmed')).toBeVisible()
      } else {
        await expect(p.getByRole('button', { name: 'Fully booked' })).toBeDisabled()
      }
    })
  }

  // cancel the first booking
  await page.goto('/student/bookings')
  await page
    .getByRole('row')
    .filter({ hasText: reference })
    .getByRole('button', { name: 'Cancel' })
    .click()
  await page
    .getByRole('dialog')
    .getByLabel(/reason/i)
    .fill('Schedule conflict')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel booking' }).click()
  await expect(page.getByRole('row').filter({ hasText: reference })).toContainText('cancelled')
})

test('instructor sees the enrolled students and the student receives notifications', async ({
  browser,
  page,
}) => {
  await asUser(browser, demo.instructor, async (p) => {
    await p.goto('/instructor/courses')
    await p
      .getByRole('row')
      .filter({ hasText: courseTitle })
      .getByRole('link', { name: /^Students/ })
      .click()
    await expect(p.getByRole('heading', { name: courseTitle })).toBeVisible()
    await expect(p.getByRole('table')).toContainText(demo.student)
    await expect(p.getByRole('table')).not.toContainText(studentEmail) // cancelled
  })

  await login(page, studentEmail)
  await page.goto('/notifications')
  await expect(page.getByText(/booking/i).first()).toBeVisible()
})

test('admin: sees the booking in reports, manages categories and suspends / reactivates a user', async ({
  browser,
}) => {
  await asUser(browser, demo.admin, async (page) => {
    await page.goto('/admin/bookings')
    await page.getByLabel('Search').fill(courseTitle)
    await expect(page.getByRole('row').filter({ hasText: studentEmail })).toContainText('cancelled')

    // category CRUD
    const name = `E2E Category ${suffix}`
    await page.goto('/admin/categories')
    await page.getByRole('button', { name: 'New category' }).click()
    await page.getByRole('dialog').getByLabel('Name').fill(name)
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible()
    await page.getByRole('button', { name: `Delete ${name}` }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0)

    // suspend / reactivate the e2e student
    await page.goto('/admin/users')
    await page.getByLabel('Search').fill(studentEmail)
    const row = page.getByRole('row').filter({ hasText: studentEmail })
    await row.getByRole('button', { name: /^Suspend/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Suspend' }).click()
    await expect(row).toContainText('Suspended')
    await row.getByRole('button', { name: /^Reactivate/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Reactivate' }).click()
    await expect(row).toContainText('Active')

    await page.goto('/admin/reports')
    await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible()
    await expect(page.getByRole('img', { name: /Bookings per month/ })).toBeVisible()
  })
})
