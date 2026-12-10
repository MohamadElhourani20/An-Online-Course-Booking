<?php

namespace App\Http\Requests\Admin;

use App\Support\Sanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LanguageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => Sanitizer::text($this->input('name')),
            'code' => is_string($this->input('code')) ? strtolower(trim($this->input('code'))) : $this->input('code'),
        ]);
    }

    public function rules(): array
    {
        $id = $this->route('language')?->id;

        return [
            'name' => ['required', 'string', 'min:2', 'max:60', Rule::unique('languages', 'name')->ignore($id)],
            'code' => ['required', 'string', 'regex:/^[a-z]{2,3}(-[a-z]{2})?$/', Rule::unique('languages', 'code')->ignore($id)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
