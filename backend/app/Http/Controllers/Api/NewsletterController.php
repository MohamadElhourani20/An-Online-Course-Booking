<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SubscribeRequest;
use App\Models\ActivityLog;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;

class NewsletterController extends Controller
{
    public function subscribe(SubscribeRequest $request): JsonResponse
    {
        $subscriber = NewsletterSubscriber::query()->firstOrNew(['email' => $request->validated('email')]);
        $isNew = ! $subscriber->exists;

        if ($isNew || ! $subscriber->is_active) {
            $subscriber->is_active = true;
            $subscriber->subscribed_at = now();
            $subscriber->unsubscribed_at = null;
            $subscriber->save();
        }

        if ($isNew) {
            ActivityLog::record($request->user(), 'newsletter.subscribed', 'A new newsletter subscriber joined', $subscriber);
        }

        // Identical answer for new and existing e-mails (no enumeration).
        return response()->json(['message' => 'Thank you for subscribing to our newsletter!'], 201);
    }
}
