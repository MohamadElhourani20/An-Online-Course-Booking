<?php

namespace App\Http\Resources;

use App\Models\Booking;
use App\Services\BookingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Booking */
class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $service = app(BookingService::class);
        $canCancel = $this->relationLoaded('course') && $request->user()
            ? $service->canCancel($this->resource, $request->user())
            : false;

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'status' => $this->status->value,
            'booked_at' => $this->booked_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancellation_reason' => $this->cancellation_reason,
            'can_cancel' => $canCancel,
            'cancellation_deadline' => $this->whenLoaded('course', fn () => $service->cancellationDeadline($this->course)->toIso8601String()),
            'course' => new CourseResource($this->whenLoaded('course')),
            'student' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
        ];
    }
}
