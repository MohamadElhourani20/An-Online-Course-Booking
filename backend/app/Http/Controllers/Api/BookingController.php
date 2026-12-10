<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\CancelBookingRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Course;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Bookings of the authenticated student. */
class BookingController extends Controller
{
    public function __construct(private readonly BookingService $bookings) {}

    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', 'in:confirmed,cancelled'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:50']]);

        $query = Booking::query()
            ->where('user_id', $request->user()->getKey()) // only the student's own bookings
            ->with(['course.category', 'course.language', 'course.instructor'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->latest('booked_at')->latest('id');

        return BookingResource::collection($query->paginate($request->integer('per_page', 10)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['course_id' => ['required', 'integer']]);

        $this->authorize('create', Booking::class);

        $course = Course::query()->find($data['course_id']);

        if (! $course) {
            throw new ApiException('This course could not be found.', 404, 'course_not_found');
        }

        $booking = $this->bookings->book($request->user(), $course);
        $booking->load(['course.category', 'course.language', 'course.instructor']);

        return (new BookingResource($booking))->response()->setStatusCode(201);
    }

    public function show(Request $request, Booking $booking): BookingResource
    {
        $this->authorize('view', $booking);

        return new BookingResource($booking->load(['course.category', 'course.language', 'course.instructor']));
    }

    public function cancel(CancelBookingRequest $request, Booking $booking): BookingResource
    {
        $this->authorize('cancel', $booking);

        $booking = $this->bookings->cancel($booking, $request->user(), $request->validated('reason'));

        return new BookingResource($booking->load(['course.category', 'course.language', 'course.instructor']));
    }
}
