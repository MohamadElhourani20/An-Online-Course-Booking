<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserSeederTest extends TestCase
{
    use RefreshDatabase;

    private const EMAIL = 'admin@coursebooking.local';

    private function seedAdmin(): void
    {
        $this->artisan('db:seed', ['--class' => AdminUserSeeder::class])->assertSuccessful();
    }

    public function test_it_creates_an_active_administrator_with_a_hashed_password(): void
    {
        config(['admin.seed_password' => 'Sup3r#Secret-Pass']);

        $this->seedAdmin();

        $admin = User::where('email', self::EMAIL)->firstOrFail();
        $this->assertSame('Administrator', $admin->name);
        $this->assertSame(Role::Admin, $admin->role);
        $this->assertSame(UserStatus::Active, $admin->status);
        $this->assertNotNull($admin->email_verified_at);
        $this->assertNotSame('Sup3r#Secret-Pass', $admin->password, 'the plain password must never be stored');
        $this->assertTrue(Hash::check('Sup3r#Secret-Pass', $admin->password));
    }

    public function test_the_administrator_can_log_in_and_reach_every_admin_area(): void
    {
        config(['admin.seed_password' => 'Sup3r#Secret-Pass']);
        $this->seedAdmin();

        $this->postJson('/api/auth/login', ['email' => self::EMAIL, 'password' => 'Sup3r#Secret-Pass'])
            ->assertOk()
            ->assertJsonPath('data.role', 'admin');

        foreach (['dashboard', 'reports', 'activity-logs', 'users', 'courses', 'bookings', 'categories', 'languages', 'newsletter-subscribers'] as $area) {
            $this->getJson("/api/admin/{$area}")->assertOk();
        }
    }

    public function test_running_the_seeder_again_neither_duplicates_nor_changes_the_password(): void
    {
        config(['admin.seed_password' => 'First#Passw0rd-OK']);
        $this->seedAdmin();
        $hash = User::where('email', self::EMAIL)->value('password');

        config(['admin.seed_password' => 'Another#Passw0rd-X']);
        $this->seedAdmin();
        $this->seedAdmin();

        $this->assertSame(1, User::withTrashed()->where('email', self::EMAIL)->count());
        $this->assertSame($hash, User::where('email', self::EMAIL)->value('password'));
    }

    public function test_the_password_changes_only_on_an_explicit_reset_request(): void
    {
        config(['admin.seed_password' => 'First#Passw0rd-OK']);
        $this->seedAdmin();

        config(['admin.seed_password' => 'Reset#Passw0rd-OK', 'admin.reset_password' => true]);
        $this->seedAdmin();

        $this->assertTrue(Hash::check('Reset#Passw0rd-OK', User::where('email', self::EMAIL)->value('password')));
        $this->assertSame(1, User::where('email', self::EMAIL)->count());
    }

    public function test_a_strong_password_is_generated_when_none_is_supplied(): void
    {
        config(['admin.seed_password' => null]);

        $this->artisan('db:seed', ['--class' => AdminUserSeeder::class])
            ->expectsOutputToContain('Generated password')
            ->assertSuccessful();

        $hash = User::where('email', self::EMAIL)->value('password');
        $this->assertNotEmpty($hash);
        $this->assertStringStartsWith('$2y$', $hash, 'bcrypt hash expected');

        for ($i = 0; $i < 20; $i++) {
            $this->assertTrue(AdminUserSeeder::isStrong(AdminUserSeeder::generatePassword()));
        }
    }

    public function test_a_weak_supplied_password_is_rejected(): void
    {
        config(['admin.seed_password' => 'weak']);

        $this->expectException(\InvalidArgumentException::class);
        (new AdminUserSeeder)->run();
    }

    public function test_an_existing_non_admin_account_is_never_promoted(): void
    {
        $student = User::factory()->create(['email' => self::EMAIL]);
        $this->assertSame(Role::Student, $student->fresh()->role);

        config(['admin.seed_password' => 'Sup3r#Secret-Pass']);
        $this->seedAdmin();

        $this->assertSame(Role::Student, $student->fresh()->role);
        $this->assertFalse(Hash::check('Sup3r#Secret-Pass', $student->fresh()->password));
    }
}
