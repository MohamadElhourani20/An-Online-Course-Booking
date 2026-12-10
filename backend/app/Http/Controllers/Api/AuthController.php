<?php

namespace App\Http\Controllers\Api;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $this->ensureStateful($request);

        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = new User(collect($data)->only(['name', 'email', 'password', 'phone'])->all());
            // role/status are not mass assignable: set explicitly.
            $user->role = Role::from($data['role']);
            $user->status = UserStatus::Active;
            $user->save();

            if ($user->isInstructor()) {
                $user->instructorProfile()->create(['headline' => $data['headline'] ?? null]);
            }

            return $user;
        });

        ActivityLog::record($user, 'user.registered', "{$user->name} registered as {$user->role->value}", $user);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return (new UserResource($user->load('instructorProfile')))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $this->ensureStateful($request);

        $email = $request->validated('email');
        $throttleKey = Str::lower($email).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            throw new ApiException("Too many login attempts. Please try again in {$seconds} seconds.", 429, 'too_many_attempts');
        }

        $user = User::query()->where('email', $email)->first(); // soft-deleted users are excluded

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages(['email' => ['Invalid email or password.']]);
        }

        if (! $user->isActive()) {
            throw new ApiException('Your account has been suspended. Please contact the administrator.', 403, 'account_suspended');
        }

        RateLimiter::clear($throttleKey);

        Auth::guard('web')->login($user, $request->boolean('remember'));
        $request->session()->regenerate(); // prevents session fixation

        $user->forceFill(['last_login_at' => now()])->saveQuietly();
        ActivityLog::record($user, 'user.login', "{$user->name} logged in", $user);

        return (new UserResource($user->load('instructorProfile')))->response();
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'You have been logged out.']);
    }

    public function user(Request $request): UserResource
    {
        return new UserResource($request->user()->load('instructorProfile'));
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        // The same answer is returned whether or not the e-mail exists
        // (prevents account enumeration).
        Password::sendResetLink($request->only('email'));

        return response()->json(['message' => 'If an account exists for this e-mail address, a password reset link has been sent.']);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                DB::table('sessions')->where('user_id', $user->getKey())->delete();
                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => ['This password reset link is invalid or has expired.']]);
        }

        return response()->json(['message' => 'Your password has been reset. You can now log in.']);
    }

    private function ensureStateful(Request $request): void
    {
        if (! $request->hasSession()) {
            throw new ApiException('This endpoint must be called from the web application.', 400, 'not_stateful');
        }
    }
}
