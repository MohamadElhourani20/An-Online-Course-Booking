<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

/**
 * A simple in-app notification stored in the `notifications` table.
 */
class DatabaseNotice extends Notification
{
    public function __construct(
        private readonly string $type,
        private readonly string $title,
        private readonly string $message,
        private readonly ?string $link = null,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => $this->type,
            'title' => $this->title,
            'message' => $this->message,
            'link' => $this->link,
        ];
    }
}
