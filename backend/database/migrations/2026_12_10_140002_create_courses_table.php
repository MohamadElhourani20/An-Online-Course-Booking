<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->foreignId('language_id')->constrained()->restrictOnDelete();

            $table->string('title', 150);
            $table->string('slug', 180)->unique();
            $table->string('summary', 300);
            $table->text('description');
            $table->enum('level', ['beginner', 'intermediate', 'advanced'])->default('beginner');
            $table->string('image_path')->nullable();

            $table->date('start_date');
            $table->date('end_date');
            $table->unsignedSmallInteger('duration_hours');
            $table->unsignedSmallInteger('capacity');
            // Enrollment status: the instructor can open/close enrolment manually.
            $table->boolean('enrollment_open')->default(true);

            // Publication status (approval workflow).
            $table->enum('status', ['draft', 'pending', 'approved', 'rejected', 'published'])->default('draft');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'start_date']);
            $table->index('title');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
