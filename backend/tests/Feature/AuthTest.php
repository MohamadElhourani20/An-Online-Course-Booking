<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function validRegistration(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Test Student',
            'email' => 'new.student@example.com',
            'password' => 'Secret#123',
            'password_confirmation' => 'Secret#123',
            'role' => 'student',
        ], $overrides);
    }

    public function test_unauthenticated_request_without_json_accept_header_gets_401_not_500(): void
    {
        $this->get('/api/admin/dashboard', ['Accept' => 'text/html'])
            ->assertUnauthorized()
            ->assertJsonPath('code', 'unauthenticated');

        $this->get('/api/auth/user')->assertUnauthorized();
    }

    public function test_student_can_register_and_is_logged_in(): void
    {
        $this->postJson('/api/auth/register', $this->validRegistration())
            ->assertCreated()
            ->assertJsonPath('data.email', 'new.student@example.com')
            ->assertJsonPath('data.role', 'student')
            ->assertJsonMissingPath('data.password');

        $user = User::where('email', 'new.student@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('Secret#123', $user->password), 'password must be stored hashed');
        $this->assertNotSame('Secret#123', $user->password);
        $this->assertAuthenticatedAs($user);
    }

    public function test_instructor_registration_creates_an_instructor_profile(): void
    {
        $this->postJson('/api/auth/register', $this->validRegistration([
            'email' => 'teacher@example.com', 'role' => 'instructor', 'headline' => 'Math tutor',
        ]))->assertCreated()->assertJsonPath('data.instructor_profile.headline', 'Math tutor');

        $this->assertDatabaseHas('instructor_profiles', ['headline' => 'Math tutor']);
    }

    public function test_public_registration_cannot_create_an_administrator(): void
    {
        $this->postJson('/api/auth/register', $this->validRegistration(['role' => 'admin']))
            ->assertUnprocessable()->assertJsonValidationErrors('role');

        $this->assertDatabaseMissing('users', ['email' => 'new.student@example.com']);
    }

    public function test_role_and_status_cannot_be_mass_assigned(): void
    {
        $user = new User(['name' => 'X', 'email' => 'x@example.com', 'password' => 'abc', 'role' => 'admin', 'status' => 'suspended']);

        $this->assertNull($user->getAttribute('role'));
        $this->assertNull($user->getAttribute('status'));
    }

    public function test_duplicate_email_is_rejected(): void
    {
        $this->student(['email' => 'taken@example.com']);

        $this->postJson('/api/auth/register', $this->validRegistration(['email' => 'taken@example.com']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_weak_passwords_and_missing_fields_are_rejected(): void
    {
        $this->postJson('/api/auth/register', $this->validRegistration(['password' => 'short', 'password_confirmation' => 'short']))
            ->assertUnprocessable()->assertJsonValidationErrors('password');

        $this->postJson('/api/auth/register', [])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'email', 'password', 'role']);
    }

    public function test_user_can_login_and_fetch_profile(): void
    {
        $user = $this->student(['email' => 'login@example.com', 'password' => 'Secret#123']);

        $this->postJson('/api/auth/login', ['email' => 'LOGIN@example.com', 'password' => 'Secret#123'])
            ->assertOk()->assertJsonPath('data.id', $user->id);

        $this->getJson('/api/auth/user')->assertOk()->assertJsonPath('data.email', 'login@example.com');
        $this->assertNotNull($user->fresh()->last_login_at);
    }

    public function test_login_with_wrong_credentials_returns_a_clear_error(): void
    {
        $this->student(['email' => 'login@example.com', 'password' => 'Secret#123']);

        $this->postJson('/api/auth/login', ['email' => 'login@example.com', 'password' => 'wrong'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Invalid email or password.');

        $this->postJson('/api/auth/login', ['email' => 'nobody@example.com', 'password' => 'whatever'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Invalid email or password.');

        $this->assertGuest();
    }

    public function test_login_is_rate_limited_after_five_failures(): void
    {
        $this->student(['email' => 'login@example.com', 'password' => 'Secret#123']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'login@example.com', 'password' => 'bad'])->assertUnprocessable();
        }

        $this->postJson('/api/auth/login', ['email' => 'login@example.com', 'password' => 'Secret#123'])
            ->assertStatus(429)->assertJsonPath('code', 'too_many_attempts');
    }

    public function test_suspended_account_cannot_login(): void
    {
        User::factory()->suspended()->create(['email' => 'sus@example.com', 'password' => 'Secret#123']);

        $this->postJson('/api/auth/login', ['email' => 'sus@example.com', 'password' => 'Secret#123'])
            ->assertForbidden()->assertJsonPath('code', 'account_suspended');
    }

    public function test_deleted_account_cannot_login(): void
    {
        $user = $this->student(['email' => 'gone@example.com', 'password' => 'Secret#123']);
        $user->delete();

        $this->postJson('/api/auth/login', ['email' => 'gone@example.com', 'password' => 'Secret#123'])
            ->assertUnprocessable()->assertJsonPath('errors.email.0', 'Invalid email or password.');
    }

    public function test_user_suspended_after_login_loses_access(): void
    {
        $user = $this->student();
        $this->loginAs($user);
        $this->getJson('/api/auth/user')->assertOk();

        $user->forceFill(['status' => 'suspended'])->save();

        $this->getJson('/api/auth/user')->assertForbidden()->assertJsonPath('code', 'account_suspended');
    }

    public function test_guest_gets_401_json_on_protected_routes(): void
    {
        $this->getJson('/api/auth/user')->assertUnauthorized()->assertJsonPath('code', 'unauthenticated');
        $this->getJson('/api/bookings')->assertUnauthorized();
    }

    public function test_logout_ends_the_session(): void
    {
        $this->loginAs($this->student());

        $this->postJson('/api/auth/logout')->assertOk();
        $this->assertGuest('web');
    }

    public function test_forgot_password_never_reveals_whether_an_email_exists(): void
    {
        $this->student(['email' => 'exists@example.com']);

        $a = $this->postJson('/api/auth/forgot-password', ['email' => 'exists@example.com']);
        $b = $this->postJson('/api/auth/forgot-password', ['email' => 'missing@example.com']);

        $a->assertOk();
        $b->assertOk();
        $this->assertSame($a->json('message'), $b->json('message'));
    }

    public function test_password_can_be_reset_with_a_valid_token(): void
    {
        $user = $this->student(['email' => 'reset@example.com', 'password' => 'OldPass#123']);
        $token = Password::createToken($user);

        $this->postJson('/api/auth/reset-password', [
            'token' => $token, 'email' => 'reset@example.com',
            'password' => 'NewPass#456', 'password_confirmation' => 'NewPass#456',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPass#456', $user->fresh()->password));

        $this->postJson('/api/auth/reset-password', [
            'token' => 'invalid', 'email' => 'reset@example.com',
            'password' => 'Another#789', 'password_confirmation' => 'Another#789',
        ])->assertUnprocessable();
    }

    public function test_profile_update_and_password_change(): void
    {
        $user = $this->student(['password' => 'OldPass#123']);
        $this->loginAs($user);

        $this->putJson('/api/profile', ['name' => 'New Name', 'email' => $user->email, 'bio' => '<b>Hello</b> world'])
            ->assertOk()->assertJsonPath('data.name', 'New Name')->assertJsonPath('data.bio', 'Hello world');

        $this->putJson('/api/profile/password', [
            'current_password' => 'wrong', 'password' => 'NewPass#456', 'password_confirmation' => 'NewPass#456',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->putJson('/api/profile/password', [
            'current_password' => 'OldPass#123', 'password' => 'NewPass#456', 'password_confirmation' => 'NewPass#456',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPass#456', $user->fresh()->password));
    }

    public function test_profile_email_must_stay_unique(): void
    {
        $other = $this->student(['email' => 'other@example.com']);
        $this->loginAs($this->student());

        $this->putJson('/api/profile', ['name' => 'Me', 'email' => $other->email])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_api_responses_carry_security_headers_and_hide_sensitive_fields(): void
    {
        $user = $this->student();
        $response = $this->loginAs($user)->getJson('/api/auth/user');

        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertJsonMissingPath('data.password')->assertJsonMissingPath('data.remember_token');
        $this->assertSame(Role::Student->value, $response->json('data.role'));
    }
}
