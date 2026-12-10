<?php

namespace App\Models;

use App\Enums\BookingStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Booking extends Model
{
    use HasFactory;

    /** Nothing is mass assignable: bookings are only created by BookingService. */
    protected $guarded = ['*'];

    protected function casts(): array
    {
        return [
            'status' => BookingStatus::class,
            'booked_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Keep the "active" marker (used by the UNIQUE constraint) consistent.
        static::saving(function (Booking $booking) {
            $booking->active = $booking->status === BookingStatus::Confirmed ? 1 : null;
        });
    }

    public static function generateReference(): string
    {
        do {
            $reference = 'BK-'.strtoupper(Str::random(8));
        } while (self::where('reference', $reference)->exists());

        return $reference;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by')->withTrashed();
    }

    public function isConfirmed(): bool
    {
        return $this->status === BookingStatus::Confirmed;
    }
}
