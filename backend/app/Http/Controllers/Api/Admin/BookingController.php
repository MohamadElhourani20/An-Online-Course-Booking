<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CancelBookingRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Services\BookingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'in:confirmed,cancelled'],
            'course' => ['nullable', 'integer'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Booking::query()
            ->with(['user', 'course.category', 'course.language', 'course.instructor'])
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->input('status')))
            ->when($request->filled('course'), fn (Builder $q) => $q->where('course_id', $request->integer('course')))
            ->when($request->filled('search'), function (Builder $q) use ($request) {
                $term = '%'.addcslashes($request->input('search'), '%_\\').'%';
                $q->where(fn (Builder $w) => $w->where('reference', 'like', $term)
                    ->orWhereHas('user', fn (Builder $u) => $u->where('name', 'like', $term)->orWhere('email', 'like', $term))
                    ->orWhereHas('course', fn (Builder $c) => $c->where('title', 'like', $term)));
            })
            ->latest('booked_at')->latest('id');

        return BookingResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    public function cancel(CancelBookingRequest $request, Booking $booking, BookingService $bookings): BookingResource
    {
        $this->authorize('cancel', $booking);

        $booking = $bookings->cancel($booking, $request->user(), $request->validated('reason'));

        return new BookingResource($booking->load(['user', 'course.category', 'course.language', 'course.instructor']));
    }
}
