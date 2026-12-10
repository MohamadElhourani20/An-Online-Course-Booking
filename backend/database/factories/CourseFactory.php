<?php

namespace Database\Factories;

use App\Enums\CourseLevel;
use App\Enums\CourseStatus;
use App\Models\Category;
use App\Models\Course;
use App\Models\Language;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        $title = fake()->unique()->sentence(4);
        $start = now()->addDays(fake()->numberBetween(10, 60));

        return [
            'instructor_id' => User::factory()->instructor(),
            'category_id' => Category::factory(),
            'language_id' => Language::factory(),
            'title' => rtrim($title, '.'),
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(6)),
            'summary' => fake()->sentence(12),
            'description' => fake()->paragraphs(3, true),
            'level' => fake()->randomElement(CourseLevel::cases()),
            'start_date' => $start->toDateString(),
            'end_date' => $start->copy()->addDays(fake()->numberBetween(14, 60))->toDateString(),
            'duration_hours' => fake()->numberBetween(4, 40),
            'capacity' => fake()->numberBetween(10, 40),
            'enrollment_open' => true,
            'status' => CourseStatus::Draft,
        ];
    }

    public function status(CourseStatus $status): static
    {
        return $this->state(fn () => array_filter([
            'status' => $status,
            'submitted_at' => in_array($status, [CourseStatus::Pending, CourseStatus::Approved, CourseStatus::Rejected, CourseStatus::Published], true) ? now()->subDays(3) : null,
            'reviewed_at' => in_array($status, [CourseStatus::Approved, CourseStatus::Rejected, CourseStatus::Published], true) ? now()->subDays(2) : null,
            'published_at' => $status === CourseStatus::Published ? now()->subDay() : null,
            'rejection_reason' => $status === CourseStatus::Rejected ? 'The description needs more detail.' : null,
        ], fn ($v) => $v !== null));
    }

    public function published(): static
    {
        return $this->status(CourseStatus::Published);
    }

    public function pending(): static
    {
        return $this->status(CourseStatus::Pending);
    }

    public function forInstructor(User $instructor): static
    {
        return $this->state(['instructor_id' => $instructor->getKey()]);
    }
}
