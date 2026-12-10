# Limitations

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

## Functional (by design or scope)
* No payments, invoices or prices (explicitly out of scope).
* No live video, course content / lessons, quizzes, certificates or ratings: a "course" is a schedulable offering
  with seats.
* One language per course; no multi-language user interface (the UI is English).
* E-mail verification is not enforced and e-mails are written to the log in development.
* Notifications are in-app (database) only; there is no push or e-mail delivery of booking confirmations.
* No waiting list when a course is full.
* Administrators cannot edit an instructor's course content (they can approve, reject, publish, unpublish, delete).
* Search uses SQL `LIKE` (title and summary); there is no full-text ranking.

## Technical
* **Database engine:** developed and tested on **MariaDB 10.4** (XAMPP), not on Oracle MySQL. The schema uses
  standard features, but it has not been executed on MySQL 8 in this project.
* **Database account:** the application uses a least-privilege MariaDB user (grant tables were repaired, see
  `MARIADB_PRIVILEGE_TABLE_FIX.md`). The XAMPP `root` account still has XAMPP's default empty password.
* **PHP GD extension** is not installed on the reference machine, so no server-side image resizing or thumbnails
  are generated; original uploads are served as they are (max 2 MB).
* The PHP built-in server is single-threaded (`PHP_CLI_SERVER_WORKERS` is not supported on Windows). With OPcache
  enabled a simple endpoint answers in about 70 ms; without it about 350 ms (measured on the reference machine,
  see `PERFORMANCE_INVESTIGATION.md`). Logins take about 1 s because bcrypt cost 12 is used deliberately.
* Rate limiting and sessions use the database; a multi-server deployment needs Redis.
* The app was only run in development mode; **no production deployment, HTTPS or CSP** was configured.

## Testing
* The browser used for the end-to-end tests and screenshots was **Microsoft Edge** (Chromium engine) because the
  Playwright browser download is blocked in the working environment. Firefox and Safari were not tested.
* No load / stress tests and no external penetration test were performed.
* The final E2E run covers 19 tests on one browser (Edge) and one worker; earlier runs against the Vite *development* server hit the 120 s per-test limit because that server is slow (root cause in `PERFORMANCE_INVESTIGATION.md`); the limit was not raised.
* Earlier aborted E2E runs against the *demo* database left one "E2E Workflow Course" course and one E2E-registered student there; they were kept because deleting project data was not allowed. The final run used the isolated `course_booking_e2e` database.
* `composer audit` reports one advisory fixed in Laravel 12.77.0 (not applicable to this code, see `SECURITY_REPORT.md` S-2).
* Accessibility was addressed in the code (labels, landmarks, focus, dialogs) but no automated audit
  (e.g. axe) or screen-reader test was executed.

## Content and assets
* Images come from the original project; their licence is not documented and should be confirmed by the author
  before any public use.
* All people, e-mail addresses, phone numbers and addresses in the demo data are fictional placeholders.

## Documentation
* The planned Gantt chart (`diagrams/png/11b-gantt-planned.png`) is an indicative **plan**. The recorded Gantt chart (`11a`) is derived from file-creation timestamps and shows what was actually done, all on 10 Dec 2026.
