# Project overview

**Title:** An Online Course Booking and Management System
**Type:** Computer Systems Engineering graduation project – academic year 2026/2027
**Author / supervisor:** _to be completed by the author (names and IDs are intentionally not included in the repository)_

## Purpose
A web platform on which learners can discover and book places in online courses, instructors can create and
manage their courses, and administrators can control the quality and the operation of the whole platform.

## Scope
* Public catalogue with search, filters, pagination and course detail pages.
* Registration, login, password reset, profile management.
* Three role-based areas (student, instructor, administrator) with real statistics.
* Course approval workflow: Draft → Pending → Approved / Rejected → Published.
* A booking engine that prevents duplicate bookings and overbooking, even under concurrent requests.
* Notifications, newsletter, activity log and reports.

**Out of scope** (by design): payment gateways, live streaming, microservices, mobile apps,
public deployment.

## Technology at a glance
| Layer | Technology |
|---|---|
| Front end | React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, react-hook-form, zod |
| Back end | PHP 8.2, Laravel 12, Laravel Sanctum (SPA cookie authentication), Eloquent, Form Requests, Policies |
| Database | MySQL-compatible (MariaDB 10.4 in the development environment) |
| Quality | PHPUnit, Vitest + Testing Library, Playwright, ESLint, Prettier, Laravel Pint |

## Repository layout
```
backend/      Laravel API (app, database, routes, tests)
frontend/     React SPA (src, e2e, tests)
docs/         All documentation, OpenAPI spec and Mermaid diagrams
screenshots/  Real screenshots captured with Playwright (public, student, instructor, admin, database, testing)
backup/       Verified backup of the original static project
css/ html/ img/  The original static project (kept untouched for reference)
```

## Roles in one table
| Role | Main capabilities |
|---|---|
| Guest | Browse the catalogue, view courses, subscribe to the newsletter, register / log in |
| Student | Book and cancel (within the allowed window), booking history, profile, notifications, dashboard |
| Instructor | Create / edit own courses, submit for approval, publish approved courses, see enrolled students, dashboard |
| Administrator | Manage users, courses (approve / reject), bookings, categories, languages, newsletter, reports, activity log |

All permissions are enforced **on the server** (middleware + policies); the React route guards only improve
usability.
