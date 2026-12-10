<?php

namespace Database\Seeders;

use App\Models\NewsletterSubscriber;
use Illuminate\Database\Seeder;

class NewsletterSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['reader1', 'reader2', 'reader3', 'reader4', 'reader5', 'reader6'] as $i => $local) {
            $subscriber = NewsletterSubscriber::query()->firstOrNew(['email' => "{$local}@example.com"]);
            $subscriber->is_active = $i !== 5; // one unsubscribed example
            $subscriber->subscribed_at = now()->subDays(($i + 1) * 9);
            $subscriber->unsubscribed_at = $i === 5 ? now()->subDays(2) : null;
            $subscriber->save();
        }
    }
}
