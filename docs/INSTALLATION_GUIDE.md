# Installation guide (Windows / macOS / Linux)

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
cd "D:\Laravel\An Online Course Booking and Management System"
```

## 3. Database
Start MySQL/MariaDB (XAMPP: start the *MySQL* module), then create two empty databases (the second one is only
used by the automated tests):
```powershell
mysql -u root -e "CREATE DATABASE IF NOT EXISTS course_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS course_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```
The development `.env` uses `root` with an empty password (see `docs/SECURITY_REPORT.md`, finding S-1). Create a
dedicated user and change `DB_USERNAME` / `DB_PASSWORD` if your server allows it.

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

## 6. Demo accounts (fictional, password `Password@123`)
| Role | E-mail |
|---|---|
| Administrator | `admin@example.com` |
| Instructor | `instructor1@example.com` … `instructor4@example.com` |
| Student | `student1@example.com` … `student12@example.com` |
| Suspended student | `suspended@example.com` |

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
| Slow pages with `php artisan serve` on Windows | The built-in server is single-threaded; use Apache from XAMPP or enable OPcache for a faster setup. |
