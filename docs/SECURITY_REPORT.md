# Security report

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

Scope: the Laravel API, the React SPA and the local development configuration. This is a **self-review by the
developer** (not an independent penetration test). Controls marked ✅ are covered by at least one automated test
(named in the last column); the remainder were verified by code review only.

## 1. Controls implemented

| Area | Control | Verified |
|---|---|---|
| **Passwords** | Hashed with bcrypt (12 rounds); policy: ≥ 8 chars, upper + lower case + digit (server and client). Hash is never returned by the API. | ✅ `AuthTest::test_weak_passwords_and_missing_fields_are_rejected`, `…::test_api_responses_carry_security_headers_and_hide_sensitive_fields` |
| **Session auth** | Sanctum SPA mode: HttpOnly, `SameSite=Lax` session cookie; session id regenerated on login (no fixation); session invalidated and CSRF token regenerated on logout. No token in `localStorage` (none of `localStorage`, `sessionStorage` or `innerHTML` is used in the front end). | ✅ `AuthTest::test_logout_ends_the_session` |
| **CSRF** | Laravel CSRF for the stateful API; the SPA calls `/sanctum/csrf-cookie`, sends `X-XSRF-TOKEN`, and retries once after HTTP 419. | ✅ E2E login / booking flows; `client.test.ts` (419 retry) |
| **Brute force** | Login limited to 5 attempts / minute per e-mail + IP (429); registration 20 / h / IP; newsletter and password reset 5 / min; booking 20 / min; general API 120 / min. | ✅ `test_login_is_rate_limited_after_five_failures`, `test_newsletter_is_rate_limited` |
| **User enumeration** | Wrong e-mail and wrong password give the same message; "forgot password" always answers the same text; subscribing twice does not reveal existing addresses. | ✅ `test_login_with_wrong_credentials_returns_a_clear_error`, `test_forgot_password_never_reveals_whether_an_email_exists`, `test_subscribing_twice_does_not_duplicate_or_reveal_existing_addresses` |
| **Authorisation (RBAC)** | Route middleware `role:*` + `active`; Policies for ownership (`CoursePolicy`, `BookingPolicy`, `UserPolicy`). Front-end guards are cosmetic only. | ✅ `AuthorizationTest` (10 tests), the executed authorisation matrix (`verification/authz_matrix_results.md`: all 64 API routes × guest / student / instructor / admin, 204 checks, 0 failures) and E2E "student cannot open admin area" + "API returns 403" |
| **IDOR** | Bookings and notifications are always queried through the authenticated user; instructors can only read / change their own courses and students; unpublished courses return 404 to others. | ✅ `test_idor_student_cannot_view_or_cancel_someone_elses_booking`, `test_idor_instructor_cannot_manage_another_instructors_course`, `test_public_detail_hides_unpublished_courses` |
| **Privilege escalation** | `role` and `status` are not mass-assignable; public registration only accepts student / instructor; an instructor cannot approve their own course; an admin cannot suspend / delete themselves. | ✅ `test_role_and_status_cannot_be_mass_assigned`, `test_public_registration_cannot_create_an_administrator`, `test_instructor_cannot_approve_their_own_course`, `test_admin_cannot_suspend_or_delete_themselves` |
| **Mass assignment** | `$fillable` allow-lists; `Booking` is fully guarded and created only by `BookingService`; controllers use `$request->validated()`. | ✅ as above |
| **SQL injection** | Eloquent / query builder with bound parameters only; user text in `LIKE` filters is escaped (`%`, `_`, `\`); no raw SQL with user input. | code review; search tests (`test_search_and_filters`) |
| **XSS** | React escapes output; no `dangerouslySetInnerHTML`; the server strips HTML tags from names, titles, summaries and descriptions (`Sanitizer`). Response headers are listed below. | ✅ `test_html_is_stripped_from_course_text`, `Unit::test_sanitizer_strips_tags_and_trims` |
| **Secure file upload** | `image` rule + allow-list `jpg, jpeg, png, webp`, max 2 MB, min / max dimensions; SVG rejected; random server-generated file name on the `public` disk; old image removed on replace. | ✅ `test_valid_image_is_stored_and_old_image_removed_on_replace`, `test_invalid_uploads_are_rejected` |
| **Concurrency / integrity** | Row lock + unique constraint (see `DATABASE_DESIGN.md`). | ✅ `BookingConcurrencyTest` (real multi-process); mutation check: removing the lock made it fail (15 bookings for capacity 5) |
| **CORS** | Single explicit origin from `.env`, credentials on, no wildcard. | config review |
| **Security headers** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `Cache-Control: no-store` for `/api/*`. | ✅ `test_api_responses_carry_security_headers_and_hide_sensitive_fields` |
| **Error handling** | JSON errors without stack traces even when `APP_DEBUG=true`; DB errors become a generic 503. | ✅ `test_unknown_routes_and_methods_return_json_errors_without_stack_traces` |
| **Suspension** | A suspended user's sessions are deleted immediately and every request re-checks the status. | ✅ `test_user_suspended_after_login_loses_access` |
| **Open redirect** | Post-login redirect accepts only same-site relative paths. | ✅ `utils.test.ts` (`safeRedirect`), E2E "redirected to login and sent back" |
| **Dependencies** | `npm audit`: 0 vulnerabilities (production and dev). `composer audit`: 1 advisory, see finding S-2. | re-run on 2026-12-11 (`test-evidence/frontend-npm-audit.log`) |
| **Secrets** | `.env` is git-ignored; `.env.example` contains no secrets; demo data is fictional. The administrator password is never stored in code or Git (see `AdminUserSeeder`: it is read from the environment or generated and shown once). | `.gitignore` review; `AdminUserSeederTest` (7 tests) |
| **Database account** | The application connects with a dedicated least-privilege MariaDB user (`course_booking_app`) that has rights on the project databases only; verified to be denied on every other database. | executed check, see `MARIADB_PRIVILEGE_TABLE_FIX.md` |
| **Unauthenticated API calls** | A request without `Accept: application/json` is answered `401` JSON, not `500` (defect found and fixed during final verification). | ✅ `AuthTest::test_unauthenticated_request_without_json_accept_header_gets_401_not_500`, authorisation matrix |

## 2. Findings and residual risks

| ID | Severity | Finding | Status / recommendation |
|---|---|---|---|
| S-1 | Low (environment) – **resolved for the application** | Earlier the application used `root` with an empty password because the local XAMPP grant tables were damaged (`GRANT` failed with error 1114 "table 'db' is full"). The grant tables were repaired and the application now uses the least-privilege user `course_booking_app` (password only in the git-ignored `backend/.env`). | Residual: the XAMPP `root` account itself still has XAMPP's default empty password. Set a root password and keep the server bound to localhost. Production must use a strong DB password. |
| S-2 | Low | `composer audit` (2026-12-11) reports one advisory for the installed `laravel/framework` 12.76.0: PKSA-t3j2-z489-s8s7, operator injection in the two-argument form of `whereRelation()`, `wherePivot()` and `whereNot()`, fixed in **12.77.0** (affected: `<12.77.0`). A search of `backend/app` finds no use of these methods, so the application is not exposed through this advisory. | Upgrade with `composer update laravel/framework` (patch release) and re-run the test suites. Not done during the delivery verification so that the documented versions match the tested versions. |
| S-3 | Low | No Content-Security-Policy header is sent (the SPA is served by Vite in development). | Add a CSP at the web server / CDN when deploying the built SPA. |
| S-4 | Low | `SESSION_SECURE_COOKIE=false` and `APP_DEBUG=true` in `.env.example` (local defaults). | Set `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true` and use HTTPS. |
| S-5 | Low | E-mail verification is not enforced (registration logs the user in directly). Password-reset mails are written to the log in development. | Enable `MustVerifyEmail` and a real mailer for production. |
| S-6 | Low | Rate limiting uses the database cache store, which is adequate for one server. | Use Redis for several servers. |
| S-7 | Info | The browser console shows one expected `401` on first page load (the "who am I?" probe `GET /api/auth/user` for guests). | By design. |
| S-8 | Info | The uploaded-image directory is public by design (course images). Files are validated by content but not virus-scanned. | Acceptable for the scope. |
| S-9 | Low – **fixed** | During final verification an unauthenticated API call that omitted the `Accept: application/json` header returned **500** (Laravel tried to redirect to a non-existent `login` route) instead of 401. Found while sampling API responses; the authorisation matrix had used the JSON header and had not exposed it. | Fixed in `backend/bootstrap/app.php` (`redirectGuestsTo(fn () => null)`); regression test added; matrix extended with a request that has no `Accept` header. |
| S-10 | Info | bcrypt cost is 12 (about 0.5 s per hash on the reference machine, so a login takes about 1 s). | Deliberate security trade-off; see `PERFORMANCE_INVESTIGATION.md`. |

## 3. Not in scope / not tested
Penetration testing with external tools, load testing, TLS configuration, infrastructure hardening and
backup procedures were not performed.
