<?php

namespace App\Services;

use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Enums\UserStatus;
use App\Exceptions\ApiException;
use App\Models\ActivityLog;
use App\Models\Course;
use App\Models\User;
use App\Notifications\DatabaseNotice;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Course management and the approval workflow:
 *
 *   Draft ──submit──▶ Pending ──approve──▶ Approved ──publish──▶ Published
 *                        │                    ▲                      │
 *                        └──reject──▶ Rejected│          unpublish ──┘
 *                                       │     │
 *                         (edit/resubmit)─────┘
 */
class CourseService
{
    /** Fields an instructor may still change after a course is published. */
    public const SCHEDULE_FIELDS = ['start_date', 'end_date', 'duration_hours', 'capacity', 'enrollment_open'];

    public function create(User $instructor, array $data, ?UploadedFile $image = null): Course
    {
        $course = new Course($data);
        $course->instructor_id = $instructor->getKey();
        $course->status = CourseStatus::Draft;
        $course->slug = Str::slug($data['title']).'-'.Str::lower(Str::random(6));

        if ($image) {
            $course->image_path = $this->storeImage($image);
        }

        $course->save();

        ActivityLog::record($instructor, 'course.created', "{$instructor->name} created the course \"{$course->title}\"", $course);

        return $course;
    }

