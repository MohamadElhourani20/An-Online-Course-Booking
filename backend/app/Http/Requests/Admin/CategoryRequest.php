<?php

namespace App\Http\Requests\Admin;

use App\Support\Sanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $name = Sanitizer::text($this->input('name'));
        $this->merge([
            'name' => $name,
            'description' => Sanitizer::text($this->input('description')),
            'slug' => is_string($name) ? Str::slug($name) : null,
        ]);
    }

    public function rules(): array
    {
        $id = $this->route('category')?->id;

        return [
            'name' => ['required', 'string', 'min:2', 'max:80', Rule::unique('categories', 'name')->ignore($id)],
            'slug' => ['required', 'string', 'max:100', Rule::unique('categories', 'slug')->ignore($id)],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }
}
