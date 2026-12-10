<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Course\RejectCourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Services\CourseService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Course moderation for administrators. */
class CourseController extends Controller
{
    public function __construct(private readonly CourseService $courses) {}

    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:draft,pending,approved,rejected,published'],
            'category' => ['nullable', 'integer'],
            'instructor' => ['nullable', 'integer'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Course::query()
            ->withSeatsTaken()
            ->with(['category', 'language', 'instructor'])
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->input('status')))
            ->when($request->filled('category'), fn (Builder $q) => $q->where('category_id', $request->integer('category')))
            ->when($request->filled('instructor'), fn (Builder $q) => $q->where('instructor_id', $request->integer('instructor')))
            ->when($request->filled('search'), fn (Builder $q) => $q->where('title', 'like', '%'.addcslashes($request->input('search'), '%_\\').'%'))
            ->latest('updated_at')->latest('id');

        return CourseResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    public function show(Course $course): CourseResource
    {
        return new CourseResource($this->fresh($course));
    }

    public function approve(Request $request, Course $course): CourseResource
    {
        $this->authorize('review', $course);

        return new CourseResource($this->fresh($this->courses->approve($course, $request->user())));
    }

    public function reject(RejectCourseRequest $request, Course $course): CourseResource
    {
        $this->authorize('review', $course);

        return new CourseResource($this->fresh($this->courses->reject($course, $request->user(), $request->validated('reason'))));
    }

    public function publish(Request $request, Course $course): CourseResource
    {
        $this->authorize('publish', $course);

        return new CourseResource($this->fresh($this->courses->publish($course, $request->user())));
    }

    public function unpublish(Request $request, Course $course): CourseResource
    {
        $this->authorize('publish', $course);

        return new CourseResource($this->fresh($this->courses->unpublish($course, $request->user())));
    }

    public function destroy(Request $request, Course $course): JsonResponse
    {
        $this->authorize('delete', $course);
        $this->courses->delete($course, $request->user());

        return response()->json(['message' => 'The course has been deleted.']);
    }

    private function fresh(Course $course): Course
    {
        return Course::query()->withSeatsTaken()->with(['category', 'language', 'instructor.instructorProfile'])->findOrFail($course->getKey());
    }
}
