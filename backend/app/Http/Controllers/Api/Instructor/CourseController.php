<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Course\StoreCourseRequest;
use App\Http\Requests\Course\UpdateCourseRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\CourseResource;
use App\Models\Booking;
use App\Models\Course;
use App\Services\CourseService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/** Course management for instructors (their own courses only). */
class CourseController extends Controller
{
    public function __construct(private readonly CourseService $courses) {}

    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:draft,pending,approved,rejected,published'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = Course::query()
            ->where('instructor_id', $request->user()->getKey())
            ->withSeatsTaken()
            ->with(['category', 'language'])
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->input('status')))
            ->when($request->filled('search'), fn (Builder $q) => $q->where('title', 'like', '%'.addcslashes($request->input('search'), '%_\\').'%'))
            ->latest('updated_at')->latest('id');

        return CourseResource::collection($query->paginate($request->integer('per_page', 10)));
    }

    public function store(StoreCourseRequest $request): JsonResponse
    {
        $this->authorize('create', Course::class);

        $course = $this->courses->create(
            $request->user(),
            Arr::except($request->validated(), ['image', 'remove_image']),
            $request->file('image'),
        );

        return (new CourseResource($this->fresh($course)))->response()->setStatusCode(201);
    }

    public function show(Course $course): CourseResource
    {
        $this->authorize('update', $course);

        return new CourseResource($this->fresh($course));
    }

    public function update(UpdateCourseRequest $request, Course $course): CourseResource
    {
        $this->authorize('update', $course);

        $course = $this->courses->update(
            $course,
            $request->user(),
            Arr::except($request->validated(), ['image', 'remove_image']),
            $request->file('image'),
            $request->boolean('remove_image'),
        );

        return new CourseResource($this->fresh($course));
    }

    public function destroy(Request $request, Course $course): JsonResponse
    {
        $this->authorize('delete', $course);
        $this->courses->delete($course, $request->user());

        return response()->json(['message' => 'The course has been deleted.']);
    }

    public function submit(Request $request, Course $course): CourseResource
    {
        $this->authorize('submit', $course);

        return new CourseResource($this->fresh($this->courses->submit($course, $request->user())));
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

    /** Students enrolled in a course. */
    public function students(Request $request, Course $course)
    {
        $this->authorize('viewStudents', $course);
        $request->validate(['status' => ['nullable', 'in:confirmed,cancelled,all']]);

        $status = $request->input('status', 'confirmed');

        $query = Booking::query()
            ->where('course_id', $course->getKey())
            ->when($status !== 'all', fn (Builder $q) => $q->where('status', $status))
            ->with('user:id,name,email,phone')
            ->latest('booked_at')->latest('id');

        return BookingResource::collection($query->paginate($request->integer('per_page', 20)))
            ->additional(['course' => ['id' => $course->id, 'title' => $course->title, 'capacity' => $course->capacity,
                'seats_taken' => $course->confirmedBookings()->count()]]);
    }

    private function fresh(Course $course): Course
    {
        return Course::query()->withSeatsTaken()->with(['category', 'language', 'instructor.instructorProfile'])->findOrFail($course->getKey());
    }
}
