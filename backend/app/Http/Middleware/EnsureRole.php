<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Role based access control, enforced on the server:
 *   Route::middleware('role:admin,instructor')
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user || ! in_array($user->role->value, $roles, true)) {
            return response()->json([
                'message' => 'You do not have permission to access this resource.',
                'code' => 'forbidden_role',
            ], 403);
        }

        return $next($request);
    }
}
