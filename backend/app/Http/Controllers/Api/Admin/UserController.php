<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\BookingStatus;
use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Enums\UserStatus;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UserRequest;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'role' => ['nullable', 'in:student,instructor,admin'],
            'status' => ['nullable', 'in:active,suspended'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()
            ->with('instructorProfile')
            ->withCount(['courses', 'bookings'])
            ->when($request->filled('role'), fn (Builder $q) => $q->where('role', $request->input('role')))
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->input('status')))
            ->when($request->filled('search'), function (Builder $q) use ($request) {
                $term = '%'.addcslashes($request->input('search'), '%_\\').'%';
                $q->where(fn (Builder $w) => $w->where('name', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->latest('id');

        return UserResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    public function show(User $user): UserResource
    {
        return new UserResource($user->load('instructorProfile')->loadCount(['courses', 'bookings']));
    }

    public function store(UserRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = new User(collect($data)->only(['name', 'email', 'password', 'phone'])->all());
            $user->role = Role::from($data['role']);
            $user->status = UserStatus::Active;
            $user->email_verified_at = now();
            $user->save();

            if ($user->isInstructor()) {
                $user->instructorProfile()->create([]);
            }

            return $user;
        });

        ActivityLog::record($request->user(), 'user.created', "{$request->user()->name} created the {$user->role->value} account {$user->email}", $user);

        return (new UserResource($user->load('instructorProfile')))->response()->setStatusCode(201);
    }

    public function update(UserRequest $request, User $user): UserResource
    {
        $this->authorize('manage', $user);

        $data = $request->validated();
        $newRole = Role::from($data['role']);

        if ($newRole !== $user->role && ($user->courses()->exists() || $user->bookings()->exists())) {
            throw new ApiException('The role cannot be changed because this user already has courses or bookings.', 409, 'role_locked');
        }

        DB::transaction(function () use ($user, $data, $newRole) {
            $user->fill(collect($data)->only(['name', 'email', 'phone'])->all());
            if (! empty($data['password'])) {
                $user->password = $data['password'];
            }
            $user->role = $newRole;
            $user->save();

            if ($newRole === Role::Instructor) {
                $user->instructorProfile()->firstOrCreate([]);
            }
        });

        ActivityLog::record($request->user(), 'user.updated', "{$request->user()->name} updated the account {$user->email}", $user);

        return new UserResource($user->fresh()->load('instructorProfile'));
    }

    public function suspend(Request $request, User $user): UserResource
    {
        $this->authorize('manage', $user);

        $user->status = UserStatus::Suspended;
        $user->save();

        // Log the user out of every device immediately.
        DB::table('sessions')->where('user_id', $user->getKey())->delete();

        ActivityLog::record($request->user(), 'user.suspended', "{$request->user()->name} suspended {$user->name}", $user);

        return new UserResource($user->load('instructorProfile'));
    }

    public function reactivate(Request $request, User $user): UserResource
    {
        $this->authorize('manage', $user);

        $user->status = UserStatus::Active;
        $user->save();

        ActivityLog::record($request->user(), 'user.reactivated', "{$request->user()->name} reactivated {$user->name}", $user);

        return new UserResource($user->load('instructorProfile'));
    }

    public function destroy(Request $request, User $user, BookingService $bookings): JsonResponse
    {
        $this->authorize('manage', $user);

        $hasActiveCourses = $user->courses()
            ->where('status', CourseStatus::Published->value)
            ->whereHas('confirmedBookings')->exists();

        if ($hasActiveCourses) {
            throw new ApiException('This instructor has published courses with enrolled students. Unpublish or cancel them first.', 409, 'user_has_active_courses');
        }

        DB::transaction(function () use ($request, $user, $bookings) {
            // Free the seats of a deleted student.
            Booking::query()->where('user_id', $user->getKey())
                ->where('status', BookingStatus::Confirmed->value)->get()
                ->each(fn (Booking $b) => $bookings->cancel($b, $request->user(), 'The student account was deleted.'));

            $user->delete(); // soft delete: history is preserved
            DB::table('sessions')->where('user_id', $user->getKey())->delete();

            ActivityLog::record($request->user(), 'user.deleted', "{$request->user()->name} deleted the account {$user->email}", $user);
        });

        return response()->json(['message' => 'The user has been deleted.']);
    }
}
