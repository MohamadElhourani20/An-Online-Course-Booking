<?php

namespace Database\Seeders;

use App\Enums\CourseLevel;
use App\Enums\CourseStatus;
use App\Models\Category;
use App\Models\Course;
use App\Models\Language;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Http\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Fictional courses. The first titles come from the original static HTML
 * project (course cards of "Top Featured Courses"); images are the original
 * thumbnails, copied into the public storage disk.
 */
class CourseSeeder extends Seeder
{
    public function run(): void
    {
        $cat = fn (string $name) => Category::where('name', $name)->value('id');
        $lang = fn (string $code) => Language::where('code', $code)->value('id');
        $ins = fn (int $n) => User::where('email', "instructor{$n}@example.com")->value('id');
        $today = now()->startOfDay();

        // [title, summary, category, language, level, instructor#, start (days from today), length (days), hours, capacity, status, image]
        $courses = [
            ['User Research for User Experience Design', 'Learn how to plan, run and analyse user research to design products people actually need.', 'UI/UX Design', 'en', 'beginner', 1, 14, 42, 16, 25, 'published', 'ux-designer-web-designer.jpg'],
            ['Introduction to Philosophy Design', 'An accessible introduction to the big questions of philosophy and how they shape design decisions.', 'Humanities & Philosophy', 'en', 'beginner', 3, 21, 35, 12, 30, 'published', 'weet.jpg'],
            ['Buddhism and Modern Psychology', 'Explore how contemplative traditions and modern psychology inform each other.', 'Humanities & Philosophy', 'en', 'intermediate', 3, 30, 40, 14, 20, 'published', 'weet3.jpg'],
            ['Advance on Seeing Through Photographs', 'Develop a critical eye: composition, light and the stories behind great photographs.', 'Photography & Art', 'en', 'advanced', 4, 25, 30, 10, 18, 'published', 'weet4.png'],
            ['Think Again I: How to Understand Arguments', 'Learn to identify, reconstruct and evaluate arguments in everyday reasoning.', 'Humanities & Philosophy', 'en', 'intermediate', 3, 18, 45, 18, 40, 'published', 'weet5.png'],
            ['Modern and Contemporary Art and Design', 'A guided tour of the movements that shaped art and design from 1880 to today.', 'Photography & Art', 'en', 'beginner', 4, 35, 28, 9, 30, 'published', 'weet9.png'],
            ['Responsive Web Development with HTML & CSS', 'Build fast, accessible and responsive websites from scratch with modern HTML and CSS.', 'Web Development', 'en', 'beginner', 2, 12, 42, 24, 30, 'published', 'weet6.png'],
            ['JavaScript for Beginners', 'Variables, functions, the DOM and fetching data: your first steps with JavaScript.', 'Web Development', 'en', 'beginner', 2, 28, 49, 28, 35, 'published', 'weet7.png'],
            ['Introduction to Python Programming', 'Our basic Python course: write your first programs and automate everyday tasks.', 'Data Science', 'en', 'beginner', 4, 11, 56, 30, 25, 'published', 'weet8.png'],
            ['Data Analysis with Python', 'Clean, explore and visualise data using pandas and simple statistics.', 'Data Science', 'en', 'intermediate', 4, 40, 56, 32, 22, 'published', 'weet4.png'],
            ['Project Management Fundamentals', 'أساسيات إدارة المشاريع: التخطيط والجدولة وإدارة المخاطر وفرق العمل.', 'Business', 'ar', 'beginner', 1, 20, 30, 15, 30, 'published', 'weet5.png'],
            ['Web Accessibility Basics', 'Make websites usable for everyone: semantics, keyboard support and contrast. (Already running – enrollment closed.)', 'Web Development', 'en', 'beginner', 2, -7, 21, 8, 25, 'published', 'weet6.png'],
            ['Public Speaking Essentials', 'Structure your message and deliver it with confidence. Very small group: seats go fast!', 'Business', 'en', 'beginner', 1, 16, 14, 6, 3, 'published', 'weet7.png'],
            ['Digital Marketing Essentials', 'Plan campaigns, measure results and grow an audience with limited budgets.', 'Business', 'en', 'beginner', 1, 45, 35, 14, 30, 'pending', 'weet8.png'],
            ['Advanced React Patterns', 'Compound components, custom hooks and performance techniques for real applications.', 'Web Development', 'en', 'advanced', 2, 50, 42, 20, 20, 'pending', 'weet9.png'],
            ['Mobile UX Design Workshop', 'A hands-on workshop on designing usable mobile interfaces (work in progress).', 'UI/UX Design', 'en', 'intermediate', 1, 60, 21, 10, 15, 'draft', null],
            ['SQL for Analysts', 'Write queries that answer business questions. Needs a clearer syllabus before approval.', 'Data Science', 'en', 'beginner', 4, 55, 28, 12, 25, 'rejected', null],
            ['Content Strategy Basics', 'Plan, write and measure content that supports business goals (approved, not yet published).', 'Business', 'en', 'beginner', 1, 65, 28, 10, 25, 'approved', 'weet6.png'],
        ];

        Storage::disk('public')->makeDirectory('courses');

        foreach ($courses as [$title, $summary, $category, $language, $level, $instructor, $startIn, $length, $hours, $capacity, $status, $image]) {
            $start = $today->copy()->addDays($startIn);
            $statusEnum = CourseStatus::from($status);

            $course = Course::query()->firstOrNew(['title' => $title]);
            $isNew = ! $course->exists;

            $course->fill([
                'category_id' => $cat($category),
                'language_id' => $lang($language),
                'title' => $title,
                'summary' => $summary,
                'description' => $this->description($title, $summary),
                'level' => CourseLevel::from($level),
                'start_date' => $start->toDateString(),
                'end_date' => $start->copy()->addDays($length)->toDateString(),
                'duration_hours' => $hours,
                'capacity' => $capacity,
                'enrollment_open' => true,
            ]);
            $course->instructor_id = $ins($instructor);
            $course->status = $statusEnum;

            if ($isNew) {
                $course->slug = Str::slug($title).'-'.Str::lower(Str::random(6));
            }

            if ($image) {
                $stored = 'courses/'.$image;
                if (! Storage::disk('public')->exists($stored)) {
                    Storage::disk('public')->putFileAs('courses', new File(database_path('seeders/images/'.$image)), $image);
                }
                $course->image_path = $stored;
            }

            if ($statusEnum !== CourseStatus::Draft) {
                $course->submitted_at = now()->subDays(20);
            }
            if (in_array($statusEnum, [CourseStatus::Approved, CourseStatus::Published, CourseStatus::Rejected], true)) {
                $course->reviewed_at = now()->subDays(15);
                $course->reviewed_by = User::where('email', 'admin@example.com')->value('id');
            }
            if ($statusEnum === CourseStatus::Published) {
                $course->published_at = now()->subDays(10);
            }
            if ($statusEnum === CourseStatus::Rejected) {
                $course->rejection_reason = 'Please add a detailed weekly syllabus and learning outcomes, then resubmit.';
            }
            if ($isNew) {
                $course->created_at = now()->subDays(random_int(25, 90));
            }

            $course->save();
        }
    }

    private function description(string $title, string $summary): string
    {
        return $summary."\n\n"
            ."What you will learn\n"
            ."- The core concepts and vocabulary of \"{$title}\".\n"
            ."- How to apply them in short practical exercises.\n"
            ."- How to continue learning on your own after the course.\n\n"
            .'This course is a fictional demonstration course created for the graduation project. '
            .'Sessions are live, small-group and include time for questions and feedback.';
    }
}
