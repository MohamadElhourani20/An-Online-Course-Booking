<?php

namespace Tests\Feature;

use App\Enums\CourseStatus;
use App\Models\Booking;
use App\Models\Category;
use App\Models\NewsletterSubscriber;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NewsletterAndCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_visitors_can_subscribe_to_the_newsletter(): void
    {
        $this->postJson('/api/newsletter/subscribe', ['email' => 'Reader@Example.com'])->assertCreated();

        $this->assertDatabaseHas('newsletter_subscribers', ['email' => 'reader@example.com', 'is_active' => 1]);
    }

    public function test_subscribing_twice_does_not_duplicate_or_reveal_existing_addresses(): void
    {
        $first = $this->postJson('/api/newsletter/subscribe', ['email' => 'reader@example.com']);
        $second = $this->postJson('/api/newsletter/subscribe', ['email' => 'reader@example.com']);

        $this->assertSame($first->status(), $second->status());
        $this->assertSame($first->json('message'), $second->json('message'));
        $this->assertSame(1, NewsletterSubscriber::count());
    }

    public function test_invalid_newsletter_email_is_rejected(): void
    {
        $this->postJson('/api/newsletter/subscribe', ['email' => 'not-an-email'])->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/api/newsletter/subscribe', [])->assertUnprocessable();
    }

    public function test_newsletter_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/newsletter/subscribe', ['email' => "reader{$i}@example.com"])->assertCreated();
        }

        $this->postJson('/api/newsletter/subscribe', ['email' => 'one-too-many@example.com'])->assertStatus(429)
            ->assertJsonPath('code', 'too_many_requests');
    }

    public function test_public_reference_data_and_statistics(): void
    {
        Category::factory()->count(2)->create();
        $course = $this->publishedCourse();
        Booking::factory()->count(2)->create(['course_id' => $course->id]);
        $this->courseWithStatus(CourseStatus::Draft);

        $this->getJson('/api/categories')->assertOk()->assertJsonStructure(['data' => [['id', 'name', 'slug']]]);
        $this->getJson('/api/languages')->assertOk();
        $this->getJson('/api/stats')->assertOk()
            ->assertJsonPath('data.published_courses', 1)
            ->assertJsonPath('data.bookings', 2)
            ->assertJsonPath('data.students', 2)
            ->assertJsonPath('data.instructors', 2); // the instructor of the published course + the one of the draft
        $this->getJson('/api/instructors')->assertOk()->assertJsonCount(1, 'data');
    }
}
