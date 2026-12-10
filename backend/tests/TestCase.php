<?php

namespace Tests;

use App\Enums\CourseStatus;
use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Http\UploadedFile;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Requests must look like they come from the SPA so that Sanctum
        // treats them as "stateful" (session + CSRF aware).
        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/',
            'Accept' => 'application/json',
        ]);
    }

    protected function loginAs(User $user): static
    {
        // Guards cache the resolved user inside one test process: forget them
        // so that switching users in the same test really switches the user.
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    /**
     * A real (valid) PNG image of the given size. Built by hand because the
     * GD extension, needed by UploadedFile::fake()->image(), is not installed
     * on every development machine (the application itself does not need GD).
     */
    protected function fakeImage(string $name = 'cover.png', int $width = 800, int $height = 400): UploadedFile
    {
        $chunk = fn (string $type, string $data) => pack('N', strlen($data)).$type.$data.pack('N', crc32($type.$data));
        $raw = str_repeat("\x00".str_repeat("\x00", $width), $height); // 8-bit grayscale, all black
        $png = "\x89PNG\r\n\x1a\n"
            .$chunk('IHDR', pack('NNCCCCC', $width, $height, 8, 0, 0, 0, 0))
            .$chunk('IDAT', gzcompress($raw))
            .$chunk('IEND', '');

        return UploadedFile::fake()->createWithContent($name, $png);
    }

    protected function student(array $attributes = []): User
    {
        return User::factory()->student()->create($attributes);
    }

    protected function instructor(array $attributes = []): User
    {
        return User::factory()->instructor()->create($attributes);
    }

    protected function admin(array $attributes = []): User
    {
        return User::factory()->admin()->create($attributes);
    }

    /** A published course that can be booked. */
    protected function publishedCourse(array $attributes = []): Course
    {
        return Course::factory()->published()->create($attributes);
    }

    protected function courseWithStatus(CourseStatus $status, array $attributes = []): Course
    {
        return Course::factory()->status($status)->create($attributes);
    }
}
