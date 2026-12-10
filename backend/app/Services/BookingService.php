<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Exceptions\ApiException;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Course;
use App\Models\User;
use App\Notifications\DatabaseNotice;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

/**
 * All booking rules live here so that controllers stay thin and the rules can
 * be unit tested and exercised concurrently.
 *
 * Concurrency strategy
 * --------------------
 * 1. Every booking runs in a DB transaction.
 * 2. The course row is locked with SELECT ... FOR UPDATE, so simultaneous
 *    requests for the SAME course are serialised. The seat count is read
 *    after the lock is held, so capacity can never be exceeded.
 * 3. The UNIQUE(user_id, course_id, active) constraint is a second safety
 *    net: even without the lock a student can never hold two active
 *    bookings for the same course.
 */
class BookingService
{
    public function book(User $student, Course $course): Booking
    {
        if (! $student->isStudent() || ! $student->isActive()) {
            throw new ApiException('Only active student accounts can book courses.', 403, 'not_eligible');
        }

        try {
            return DB::transaction(function () use ($student, $course) {
                /** @var Course|null $locked */
                $locked = Course::query()->whereKey($course->getKey())->lockForUpdate()->first();

                if (! $locked) {
                    throw new ApiException('This course could not be found.', 404, 'course_not_found');
                }

                $alreadyBooked = Booking::query()
                    ->where('user_id', $student->getKey())
                    ->where('course_id', $locked->getKey())
                    ->where('status', BookingStatus::Confirmed->value)
                    ->exists();

                if ($alreadyBooked) {
                    throw new ApiException('You already have an active booking for this course.', 409, 'duplicate_booking');
                }

                if ($locked->status !== CourseStatus::Published) {
                    throw new ApiException('This course is not available for booking.', 422, 'course_unavailable');
                }

                if (! $locked->enrollment_open) {
                    throw new ApiException('Enrollment for this course is closed.', 422, 'enrollment_closed');
                }

                if ($locked->start_date->lt(now()->startOfDay())) {
                    throw new ApiException('This course has already started, so enrollment is closed.', 422, 'course_started');
                }

                $seatsTaken = $locked->confirmedBookings()->count();

                if ($seatsTaken >= $locked->capacity) {
                    throw new ApiException('Sorry, this course is fully booked.', 409, 'course_full');
                }

                $booking = new Booking;
                $booking->reference = Booking::generateReference();
                $booking->user_id = $student->getKey();
                $booking->course_id = $locked->getKey();
                $booking->status = BookingStatus::Confirmed;
                $booking->booked_at = now();
                $booking->save();

                ActivityLog::record($student, 'booking.created', "{$student->name} booked \"{$locked->title}\"", $booking);

                $student->notify(new DatabaseNotice(
                    'booking.confirmed',
                    'Booking confirmed',
                    "Your seat in \"{$locked->title}\" is confirmed (reference {$booking->reference}).",
                    '/student/bookings',
                ));

                $locked->instructor?->notify(new DatabaseNotice(
                    'booking.new',
                    'New student enrolled',
                    "{$student->name} enrolled in \"{$locked->title}\".",
                    "/instructor/courses/{$locked->getKey()}/students",
                ));

                if ($seatsTaken + 1 >= $locked->capacity) {
                    $locked->instructor?->notify(new DatabaseNotice(
                        'course.full',
                        'Course is full',
                        "\"{$locked->title}\" has reached its maximum capacity.",
                        "/instructor/courses/{$locked->getKey()}/students",
                    ));
                }

                return $booking;
            });
        } catch (QueryException $e) {
            // 1062 = duplicate entry: the UNIQUE constraint caught a duplicate.
            if (($e->errorInfo[1] ?? null) === 1062 || $e->getCode() === '23000') {
                throw new ApiException('You already have an active booking for this course.', 409, 'duplicate_booking');
            }

            throw $e;
        }
    }

    public function cancel(Booking $booking, User $actor, ?string $reason = null): Booking
    {
        return DB::transaction(function () use ($booking, $actor, $reason) {
            /** @var Booking $locked */
            $locked = Booking::query()->whereKey($booking->getKey())->lockForUpdate()->firstOrFail();
            $locked->load('course.instructor', 'user');

            if (! $locked->isConfirmed()) {
                throw new ApiException('This booking has already been cancelled.', 409, 'already_cancelled');
            }

            if (! $actor->isAdmin() && ! $this->isWithinCancellationWindow($locked->course)) {
                $hours = config('booking.cancellation_hours');
                throw new ApiException(
                    "Bookings can only be cancelled more than {$hours} hours before the course starts.",
                    422,
                    'cancellation_window_closed',
                );
            }

            $locked->status = BookingStatus::Cancelled;
            $locked->cancelled_at = now();
            $locked->cancelled_by = $actor->getKey();
            $locked->cancellation_reason = $reason ? mb_substr($reason, 0, 255) : null;
            $locked->save();

            $course = $locked->course;
            $student = $locked->user;

            ActivityLog::record($actor, 'booking.cancelled', "Booking {$locked->reference} for \"{$course->title}\" was cancelled by {$actor->name}", $locked);

            if ($actor->isAdmin() && $actor->getKey() !== $student->getKey()) {
                $student->notify(new DatabaseNotice(
                    'booking.cancelled',
                    'Booking cancelled by an administrator',
                    "Your booking for \"{$course->title}\" was cancelled by an administrator.",
                    '/student/bookings',
                ));
            } else {
                $student->notify(new DatabaseNotice(
                    'booking.cancelled',
                    'Booking cancelled',
                    "Your booking for \"{$course->title}\" has been cancelled.",
                    '/student/bookings',
                ));
            }

            $course->instructor?->notify(new DatabaseNotice(
                'booking.cancelled',
                'Enrollment cancelled',
                "{$student->name} cancelled their enrollment in \"{$course->title}\".",
                "/instructor/courses/{$course->getKey()}/students",
            ));

            return $locked;
        });
    }

    /** The moment after which a student can no longer cancel. */
    public function cancellationDeadline(Course $course): CarbonInterface
    {
        return $course->start_date->copy()->startOfDay()->subHours(config('booking.cancellation_hours'));
    }

    public function isWithinCancellationWindow(Course $course): bool
    {
        return now()->lt($this->cancellationDeadline($course));
    }

    /** Whether $actor may cancel the (confirmed) booking right now. */
    public function canCancel(Booking $booking, User $actor): bool
    {
        if (! $booking->isConfirmed()) {
            return false;
        }

        if ($actor->isAdmin()) {
            return true;
        }

        return $booking->user_id === $actor->getKey()
            && $this->isWithinCancellationWindow($booking->course);
    }
}
