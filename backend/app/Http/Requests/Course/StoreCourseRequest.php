<?php

namespace App\Http\Requests\Course;

class StoreCourseRequest extends CourseRequest
{
    public function rules(): array
    {
        return array_merge($this->baseRules(true), [
            'start_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
        ]);
    }
}
