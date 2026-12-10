<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorProfile extends Model
{
    protected $fillable = ['headline', 'expertise', 'website'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
