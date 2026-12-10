<?php

namespace Tests\Feature;

use App\Enums\CourseStatus;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Course;
use App\Models\Language;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CourseManagementTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Introduction to Testing',
            'summary' => 'Learn how to write reliable automated tests.',
            'description' => 'A practical course about writing unit, feature and end-to-end tests for web applications.',
            'category_id' => Category::factory()->create()->id,
            'language_id' => Language::factory()->create()->id,
            'level' => 'beginner',
            'start_date' => now()->addDays(10)->toDateString(),
            'end_date' => now()->addDays(40)->toDateString(),
            'duration_hours' => 12,
            'capacity' => 20,
        ], $overrides);
    }

    public function test_instructor_can_create_a_draft_course(): void
    {
        $instructor = $this->instructor();

        $this->loginAs($instructor)->postJson('/api/instructor/courses', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.title', 'Introduction to Testing')
            ->assertJsonPath('data.instructor.id', $instructor->id);

        $this->assertDatabaseHas('courses', ['title' => 'Introduction to Testing', 'instructor_id' => $instructor->id, 'status' => 'draft']);
    }

    public function test_course_validation_errors(): void
    {
        $this->loginAs($this->instructor())
            ->postJson('/api/instructor/courses', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'summary', 'description', 'category_id', 'language_id', 'level', 'start_date', 'end_date', 'duration_hours', 'capacity']);

        $this->postJson('/api/instructor/courses', $this->payload([
            'start_date' => now()->subDay()->toDateString(), 'end_date' => now()->subDays(5)->toDateString(), 'capacity' => 0,
        ]))->assertUnprocessable()->assertJsonValidationErrors(['start_date', 'end_date', 'capacity']);

        $this->postJson('/api/instructor/courses', $this->payload([
            'language_id' => Language::factory()->create(['is_active' => false])->id,
        ]))->assertUnprocessable()->assertJsonValidationErrors('language_id');
    }

    public function test_html_is_stripped_from_course_text(): void
    {
        $this->loginAs($this->instructor())
            ->postJson('/api/instructor/courses', $this->payload(['title' => '<script>alert(1)</script>Safe title']))
            ->assertCreated()->assertJsonPath('data.title', 'alert(1)Safe title');
    }

    public function test_valid_image_is_stored_and_old_image_removed_on_replace(): void
    {
        Storage::fake('public');
        $instructor = $this->instructor();

        $created = $this->loginAs($instructor)->post('/api/instructor/courses', $this->payload([
            'image' => $this->fakeImage('cover.png', 800, 400),
        ]))->assertCreated();

        $first = Course::findOrFail($created->json('data.id'))->image_path;
        Storage::disk('public')->assertExists($first);
        $this->assertStringNotContainsString('cover', $first, 'a server generated file name must be used');

        $this->post('/api/instructor/courses/'.$created->json('data.id'), [
            '_method' => 'PUT', 'image' => $this->fakeImage('new.png', 900, 450),
        ])->assertOk();

        Storage::disk('public')->assertMissing($first);
        Storage::disk('public')->assertExists(Course::findOrFail($created->json('data.id'))->image_path);
    }

    public function test_invalid_uploads_are_rejected(): void
    {
        Storage::fake('public');
        $this->loginAs($this->instructor());

        $cases = [
            'php script' => UploadedFile::fake()->create('shell.php', 10, 'application/x-php'),
            'pdf' => UploadedFile::fake()->create('file.pdf', 10, 'application/pdf'),
            'svg' => UploadedFile::fake()->createWithContent('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
            'too large' => $this->fakeImage('big.png', 800, 400)->size(3000),
            'too small' => $this->fakeImage('tiny.png', 50, 50),
            'fake image' => UploadedFile::fake()->createWithContent('fake.jpg', 'this is not an image'),
        ];

        foreach ($cases as $label => $file) {
            $this->post('/api/instructor/courses', $this->payload(['title' => "Upload test {$label}", 'image' => $file]), ['Accept' => 'application/json'])
                ->assertUnprocessable()->assertJsonValidationErrors('image');
        }

        $this->assertSame(0, Course::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_full_approval_workflow(): void
    {
        $instructor = $this->instructor();
        $admin = $this->admin();
        $course = $this->courseWithStatus(CourseStatus::Draft, ['instructor_id' => $instructor->id]);

        // Draft -> Pending
        $this->loginAs($instructor)->postJson("/api/instructor/courses/{$course->id}/submit")
            ->assertOk()->assertJsonPath('data.status', 'pending');
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $admin->id]);

        // Not listed while pending
        $this->getJson('/api/courses')->assertJsonCount(0, 'data');

        // Pending courses cannot be edited or published
        $this->putJson("/api/instructor/courses/{$course->id}", ['title' => 'Changed title'])->assertStatus(409)->assertJsonPath('code', 'course_locked');
        $this->postJson("/api/instructor/courses/{$course->id}/publish")->assertStatus(409);

        // Pending -> Approved
        $this->loginAs($admin)->postJson("/api/admin/courses/{$course->id}/approve")
            ->assertOk()->assertJsonPath('data.status', 'approved');
        $this->getJson('/api/courses')->assertJsonCount(0, 'data');

        // Approved -> Published
        $this->loginAs($instructor)->postJson("/api/instructor/courses/{$course->id}/publish")
            ->assertOk()->assertJsonPath('data.status', 'published');

        $this->getJson('/api/courses')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $course->id);
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $instructor->id]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'course.published']);
    }

    public function test_rejection_requires_a_reason_and_can_be_resubmitted(): void
    {
        $instructor = $this->instructor();
        $course = $this->courseWithStatus(CourseStatus::Pending, ['instructor_id' => $instructor->id]);
        $admin = $this->admin();

        $this->loginAs($admin)->postJson("/api/admin/courses/{$course->id}/reject", [])->assertUnprocessable()->assertJsonValidationErrors('reason');
        $this->postJson("/api/admin/courses/{$course->id}/reject", ['reason' => 'Please add a syllabus.'])
            ->assertOk()->assertJsonPath('data.status', 'rejected')->assertJsonPath('data.rejection_reason', 'Please add a syllabus.');

        // Editing a rejected course returns it to draft, then it can be resubmitted.
        $this->loginAs($instructor)->putJson("/api/instructor/courses/{$course->id}", ['description' => str_repeat('Better syllabus. ', 5)])
            ->assertOk()->assertJsonPath('data.status', 'draft');
        $this->postJson("/api/instructor/courses/{$course->id}/submit")->assertOk()->assertJsonPath('data.status', 'pending');
    }

    public function test_invalid_transitions_are_refused(): void
    {
        $instructor = $this->instructor();
        $admin = $this->admin();
        $draft = $this->courseWithStatus(CourseStatus::Draft, ['instructor_id' => $instructor->id]);

        $this->loginAs($admin)->postJson("/api/admin/courses/{$draft->id}/approve")->assertStatus(409)->assertJsonPath('code', 'invalid_course_transition');
        $this->postJson("/api/admin/courses/{$draft->id}/publish")->assertStatus(409);
        $this->loginAs($instructor)->postJson("/api/instructor/courses/{$draft->id}/publish")->assertStatus(409);
    }

    public function test_published_course_only_allows_schedule_and_capacity_changes(): void
    {
        $instructor = $this->instructor();
        $course = $this->publishedCourse(['instructor_id' => $instructor->id, 'capacity' => 10]);
        $this->loginAs($instructor);

        $this->putJson("/api/instructor/courses/{$course->id}", ['title' => 'A brand new title'])
            ->assertStatus(409)->assertJsonPath('code', 'course_locked');

        $this->putJson("/api/instructor/courses/{$course->id}", ['capacity' => 25, 'enrollment_open' => false])
            ->assertOk()->assertJsonPath('data.capacity', 25)->assertJsonPath('data.enrollment_open', false);
    }

    public function test_capacity_cannot_be_lowered_below_confirmed_bookings(): void
    {
        $instructor = $this->instructor();
        $course = $this->publishedCourse(['instructor_id' => $instructor->id, 'capacity' => 10]);
        Booking::factory()->count(4)->create(['course_id' => $course->id]);

        $this->loginAs($instructor)->putJson("/api/instructor/courses/{$course->id}", ['capacity' => 3])
            ->assertUnprocessable()->assertJsonValidationErrors('capacity');

        $this->putJson("/api/instructor/courses/{$course->id}", ['capacity' => 4])->assertOk();
    }

    public function test_deletion_rules(): void
    {
        $instructor = $this->instructor();
        $draft = $this->courseWithStatus(CourseStatus::Draft, ['instructor_id' => $instructor->id]);
        $booked = $this->publishedCourse(['instructor_id' => $instructor->id]);
        Booking::factory()->create(['course_id' => $booked->id]);

        $this->loginAs($instructor)->deleteJson("/api/instructor/courses/{$draft->id}")->assertOk();
        $this->assertSoftDeleted('courses', ['id' => $draft->id]);

        $this->deleteJson("/api/instructor/courses/{$booked->id}")->assertStatus(409)->assertJsonPath('code', 'course_has_bookings');
        $this->assertNotSoftDeleted('courses', ['id' => $booked->id]);
    }

    public function test_instructor_lists_only_their_own_courses_and_students(): void
    {
        $mine = $this->instructor();
        $other = $this->instructor();
        $course = $this->publishedCourse(['instructor_id' => $mine->id]);
        $this->publishedCourse(['instructor_id' => $other->id]);
        Booking::factory()->count(3)->create(['course_id' => $course->id]);
        Booking::factory()->cancelled()->create(['course_id' => $course->id]);

        $this->loginAs($mine)->getJson('/api/instructor/courses')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/instructor/courses/{$course->id}/students")->assertOk()
            ->assertJsonCount(3, 'data')->assertJsonPath('course.seats_taken', 3)
            ->assertJsonStructure(['data' => [['student' => ['id', 'name', 'email']]]]);
        $this->getJson("/api/instructor/courses/{$course->id}/students?status=all")->assertJsonCount(4, 'data');
    }

    public function test_public_listing_shows_only_published_and_current_courses(): void
    {
        $published = $this->publishedCourse(['title' => 'Visible Python course']);
        $this->courseWithStatus(CourseStatus::Draft);
        $this->courseWithStatus(CourseStatus::Pending);
        $this->courseWithStatus(CourseStatus::Approved);
        $this->courseWithStatus(CourseStatus::Rejected);
        $this->publishedCourse(['start_date' => now()->subDays(40)->toDateString(), 'end_date' => now()->subDays(10)->toDateString()]);

        $this->getJson('/api/courses')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $published->id)
            ->assertJsonStructure(['data', 'links', 'meta' => ['current_page', 'last_page', 'per_page', 'total']]);
    }

    public function test_public_detail_hides_unpublished_courses(): void
    {
        $draft = $this->courseWithStatus(CourseStatus::Draft);
        $published = $this->publishedCourse();

        $this->getJson("/api/courses/{$draft->slug}")->assertNotFound()->assertJsonPath('code', 'not_found');
        $this->getJson("/api/courses/{$published->slug}")->assertOk()->assertJsonPath('data.id', $published->id);
        $this->getJson('/api/courses/does-not-exist')->assertNotFound();
    }

    public function test_search_and_filters(): void
    {
        $web = Category::factory()->create(['name' => 'Web']);
        $art = Category::factory()->create(['name' => 'Art']);
        $a = $this->publishedCourse(['title' => 'Laravel for Beginners', 'category_id' => $web->id, 'level' => 'beginner']);
        $b = $this->publishedCourse(['title' => 'Oil Painting', 'category_id' => $art->id, 'level' => 'advanced']);

        $this->getJson('/api/courses?search=laravel')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $a->id);
        $this->getJson("/api/courses?category={$art->id}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $b->id);
        $this->getJson("/api/courses?category={$web->slug}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $a->id);
        $this->getJson('/api/courses?level=advanced')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $b->id);
        $this->getJson('/api/courses?search=nothing-matches-this')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/courses?level=expert')->assertUnprocessable();
        // LIKE wildcards typed by the user are escaped
        $this->getJson('/api/courses?search=%25')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_availability_filter_excludes_full_courses(): void
    {
        $open = $this->publishedCourse(['capacity' => 5]);
        $full = $this->publishedCourse(['capacity' => 1]);
        Booking::factory()->create(['course_id' => $full->id]);

        $this->getJson('/api/courses?availability=open')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $open->id);
        $this->getJson('/api/courses')->assertJsonCount(2, 'data');
    }
}
