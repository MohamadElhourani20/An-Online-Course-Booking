<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\NewsletterSubscriberResource;
use App\Models\ActivityLog;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NewsletterController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', 'in:active,inactive'], 'search' => ['nullable', 'string', 'max:100'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);

        $query = NewsletterSubscriber::query()
            ->when($request->input('status') === 'active', fn ($q) => $q->where('is_active', true))
            ->when($request->input('status') === 'inactive', fn ($q) => $q->where('is_active', false))
            ->when($request->filled('search'), fn ($q) => $q->where('email', 'like', '%'.addcslashes($request->input('search'), '%_\\').'%'))
            ->latest('subscribed_at')->latest('id');

        return NewsletterSubscriberResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    /** Toggle a subscription on/off. */
    public function toggle(Request $request, NewsletterSubscriber $subscriber): NewsletterSubscriberResource
    {
        $subscriber->is_active = ! $subscriber->is_active;
        $subscriber->unsubscribed_at = $subscriber->is_active ? null : now();
        $subscriber->save();

        ActivityLog::record($request->user(), 'newsletter.toggled', 'A newsletter subscription was '.($subscriber->is_active ? 'reactivated' : 'deactivated'), $subscriber);

        return new NewsletterSubscriberResource($subscriber);
    }

    public function destroy(Request $request, NewsletterSubscriber $subscriber): JsonResponse
    {
        $subscriber->delete();
        ActivityLog::record($request->user(), 'newsletter.deleted', 'A newsletter subscriber was removed');

        return response()->json(['message' => 'The subscriber has been removed.']);
    }
}
