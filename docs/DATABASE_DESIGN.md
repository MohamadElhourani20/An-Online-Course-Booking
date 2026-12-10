# Database design

ER diagram: [`diagrams/08-erd.md`](diagrams/08-erd.md). Schema is created only by Laravel **migrations**
(`backend/database/migrations`) and filled with fictional data by **seeders** (`backend/database/seeders`).

> **Engine note.** The development machine has XAMPP with **MariaDB 10.4.32** (MySQL-compatible). No code is
> MariaDB-specific; the schema uses standard MySQL features and works on MySQL 5.7+/8.

## Tables

### `users`
| Column | Type | Notes |
|---|---|---|
| id | bigint PK | |
| name | varchar(255) | |
| email | varchar(255) **unique** | stored lower-case |
| password | varchar(255) | bcrypt hash (never returned by the API) |
| role | enum(student, instructor, admin) | not mass-assignable |
| status | enum(active, suspended) | not mass-assignable |
| phone, bio | nullable | |
| last_login_at | timestamp null | |
| email_verified_at, remember_token | Laravel defaults | |
| created_at, updated_at, deleted_at | timestamps + soft delete | |

### `instructor_profiles`
`user_id` (unique FK → users, cascade), `headline`, `expertise`, `website`.

### `categories`
`name` (unique, 80), `slug` (unique), `description`.

### `languages`
`name` (unique), `code` (unique, ISO code), `is_active`.

### `courses`
| Column | Notes |
|---|---|
| instructor_id | FK → users, **RESTRICT** |
| category_id, language_id | FK, **RESTRICT** |
| title (150), slug (unique), summary (300), description (text) | |
| level | enum(beginner, intermediate, advanced) |
| image_path | relative path on the public disk |
| start_date, end_date, duration_hours, capacity | |
| enrollment_open | boolean – instructor can close enrolment |
| status | enum(draft, pending, approved, rejected, published) |
| rejection_reason, submitted_at, reviewed_at, reviewed_by (FK → users, SET NULL), published_at | review trail |
| soft deletes, timestamps | |
| Indexes | `(status, start_date)`, `title` |

### `bookings`
| Column | Notes |
|---|---|
| reference | unique, e.g. `BK-7F3KQ9AD` |
| user_id, course_id | FK, **RESTRICT** (history is never lost) |
| status | enum(confirmed, cancelled) |
| **active** | tinyint, `1` while confirmed, `NULL` when cancelled |
| booked_at, cancelled_at, cancelled_by (FK, SET NULL), cancellation_reason | |
| **Unique** `bookings_one_active_per_student_course (user_id, course_id, active)` | At most **one active booking** per student and course; any number of cancelled rows are allowed because `NULL`s are distinct in a unique index. |
| Indexes | `(course_id, status)`, `(user_id, status)`, `booked_at` |

### `newsletter_subscribers`
`email` (unique), `is_active`, `subscribed_at`, `unsubscribed_at`.

### `activity_logs`
`user_id` (nullable FK, SET NULL), `action`, `subject_type`, `subject_id`, `description`, `ip_address`,
`created_at`. Indexed by action, date and subject.

### Laravel infrastructure tables
`notifications` (database notifications), `sessions` (session driver `database`), `cache` / `cache_locks`
(rate limiter), `password_reset_tokens`, `personal_access_tokens` (Sanctum, unused in SPA mode), `migrations`.

## Integrity rules enforced by the database
| Rule | Mechanism |
|---|---|
| Unique e-mail, category, language, slug, booking reference | `UNIQUE` indexes |
| One active booking per student and course | `UNIQUE(user_id, course_id, active)` |
| No orphan bookings or courses | Foreign keys |
| History is preserved | `RESTRICT` on bookings → users/courses; soft deletes |
| Valid statuses and levels | `ENUM` columns + PHP enums |

Rules that cannot be expressed as constraints (capacity, dates, workflow) are enforced in
`BookingService` / `CourseService` inside transactions, and verified by tests (including real
multi-process concurrency tests).

## Seed data (all fictional)
| Item | Count |
|---|---|
| Admin | 1 (`admin@example.com`) |
| Instructors | 4 (`instructor1@example.com` … `instructor4@example.com`) |
| Students | 12 (`student1@example.com` … `student12@example.com`) + 1 suspended (`suspended@example.com`) |
| Courses | 18 (13 published, 2 pending, 1 draft, 1 rejected, 1 approved; one full, one already started) |
| Bookings | ~70 randomised, plus newsletter subscribers |

All demo accounts use the password `Password@123` (local demonstration only).

## Database safety
* `DatabaseSeeder` refuses to run when `APP_ENV=production`.
* Tests use a separate database (`course_booking_test`, configured in `phpunit.xml`); the demo database is never touched by tests.
* No existing database other than `course_booking` and `course_booking_test` was modified.
