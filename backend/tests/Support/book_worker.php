<?php

/**
 * Worker used by tests/Feature/BookingConcurrencyTest.php.
 *
 * It runs in its OWN PHP process with its OWN database connection, so several
 * workers really compete for the same course row in MySQL.
 *
 * Usage: php book_worker.php <student_id> <course_id> <start_at_microtime>
 * Prints one JSON line: {"ok":true} or {"ok":false,"code":"course_full"}
 */

use App\Exceptions\ApiException;
use App\Models\Course;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

[, $studentId, $courseId, $startAt] = $argv;

$student = User::findOrFail((int) $studentId);
$course = Course::findOrFail((int) $courseId);

// Barrier: all workers wait for the same instant, then fire together.
while (microtime(true) < (float) $startAt) {
    usleep(500);
}

try {
    app(BookingService::class)->book($student, $course);
    echo json_encode(['ok' => true]).PHP_EOL;
} catch (ApiException $e) {
    echo json_encode(['ok' => false, 'code' => $e->errorCode]).PHP_EOL;
} catch (Throwable $e) {
    echo json_encode(['ok' => false, 'code' => 'exception', 'message' => get_class($e).': '.$e->getMessage()]).PHP_EOL;
}
