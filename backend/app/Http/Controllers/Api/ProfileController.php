<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ProfileController extends Controller
{
    public function update(UpdateProfileRequest $request): UserResource
    {
        $user = $request->user();
        $data = $request->validated();

        DB::transaction(function () use ($user, $data) {
            $user->fill(collect($data)->only(['name', 'email', 'phone', 'bio'])->all())->save();

            if ($user->isInstructor()) {
                $user->instructorProfile()->updateOrCreate([], collect($data)->only(['headline', 'expertise', 'website'])->all());
            }
        });

        ActivityLog::record($user, 'profile.updated', "{$user->name} updated their profile", $user);

        return new UserResource($user->fresh()->load('instructorProfile'));
    }

    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->password = $request->validated('password'); // hashed by the model cast
        $user->save();

        ActivityLog::record($user, 'profile.password_changed', "{$user->name} changed their password", $user);

        return response()->json(['message' => 'Your password has been updated.']);
    }
}
