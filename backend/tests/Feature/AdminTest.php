<?php

namespace Tests\Feature;

use App\Enums\CourseStatus;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Course;
use App\Models\Language;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_statistics_come_from_the_database(): void
    {
        $admin = $this->admin();
        $this->instructor();
        $this->instructor();
        User::factory()->student()->count(3)->create();
        $published = $this->publishedCourse(['capacity' => 10]);
        $this->courseWithStatus(CourseStatus::Pending);
        $this->courseWithStatus(CourseStatus::Pending);
        Booking::factory()->count(2)->create(['course_id' => $published->id]);
        Booking::factory()->cancelled()->create(['course_id' => $published->id]);
        ActivityLog::record($admin, 'test.event', 'Something happened');
        NewsletterSubscriber::create(['email' => 'a@example.com']);

        $response = $this->loginAs($admin)->getJson('/api/admin/dashboard')->assertOk();

        // 1 admin + (2 instructors + 1 factory instructor of the published course + 2 of pending) + (3 + 3 booking students)
        $expectedUsers = User::count();
        $response->assertJsonPath('data.totals.total_users', $expectedUsers)
            ->assertJsonPath('data.totals.total_students', User::where('role', 'student')->count())
            ->assertJsonPath('data.totals.total_instructors', User::where('role', 'instructor')->count())
            ->assertJsonPath('data.totals.total_courses', Course::count())
            ->assertJsonPath('data.totals.pending_approvals', 2)
            ->assertJsonPath('data.totals.total_bookings', 3)
            ->assertJsonPath('data.totals.active_bookings', 2)
            ->assertJsonPath('data.totals.newsletter_subscribers', 1)
            ->assertJsonCount(6, 'data.charts.bookings_per_month')
            ->assertJsonCount(5, 'data.charts.courses_by_status');

        $this->assertSame('Something happened', $response->json('data.recent_activity.0.description'));
        $this->assertSame(3, collect($response->json('data.charts.bookings_per_month'))->sum('total'));
        $this->assertCount(2, $response->json('data.pending_courses'));
    }

    public function test_reports_contain_top_courses_and_status_breakdown(): void
    {
        $course = $this->publishedCourse(['capacity' => 4]);
        Booking::factory()->count(2)->create(['course_id' => $course->id]);

        $response = $this->loginAs($this->admin())->getJson('/api/admin/reports?months=3')->assertOk();

        $response->assertJsonCount(3, 'data.bookings_per_month')
            ->assertJsonPath('data.top_courses.0.id', $course->id)
            ->assertJsonPath('data.top_courses.0.enrolled', 2)
            ->assertJsonPath('data.top_courses.0.fill_rate', 50);
        $this->getJson('/api/admin/reports?months=99')->assertUnprocessable();
    }

    public function test_instructor_and_student_dashboards_show_real_numbers(): void
    {
        $instructor = $this->instructor();
        $published = $this->publishedCourse(['instructor_id' => $instructor->id]);
        $this->courseWithStatus(CourseStatus::Pending, ['instructor_id' => $instructor->id]);
        $this->courseWithStatus(CourseStatus::Draft, ['instructor_id' => $instructor->id]);
        $student = $this->student();
        Booking::factory()->create(['course_id' => $published->id, 'user_id' => $student->id]);
        Booking::factory()->create(['course_id' => $published->id]);
        Booking::factory()->cancelled()->create(['course_id' => $published->id]);

        $this->loginAs($instructor)->getJson('/api/instructor/dashboard')->assertOk()
            ->assertJsonPath('data.stats.total_courses', 3)
            ->assertJsonPath('data.stats.published_courses', 1)
            ->assertJsonPath('data.stats.pending_courses', 1)
            ->assertJsonPath('data.stats.enrolled_students', 2)
            ->assertJsonCount(3, 'data.courses');

        $this->loginAs($student)->getJson('/api/student/dashboard')->assertOk()
            ->assertJsonPath('data.stats.active_bookings', 1)
            ->assertJsonPath('data.stats.upcoming_courses', 1)
            ->assertJsonCount(1, 'data.upcoming')
            ->assertJsonCount(1, 'data.history');
    }

    public function test_admin_can_suspend_and_reactivate_users(): void
    {
        $admin = $this->admin();
        $student = $this->student(['email' => 'victim@example.com', 'password' => 'Secret#123']);

        $this->loginAs($admin)->postJson("/api/admin/users/{$student->id}/suspend")->assertOk()->assertJsonPath('data.status', 'suspended');
        $this->postJson('/api/auth/login', ['email' => 'victim@example.com', 'password' => 'Secret#123'])->assertForbidden();

        $this->postJson("/api/admin/users/{$student->id}/reactivate")->assertOk()->assertJsonPath('data.status', 'active');
        $this->assertDatabaseHas('activity_logs', ['action' => 'user.suspended']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'user.reactivated']);
    }

    public function test_admin_cannot_suspend_or_delete_themselves(): void
    {
        $admin = $this->admin();

        $this->loginAs($admin)->postJson("/api/admin/users/{$admin->id}/suspend")->assertForbidden();
        $this->deleteJson("/api/admin/users/{$admin->id}")->assertForbidden();
        $this->assertTrue($admin->fresh()->isActive());
    }

    public function test_admin_can_create_edit_and_delete_users(): void
    {
        $this->loginAs($this->admin());

        $id = $this->postJson('/api/admin/users', [
            'name' => 'New Instructor', 'email' => 'ni@example.com', 'role' => 'instructor', 'password' => 'Secret#123',
        ])->assertCreated()->assertJsonPath('data.role', 'instructor')->json('data.id');
        $this->assertDatabaseHas('instructor_profiles', ['user_id' => $id]);

        $this->postJson('/api/admin/users', ['name' => 'Dup', 'email' => 'ni@example.com', 'role' => 'student', 'password' => 'Secret#123'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->putJson("/api/admin/users/{$id}", ['name' => 'Renamed', 'email' => 'ni@example.com', 'role' => 'instructor'])
            ->assertOk()->assertJsonPath('data.name', 'Renamed');

        $this->deleteJson("/api/admin/users/{$id}")->assertOk();
        $this->assertSoftDeleted('users', ['id' => $id]);
    }

    public function test_deleting_a_student_cancels_their_bookings_and_frees_seats(): void
    {
        $student = $this->student();
        $course = $this->publishedCourse(['capacity' => 1]);
        Booking::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $this->loginAs($this->admin())->deleteJson("/api/admin/users/{$student->id}")->assertOk();

        $this->assertSame(0, $course->confirmedBookings()->count());
        $this->assertDatabaseHas('bookings', ['user_id' => $student->id, 'status' => 'cancelled']);
    }

    public function test_user_roles_with_history_cannot_change(): void
    {
        $student = $this->student();
        Booking::factory()->create(['user_id' => $student->id]);

        $this->loginAs($this->admin())->putJson("/api/admin/users/{$student->id}", ['name' => $student->name, 'email' => $student->email, 'role' => 'admin'])
            ->assertStatus(409)->assertJsonPath('code', 'role_locked');
        $this->assertSame('student', $student->fresh()->role->value);
    }

    public function test_user_listing_filters(): void
    {
        $this->student(['name' => 'Alice Findme']);
        $this->student(['name' => 'Bob']);
        $this->instructor(['name' => 'Carol']);

        $this->loginAs($this->admin());
        $this->getJson('/api/admin/users?role=instructor')->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/users?search=findme')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Alice Findme');
        $this->getJson('/api/admin/users?role=hacker')->assertUnprocessable();
    }

    public function test_category_management(): void
    {
        $this->loginAs($this->admin());

        $id = $this->postJson('/api/admin/categories', ['name' => 'Data Science', 'description' => 'Numbers'])
            ->assertCreated()->assertJsonPath('data.slug', 'data-science')->json('data.id');
        $this->postJson('/api/admin/categories', ['name' => 'Data Science'])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->putJson("/api/admin/categories/{$id}", ['name' => 'Data & AI'])->assertOk()->assertJsonPath('data.name', 'Data & AI');

        Course::factory()->create(['category_id' => $id]);
        $this->deleteJson("/api/admin/categories/{$id}")->assertStatus(409)->assertJsonPath('code', 'category_in_use');

        $empty = Category::factory()->create();
        $this->deleteJson("/api/admin/categories/{$empty->id}")->assertOk();
        $this->assertDatabaseMissing('categories', ['id' => $empty->id]);
    }

    public function test_language_management_and_deactivation(): void
    {
        $this->loginAs($this->admin());

        $id = $this->postJson('/api/admin/languages', ['name' => 'German', 'code' => 'de'])->assertCreated()->json('data.id');
        $this->postJson('/api/admin/languages', ['name' => 'Bad', 'code' => 'Not A Code'])->assertUnprocessable()->assertJsonValidationErrors('code');

        $this->getJson('/api/languages')->assertJsonFragment(['code' => 'de']);
        $this->putJson("/api/admin/languages/{$id}", ['name' => 'German', 'code' => 'de', 'is_active' => false])->assertOk();
        $this->getJson('/api/languages')->assertJsonMissing(['code' => 'de']);

        Course::factory()->create(['language_id' => Language::find($id)->id]);
        $this->deleteJson("/api/admin/languages/{$id}")->assertStatus(409);
    }

    public function test_admin_manages_newsletter_subscribers(): void
    {
        $sub = NewsletterSubscriber::create(['email' => 'reader@example.com']);

        $this->loginAs($this->admin());
        $this->getJson('/api/admin/newsletter-subscribers')->assertOk()->assertJsonCount(1, 'data');
        $this->postJson("/api/admin/newsletter-subscribers/{$sub->id}/toggle")->assertOk()->assertJsonPath('data.is_active', false);
        $this->getJson('/api/admin/newsletter-subscribers?status=inactive')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/admin/newsletter-subscribers/{$sub->id}")->assertOk();
        $this->assertDatabaseMissing('newsletter_subscribers', ['id' => $sub->id]);
    }

    public function test_admin_booking_management_and_activity_logs(): void
    {
        $booking = Booking::factory()->create();
        ActivityLog::record($this->admin(), 'demo.action', 'Hello log');

        $this->loginAs($this->admin());
        $this->getJson('/api/admin/bookings')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.reference', $booking->reference);
        $this->getJson('/api/admin/bookings?search='.$booking->reference)->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/bookings?status=cancelled')->assertJsonCount(0, 'data');
        $this->getJson('/api/admin/activity-logs?search=Hello')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_admin_can_moderate_and_delete_courses(): void
    {
        $course = $this->courseWithStatus(CourseStatus::Pending);

        $this->loginAs($this->admin());
        $this->getJson('/api/admin/courses?status=pending')->assertJsonCount(1, 'data');
        $this->postJson("/api/admin/courses/{$course->id}/approve")->assertOk();
        $this->postJson("/api/admin/courses/{$course->id}/publish")->assertOk()->assertJsonPath('data.status', 'published');
        $this->postJson("/api/admin/courses/{$course->id}/unpublish")->assertOk()->assertJsonPath('data.status', 'approved');
        $this->deleteJson("/api/admin/courses/{$course->id}")->assertOk();
        $this->assertSoftDeleted('courses', ['id' => $course->id]);
    }
}
