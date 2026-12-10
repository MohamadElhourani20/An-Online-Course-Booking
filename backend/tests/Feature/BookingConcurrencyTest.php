<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * REAL concurrency test: separate PHP processes, separate MySQL connections,
 * released at the same instant. (A transaction-wrapped test cannot do this, so
 * this class uses database truncation instead of RefreshDatabase.)
 */
class BookingConcurrencyTest extends TestCase
{
    use DatabaseTruncation;

    /** Committed rows must not leak into the transaction-based tests that run afterwards. */
    protected function tearDown(): void
    {
        $this->truncateTablesForAllConnections();

        parent::tearDown();
    }

    /** @param  list<int>  $studentIds */
    private function runWorkers(array $studentIds, int $courseId): array
    {
        $startAt = microtime(true) + 3.0; // give every process time to boot
        $workers = [];

        foreach ($studentIds as $id) {
            $process = new Process(
                [PHP_BINARY, base_path('tests/Support/book_worker.php'), (string) $id, (string) $courseId, (string) $startAt],
                base_path(),
                array_merge(getenv(), [
                    'APP_ENV' => 'testing',
                    'DB_CONNECTION' => 'mysql',
                    'DB_DATABASE' => 'course_booking_test',
                    'CACHE_STORE' => 'array',
                    'SESSION_DRIVER' => 'array',
                    'BCRYPT_ROUNDS' => '4',
                ]),
            );
            $process->start();
            $workers[] = $process;
        }

        $results = [];
        foreach ($workers as $process) {
            $process->wait();
            $line = trim($process->getOutput());
            $results[] = json_decode($line, true) ?? ['ok' => false, 'code' => 'no_output', 'raw' => $line.$process->getErrorOutput()];
        }

        return $results;
    }

    public function test_simultaneous_bookings_never_exceed_capacity(): void
    {
        $capacity = 5;
        $course = $this->publishedCourse(['capacity' => $capacity]);
        $students = User::factory()->student()->count(15)->create();

        $results = $this->runWorkers($students->pluck('id')->all(), $course->id);

        $failures = collect($results)->filter(fn ($r) => ! $r['ok'] && ($r['code'] ?? '') !== 'course_full');
        $this->assertCount(0, $failures, 'unexpected errors: '.json_encode($failures->values()));

        $this->assertSame($capacity, collect($results)->where('ok', true)->count(), 'exactly `capacity` workers must succeed');
        $this->assertSame(15 - $capacity, collect($results)->where('code', 'course_full')->count());
        $this->assertSame($capacity, Booking::where('course_id', $course->id)->where('status', 'confirmed')->count());
    }

    public function test_simultaneous_duplicate_requests_from_one_student_create_one_booking(): void
    {
        $course = $this->publishedCourse(['capacity' => 10]);
        $student = User::factory()->student()->create();

        // The same student double-clicks / retries 6 times at once.
        $results = $this->runWorkers(array_fill(0, 6, $student->id), $course->id);

        $unexpected = collect($results)->filter(fn ($r) => ! $r['ok'] && ($r['code'] ?? '') !== 'duplicate_booking');
        $this->assertCount(0, $unexpected, 'unexpected errors: '.json_encode($unexpected->values()));
        $this->assertSame(1, collect($results)->where('ok', true)->count());
        $this->assertSame(1, Booking::where('user_id', $student->id)->where('course_id', $course->id)->count());
    }
}
