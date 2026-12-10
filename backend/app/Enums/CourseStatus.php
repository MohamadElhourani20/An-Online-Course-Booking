<?php

namespace App\Enums;

/**
 * Course approval workflow:
 * Draft -> Pending -> (Approved | Rejected) -> Published
 */
enum CourseStatus: string
{
    case Draft = 'draft';
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Published = 'published';
}
