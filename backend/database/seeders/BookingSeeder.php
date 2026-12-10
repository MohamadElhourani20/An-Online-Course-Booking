<?php

namespace Database\Seeders;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Course;
use App\Models\User;
use App\Notifications\DatabaseNotice;
use Illuminate\Database\Seeder;

/**
 * Demo bookings spread over the last months (for the charts), a full course,
 * a few cancelled bookings and some notifications / activity log entries.
 */
class BookingSeeder extends Seeder
{
    public function run(): void
    {
        if (Booking::query()->exists()) {
            return; // idempotent
        }

        $students = User::where('role', Role::Student->value)->where('status', 'active')->get();
        $admin = User::where('role', Role::Admin->value)->first();
        $published = Course::where('status', CourseStatus::Published->value)->get();

        foreach ($published as $course) {
            // The "full" demo course gets exactly `capacity` bookings.
            $count = $course->title === 'Public Speaking Essentials'
                ? $course->capacity
                : min($course->capacity - 1, random_int(2, 9));

            foreach ($students->shuffle()->take($count) as $student) {
                $when = now()->subDays(random_int(1, 150));
                $this->book($student, $course, $when);
            }
        }

        // A few cancelled bookings (history).
        foreach ($published->take(4) as $course) {
            $student = $students->random();
            if (! Booking::where('user_id', $student->id)->where('course_id', $course->id)->exists()) {
                $when = now()->subDays(random_int(5, 40));
                $booking = $this->book($student, $course, $when);
                $booking->status = BookingStatus::Cancelled;
                $booking->cancelled_at = $when->copy()->addDay();
                $booking->cancelled_by = $student->id;
                $booking->cancellation_reason = 'Schedule conflict';
                $booking->save();
            }
        }

        // Notifications and activity for the demo student accounts.
        $demo = User::where('email', 'student1@example.com')->first();
        foreach (Booking::where('user_id', $demo->id)->where('status', 'confirmed')->with('course')->get() as $booking) {
            $demo->notify(new DatabaseNotice('booking.confirmed', 'Booking confirmed',
                "Your seat in \"{$booking->course->title}\" is confirmed (reference {$booking->reference}).", '/student/bookings'));
        }
        $demo->notify(new DatabaseNotice('system.welcome', 'Welcome!', 'Welcome to the platform. Browse the courses and book your first one.', '/courses'));

        foreach (Course::whereIn('status', ['pending'])->get() as $course) {
            ActivityLog::record($course->instructor, 'course.submitted', "{$course->instructor->name} submitted \"{$course->title}\" for approval", $course);
            $admin->notify(new DatabaseNotice('course.submitted', 'Course awaiting approval', "\"{$course->title}\" was submitted by {$course->instructor->name}.", '/admin/courses?status=pending'));
        }
        ActivityLog::record($admin, 'course.approved', "{$admin->name} approved \"Content Strategy Basics\"");
        ActivityLog::record($admin, 'course.rejected', "{$admin->name} rejected \"SQL for Analysts\"");
    }

    private function book(User $student, Course $course, $when): Booking
    {
        $booking = new Booking;
        $booking->reference = Booking::generateReference();
        $booking->user_id = $student->id;
        $booking->course_id = $course->id;
        $booking->status = BookingStatus::Confirmed;
        $booking->booked_at = $when;
        $booking->created_at = $when;
        $booking->updated_at = $when;
        $booking->save();

        return $booking;
    }
}
