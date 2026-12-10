<?php

namespace App\Http\Resources;

use App\Models\Booking;
use App\Models\Course;
use App\Services\BookingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Course */
class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $privileged = $user && ($user->isAdmin() || $user->getKey() === $this->instructor_id);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'summary' => $this->summary,
            'description' => $this->description,
            'level' => $this->level->value,
            'image_url' => $this->image_path ? Storage::disk('public')->url($this->image_path) : null,
            'start_date' => $this->start_date->toDateString(),
            'end_date' => $this->end_date->toDateString(),
            'duration_hours' => $this->duration_hours,
            'capacity' => $this->capacity,
            'seats_taken' => $this->seatsTaken(),
            'seats_left' => $this->seatsLeft(),
            'enrollment_open' => $this->enrollment_open,
            'enrollment_status' => $this->enrollmentStatus(),
            'status' => $this->status->value,
            'rejection_reason' => $this->when($privileged, $this->rejection_reason),
            'published_at' => $this->published_at?->toIso8601String(),
            'submitted_at' => $this->when($privileged, $this->submitted_at?->toIso8601String()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id, 'name' => $this->category->name, 'slug' => $this->category->slug,
            ]),
            'language' => $this->whenLoaded('language', fn () => [
                'id' => $this->language->id, 'name' => $this->language->name, 'code' => $this->language->code,
            ]),
            'instructor' => $this->whenLoaded('instructor', fn () => [
                'id' => $this->instructor->id,
                'name' => $this->instructor->name,
                'headline' => $this->instructor->relationLoaded('instructorProfile')
                    ? $this->instructor->instructorProfile?->headline : null,
                'bio' => $this->instructor->relationLoaded('instructorProfile') ? $this->instructor->bio : null,
            ]),
            // Only present when the controller eager loaded the viewer's own booking.
            'my_booking' => $this->whenLoaded('myBookings', function () use ($request) {
                /** @var Booking|null $booking */
                $booking = $this->myBookings->first();

                if (! $booking) {
                    return null;
                }

                $booking->setRelation('course', $this->resource);

                return [
                    'id' => $booking->id,
                    'reference' => $booking->reference,
                    'can_cancel' => app(BookingService::class)->canCancel($booking, $request->user()),
                ];
            }),
        ];
    }
}
