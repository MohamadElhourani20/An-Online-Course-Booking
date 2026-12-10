<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

class BookingPolicy
{
    public function create(User $user): bool
    {
        return $user->isStudent() && $user->isActive();
    }

    /** The student, the instructor of the course, or an administrator. */
    public function view(User $user, Booking $booking): bool
    {
        return $user->isAdmin()
            || $booking->user_id === $user->getKey()
            || $booking->course?->instructor_id === $user->getKey();
    }

    /** Further business rules (cancellation window) are checked by BookingService. */
    public function cancel(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || $booking->user_id === $user->getKey();
    }
}
