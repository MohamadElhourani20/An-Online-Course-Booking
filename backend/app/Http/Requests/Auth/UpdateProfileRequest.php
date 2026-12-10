<?php

namespace App\Http\Requests\Auth;

use App\Support\Sanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        foreach (['name', 'bio', 'headline', 'expertise', 'phone'] as $field) {
            if ($this->has($field)) {
                $merge[$field] = Sanitizer::text($this->input($field));
            }
        }
        if (is_string($this->input('email'))) {
            $merge['email'] = strtolower(trim($this->input('email')));
        }
        $this->merge($merge);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', Rule::unique('users', 'email')->ignore($this->user()->id)],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+()\-\s]{6,30}$/'],
            'bio' => ['nullable', 'string', 'max:2000'],
            // Instructor profile
            'headline' => ['nullable', 'string', 'max:120'],
            'expertise' => ['nullable', 'string', 'max:255'],
            'website' => ['nullable', 'url:http,https', 'max:255'],
        ];
    }
}
