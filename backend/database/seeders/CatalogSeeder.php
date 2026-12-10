<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Language;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Web Development' => 'Build modern, responsive websites and web applications.',
            'UI/UX Design' => 'User research, interface design and usability.',
            'Data Science' => 'Programming, analysis and data-driven decisions.',
            'Business' => 'Management, marketing and professional skills.',
            'Humanities & Philosophy' => 'Critical thinking, philosophy and psychology.',
            'Photography & Art' => 'Visual storytelling, photography and art history.',
        ];

        foreach ($categories as $name => $description) {
            Category::query()->updateOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'description' => $description]);
        }

        foreach ([['English', 'en'], ['Arabic', 'ar'], ['French', 'fr'], ['Spanish', 'es']] as [$name, $code]) {
            Language::query()->updateOrCreate(['code' => $code], ['name' => $name, 'is_active' => true]);
        }
    }
}
