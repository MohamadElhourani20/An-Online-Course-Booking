<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\Instructor;
use App\Http\Controllers\Api\NewsletterController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicCourseController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API routes  (prefix /api, Sanctum SPA cookie authentication)
|--------------------------------------------------------------------------
*/

// ---- Public -------------------------------------------------------------
Route::get('/categories', [CatalogController::class, 'categories']);
Route::get('/languages', [CatalogController::class, 'languages']);
Route::get('/instructors', [CatalogController::class, 'instructors']);
Route::get('/stats', [CatalogController::class, 'stats']);
Route::get('/courses', [PublicCourseController::class, 'index']);
Route::get('/courses/{slug}', [PublicCourseController::class, 'show']);
Route::post('/newsletter/subscribe', [NewsletterController::class, 'subscribe'])->middleware('throttle:newsletter');

// ---- Authentication -----------------------------------------------------
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-reset');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/user', [AuthController::class, 'user']);
    });
});

// ---- Authenticated users (any role) -------------------------------------
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'updatePassword']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);

    // ---- Student ---------------------------------------------------------
    Route::middleware('role:student')->group(function () {
        Route::get('/student/dashboard', [DashboardController::class, 'student']);

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings', [BookingController::class, 'store'])->middleware('throttle:booking');
        Route::get('/bookings/{booking}', [BookingController::class, 'show']);
        Route::post('/bookings/{booking}/cancel', [BookingController::class, 'cancel']);
    });

    // ---- Instructor ------------------------------------------------------
    Route::prefix('instructor')->middleware('role:instructor')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'instructor']);

        Route::get('/courses', [Instructor\CourseController::class, 'index']);
        Route::post('/courses', [Instructor\CourseController::class, 'store']);
        Route::get('/courses/{course}', [Instructor\CourseController::class, 'show']);
        // multipart/form-data cannot be sent with PUT, so POST + _method=PUT is accepted too.
        Route::match(['put', 'patch'], '/courses/{course}', [Instructor\CourseController::class, 'update']);
        Route::delete('/courses/{course}', [Instructor\CourseController::class, 'destroy']);
        Route::post('/courses/{course}/submit', [Instructor\CourseController::class, 'submit']);
        Route::post('/courses/{course}/publish', [Instructor\CourseController::class, 'publish']);
        Route::post('/courses/{course}/unpublish', [Instructor\CourseController::class, 'unpublish']);
        Route::get('/courses/{course}/students', [Instructor\CourseController::class, 'students']);
    });

    // ---- Administrator ---------------------------------------------------
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'admin']);
        Route::get('/reports', Admin\ReportController::class);
        Route::get('/activity-logs', [Admin\ActivityLogController::class, 'index']);

        Route::get('/users', [Admin\UserController::class, 'index']);
        Route::post('/users', [Admin\UserController::class, 'store']);
        Route::get('/users/{user}', [Admin\UserController::class, 'show']);
        Route::put('/users/{user}', [Admin\UserController::class, 'update']);
        Route::post('/users/{user}/suspend', [Admin\UserController::class, 'suspend']);
        Route::post('/users/{user}/reactivate', [Admin\UserController::class, 'reactivate']);
        Route::delete('/users/{user}', [Admin\UserController::class, 'destroy']);

        Route::get('/courses', [Admin\CourseController::class, 'index']);
        Route::get('/courses/{course}', [Admin\CourseController::class, 'show']);
        Route::post('/courses/{course}/approve', [Admin\CourseController::class, 'approve']);
        Route::post('/courses/{course}/reject', [Admin\CourseController::class, 'reject']);
        Route::post('/courses/{course}/publish', [Admin\CourseController::class, 'publish']);
        Route::post('/courses/{course}/unpublish', [Admin\CourseController::class, 'unpublish']);
        Route::delete('/courses/{course}', [Admin\CourseController::class, 'destroy']);

        Route::get('/bookings', [Admin\BookingController::class, 'index']);
        Route::post('/bookings/{booking}/cancel', [Admin\BookingController::class, 'cancel']);

        Route::apiResource('categories', Admin\CategoryController::class)->except('show');
        Route::apiResource('languages', Admin\LanguageController::class)->except('show');

        Route::get('/newsletter-subscribers', [Admin\NewsletterController::class, 'index']);
        Route::post('/newsletter-subscribers/{subscriber}/toggle', [Admin\NewsletterController::class, 'toggle']);
        Route::delete('/newsletter-subscribers/{subscriber}', [Admin\NewsletterController::class, 'destroy']);
    });
});
