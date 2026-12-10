<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /** Password used by every factory/seeded demo account. */
    public const DEMO_PASSWORD = 'Password@123';

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make(self::DEMO_PASSWORD),
            'role' => Role::Student,
            'status' => UserStatus::Active,
            'phone' => fake()->numerify('+1 555 ### ####'),
            'remember_token' => Str::random(10),
        ];
    }

    public function student(): static
    {
        return $this->state(['role' => Role::Student]);
    }

    public function instructor(): static
    {
        return $this->state(['role' => Role::Instructor])
            ->afterCreating(fn (User $user) => $user->instructorProfile()->firstOrCreate(
                [],
                ['headline' => fake()->jobTitle(), 'expertise' => 'Teaching, mentoring'],
            ));
    }

    public function admin(): static
    {
        return $this->state(['role' => Role::Admin]);
    }

    public function suspended(): static
    {
        return $this->state(['status' => UserStatus::Suspended]);
    }

    public function unverified(): static
    {
        return $this->state(['email_verified_at' => null]);
    }
}
