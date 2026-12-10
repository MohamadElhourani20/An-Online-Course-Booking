<?php

namespace App\Enums;

enum Role: string
{
    case Student = 'student';
    case Instructor = 'instructor';
    case Admin = 'admin';

    /** Roles that a visitor may pick during public registration. */
    public static function registrable(): array
    {
        return [self::Student->value, self::Instructor->value];
    }
}
