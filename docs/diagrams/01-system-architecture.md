# System architecture

Three-tier architecture: a React single-page application, a stateless-looking Laravel REST API
(authenticated with a Sanctum session cookie) and a MySQL-compatible database.

```mermaid
flowchart LR
    subgraph Browser["Browser (user device)"]
        SPA["React 19 SPA<br/>TypeScript · Tailwind CSS · React Router<br/>Axios · react-hook-form · zod"]
    end

    subgraph Server["Application server (PHP 8.2)"]
        direction TB
        MW["Middleware<br/>CORS · Sanctum (stateful) · CSRF<br/>throttle · EnsureUserIsActive · EnsureRole<br/>SecurityHeaders"]
        CTRL["Controllers (Api/*)<br/>thin HTTP layer"]
        REQ["Form Requests<br/>validation + sanitising"]
        POL["Policies<br/>CoursePolicy · BookingPolicy · UserPolicy"]
        SVC["Services<br/>BookingService · CourseService · StatsService"]
        MODEL["Eloquent models + enums"]
        RES["API Resources<br/>consistent JSON"]
        MW --> CTRL --> REQ --> POL
        CTRL --> SVC --> MODEL
        CTRL --> RES
    end

    DB[("MySQL / MariaDB<br/>course_booking")]
    FS[("Public disk<br/>storage/app/public<br/>course images")]
    MAIL["Mail (log driver in dev)<br/>database notifications"]

    SPA -- "HTTPS JSON + session cookie<br/>X-XSRF-TOKEN" --> MW
    MODEL --> DB
    SVC --> FS
    SVC --> MAIL
```

**Development topology.** The Vite dev server (`:5173`) proxies `/api`, `/sanctum` and `/storage` to
`php artisan serve` (`:8000`), so the browser sees one origin and the Sanctum cookie works without
cross-site cookie settings. CORS is nevertheless configured (explicit origin, credentials on) for a
split-domain deployment.
