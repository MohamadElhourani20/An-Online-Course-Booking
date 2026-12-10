import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { CourseCard, CourseStatusBadge, EnrollmentBadge } from '../components/course/CourseBits'
import { Input } from '../components/ui/Form'
import { ConfirmDialog, ReasonDialog } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { BarChart } from '../components/ui/BarChart'
import { makeCourse } from './fixtures'

describe('CourseCard', () => {
  it('shows the key facts and links to the course page', () => {
    render(
      <MemoryRouter>
        <CourseCard course={makeCourse()} />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('link', { name: 'Introduction to Python Programming' }),
    ).toHaveAttribute('href', '/courses/intro-to-python')
    expect(screen.getByText('5/20 enrolled')).toBeInTheDocument()
    expect(screen.getByText('15 seats left')).toBeInTheDocument()
  })

  it('shows "Fully booked" for a full course', () => {
    render(
      <MemoryRouter>
        <CourseCard course={makeCourse({ enrollment_status: 'full', seats_left: 0 })} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Fully booked')).toBeInTheDocument()
  })
})

describe('badges', () => {
  it('labels every course status', () => {
    const { rerender } = render(<CourseStatusBadge status="pending" />)
    expect(screen.getByText('Pending approval')).toBeInTheDocument()
    rerender(<CourseStatusBadge status="rejected" />)
    expect(screen.getByText('Rejected')).toBeInTheDocument()
  })

  it('labels closed enrollment', () => {
    render(<EnrollmentBadge status="closed" />)
    expect(screen.getByText('Enrollment closed')).toBeInTheDocument()
  })
})

describe('Input', () => {
  it('links the label, the error message and aria-invalid', () => {
    render(<Input label="Email" error="Please enter your email address." />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your email address.')
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
  })
})

describe('Pagination', () => {
  const meta = { current_page: 2, last_page: 3, per_page: 10, total: 25, from: 11, to: 20 }

  it('calls back with the previous / next page', async () => {
    const onPage = vi.fn()
    render(<Pagination meta={meta} onPage={onPage} />)
    await userEvent.click(screen.getByRole('button', { name: /previous page/i }))
    await userEvent.click(screen.getByRole('button', { name: /next page/i }))
    expect(onPage).toHaveBeenNthCalledWith(1, 1)
    expect(onPage).toHaveBeenNthCalledWith(2, 3)
  })

  it('renders nothing for a single page', () => {
    const { container } = render(
      <Pagination meta={{ ...meta, last_page: 1 }} onPage={() => undefined} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('dialogs', () => {
  it('ConfirmDialog confirms and cancels', async () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Delete?"
        message="Really?"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Delete', hidden: true }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel', hidden: true }))
    expect(onClose).toHaveBeenCalled()
  })

  it('ReasonDialog requires a reason when configured', async () => {
    const onSubmit = vi.fn()
    render(
      <ReasonDialog
        open
        title="Reject"
        label="Reason"
        confirmLabel="Reject"
        required
        onSubmit={onSubmit}
        onClose={() => undefined}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Reject', hidden: true }))
    expect(await screen.findByText('Please enter at least 5 characters.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText(/reason/i), 'Missing syllabus')
    await userEvent.click(screen.getByRole('button', { name: 'Reject', hidden: true }))
    expect(onSubmit).toHaveBeenCalledWith('Missing syllabus')
  })
})

describe('BarChart', () => {
  it('exposes the data to assistive technology', () => {
    render(
      <BarChart
        title="Bookings"
        data={[
          { label: 'Jan', value: 3 },
          { label: 'Feb', value: 0 },
        ]}
      />,
    )
    expect(screen.getByRole('img', { name: 'Bookings: Jan 3, Feb 0' })).toBeInTheDocument()
  })
})
