// Captures real screenshots of the running application (Vite :5173 + Laravel :8000, seeded demo data).
//
//   $env:PW_CHANNEL="msedge"; node scripts/capture-screenshots.mjs
//
// Output: ../screenshots/{public,student,instructor,admin}/*.png (desktop 1366x850 and mobile 390x844).
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = process.env.SHOT_DIR ?? join(here, '..', '..', 'screenshots')
const base = process.env.E2E_BASE_URL ?? 'http://localhost:5173'
const password = 'Password@123' // fictional demo password (see docs/INSTALLATION_GUIDE.md)
const channel = process.env.PW_CHANNEL || undefined

for (const dir of ['public', 'student', 'instructor', 'admin'])
  mkdirSync(join(out, dir), { recursive: true })

const browser = await chromium.launch({ channel })
const desktop = { width: 1366, height: 850 }
const mobile = { width: 390, height: 844 }
let count = 0

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page
    .waitForFunction(() => !document.body.innerText.match(/Loading/i), null, { timeout: 15000 })
    .catch(() => {})
  await page.waitForTimeout(400)
}

async function shot(page, folder, name, { full = true } = {}) {
  await settle(page)
  await page.screenshot({ path: join(out, folder, `${name}.png`), fullPage: full })
  count++
  console.log(`  ${folder}/${name}.png`)
}

async function login(page, email) {
  await page.goto(`${base}/login`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 })
}

async function session(email, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  const page = await context.newPage()
  if (email) await login(page, email)
  return { context, page }
}

// ---------- public ----------
console.log('public')
{
  const { context, page } = await session(null, desktop)
  await page.goto(`${base}/`)
  await shot(page, 'public', '01-home')
  await page.goto(`${base}/courses`)
  await shot(page, 'public', '02-courses')
  await page.goto(`${base}/courses?level=beginner&availability=open&sort=title`)
  await shot(page, 'public', '03-courses-filtered')
  await page.goto(`${base}/courses?search=zzzz-no-such-course`)
  await shot(page, 'public', '04-courses-empty-state')
  const slug = await page.evaluate(
    async () => (await (await fetch('/api/courses?per_page=1')).json()).data[0].slug,
  )
  await page.goto(`${base}/courses/${slug}`)
  await shot(page, 'public', '05-course-detail-guest')
  await page.goto(`${base}/about`)
  await shot(page, 'public', '06-about')
  await page.goto(`${base}/login`)
  await shot(page, 'public', '07-login')
  await page.getByLabel('Email').fill('student1@example.com')
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.getByRole('alert').first().waitFor()
  await shot(page, 'public', '08-login-error')
  await page.goto(`${base}/register`)
  await page.getByRole('button', { name: 'Create account' }).click()
  await shot(page, 'public', '09-register-validation')
  await page.goto(`${base}/forgot-password`)
  await shot(page, 'public', '10-forgot-password')
  await page.goto(`${base}/admin`)
  await shot(page, 'public', '11-protected-route-redirects-to-login')
  await page.goto(`${base}/this-page-does-not-exist`)
  await shot(page, 'public', '12-not-found')
  await context.close()
}

// ---------- mobile (public + student) ----------
console.log('mobile')
{
  const { context, page } = await session(null, mobile)
  await page.goto(`${base}/`)
  await shot(page, 'public', '13-mobile-home')
  await page
    .getByRole('button', { name: /menu/i })
    .first()
    .click()
    .catch(() => {})
  await shot(page, 'public', '14-mobile-menu', { full: false })
  await page.goto(`${base}/courses`)
  await shot(page, 'public', '15-mobile-courses')
  await context.close()
}

