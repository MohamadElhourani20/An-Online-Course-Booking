<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Seeds FICTIONAL demonstration data only (see README for the demo accounts).
 * It refuses to run in production.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('Demo data is never seeded in production.');

            return;
        }

        $this->call([
            CatalogSeeder::class,
            UserSeeder::class,
            CourseSeeder::class,
            BookingSeeder::class,
            NewsletterSeeder::class,
        ]);
    }
}
