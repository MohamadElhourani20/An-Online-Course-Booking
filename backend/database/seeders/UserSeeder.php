<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\InstructorProfile;
use App\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Demo accounts. All fictional (example.com). Password: Password@123
 */
class UserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make(UserFactory::DEMO_PASSWORD);

        $this->account('Demo Administrator', 'admin@example.com', Role::Admin, $password, 6);

        $instructors = [
            ['Layla Haddad', 'instructor1@example.com', 'UX Researcher & Design Lead', 'User research, usability testing, design thinking'],
            ['Omar Nasser', 'instructor2@example.com', 'Senior Web Developer', 'HTML, CSS, JavaScript, React, accessibility'],
            ['Sara Khoury', 'instructor3@example.com', 'Lecturer in Philosophy & Psychology', 'Logic, ethics, contemplative studies'],
            ['Yousef Barakat', 'instructor4@example.com', 'Data Analyst & Photographer', 'Python, SQL, documentary photography'],
        ];

        foreach ($instructors as $i => [$name, $email, $headline, $expertise]) {
            $user = $this->account($name, $email, Role::Instructor, $password, 5 - ($i % 3));
            $user->bio = "{$name} has fictional experience teaching adult learners and loves practical, project-based classes.";
            $user->save();
            InstructorProfile::query()->updateOrCreate(['user_id' => $user->id], [
                'headline' => $headline, 'expertise' => $expertise, 'website' => 'https://example.com/'.str($name)->slug(),
            ]);
        }

        $students = [
            'Noor Saleh', 'Khaled Mansour', 'Dina Rahal', 'Tariq Aziz', 'Maya Farouk', 'Hadi Qasem',
            'Rana Issa', 'Fadi Khalil', 'Lina Abbas', 'Samer Jaber', 'Huda Younis', 'Ziad Habib',
        ];

        foreach ($students as $i => $name) {
            $this->account($name, 'student'.($i + 1).'@example.com', Role::Student, $password, 5 - ($i % 5));
        }

        // One suspended account to demonstrate account suspension.
        $suspended = $this->account('Suspended Demo Student', 'suspended@example.com', Role::Student, $password, 2);
        $suspended->status = UserStatus::Suspended;
        $suspended->save();
    }

    private function account(string $name, string $email, Role $role, string $password, int $monthsAgo): User
    {
        $user = User::query()->firstOrNew(['email' => $email]);
        $user->name = $name;
        $user->password = $password; // already hashed (the 'hashed' cast keeps hashed values)
        $user->role = $role;
        $user->status = UserStatus::Active;
        $user->email_verified_at = now();
        $user->phone = '+1 555 010 '.str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);
        if (! $user->exists) {
            // Spread registrations over the last months so that charts are meaningful.
            $user->created_at = now()->subMonths($monthsAgo)->subDays(random_int(0, 20));
        }
        $user->save();

        return $user;
    }
}
