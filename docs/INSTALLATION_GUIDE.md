# Installation guide (Windows / macOS / Linux)

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

## 1. Requirements
| Tool | Version used | Minimum |
|---|---|---|
| PHP | 8.2.12 | 8.2 with extensions `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `tokenizer`, `xml`, `curl`, `zip` |
| Composer | 2.9 | 2.x |
| Node.js / npm | 22 / 10 | Node 20+ |
| MySQL or MariaDB | MariaDB 10.4.32 (XAMPP) | MySQL 5.7+/8, MariaDB 10.4+ |
| Git | 2.5x | any |

> `php-gd` is **not** required (it is not installed on the reference machine). Image uploads are validated with
> `fileinfo` and the tests create PNG files without GD.

## 2. Get the code
```powershell
cd "<project folder>"      # the folder that contains backend\, frontend\ and scripts\
```

## 3. Database
Start MySQL/MariaDB (XAMPP: start the *MySQL* module), then create two empty databases (the second one is only
used by the automated tests):
```powershell
mysql -u root -e "CREATE DATABASE IF NOT EXISTS course_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS course_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```
Create a dedicated least-privilege user for the application (recommended; this is what the verified setup uses)
and put its name and password into `backend/.env`:
```sql
CREATE USER 'course_booking_app'@'localhost' IDENTIFIED BY '<choose a strong password>';
GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,DROP,INDEX,REFERENCES,LOCK TABLES ON course_booking.* TO 'course_booking_app'@'localhost';
GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,DROP,INDEX,REFERENCES,LOCK TABLES ON course_booking_test.* TO 'course_booking_app'@'localhost';
```
If `GRANT` fails with error 1114 ("table 'db' is full") on XAMPP, the grant tables need the repair described in
`MARIADB_PRIVILEGE_TABLE_FIX.md`.

## 4. Back end
```powershell
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```
`migrate --seed` creates the schema and fills it with **fictional** demo data (`DatabaseSeeder` refuses to run in
production). To start again from scratch: `php artisan migrate:fresh --seed` – **this drops all tables of the
configured database**, so only use it on the demo database.

## 5. Front end
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The Vite dev server proxies `/api`, `/sanctum` and `/storage` to
`http://127.0.0.1:8000`.

### 5.1 Faster, stable setup (used for the verified local deployment)
The PHP built-in server without OPcache and the Vite dev server are slow on Windows (see
`PERFORMANCE_INVESTIGATION.md`). The repository therefore contains launchers that run the production build:
```powershell
cd frontend; npm run build; cd ..        # once
.\start-project.bat                      # starts MariaDB (if not running), the API (OPcache) and `vite preview`
.\stop-project.bat                       # stops only this project's PHP / Node processes
```
`scripts\create-desktop-shortcuts.ps1` creates the green *Start Website* and red *Stop Website* desktop shortcuts
(hidden console windows). The API listens on http://127.0.0.1:8000 and the site on http://localhost:4173; if a port
is taken by a foreign program the launcher uses the next free one (API 8001-8010, site 5173) and never stops
foreign processes. MariaDB is shared and is never stopped by the stop script.

## 6. Demo accounts (fictional; the shared demo password is defined as `UserFactory::DEMO_PASSWORD` in `backend/database/factories/UserFactory.php` and is not repeated in this document)
| Role | E-mail |
|---|---|
| Administrator | `admin@example.com` |
| Instructor | `instructor1@example.com` … `instructor4@example.com` |
| Student | `student1@example.com` … `student12@example.com` |
| Suspended student | `suspended@example.com` |

### 6.1 Administrator account
`php artisan db:seed --class=AdminUserSeeder` creates `admin@coursebooking.local` (role admin) if it does not exist.
The password is taken from `ADMIN_SEED_PASSWORD` in `backend/.env` when set (it must be strong), otherwise a random
20-character password is generated and printed **once** on the console. Running the seeder again changes nothing
(unless `ADMIN_SEED_RESET_PASSWORD=true`), and it never promotes an existing non-admin account.

## 7. Quality commands
```powershell
# back end
cd backend
php artisan test                         # PHPUnit (uses the course_booking_test database)
vendor\bin\pint --test                   # code style

# front end
cd frontend
npm run lint
npm run typecheck
npm run test                             # Vitest
npm run build                            # production build to frontend/dist
npm run e2e                              # Playwright, needs both servers running (see below)
```
Playwright downloads its own Chromium (`npx playwright install chromium`). If the download is not possible, run
the tests with an installed browser: `$env:PW_CHANNEL="msedge"; npm run e2e` (or `chrome`).

> **Important:** never run artisan commands with `--env=testing` against the demo database; the PHPUnit
> configuration already points the tests to `course_booking_test`.

## 8. Configuration (`backend/.env`)
| Key | Meaning |
|---|---|
| `DB_*` | Database connection |
| `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS` | Which SPA origin may use cookie authentication |
| `BOOKING_CANCELLATION_HOURS` | Cancellation window (default 24) |
| `MAIL_MAILER` | `log` writes e-mails to `storage/logs/laravel.log` |
| `SESSION_*` | Cookie settings (set `SESSION_SECURE_COOKIE=true` behind HTTPS) |

## 9. Troubleshooting
| Symptom | Fix |
|---|---|
| Login returns **419** | Make sure the SPA is opened on `localhost:5173` (or the domain listed in `SANCTUM_STATEFUL_DOMAINS`) and that cookies are enabled. |
| Images do not show | Run `php artisan storage:link`. |
| `SQLSTATE[HY000] [1045]` | Check `DB_USERNAME` / `DB_PASSWORD` in `.env`. |
| Slow pages with `php artisan serve` on Windows | The built-in server is single-threaded and PHP's OPcache is off in XAMPP's default configuration. Use `backend\scripts\serve-dev.ps1` (enables OPcache through command-line flags) or `start-project.bat`. |
| `vite preview` says "Found another Vite preview process for this project" | Vite 8 allows one preview per project; pass `--bypass-lock` for a second, isolated instance (used for the final E2E run). |
