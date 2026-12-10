<?php

namespace Tests\Feature;

use App\Enums\CourseStatus;
use App\Models\Booking;
use App\Notifications\DatabaseNotice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Role based access control and IDOR protection: every rule is enforced by
 * the backend, regardless of what the frontend shows.
 */
class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_reach_role_routes(): void
    {
        foreach (['/api/student/dashboard', '/api/instructor/dashboard', '/api/admin/dashboard', '/api/admin/users', '/api/notifications'] as $url) {
            $this->getJson($url)->assertUnauthorized();
        }
    }

    public function test_student_cannot_use_instructor_or_admin_routes(): void
    {
        $this->loginAs($this->student());

        $this->getJson('/api/instructor/dashboard')->assertForbidden()->assertJsonPath('code', 'forbidden_role');
        $this->getJson('/api/instructor/courses')->assertForbidden();
        $this->postJson('/api/instructor/courses', [])->assertForbidden();
        $this->getJson('/api/admin/dashboard')->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->postJson('/api/admin/categories', ['name' => 'X'])->assertForbidden();
    }

    public function test_instructor_cannot_use_student_or_admin_routes(): void
    {
        $this->loginAs($this->instructor());

        $this->getJson('/api/student/dashboard')->assertForbidden();
        $this->getJson('/api/bookings')->assertForbidden();
        $this->getJson('/api/admin/reports')->assertForbidden();
        $this->getJson('/api/admin/courses')->assertForbidden();
    }

    public function test_admin_cannot_use_student_or_instructor_routes(): void
    {
        $this->loginAs($this->admin());

        $this->getJson('/api/student/dashboard')->assertForbidden();
        $this->getJson('/api/instructor/courses')->assertForbidden();
    }

    public function test_idor_student_cannot_view_or_cancel_someone_elses_booking(): void
    {
        $owner = $this->student();
        $booking = Booking::factory()->create(['user_id' => $owner->id]);

        $this->loginAs($this->student());
        $this->getJson("/api/bookings/{$booking->id}")->assertForbidden();
        $this->postJson("/api/bookings/{$booking->id}/cancel")->assertForbidden();
        $this->assertTrue($booking->fresh()->isConfirmed());

        $this->loginAs($owner)->getJson("/api/bookings/{$booking->id}")->assertOk();
    }

    public function test_idor_instructor_cannot_manage_another_instructors_course(): void
    {
        $owner = $this->instructor();
        $course = $this->publishedCourse(['instructor_id' => $owner->id]);
        Booking::factory()->create(['course_id' => $course->id]);

        $this->loginAs($this->instructor());
        $this->getJson("/api/instructor/courses/{$course->id}")->assertForbidden();
        $this->putJson("/api/instructor/courses/{$course->id}", ['capacity' => 99])->assertForbidden();
        $this->deleteJson("/api/instructor/courses/{$course->id}")->assertForbidden();
        $this->postJson("/api/instructor/courses/{$course->id}/unpublish")->assertForbidden();
        $this->getJson("/api/instructor/courses/{$course->id}/students")->assertForbidden();

        $this->assertDatabaseHas('courses', ['id' => $course->id, 'status' => 'published']);
    }

    public function test_instructor_cannot_approve_their_own_course(): void
    {
        $instructor = $this->instructor();
        $course = $this->courseWithStatus(CourseStatus::Pending, ['instructor_id' => $instructor->id]);

        $this->loginAs($instructor)->postJson("/api/admin/courses/{$course->id}/approve")->assertForbidden();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'status' => 'pending']);
    }

    public function test_notifications_are_private(): void
    {
        $a = $this->student();
        $b = $this->student();
        $a->notify(new DatabaseNotice('t', 'Title', 'Message'));
        $id = $a->notifications()->first()->id;

        $this->loginAs($b)->postJson("/api/notifications/{$id}/read")->assertNotFound();
        $this->getJson('/api/notifications')->assertOk()->assertJsonCount(0, 'data');

        $this->loginAs($a)->getJson('/api/notifications')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('unread_count', 1);
        $this->postJson("/api/notifications/{$id}/read")->assertOk()->assertJsonPath('data.read', true);
        $this->getJson('/api/notifications/unread-count')->assertJsonPath('data.unread_count', 0);
    }

    public function test_instructor_is_not_exposed_with_email_in_public_course_data(): void
    {
        $course = $this->publishedCourse();

        $response = $this->getJson("/api/courses/{$course->slug}")->assertOk();
        $this->assertStringNotContainsString($course->instructor->email, $response->getContent());
    }

    public function test_unknown_routes_and_methods_return_json_errors_without_stack_traces(): void
    {
        $this->getJson('/api/does-not-exist')->assertNotFound()->assertJsonPath('code', 'not_found')->assertJsonMissingPath('trace');
        $this->deleteJson('/api/courses')->assertStatus(405)->assertJsonPath('code', 'method_not_allowed');
    }
}
