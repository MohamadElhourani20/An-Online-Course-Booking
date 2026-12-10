<?php

/*
|--------------------------------------------------------------------------
| Seeded administrator account (see database/seeders/AdminUserSeeder.php)
|--------------------------------------------------------------------------
|
| The password is NEVER stored in the code base. Supply it for one run through the
| environment (do not put it in .env.example or commit it), for example:
|
|   $env:ADMIN_SEED_PASSWORD = '<strong password>'
|   php artisan db:seed --class=AdminUserSeeder
|
| If ADMIN_SEED_PASSWORD is empty, the seeder generates a random strong password and
| prints it once on the console. An existing account is left untouched unless
| ADMIN_SEED_RESET_PASSWORD=true is set explicitly.
*/

return [
    'name' => 'Administrator',
    'email' => 'admin@coursebooking.local',
    'seed_password' => env('ADMIN_SEED_PASSWORD'),
    'reset_password' => (bool) env('ADMIN_SEED_RESET_PASSWORD', false),
];
