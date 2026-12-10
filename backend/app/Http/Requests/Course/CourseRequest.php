<?php

namespace App\Http\Requests\Course;

use App\Enums\CourseLevel;
use App\Support\Sanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Shared validation for creating and updating a course.
 * Updates make every field optional ("sometimes").
 */
abstract class CourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // authorisation is done by CoursePolicy in the controller
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        foreach (['title', 'summary', 'description'] as $field) {
            if ($this->has($field)) {
                $merge[$field] = Sanitizer::text($this->input($field));
            }
        }
        // multipart/form-data sends booleans as strings
        foreach (['enrollment_open', 'remove_image'] as $field) {
            if ($this->has($field)) {
                $v = $this->input($field);
                $merge[$field] = match ($v) {
                    'true', 'on' => true,
                    'false', 'off' => false,
                    default => $v,
                };
            }
        }
        $this->merge($merge);
    }

    protected function baseRules(bool $required): array
    {
        $req = $required ? 'required' : 'sometimes';

        return [
            'title' => [$req, 'string', 'min:5', 'max:150'],
            'summary' => [$req, 'string', 'min:10', 'max:300'],
            'description' => [$req, 'string', 'min:30', 'max:10000'],
            'category_id' => [$req, 'integer', Rule::exists('categories', 'id')],
            'language_id' => [$req, 'integer', Rule::exists('languages', 'id')->where('is_active', true)],
            'level' => [$req, Rule::enum(CourseLevel::class)],
            'end_date' => [$req, 'date_format:Y-m-d'],
            'duration_hours' => [$req, 'integer', 'min:1', 'max:1000'],
            'capacity' => [$req, 'integer', 'min:1', 'max:10000'],
            'enrollment_open' => ['sometimes', 'boolean'],
            // Secure upload: real image content, allow-listed types, size and dimensions.
            // SVG is intentionally not allowed (it can contain scripts).
            'image' => [
                'nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048',
                'dimensions:min_width=300,min_height=150,max_width=6000,max_height=6000',
            ],
            'remove_image' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'image.max' => 'The image must not be larger than 2 MB.',
            'image.mimes' => 'The image must be a JPG, PNG or WebP file.',
            'image.uploaded' => 'The image could not be uploaded. Please try again with a smaller file.',
            'language_id.exists' => 'The selected language is not available.',
        ];
    }
}
