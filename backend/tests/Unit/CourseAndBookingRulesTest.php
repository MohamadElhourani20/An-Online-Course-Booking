<?php

namespace Tests\Unit;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Models\Booking;
use App\Models\Course;
use App\Models\User;
use App\Services\BookingService;
use App\Support\Sanitizer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class CourseAndBookingRulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_enrollment_status_open_full_closed(): void
    {
        $course = Course::factory()->published()->create(['capacity' => 2]);
        $this->assertSame('open', $course->enrollmentStatus());

        Booking::factory()->count(2)->create(['course_id' => $course->id]);
        $this->assertSame('full', $course->fresh()->enrollmentStatus());

        $course->enrollment_open = false;
        $this->assertSame('closed', $course->enrollmentStatus());

        $draft = Course::factory()->create();
        $this->assertSame('closed', $draft->enrollmentStatus());

        $started = Course::factory()->published()->create(['start_date' => now()->subDay()->toDateString(), 'end_date' => now()->addMonth()->toDateString()]);
        $this->assertSame('closed', $started->enrollmentStatus());
    }

    public function test_seats_left_never_goes_negative(): void
    {
        $course = Course::factory()->published()->create(['capacity' => 1]);
        Booking::factory()->count(2)->create(['course_id' => $course->id]); // forced over-booking

        $this->assertSame(0, $course->fresh()->seatsLeft());
    }

    public function test_cancellation_deadline_is_24_hours_before_the_start_date(): void
    {
        Carbon::setTestNow('2026-03-01 10:00:00');
        $service = app(BookingService::class);
        $course = Course::factory()->published()->make(['start_date' => '2026-03-03']);

        $this->assertSame('2026-03-02 00:00:00', $service->cancellationDeadline($course)->format('Y-m-d H:i:s'));
        $this->assertTrue($service->isWithinCancellationWindow($course));

        Carbon::setTestNow('2026-03-02 00:00:01');
        $this->assertFalse($service->isWithinCancellationWindow($course));
        Carbon::setTestNow();
    }

    public function test_can_cancel_rules_per_actor(): void
    {
        $service = app(BookingService::class);
        $booking = Booking::factory()->create();
        $booking->load('course');

        $this->assertTrue($service->canCancel($booking, $booking->user));
        $this->assertFalse($service->canCancel($booking, User::factory()->student()->create()));
        $this->assertTrue($service->canCancel($booking, User::factory()->admin()->create()));
        $this->assertFalse($service->canCancel($booking, User::factory()->instructor()->create()));
    }

    public function test_booking_reference_is_unique_and_formatted(): void
    {
        $a = Booking::generateReference();
        $this->assertMatchesRegularExpression('/^BK-[A-Z0-9]{8}$/', $a);
        $this->assertNotSame($a, Booking::generateReference());
    }

    public function test_active_marker_follows_the_status(): void
    {
        $booking = Booking::factory()->create();
        $this->assertSame(1, (int) $booking->fresh()->active);

        $booking->status = BookingStatus::Cancelled;
        $booking->save();
        $this->assertNull($booking->fresh()->active);
    }

    public function test_publicly_listed_scope(): void
    {
        Course::factory()->published()->create();
        Course::factory()->status(CourseStatus::Pending)->create();
        Course::factory()->published()->create(['start_date' => now()->subMonths(2)->toDateString(), 'end_date' => now()->subMonth()->toDateString()]);

        $this->assertSame(1, Course::publiclyListed()->count());
    }

    public function test_sanitizer_strips_tags_and_trims(): void
    {
        $this->assertSame('Hello', Sanitizer::text('  <b>Hello</b>  '));
        $this->assertSame('alert(1)', Sanitizer::text('<script>alert(1)</script>'));
        $this->assertNull(Sanitizer::text(null));
        $this->assertSame(5, Sanitizer::text(5));
    }
}
