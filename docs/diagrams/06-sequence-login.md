# Sequence diagram – Sanctum SPA login

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant UI as React SPA
    participant API as Laravel API

    U->>UI: Open /login and submit the form
    UI->>UI: Validate with zod (client side)
    UI->>API: GET /sanctum/csrf-cookie
    API-->>UI: Set-Cookie XSRF-TOKEN + session cookie
    UI->>API: POST /api/auth/login {email, password} + X-XSRF-TOKEN
    API->>API: Rate limit (5 attempts / min per e-mail + IP)
    API->>API: Verify password hash, check status = active
    API->>API: session()->regenerate()  (prevents session fixation)
    API-->>UI: 200 {data: user}
    UI->>UI: Store user in AuthContext, go to role dashboard
    Note over UI,API: Every later request carries the session cookie.<br/>A 401 means the session expired → user is asked to log in again.
```
