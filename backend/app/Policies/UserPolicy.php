<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function manage(User $actor, User $target): bool
    {
        // Administrators manage everyone except themselves (no self-lockout).
        return $actor->isAdmin() && $actor->isNot($target);
    }
}
