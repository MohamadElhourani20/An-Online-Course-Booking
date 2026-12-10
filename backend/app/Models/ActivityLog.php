<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Model as EloquentModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = ['*'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** Record a platform activity (shown in the admin dashboard). */
    public static function record(?User $user, string $action, string $description, ?EloquentModel $subject = null): self
    {
        $log = new self;
        $log->user_id = $user?->getKey();
        $log->action = $action;
        $log->description = mb_substr($description, 0, 255);
        $log->subject_type = $subject ? strtolower(class_basename($subject)) : null;
        $log->subject_id = $subject?->getKey();
        $log->ip_address = request()?->ip();
        $log->save();

        return $log;
    }
}
