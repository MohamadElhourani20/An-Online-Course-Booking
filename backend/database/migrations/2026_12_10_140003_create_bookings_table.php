<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 20)->unique();
            // History must be preserved, so parents cannot be hard-deleted.
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();

            $table->enum('status', ['confirmed', 'cancelled'])->default('confirmed');
            // 1 while the booking is confirmed, NULL once cancelled.
            // UNIQUE(user_id, course_id, active) therefore allows at most ONE
            // active booking per student and course, while any number of
            // cancelled rows (active = NULL) are kept as history.
            $table->unsignedTinyInteger('active')->nullable();

            $table->timestamp('booked_at')->useCurrent();
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('cancellation_reason', 255)->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'course_id', 'active'], 'bookings_one_active_per_student_course');
            $table->index(['course_id', 'status']);
            $table->index(['user_id', 'status']);
            $table->index('booked_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
