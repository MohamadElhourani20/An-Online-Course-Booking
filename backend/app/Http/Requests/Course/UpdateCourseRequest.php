<?php

namespace App\Http\Requests\Course;

use App\Models\Course;
use Illuminate\Validation\Validator;

class UpdateCourseRequest extends CourseRequest
{
    public function rules(): array
    {
        /** @var Course $course */
        $course = $this->route('course');
        $rules = $this->baseRules(false);

        // A past start date is only rejected when the instructor actually changes it.
        $startRules = ['sometimes', 'date_format:Y-m-d'];
        if ($this->has('start_date') && $this->input('start_date') !== $course->start_date->toDateString()) {
            $startRules[] = 'after_or_equal:today';
        }
        $rules['start_date'] = $startRules;

        return $rules;
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                /** @var Course $course */
                $course = $this->route('course');
                $start = $this->input('start_date', $course->start_date->toDateString());
                $end = $this->input('end_date', $course->end_date->toDateString());

                if (! $validator->errors()->has('end_date') && ! $validator->errors()->has('start_date') && $end < $start) {
                    $validator->errors()->add('end_date', 'The end date must be on or after the start date.');
                }
            },
        ];
    }
}
