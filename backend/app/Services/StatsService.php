<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Course;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Every number shown in a dashboard or report is calculated here from real
 * database rows. Nothing is hard-coded.
 */
class StatsService
{
    /** Counts shown on the public home page. */
    public function publicStats(): array
    {
        return [
            'published_courses' => Course::publiclyListed()->count(),
            'instructors' => User::where('role', Role::Instructor->value)->where('status', 'active')->count(),
            'students' => User::where('role', Role::Student->value)->where('status', 'active')->count(),
            'bookings' => Booking::where('status', BookingStatus::Confirmed->value)->count(),
        ];
    }

    public function admin(): array
    {
        return [
            'totals' => $this->platformTotals(),
            'charts' => [
                'bookings_per_month' => $this->monthlySeries(Booking::query(), 'created_at', 6),
                'users_per_month' => $this->monthlySeries(User::query(), 'created_at', 6),
                'courses_by_status' => $this->coursesByStatus(),
                'courses_by_category' => $this->coursesByCategory(),
            ],
            'pending_courses' => Course::with('instructor:id,name')
                ->where('status', CourseStatus::Pending->value)
                ->orderBy('submitted_at')->limit(5)->get()
                ->map(fn (Course $c) => [
                    'id' => $c->id,
                    'title' => $c->title,
                    'instructor' => $c->instructor?->name,
                    'submitted_at' => $c->submitted_at?->toIso8601String(),
                ])->all(),
            'recent_activity' => ActivityLog::with('user:id,name')->latest('created_at')->latest('id')->limit(10)->get()
                ->map(fn (ActivityLog $a) => $this->activityRow($a))->all(),
        ];
    }

    public function reports(int $months = 6): array
    {
        $months = max(1, min(12, $months));

        return [
            'totals' => $this->platformTotals(),
            'bookings_per_month' => $this->monthlySeries(Booking::query(), 'created_at', $months),
            'users_per_month' => $this->monthlySeries(User::query(), 'created_at', $months),
            'bookings_by_status' => Booking::query()
                ->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->get()
                ->map(fn ($r) => ['status' => $r->status->value, 'total' => (int) $r->total])->all(),
            'courses_by_status' => $this->coursesByStatus(),
            'courses_by_category' => $this->coursesByCategory(),
            'top_courses' => Course::query()->withCount('confirmedBookings')
                ->where('status', CourseStatus::Published->value)
                ->orderByDesc('confirmed_bookings_count')->orderBy('title')->limit(10)->get()
                ->map(fn (Course $c) => [
                    'id' => $c->id,
                    'title' => $c->title,
                    'capacity' => $c->capacity,
                    'enrolled' => $c->confirmed_bookings_count,
                    'fill_rate' => $c->capacity ? round($c->confirmed_bookings_count / $c->capacity * 100) : 0,
                ])->all(),
            'top_instructors' => User::query()->where('role', Role::Instructor->value)
                ->withCount('courses')
                ->get()
                ->map(fn (User $u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'courses' => $u->courses_count,
                    'students' => Booking::where('status', BookingStatus::Confirmed->value)
                        ->whereIn('course_id', Course::where('instructor_id', $u->id)->select('id'))->count(),
                ])->sortByDesc('students')->take(10)->values()->all(),
        ];
    }

    public function student(User $user): array
    {
        $today = now()->toDateString();
        $bookings = Booking::query()->where('user_id', $user->id);

        $upcoming = (clone $bookings)->where('status', BookingStatus::Confirmed->value)
            ->whereHas('course', fn ($q) => $q->whereDate('end_date', '>=', $today))
            ->with(['course.category', 'course.language', 'course.instructor.instructorProfile'])
            ->get()->sortBy(fn (Booking $b) => $b->course->start_date)->values();

        return [
            'stats' => [
                'active_bookings' => (clone $bookings)->where('status', BookingStatus::Confirmed->value)->count(),
                'upcoming_courses' => $upcoming->count(),
                'completed_courses' => (clone $bookings)->where('status', BookingStatus::Confirmed->value)
                    ->whereHas('course', fn ($q) => $q->whereDate('end_date', '<', $today))->count(),
                'cancelled_bookings' => (clone $bookings)->where('status', BookingStatus::Cancelled->value)->count(),
            ],
            'upcoming' => $upcoming->take(5),
            'history' => (clone $bookings)->with(['course.category', 'course.language', 'course.instructor'])
                ->latest('booked_at')->latest('id')->limit(5)->get(),
        ];
    }

