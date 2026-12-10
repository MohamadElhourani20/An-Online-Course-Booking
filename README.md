# For Education – Online Course Booking and Management System

Graduation project, Computer Systems Engineering, academic year 2026/2027.
*Author, student ID and supervisor: to be added by the author.*

A full-stack web application where **students** browse and book courses, **instructors** create courses and
submit them for approval, and **administrators** moderate content and follow live statistics. The project began
as a static HTML/CSS mock-up and was rebuilt as a React + Laravel application with a MySQL-compatible database.

## Technology
| Layer | Stack |
|---|---|
| Front end | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, React Hook Form + Zod |
| Back end | Laravel 12 (PHP 8.2), Sanctum (cookie SPA authentication), Eloquent, Form Requests, Policies |
| Database | MySQL / MariaDB (developed on MariaDB 10.4) |
| Quality | PHPUnit, Vitest + Testing Library, Playwright, ESLint, Prettier |

## Repository layout
```
frontend/      React single-page application
backend/       Laravel REST API, migrations, seeders, tests
docs/          Documentation, OpenAPI spec and Mermaid diagrams (docs/diagrams)
screenshots/   Real screenshots of the running application (public, student, instructor, admin, database, testing)
backup/        Verified backup (folder + ZIP) of the original static project
css/ html/ img/  The original static project, kept untouched for reference
```

## Quick start
Requirements: PHP 8.2+, Composer, Node 20+, MySQL or MariaDB. Details: [`docs/INSTALLATION_GUIDE.md`](docs/INSTALLATION_GUIDE.md).

```powershell
# 1. database (once)
mysql -u root -e "CREATE DATABASE IF NOT EXISTS course_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS course_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. back end
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000

# 3. front end (new terminal)
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** (API: http://127.0.0.1:8000).

### Demo accounts (fictional data, password `Password@123`)
| Role | E-mail |
|---|---|
| Administrator | `admin@example.com` |
| Instructor | `instructor1@example.com` … `instructor4@example.com` |
| Student | `student1@example.com` … `student12@example.com` |
| Suspended | `suspended@example.com` |

## Features
* Public catalogue with search, filters, sorting and pagination; course details with live seat counts.
* Registration, login, password reset, profile; role-based dashboards with real database statistics.
* Course workflow: **Draft → Pending → Approved / Rejected → Published**; only published, current courses are public.
* Booking with eligibility checks, duplicate prevention, capacity enforcement (transaction + row lock + unique
  constraint), 24-hour cancellation rule, history and notifications.
* Administration: users (suspend / reactivate), courses, bookings, categories, languages, newsletter, reports, activity log.
* Security: hashed passwords, CSRF, rate limiting, policies (IDOR protection), validated and sanitised input,
  secure image upload, security headers, JSON errors without stack traces.

## Tests and quality
```powershell
cd backend;  php artisan test            # PHPUnit
cd frontend; npm run lint; npm run typecheck; npm run test; npm run build
cd frontend; $env:PW_CHANNEL="msedge"; npm run e2e   # Playwright (both servers running)
```
Measured results are recorded in [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md).

## Documentation
Start with [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md). Other documents: audit, overview, SRS,
architecture, database design, API documentation + `openapi.yaml`, use cases, security report, testing report,
timeline, technology stack, installation guide, user guide, limitations, future work, references and the Mermaid
diagrams in `docs/diagrams/`.

## Notes
* `.env` files are not committed; `backend/.env.example` is the template and contains no secrets.
* All people, e-mail addresses and phone numbers in the demo data are fictional.
* See [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md) for known limitations.
