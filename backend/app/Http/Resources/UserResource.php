<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role->value,
            'status' => $this->status->value,
            'phone' => $this->phone,
            'bio' => $this->bio,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'instructor_profile' => $this->whenLoaded('instructorProfile', fn () => $this->instructorProfile ? [
                'headline' => $this->instructorProfile->headline,
                'expertise' => $this->instructorProfile->expertise,
                'website' => $this->instructorProfile->website,
            ] : null),
            'courses_count' => $this->whenCounted('courses'),
            'bookings_count' => $this->whenCounted('bookings'),
        ];
    }
}
