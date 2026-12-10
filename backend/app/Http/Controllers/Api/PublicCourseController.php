<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/** Public course catalogue (only published, not yet finished courses). */
class PublicCourseController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:100'],
            'language' => ['nullable', 'integer'],
            'level' => ['nullable', 'in:beginner,intermediate,advanced'],
            'instructor' => ['nullable', 'integer'],
            'availability' => ['nullable', 'in:open'],
            'sort' => ['nullable', 'in:newest,start_date,title'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = Course::query()
            ->publiclyListed()
            ->withSeatsTaken()
            ->with(['category', 'language', 'instructor.instructorProfile'])
            ->when($request->filled('search'), function (Builder $q) use ($request) {
                $term = '%'.$this->escapeLike($request->string('search')->trim()->toString()).'%';
                $q->where(fn (Builder $w) => $w->where('title', 'like', $term)->orWhere('summary', 'like', $term));
            })
            ->when($request->filled('category'), function (Builder $q) use ($request) {
                $value = $request->input('category');
                $q->whereHas('category', fn (Builder $c) => is_numeric($value) ? $c->whereKey($value) : $c->where('slug', $value));
            })
            ->when($request->filled('language'), fn (Builder $q) => $q->where('language_id', $request->integer('language')))
            ->when($request->filled('level'), fn (Builder $q) => $q->where('level', $request->input('level')))
            ->when($request->filled('instructor'), fn (Builder $q) => $q->where('instructor_id', $request->integer('instructor')))
            ->when($request->input('availability') === 'open', function (Builder $q) {
                $q->where('enrollment_open', true)
                    ->whereDate('start_date', '>=', now()->toDateString())
                    ->whereRaw('(SELECT COUNT(*) FROM bookings WHERE bookings.course_id = courses.id AND bookings.status = ?) < courses.capacity', ['confirmed']);
            });

        match ($request->input('sort', 'start_date')) {
            'newest' => $query->latest('published_at')->latest('id'),
            'title' => $query->orderBy('title'),
            default => $query->orderBy('start_date')->orderBy('id'),
        };

        return CourseResource::collection($query->paginate($request->integer('per_page', 12))->withQueryString());
    }

    public function show(Request $request, string $slug): CourseResource
    {
        $user = $request->user();

        $course = Course::query()
            ->where('slug', $slug)
            ->withSeatsTaken()
            ->with(['category', 'language', 'instructor.instructorProfile'])
            ->when($user?->isStudent(), fn (Builder $q) => $q->with(['myBookings' => fn ($b) => $b
                ->where('user_id', $user->getKey())->where('status', 'confirmed')]))
            ->firstOrFail();

        // Unpublished courses are hidden (404) from everyone except the owner and admins.
        abort_unless($user ? $user->can('view', $course) : $course->status->value === 'published', 404);

        return new CourseResource($course);
    }

    private function escapeLike(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }
}
