# Limitations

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
* **Database account:** the local `root` account without a password is used because the XAMPP grant table is
  corrupt (see `docs/SECURITY_REPORT.md`, S-1).
* **PHP GD extension** is not installed on the reference machine, so no server-side image resizing or thumbnails
  are generated; original uploads are served as they are (max 2 MB).
* The PHP built-in server is single-threaded and slow on Windows (several hundred milliseconds per request,
  more on the first request); this makes Playwright runs slow but not incorrect.
* Rate limiting and sessions use the database; a multi-server deployment needs Redis.
* The app was only run in development mode; **no production deployment, HTTPS or CSP** was configured.

## Testing
* The browser used for the end-to-end tests and screenshots was **Microsoft Edge** (Chromium engine) because the
  Playwright browser download is blocked in the working environment. Firefox and Safari were not tested.
* No load / stress tests and no external penetration test were performed.
* Accessibility was addressed in the code (labels, landmarks, focus, dialogs) but no automated audit
  (e.g. axe) or screen-reader test was executed.

## Content and assets
* Images come from the original project; their licence is not documented and should be confirmed by the author
  before any public use.
* All people, e-mail addresses, phone numbers and addresses in the demo data are fictional placeholders.

## Documentation
* Author name, student ID and supervisor were intentionally left out of the repository and must be added by
  the author where the university template requires them.
* The Gantt chart is a **plan**, not a record of the actual schedule.