    public function update(Course $course, User $actor, array $data, ?UploadedFile $image = null, bool $removeImage = false): Course
    {
        if ($course->status === CourseStatus::Pending) {
            throw new ApiException('A course that is awaiting approval cannot be edited.', 409, 'course_locked');
        }

        $course->fill($data);
        $dirty = array_keys($course->getDirty());

        if ($course->status === CourseStatus::Published) {
            $contentChanged = array_diff($dirty, self::SCHEDULE_FIELDS);

            if ($contentChanged || $image || $removeImage) {
                throw new ApiException(
                    'A published course only allows changes to its schedule, capacity and enrollment status. Unpublish it to edit the content.',
                    409,
                    'course_locked',
                );
            }
        }

        if (in_array('capacity', $dirty, true)) {
            $taken = $course->confirmedBookings()->count();

            if ($course->capacity < $taken) {
                throw ValidationException::withMessages([
                    'capacity' => "Capacity cannot be lower than the number of confirmed bookings ({$taken}).",
                ]);
            }
        }

        $oldImage = null;
        if ($image) {
            $oldImage = $course->image_path;
            $course->image_path = $this->storeImage($image);
        } elseif ($removeImage) {
            $oldImage = $course->image_path;
            $course->image_path = null;
        }

        // Editing a rejected course turns it back into a draft for re-submission.
        if ($course->status === CourseStatus::Rejected && ($dirty || $image || $removeImage)) {
            $course->status = CourseStatus::Draft;
        }

        $scheduleChanged = $course->isDirty(['start_date', 'end_date']) && $course->status === CourseStatus::Published;

        $course->save();

        if ($oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        if ($scheduleChanged) {
            $this->notifyStudents($course, 'course.schedule_changed', 'Course schedule changed',
                "The schedule of \"{$course->title}\" has changed. It now runs {$course->start_date->toFormattedDateString()} – {$course->end_date->toFormattedDateString()}.");
        }

        ActivityLog::record($actor, 'course.updated', "{$actor->name} updated the course \"{$course->title}\"", $course);

        return $course;
    }

    public function submit(Course $course, User $actor): Course
    {
        $this->ensureStatus($course, [CourseStatus::Draft, CourseStatus::Rejected], 'submitted for approval');

        $course->status = CourseStatus::Pending;
        $course->submitted_at = now();
        $course->rejection_reason = null;
        $course->save();

        ActivityLog::record($actor, 'course.submitted', "{$actor->name} submitted \"{$course->title}\" for approval", $course);

        User::query()->where('role', Role::Admin->value)->where('status', UserStatus::Active->value)->get()
            ->each(fn (User $admin) => $admin->notify(new DatabaseNotice(
                'course.submitted',
                'Course awaiting approval',
                "\"{$course->title}\" was submitted by {$actor->name}.",
                '/admin/courses?status=pending',
            )));

        return $course;
    }

    public function approve(Course $course, User $admin): Course
    {
        $this->ensureStatus($course, [CourseStatus::Pending], 'approved');

        $course->status = CourseStatus::Approved;
        $course->reviewed_at = now();
        $course->reviewed_by = $admin->getKey();
        $course->rejection_reason = null;
        $course->save();

        ActivityLog::record($admin, 'course.approved', "{$admin->name} approved \"{$course->title}\"", $course);

        $course->instructor->notify(new DatabaseNotice(
            'course.approved',
            'Course approved',
            "\"{$course->title}\" was approved. You can now publish it.",
            "/instructor/courses/{$course->getKey()}",
        ));

        return $course;
    }

    public function reject(Course $course, User $admin, string $reason): Course
    {
        $this->ensureStatus($course, [CourseStatus::Pending], 'rejected');

        $course->status = CourseStatus::Rejected;
        $course->reviewed_at = now();
        $course->reviewed_by = $admin->getKey();
        $course->rejection_reason = $reason;
        $course->save();

        ActivityLog::record($admin, 'course.rejected', "{$admin->name} rejected \"{$course->title}\"", $course);

        $course->instructor->notify(new DatabaseNotice(
            'course.rejected',
            'Course rejected',
            "\"{$course->title}\" was rejected: {$reason}",
            "/instructor/courses/{$course->getKey()}",
        ));

        return $course;
    }

    public function publish(Course $course, User $actor): Course
    {
        $this->ensureStatus($course, [CourseStatus::Approved], 'published');

        $course->status = CourseStatus::Published;
        $course->published_at = now();
        $course->save();

        ActivityLog::record($actor, 'course.published', "{$actor->name} published \"{$course->title}\"", $course);

        if ($actor->getKey() !== $course->instructor_id) {
            $course->instructor->notify(new DatabaseNotice(
                'course.published', 'Course published', "\"{$course->title}\" is now published.", "/instructor/courses/{$course->getKey()}",
            ));
        }

        return $course;
    }

    public function unpublish(Course $course, User $actor): Course
    {
        $this->ensureStatus($course, [CourseStatus::Published], 'unpublished');

        $course->status = CourseStatus::Approved;
        $course->save();

        ActivityLog::record($actor, 'course.unpublished', "{$actor->name} unpublished \"{$course->title}\"", $course);

        if ($actor->getKey() !== $course->instructor_id) {
            $course->instructor->notify(new DatabaseNotice(
                'course.unpublished', 'Course unpublished', "\"{$course->title}\" was unpublished by an administrator.", "/instructor/courses/{$course->getKey()}",
            ));
        }

        return $course;
    }

    public function delete(Course $course, User $actor): void
    {
        DB::transaction(function () use ($course, $actor) {
            $locked = Course::query()->whereKey($course->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->confirmedBookings()->exists()) {
                throw new ApiException('A course with confirmed bookings cannot be deleted. Cancel the bookings first.', 409, 'course_has_bookings');
            }

            $locked->delete(); // soft delete keeps booking history intact

            ActivityLog::record($actor, 'course.deleted', "{$actor->name} deleted the course \"{$locked->title}\"", $locked);
        });
    }

    public function storeImage(UploadedFile $image): string
    {
        // A random, server generated file name is used (the client name is ignored).
        return $image->store('courses', 'public');
    }

    private function ensureStatus(Course $course, array $allowed, string $action): void
    {
        if (! in_array($course->status, $allowed, true)) {
            throw new ApiException(
                "A course with status \"{$course->status->value}\" cannot be {$action}.",
                409,
                'invalid_course_transition',
            );
        }
    }

    private function notifyStudents(Course $course, string $type, string $title, string $message): void
    {
        $course->confirmedBookings()->with('user')->get()->each(
            fn ($booking) => $booking->user?->notify(new DatabaseNotice($type, $title, $message, '/student/bookings'))
        );
    }
}
