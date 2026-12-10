<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Creates the real administrator account (not demo data), safely and repeatably.
 *
 *   php artisan db:seed --class=AdminUserSeeder
 *
 * - The account is identified by its e-mail address, so running the seeder again never creates a duplicate.
 * - An existing account is left untouched. Its password changes only when ADMIN_SEED_RESET_PASSWORD=true.
 * - The password comes from ADMIN_SEED_PASSWORD (config/admin.php). If it is empty, a strong random password is
 *   generated and shown once. It is stored only as a bcrypt hash and never appears in the code or in Git.
 * - The system has no separate permission tables: the `admin` role is what grants every administrator
 *   permission (route middleware `role:admin` and the policies). The account is therefore role=admin, status=active.
 * - An existing account of another role is never promoted silently (privilege-escalation guard).
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) config('admin.email');
        $name = (string) config('admin.name');

        $user = User::withTrashed()->where('email', $email)->first();

        if ($user) {
            $this->handleExisting($user);

            return;
        }

        [$password, $generated] = $this->resolvePassword();

        $user = new User;
        $user->name = $name;
        $user->email = $email;
        $user->password = $password; // hashed by the model's 'hashed' cast (bcrypt)
        $user->role = Role::Admin;     // role / status are not mass-assignable, so they are set explicitly
        $user->status = UserStatus::Active;
        $user->email_verified_at = now();
        $user->save();

        $this->command?->info("Administrator account created: {$email}");
        if ($generated) {
            $this->command?->warn("Generated password (shown only once, store it safely): {$password}");
        }
    }

    private function handleExisting(User $user): void
    {
        $email = $user->email;

        if ($user->role !== Role::Admin) {
            $this->command?->error("{$email} already exists with the role '{$user->role->value}'. It was NOT changed or promoted.");

            return;
        }

        if ($user->trashed()) {
            $this->command?->warn("{$email} exists but is soft-deleted. Restore it manually if you want to use it.");

            return;
        }

        if (config('admin.reset_password') !== true) {
            $this->command?->info("Administrator {$email} already exists. Nothing was changed (set ADMIN_SEED_RESET_PASSWORD=true to reset the password).");

            return;
        }

        [$password, $generated] = $this->resolvePassword();
        $user->password = $password;
        $user->save();

        $this->command?->info("Password of {$email} was reset on explicit request.");
        if ($generated) {
            $this->command?->warn("Generated password (shown only once, store it safely): {$password}");
        }
    }

    /**
     * @return array{0: string, 1: bool} [plain password, was it generated]
     */
    private function resolvePassword(): array
    {
        $supplied = config('admin.seed_password');

        if (is_string($supplied) && $supplied !== '') {
            if (! self::isStrong($supplied)) {
                throw new \InvalidArgumentException('ADMIN_SEED_PASSWORD must have at least 12 characters with upper-case, lower-case, a digit and a symbol.');
            }

            return [$supplied, false];
        }

        return [self::generatePassword(), true];
    }

    public static function isStrong(string $password): bool
    {
        return strlen($password) >= 12
            && preg_match('/[a-z]/', $password)
            && preg_match('/[A-Z]/', $password)
            && preg_match('/\d/', $password)
            && preg_match('/[^A-Za-z0-9]/', $password);
    }

    /** 20 characters from a cryptographically secure source, always containing every character class. */
    public static function generatePassword(): string
    {
        $sets = ['abcdefghjkmnpqrstuvwxyz', 'ABCDEFGHJKMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_+='];
        $all = implode('', $sets);

        $chars = array_map(fn (string $set) => $set[random_int(0, strlen($set) - 1)], $sets);
        while (count($chars) < 20) {
            $chars[] = $all[random_int(0, strlen($all) - 1)];
        }

        // Fisher-Yates shuffle with a secure RNG
        for ($i = count($chars) - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
        }

        return implode('', $chars);
    }
}
