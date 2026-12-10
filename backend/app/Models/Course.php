<?php

namespace App\Models;

use App\Enums\BookingStatus;
use App\Enums\CourseLevel;
use App\Enums\CourseStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Course extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * `instructor_id`, `status`, `slug`, `image_path` and the review fields are
     * deliberately excluded: they are only set by services/controllers.
     */
    protected $fillable = [
        'category_id',
        'language_id',
        'title',
        'summary',
        'description',
        'level',
        'start_date',
        'end_date',
        'duration_hours',
        'capacity',
        'enrollment_open',
    ];

    protected function casts(): array
    {
        return [
            'level' => CourseLevel::class,
            'status' => CourseStatus::class,
            'start_date' => 'date',
            'end_date' => 'date',
            'enrollment_open' => 'boolean',
            'duration_hours' => 'integer',
            'capacity' => 'integer',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id')->withTrashed();
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by')->withTrashed();
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function language(): BelongsTo
    {
        return $this->belongsTo(Language::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /** Used to eager load only the viewer's own booking (see CourseResource). */
    public function myBookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function confirmedBookings(): HasMany
    {
        return $this->hasMany(Booking::class)->where('status', BookingStatus::Confirmed->value);
    }

    /** Courses that may be shown in the public catalogue. */
    public function scopePubliclyListed(Builder $query): Builder
    {
        return $query->where('status', CourseStatus::Published->value)
            ->whereDate('end_date', '>=', now()->toDateString());
    }

    /** Adds `confirmed_bookings_count` (the number of seats taken). */
    public function scopeWithSeatsTaken(Builder $query): Builder
    {
        return $query->withCount('confirmedBookings');
    }

    public function seatsTaken(): int
    {
        return (int) ($this->confirmed_bookings_count ?? $this->confirmedBookings()->count());
    }

    public function seatsLeft(): int
    {
        return max(0, $this->capacity - $this->seatsTaken());
    }

    /**
     * open   – students can book
     * full   – capacity reached
     * closed – not bookable (unpublished, manually closed, started or ended)
     */
    public function enrollmentStatus(): string
    {
        if ($this->status !== CourseStatus::Published
            || ! $this->enrollment_open
            || $this->start_date->lt(now()->startOfDay())) {
            return 'closed';
        }

        return $this->seatsLeft() === 0 ? 'full' : 'open';
    }
}
