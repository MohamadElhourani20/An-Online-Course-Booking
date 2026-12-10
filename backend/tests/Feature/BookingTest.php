<?php

namespace Tests\Feature;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Models\Booking;
use App\Models\Course;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_book_a_published_course(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse(['capacity' => 5]);

        $this->loginAs($student)->postJson('/api/bookings', ['course_id' => $course->id])
            ->assertCreated()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.course.id', $course->id)
            ->assertJsonPath('data.can_cancel', true)
            ->assertJsonStructure(['data' => ['id', 'reference', 'booked_at', 'cancellation_deadline']]);

        // persisted in the database
        $this->assertDatabaseHas('bookings', ['user_id' => $student->id, 'course_id' => $course->id, 'status' => 'confirmed', 'active' => 1]);
        // confirmation + instructor notifications, and an activity log entry
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $student->id]);
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $course->instructor_id]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'booking.created', 'user_id' => $student->id]);

        $this->getJson("/api/courses/{$course->slug}")->assertJsonPath('data.seats_taken', 1)->assertJsonPath('data.seats_left', 4)
            ->assertJsonPath('data.my_booking.can_cancel', true);
    }

    public function test_duplicate_active_booking_is_prevented(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse();
        $this->loginAs($student);

        $this->postJson('/api/bookings', ['course_id' => $course->id])->assertCreated();
        $this->postJson('/api/bookings', ['course_id' => $course->id])
            ->assertStatus(409)->assertJsonPath('code', 'duplicate_booking');

        $this->assertSame(1, Booking::where('user_id', $student->id)->count());
    }

    public function test_database_constraint_blocks_duplicate_active_bookings_even_without_the_service(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse();
        Booking::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->expectException(QueryException::class);
        Booking::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);
    }

    public function test_cancelled_bookings_do_not_block_a_new_booking(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse();
        Booking::factory()->cancelled()->create(['user_id' => $student->id, 'course_id' => $course->id]);
        Booking::factory()->cancelled()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->loginAs($student)->postJson('/api/bookings', ['course_id' => $course->id])->assertCreated();
        $this->assertSame(3, Booking::where('user_id', $student->id)->count(), 'history is kept');
    }

    public function test_unpublished_courses_cannot_be_booked(): void
    {
        $this->loginAs($this->student());

        foreach (['draft', 'pending', 'approved', 'rejected'] as $status) {
            $course = $this->courseWithStatus(CourseStatus::from($status));
            $this->postJson('/api/bookings', ['course_id' => $course->id])
                ->assertStatus(422)->assertJsonPath('code', 'course_unavailable');
        }
        $this->assertSame(0, Booking::count());
    }

    public function test_closed_or_started_courses_cannot_be_booked(): void
    {
        $this->loginAs($this->student());

        $closed = $this->publishedCourse(['enrollment_open' => false]);
        $this->postJson('/api/bookings', ['course_id' => $closed->id])->assertStatus(422)->assertJsonPath('code', 'enrollment_closed');

        $started = $this->publishedCourse(['start_date' => now()->subDay()->toDateString(), 'end_date' => now()->addDays(20)->toDateString()]);
        $this->postJson('/api/bookings', ['course_id' => $started->id])->assertStatus(422)->assertJsonPath('code', 'course_started');

        $this->assertSame(0, Booking::count());
    }

    public function test_capacity_is_enforced(): void
    {
        $course = $this->publishedCourse(['capacity' => 2]);

        foreach ([1, 2] as $_) {
            $this->loginAs($this->student())->postJson('/api/bookings', ['course_id' => $course->id])->assertCreated();
        }

        $this->loginAs($this->student())->postJson('/api/bookings', ['course_id' => $course->id])
            ->assertStatus(409)->assertJsonPath('code', 'course_full');

        $this->assertSame(2, $course->confirmedBookings()->count());
        $this->getJson("/api/courses/{$course->slug}")->assertJsonPath('data.enrollment_status', 'full')->assertJsonPath('data.seats_left', 0);
        // the instructor was told that the course is full
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $course->instructor_id]);
    }

    public function test_cancelling_frees_a_seat(): void
    {
        $course = $this->publishedCourse(['capacity' => 1]);
        $first = $this->student();
        $second = $this->student();

        $booking = $this->loginAs($first)->postJson('/api/bookings', ['course_id' => $course->id])->assertCreated()->json('data');
        $this->loginAs($second)->postJson('/api/bookings', ['course_id' => $course->id])->assertStatus(409);

        $this->loginAs($first)->postJson("/api/bookings/{$booking['id']}/cancel", ['reason' => 'Changed my mind'])
            ->assertOk()->assertJsonPath('data.status', 'cancelled')->assertJsonPath('data.can_cancel', false);

        $this->assertDatabaseHas('bookings', ['id' => $booking['id'], 'status' => 'cancelled', 'active' => null, 'cancelled_by' => $first->id]);
        $this->loginAs($second)->postJson('/api/bookings', ['course_id' => $course->id])->assertCreated();
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $first->id]);
    }

    public function test_a_booking_cannot_be_cancelled_twice(): void
    {
        $student = $this->student();
        $booking = Booking::factory()->create(['user_id' => $student->id]);

        $this->loginAs($student)->postJson("/api/bookings/{$booking->id}/cancel")->assertOk();
        $this->postJson("/api/bookings/{$booking->id}/cancel")->assertStatus(409)->assertJsonPath('code', 'already_cancelled');
    }

    public function test_cancellation_is_refused_inside_the_cancellation_window(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse(['start_date' => now()->addHours(10)->toDateString()]);
        // course starts today/tomorrow at 00:00 -> less than 24h away
        $course->forceFill(['start_date' => now()->addDay()->toDateString()])->save();
        $booking = Booking::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->loginAs($student)->postJson("/api/bookings/{$booking->id}/cancel")
            ->assertStatus(422)->assertJsonPath('code', 'cancellation_window_closed');

        $this->assertSame(BookingStatus::Confirmed, $booking->fresh()->status);
    }

    public function test_administrator_can_cancel_inside_the_window_and_the_student_is_notified(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse();
        $course->forceFill(['start_date' => now()->addDay()->toDateString()])->save();
        $booking = Booking::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->loginAs($this->admin())->postJson("/api/admin/bookings/{$booking->id}/cancel", ['reason' => 'Course changed'])
            ->assertOk()->assertJsonPath('data.status', 'cancelled');

        $this->assertDatabaseHas('notifications', ['notifiable_id' => $student->id]);
    }

    public function test_only_active_students_can_book(): void
    {
        $course = $this->publishedCourse();

        $this->loginAs($this->instructor())->postJson('/api/bookings', ['course_id' => $course->id])->assertForbidden();
        $this->loginAs($this->admin())->postJson('/api/bookings', ['course_id' => $course->id])->assertForbidden();
        $this->loginAs(User::factory()->suspended()->create())->postJson('/api/bookings', ['course_id' => $course->id])->assertForbidden();
        $this->app['auth']->forgetGuards();

        $this->assertSame(0, Booking::count());
    }

    public function test_booking_requests_are_validated(): void
    {
        $this->loginAs($this->student());

        $this->postJson('/api/bookings', [])->assertUnprocessable()->assertJsonValidationErrors('course_id');
        $this->postJson('/api/bookings', ['course_id' => 'abc'])->assertUnprocessable();
        $this->postJson('/api/bookings', ['course_id' => 999999])->assertNotFound()->assertJsonPath('code', 'course_not_found');
    }

    public function test_deleted_courses_cannot_be_booked(): void
    {
        $course = $this->publishedCourse();
        $course->delete();

        $this->loginAs($this->student())->postJson('/api/bookings', ['course_id' => $course->id])->assertNotFound();
    }

    public function test_booking_history_lists_confirmed_and_cancelled_bookings(): void
    {
        $student = $this->student();
        Booking::factory()->count(2)->create(['user_id' => $student->id]);
        Booking::factory()->cancelled()->create(['user_id' => $student->id]);
        Booking::factory()->create(); // someone else's

        $this->loginAs($student)->getJson('/api/bookings')->assertOk()->assertJsonCount(3, 'data')
            ->assertJsonStructure(['data', 'links', 'meta']);
        $this->getJson('/api/bookings?status=cancelled')->assertJsonCount(1, 'data');
        $this->getJson('/api/bookings?status=nope')->assertUnprocessable();
    }

    public function test_seat_counts_in_the_catalogue_follow_bookings(): void
    {
        $course = Course::factory()->published()->create(['capacity' => 10]);
        Booking::factory()->count(3)->create(['course_id' => $course->id]);
        Booking::factory()->cancelled()->count(2)->create(['course_id' => $course->id]);

        $this->getJson('/api/courses')->assertJsonPath('data.0.seats_taken', 3)->assertJsonPath('data.0.seats_left', 7);
    }
}
