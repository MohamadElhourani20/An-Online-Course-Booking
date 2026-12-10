<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Http\Resources\CourseResource;
use App\Http\Resources\NotificationResource;
use App\Services\StatsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private readonly StatsService $stats) {}

    public function student(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $this->stats->student($user);

        return response()->json(['data' => [
            'stats' => $data['stats'],
            'upcoming' => BookingResource::collection($data['upcoming'])->resolve($request),
            'history' => BookingResource::collection($data['history'])->resolve($request),
            'notifications' => NotificationResource::collection($user->notifications()->latest()->limit(5)->get())->resolve($request),
            'unread_notifications' => $user->unreadNotifications()->count(),
        ]]);
    }

    public function instructor(Request $request): JsonResponse
    {
        $data = $this->stats->instructor($request->user());
        $data['courses']->load(['category', 'language']);

        return response()->json(['data' => [
            'stats' => $data['stats'],
            'courses' => CourseResource::collection($data['courses'])->resolve($request),
            'recent_bookings' => BookingResource::collection($data['recent_bookings'])->resolve($request),
        ]]);
    }

    public function admin(): JsonResponse
    {
        return response()->json(['data' => $this->stats->admin()]);
    }
}
