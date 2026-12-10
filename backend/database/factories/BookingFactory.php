<?php

namespace Database\Factories;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\Course;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    public function definition(): array
    {
        return [
            'reference' => Booking::generateReference(),
            'user_id' => User::factory()->student(),
            'course_id' => Course::factory()->published(),
            'status' => BookingStatus::Confirmed,
            'booked_at' => now()->subDays(fake()->numberBetween(0, 20)),
        ];
    }

    public function cancelled(): static
    {
        return $this->state(fn () => [
            'status' => BookingStatus::Cancelled,
            'cancelled_at' => now()->subDay(),
        ]);
    }
}
