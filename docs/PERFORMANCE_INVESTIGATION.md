# Performance investigation: slow PHP responses and intermittent E2E timeouts

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

**Question.** During verification some Playwright tests were slow and one test repeatedly hit the 120-second
per-test limit, and PHP responses were slow. The task was to find the root cause **without simply raising
timeouts**.

**Method.** Each layer was measured separately with `curl` (time to last byte) on the reference machine
(Windows 11, PHP 8.2.12 ZTS from XAMPP, MariaDB 10.4.32, Node 22.23.2). The figures below are single-machine,
single-session measurements: they are indicative, not a benchmark.

## 1. Findings
| # | Layer | Observation | Cause | Action |
|---|---|---|---|---|
| 1 | PHP | `GET /api/stats` took about **0.35 s** warm; with OPcache enabled about **0.07 s** | XAMPP's default `php.ini` has OPcache disabled, so Laravel recompiles hundreds of framework files on every request | `backend/scripts/serve-dev.ps1` starts the API with `-d zend_extension=opcache -d opcache.enable_cli=1 …` (command-line flags only; `php.ini` is not modified) |
| 2 | SQL | The catalogue endpoint ran **12 queries in about 15 ms** with no N+1 pattern | Not a bottleneck | None |
| 3 | PHP | A login takes about **1.0-1.2 s** | bcrypt cost 12 costs about 0.5 s per verification on this CPU (`BCRYPT_ROUNDS=12`) | Kept on purpose: lowering the cost only to speed up tests would weaken password storage |
| 4 | PHP | The built-in server handles one request at a time | `php -S` is single-threaded and `PHP_CLI_SERVER_WORKERS` is not supported on Windows | Documented as a limitation; a real deployment uses Apache/Nginx + PHP-FPM |
| 5 | **Front end (main cause of the E2E timeouts)** | Through the **Vite dev server** the home page took **1-9 s** and proxied API calls **3-5 s**; through **`vite preview`** serving the production build the same requests took **3-23 ms** (page) and **60-200 ms** (API) | The dev server transforms modules on demand and proxies through a busy Node process; every E2E step waits for several of these slow responses, so long workflow tests accumulate minutes | E2E is run against the production build (`vite preview`), which is also what users get |
| 6 | Tooling | One earlier run reported a test duration of "2.7 h" | The machine went to sleep during the run (wall-clock jump) | Not a product problem; no change |

## 2. Results
| Run | Target | Outcome |
|---|---|---|
| Earlier E2E, Vite dev server, 120 s limit | `:5173` dev server | 14 passed, 1 failed (admin workflow hit the 120 s limit), 4 not run |
| Earlier E2E, Vite dev server | `:5173` dev server | one full pass once (about 5.7 min) |
| **Final E2E, production build** (run 1) | `vite preview` + OPcache API, isolated DB | **19 passed in 2.1 min** |
| **Final E2E, production build** (run 2, after the responsive fixes) | same, re-seeded isolated DB | **19 passed in 1.9 min** |

The per-test timeout was **not** increased: it stays at 120 s (`frontend/playwright.config.ts`). A change that had
briefly raised it to 240 s while investigating was reverted.

## 3. What was changed because of this investigation
* `backend/scripts/serve-dev.ps1`: starts the API with OPcache enabled (no `php.ini` edit).
* `frontend/vite.config.ts`: `preview` section with the same proxy as the dev server and port 4173; manual
  vendor-chunk splitting, so that the application entry chunk is 30.6 kB (9.6 kB gzip) instead of 419 kB and the
  chunk-size warning disappeared (`test-evidence/frontend-build.log`).
* `start-project.bat` / `stop-project.bat` and the desktop shortcuts use the production build.
* `frontend/playwright.config.ts`: the base URL and browser channel can be set through `E2E_BASE_URL` and
  `PW_CHANNEL`, so the same tests run against either server.

## 4. Residual
* Logins remain about 1 s (bcrypt).
* The first request after starting the API is slower (OPcache warm-up).
* No load test was done; the numbers say nothing about concurrent users.