// ---------- student ----------
console.log('student')
{
  const { context, page } = await session('student1@example.com', desktop)
  await page.goto(`${base}/student`)
  await shot(page, 'student', '01-dashboard')
  await page.goto(`${base}/student/bookings`)
  await shot(page, 'student', '02-my-bookings')
  await page.goto(`${base}/notifications`)
  await shot(page, 'student', '03-notifications')
  await page.goto(`${base}/profile`)
  await shot(page, 'student', '04-profile')

  // a course this student can still book -> confirmation dialog
  const slug = await page.evaluate(async () => {
    const mine = (await (await fetch('/api/bookings?per_page=50')).json()).data
    const taken = new Set(mine.filter((b) => b.status === 'confirmed').map((b) => b.course.id))
    const list = (await (await fetch('/api/courses?availability=open&per_page=50')).json()).data
    return list.find((c) => !taken.has(c.id))?.slug ?? null
  })
  if (slug) {
    await page.goto(`${base}/courses/${slug}`)
    await shot(page, 'student', '05-course-detail-student')
    const book = page.getByRole('button', { name: /book/i }).first()
    if (await book.isVisible().catch(() => false)) {
      await book.click()
      await page.waitForTimeout(500)
      await shot(page, 'student', '06-booking-confirmation-dialog', { full: false })
      // complete the booking (run against the isolated test database only)
      if (process.env.COMPLETE_BOOKING === '1') {
        await page.getByRole('button', { name: 'Confirm booking' }).click()
        await page
          .getByText(/BK-[A-Z0-9]{8}/)
          .first()
          .waitFor({ timeout: 30000 })
          .catch(() => {})
        await shot(page, 'student', '09-booking-confirmed', { full: false })
      }
    }
  }
  await context.close()

  const m = await session('student1@example.com', mobile)
  await m.page.goto(`${base}/student`)
  await shot(m.page, 'student', '07-mobile-dashboard')
  await m.page.goto(`${base}/student/bookings`)
  await shot(m.page, 'student', '08-mobile-bookings')
  await m.context.close()
}

// ---------- instructor ----------
console.log('instructor')
{
  const { context, page } = await session('instructor1@example.com', desktop)
  await page.goto(`${base}/instructor`)
  await shot(page, 'instructor', '01-dashboard')
  await page.goto(`${base}/instructor/courses`)
  await shot(page, 'instructor', '02-my-courses')
  await page.goto(`${base}/instructor/courses/new`)
  await page
    .getByRole('button', { name: /save|create/i })
    .first()
    .click()
    .catch(() => {})
  await shot(page, 'instructor', '03-course-editor-validation')
  const ids = await page.evaluate(async () => {
    const list = (await (await fetch('/api/instructor/courses?per_page=50')).json()).data
    return {
      draft: list.find((c) => ['draft', 'rejected'].includes(c.status))?.id ?? list[0].id,
      busy: [...list].sort((a, b) => b.seats_taken - a.seats_taken)[0].id,
    }
  })
  await page.goto(`${base}/instructor/courses/${ids.draft}/edit`)
  await shot(page, 'instructor', '04-course-editor')
  await page.goto(`${base}/instructor/courses/${ids.busy}/students`)
  await shot(page, 'instructor', '05-enrolled-students')
  await context.close()

  const m = await session('instructor1@example.com', mobile)
  await m.page.goto(`${base}/instructor/courses`)
  await shot(m.page, 'instructor', '06-mobile-courses')
  await m.context.close()
}

// ---------- admin ----------
console.log('admin')
{
  const { context, page } = await session('admin@example.com', desktop)
  const pages = [
    ['01-dashboard', '/admin'],
    ['02-users', '/admin/users'],
    ['03-courses', '/admin/courses'],
    ['04-courses-pending', '/admin/courses?status=pending'],
    ['05-bookings', '/admin/bookings'],
    ['06-categories', '/admin/categories'],
    ['07-languages', '/admin/languages'],
    ['08-newsletter', '/admin/newsletter'],
    ['09-reports', '/admin/reports'],
    ['10-activity-log', '/admin/activity'],
  ]
  for (const [name, path] of pages) {
    await page.goto(`${base}${path}`)
    await shot(page, 'admin', name)
  }
  // course approval: open the approve dialog of the first pending course (not confirmed)
  await page.goto(`${base}/admin/courses?status=pending`)
  await settle(page)
  const approve = page.getByRole('button', { name: /^Approve / }).first()
  if (await approve.isVisible().catch(() => false)) {
    await approve.click()
    await page.waitForTimeout(500)
    await shot(page, 'admin', '13-course-approval-dialog', { full: false })
  }
  // role-based access: an administrator cannot open the student area
  await page.goto(`${base}/student`)
  await shot(page, 'admin', '11-forbidden-student-area')
  await context.close()

  const m = await session('admin@example.com', mobile)
  await m.page.goto(`${base}/admin`)
  await shot(m.page, 'admin', '12-mobile-dashboard')
  await m.context.close()
}

await browser.close()
console.log(`done: ${count} screenshots`)
