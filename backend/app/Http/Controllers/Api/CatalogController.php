<?php

namespace App\Http\Controllers\Api;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\LanguageResource;
use App\Models\Category;
use App\Models\Language;
use App\Models\User;
use App\Services\StatsService;
use Illuminate\Http\JsonResponse;

/** Public reference data used by filters and forms. */
class CatalogController extends Controller
{
    public function categories()
    {
        return CategoryResource::collection(Category::query()->orderBy('name')->get());
    }

    public function languages()
    {
        return LanguageResource::collection(Language::query()->where('is_active', true)->orderBy('name')->get());
    }

    /** Instructors that currently have at least one publicly listed course. */
    public function instructors(): JsonResponse
    {
        $instructors = User::query()
            ->where('role', Role::Instructor->value)
            ->where('status', 'active')
            ->whereHas('courses', fn ($q) => $q->publiclyListed())
            ->orderBy('name')->get(['id', 'name']);

        return response()->json(['data' => $instructors]);
    }

    public function stats(StatsService $stats): JsonResponse
    {
        return response()->json(['data' => $stats->publicStats()]);
    }
}