    public function instructor(User $user): array
    {
        $courses = Course::query()->where('instructor_id', $user->id);
        $courseIds = (clone $courses)->select('id');
        $confirmed = Booking::query()->where('status', BookingStatus::Confirmed->value)->whereIn('course_id', $courseIds);

        $byStatus = (clone $courses)->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->get()
            ->mapWithKeys(fn ($r) => [$r->status->value => (int) $r->total]);

        return [
            'stats' => [
                'total_courses' => (int) $byStatus->sum(),
                'published_courses' => (int) ($byStatus['published'] ?? 0),
                'pending_courses' => (int) ($byStatus['pending'] ?? 0),
                'draft_courses' => (int) ($byStatus['draft'] ?? 0),
                'rejected_courses' => (int) ($byStatus['rejected'] ?? 0),
                'approved_courses' => (int) ($byStatus['approved'] ?? 0),
                'enrolled_students' => (clone $confirmed)->distinct('user_id')->count('user_id'),
                'total_enrollments' => (clone $confirmed)->count(),
            ],
            'courses' => (clone $courses)->withCount('confirmedBookings')->latest('updated_at')->limit(6)->get(),
            'recent_bookings' => Booking::query()->whereIn('course_id', $courseIds)
                ->with(['user:id,name,email', 'course.category', 'course.language'])
                ->latest('booked_at')->latest('id')->limit(8)->get(),
        ];
    }

    private function platformTotals(): array
    {
        $users = User::query()->select('role', DB::raw('COUNT(*) as total'))->groupBy('role')->get()
            ->mapWithKeys(fn ($r) => [$r->role->value => (int) $r->total]);

        return [
            'total_users' => (int) $users->sum(),
            'total_students' => (int) ($users['student'] ?? 0),
            'total_instructors' => (int) ($users['instructor'] ?? 0),
            'total_admins' => (int) ($users['admin'] ?? 0),
            'suspended_users' => User::where('status', 'suspended')->count(),
            'total_courses' => Course::count(),
            'published_courses' => Course::where('status', CourseStatus::Published->value)->count(),
            'pending_approvals' => Course::where('status', CourseStatus::Pending->value)->count(),
            'total_bookings' => Booking::count(),
            'active_bookings' => Booking::where('status', BookingStatus::Confirmed->value)->count(),
            'cancelled_bookings' => Booking::where('status', BookingStatus::Cancelled->value)->count(),
            'newsletter_subscribers' => NewsletterSubscriber::where('is_active', true)->count(),
            'categories' => Category::count(),
        ];
    }

    private function coursesByStatus(): array
    {
        $rows = Course::query()->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->get()
            ->mapWithKeys(fn ($r) => [$r->status->value => (int) $r->total]);

        return collect(CourseStatus::cases())
            ->map(fn (CourseStatus $s) => ['status' => $s->value, 'total' => $rows[$s->value] ?? 0])->all();
    }

    private function coursesByCategory(): array
    {
        return Category::query()->withCount(['courses' => fn ($q) => $q->where('status', CourseStatus::Published->value)])
            ->orderByDesc('courses_count')->orderBy('name')->get()
            ->map(fn (Category $c) => ['name' => $c->name, 'total' => $c->courses_count])->all();
    }

    /**
     * Number of rows created per month for the last $months months
     * (months without data are returned with total = 0).
     */
    private function monthlySeries($query, string $column, int $months): array
    {
        $start = now()->startOfMonth()->subMonths($months - 1);

        $rows = $query->where($column, '>=', $start)
            ->select(DB::raw("DATE_FORMAT($column, '%Y-%m') as ym"), DB::raw('COUNT(*) as total'))
            ->groupBy('ym')->pluck('total', 'ym');

        $series = [];
        for ($i = 0; $i < $months; $i++) {
            $month = $start->copy()->addMonths($i);
            $series[] = [
                'month' => $month->format('Y-m'),
                'label' => $month->format('M Y'),
                'total' => (int) ($rows[$month->format('Y-m')] ?? 0),
            ];
        }

        return $series;
    }

    public function activityRow(ActivityLog $a): array
    {
        return [
            'id' => $a->id,
            'action' => $a->action,
            'description' => $a->description,
            'user' => $a->user?->name,
            'created_at' => $a->created_at?->toIso8601String(),
        ];
    }
}
