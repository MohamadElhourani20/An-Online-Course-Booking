# API documentation

The machine-readable specification is [`openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3, validated with
`@apidevtools/swagger-parser`). Open it in any Swagger / Redoc viewer. This page is the human-readable summary.

* Base URL (development): `http://127.0.0.1:8000` (the SPA uses the same-origin proxy `http://localhost:5173/api`).
* Format: JSON. Send `Accept: application/json`.
* The full route list is available with `php artisan route:list --path=api` (69 API routes, including the
  `HEAD` variants Laravel adds to `GET`).

## Authentication (Sanctum SPA, cookies)
1. `GET /sanctum/csrf-cookie` → sets the `XSRF-TOKEN` cookie.
2. Send its value in the `X-XSRF-TOKEN` header on every `POST/PUT/PATCH/DELETE`.
3. `POST /api/auth/login` with `{email, password}`; the session cookie is HttpOnly.
4. Unauthenticated → `401`, wrong role / not the owner → `403`, session / CSRF expired → `419`.

## Response conventions
```jsonc
// single resource
{ "data": { "id": 1, "...": "..." } }

// paginated list
{ "data": [ ... ], "meta": { "current_page": 1, "last_page": 3, "per_page": 12, "total": 30, "from": 1, "to": 12 } }

// error (never contains a stack trace)
{ "message": "Sorry, this course is fully booked.", "code": "course_full" }

// validation error (422)
{ "message": "The email field is required.", "errors": { "email": ["The email field is required."] } }
```

### Error codes
| HTTP | `code` | Meaning |
|---|---|---|
| 401 | `unauthenticated` | Not logged in |
| 403 | `forbidden`, `account_suspended`, `not_eligible` | Role / ownership / suspended / not an active student |
| 404 | `not_found`, `course_not_found` | Missing or not visible to the caller |
| 409 | `course_full`, `duplicate_booking`, `already_cancelled`, `course_locked`, `course_has_bookings`, `category_in_use`, `language_in_use`, `role_locked`, `user_has_active_courses`, `invalid_course_transition` | Business-rule conflicts |
| 422 | `course_unavailable`, `enrollment_closed`, `course_started`, `cancellation_window_closed` and validation errors | Rule or input rejected |
| 419 | `csrf_mismatch` | Session / CSRF token expired |
| 429 | `too_many_requests`, `too_many_attempts` | Rate limit |
| 405 / 500 / 503 | `method_not_allowed`, `server_error`, `service_unavailable` | Generic errors without details |

## Endpoint summary
Access: **P** public, **A** any authenticated user, **S** student, **I** instructor, **AD** administrator.

### Auth and account
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | P | Register (student / instructor) |
| POST | `/api/auth/login` | P | Log in (5 attempts/min per e-mail + IP) |
| POST | `/api/auth/logout` | A | Log out |
| GET | `/api/auth/user` | A | Current user |
| POST | `/api/auth/forgot-password`, `/api/auth/reset-password` | P | Password reset |
| PUT | `/api/profile`, `/api/profile/password` | A | Edit profile / change password |
| GET | `/api/notifications`, `/api/notifications/unread-count` | A | Own notifications |
| POST | `/api/notifications/read-all`, `/api/notifications/{id}/read` | A | Mark as read |

### Public catalogue
| Method | Path | Notes |
|---|---|---|
| GET | `/api/courses` | Filters: `search, category, language, level, instructor, availability=open, sort, page, per_page` |
| GET | `/api/courses/{slug}` | Only published courses (owner / admin can see others) |
| GET | `/api/categories`, `/api/languages`, `/api/instructors`, `/api/stats` | Reference data and counters |
| POST | `/api/newsletter/subscribe` | 5 requests/min per IP |

### Student
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/student/dashboard` | Statistics, upcoming and history |
| GET | `/api/bookings` | Own bookings (`status`, `page`) |
| POST | `/api/bookings` | `{course_id}` – transactional booking |
| GET | `/api/bookings/{id}` | Own booking only |
| POST | `/api/bookings/{id}/cancel` | Own booking, > 24 h before start |

### Instructor
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/instructor/dashboard` | Statistics |
| GET / POST | `/api/instructor/courses` | List own / create (multipart) |
| GET / PUT / DELETE | `/api/instructor/courses/{id}` | PUT via `POST` + `_method=PUT` for multipart |
| POST | `/api/instructor/courses/{id}/submit`, `/publish`, `/unpublish` | Workflow actions |
| GET | `/api/instructor/courses/{id}/students` | Enrolled students |

### Administrator
| Area | Endpoints |
|---|---|
| Overview | `GET /api/admin/dashboard`, `/api/admin/reports?months=`, `/api/admin/activity-logs` |
| Users | `GET/POST /api/admin/users`, `GET/PUT/DELETE /api/admin/users/{id}`, `POST …/suspend`, `POST …/reactivate` |
| Courses | `GET /api/admin/courses`, `GET/DELETE /api/admin/courses/{id}`, `POST …/approve`, `…/reject {reason}`, `…/publish`, `…/unpublish` |
| Bookings | `GET /api/admin/bookings`, `POST /api/admin/bookings/{id}/cancel` |
| Catalogue data | `GET/POST /api/admin/categories`, `PUT/DELETE …/{id}`; same for `/api/admin/languages` |
| Newsletter | `GET /api/admin/newsletter-subscribers`, `POST …/{id}/toggle`, `DELETE …/{id}` |

## Example: booking a course
```http
POST /api/bookings
X-XSRF-TOKEN: <cookie value>
Content-Type: application/json

{ "course_id": 7 }
```
`201 Created`
```json
{ "data": { "id": 81, "reference": "BK-7F3KQ9AD", "status": "confirmed", "can_cancel": true,
            "course": { "id": 7, "title": "Introduction to Python Programming", "seats_left": 11 } } }
```
Booking the same course again returns `409 {"code":"duplicate_booking"}`; a full course returns
`409 {"code":"course_full"}`.
