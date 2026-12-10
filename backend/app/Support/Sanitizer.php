<?php

namespace App\Support;

class Sanitizer
{
    /** Strip HTML tags and surrounding whitespace from user supplied text. */
    public static function text(mixed $value): mixed
    {
        return is_string($value) ? trim(strip_tags($value)) : $value;
    }
}
