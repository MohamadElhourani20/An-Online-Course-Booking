<?php

namespace App\Policies;

use App\Enums\CourseStatus;
use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    /** Published courses are public; other statuses only for the owner and admins. */
    public function view(?User $user, Course $course): bool
    {
        if ($course->status === CourseStatus::Published) {
            return true;
        }

        return $user !== null && ($user->isAdmin() || $this->owns($user, $course));
    }

    public function create(User $user): bool
    {
        return $user->isInstructor() && $user->isActive();
    }

    /** Instructors edit only their own courses. */
    public function update(User $user, Course $course): bool
    {
        return $user->isInstructor() && $this->owns($user, $course);
    }

    public function submit(User $user, Course $course): bool
    {
        return $this->update($user, $course);
    }

    public function delete(User $user, Course $course): bool
    {
        return $user->isAdmin() || $this->update($user, $course);
    }

    public function publish(User $user, Course $course): bool
    {
        return $user->isAdmin() || $this->update($user, $course);
    }

    public function review(User $user, Course $course): bool
    {
        return $user->isAdmin();
    }

    public function viewStudents(User $user, Course $course): bool
    {
        return $user->isAdmin() || $this->update($user, $course);
    }

    private function owns(User $user, Course $course): bool
    {
        return $course->instructor_id === $user->getKey();
    }
}
