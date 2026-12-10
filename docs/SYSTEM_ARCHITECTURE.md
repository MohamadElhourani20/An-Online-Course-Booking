# System architecture

Diagrams (Mermaid, rendered by GitHub / VS Code): see [`diagrams/01-system-architecture.md`](diagrams/01-system-architecture.md).

## 1. Overview
```
Browser (React SPA)  ──HTTPS/JSON + session cookie──▶  Laravel API  ──Eloquent/PDO──▶  MySQL
                                                           └──▶ public disk (course images)
```
* The SPA never talks to the database. It only uses the REST API under `/api`.
* Authentication is **Laravel Sanctum in SPA (cookie) mode**: the browser keeps an HttpOnly session cookie and
  sends the `X-XSRF-TOKEN` header; no token is stored in `localStorage`, so XSS cannot steal a bearer token.
* In development the Vite server proxies `/api`, `/sanctum` and `/storage` to Laravel, so everything is
  same-origin. For a split-domain deployment, CORS (`config/cors.php`, credentials on) and
  `SANCTUM_STATEFUL_DOMAINS` are already configurable through `.env`.

## 2. Back-end layers
| Layer | Location | Responsibility |
|---|---|---|
| Routes | `routes/api.php` | URL → controller, grouped by role (`role:student`, `role:instructor`, `role:admin`) |
| Middleware | `app/Http/Middleware`, `bootstrap/app.php` | `EnsureUserIsActive`, `EnsureRole`, `SecurityHeaders`, throttling, Sanctum stateful API |
| Form Requests | `app/Http/Requests` | Validation and input sanitising (strip tags / whitespace) |
| Controllers | `app/Http/Controllers/Api` | Thin: authorise → call service → return resource |
| Policies | `app/Policies` | Ownership and role rules (`CoursePolicy`, `BookingPolicy`, `UserPolicy`) |
| Services | `app/Services` | Business logic and transactions (`BookingService`, `CourseService`, `StatsService`) |
| Models / Enums | `app/Models`, `app/Enums` | Eloquent entities, typed statuses |
| Resources | `app/Http/Resources` | Stable JSON shape (no accidental leakage of columns) |
| Notifications | `app/Notifications/DatabaseNotice.php` | In-app notifications (Laravel database notifications) |

### Error handling
`bootstrap/app.php` registers one renderer for `api/*`: validation errors keep Laravel's 422 format; every other
error becomes `{ "message": "...", "code": "..." }` with a matching status (401, 403, 404, 405, 409, 419, 429,
503, 500). Unexpected exceptions return a generic message – never a stack trace – even if `APP_DEBUG=true`.

### Response format
```json
{ "data": { ... } }                                     // single resource
{ "data": [ ... ], "meta": { "current_page": 1, "last_page": 4, "per_page": 12, "total": 40, "from": 1, "to": 12 } }
{ "message": "This course is fully booked.", "code": "course_full" }          // error
{ "message": "The given data was invalid.", "errors": { "email": ["…"] } }    // 422
```

## 3. Key design decisions
| Decision | Reason |
|---|---|
| Role stored as an enum column on `users` | Exactly three fixed roles; a roles table would add joins without benefit. |
| Course status as a state machine in `CourseService` | All transitions are validated in one place; invalid ones return 409. |
| `bookings.active` + `UNIQUE(user_id, course_id, active)` | The database itself prevents two active bookings (`active = 1`) while allowing many cancelled rows (`active = NULL`). |
| `SELECT … FOR UPDATE` on the course row in a transaction | Serialises concurrent bookings of the same course so the capacity cannot be exceeded. |
| Soft deletes for users and courses; `RESTRICT` foreign keys | Booking history is preserved. |
| Public listing = published **and** `end_date ≥ today` | Finished courses disappear automatically. |
| Cancellation window 24 h (`BOOKING_CANCELLATION_HOURS`) | A business rule that is configurable without code changes. |
| Images on the `public` disk, SVG rejected | SVG may contain scripts; raster images are validated by content, size and dimensions. |

## 4. Front-end architecture
```
src/
  api/          axios client (CSRF retry, error normalisation), typed services, API types
  context/      AuthContext (session restore, expiry handling), ToastContext
  hooks/        useAsync (loading/error/data), useDebounce, useDocumentTitle
  components/   ui/ (Button, Form fields, Modal, Pagination, BarChart, …), layout/, course/
  pages/        public/, auth/, account/, student/, instructor/, admin/   (lazy-loaded)
  lib/          utils, validation (zod rules), forms (server-error mapping)
  routes.tsx    route table with role guards (RequireAuth, RequireRole, GuestOnly)
```
* **State:** local component state + two small contexts. No global store is needed for this scope.
* **Data fetching:** a small `useAsync` hook ignores stale responses; every view has loading, empty and error
  states.
* **Forms:** react-hook-form + zod; server validation errors (422) are mapped onto the fields.
* **Design tokens** (navy / yellow / teal) are defined once in `src/index.css` (`@theme`).
* **Bundle:** each page is a separate chunk; the entry chunk is ~135 kB gzipped (React, router, axios).
