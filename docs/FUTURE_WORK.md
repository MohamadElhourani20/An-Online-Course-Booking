# Future work

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

| Priority | Idea | Notes |
|---|---|---|
| High | E-mail verification and real e-mail delivery (booking confirmations, reminders) | Queue + SMTP / transactional provider |
| High | Production hardening: HTTPS, CSP, `APP_DEBUG=false`, dedicated DB user, Redis cache/session | See `SECURITY_REPORT.md` |
| High | Upgrade `laravel/framework` to 12.77.0 or newer (advisory PKSA-t3j2-z489-s8s7, not applicable to this code) and re-run all suites | See `SECURITY_REPORT.md` S-2 |
| High | Run the test-suite on MySQL 8 in CI (GitHub Actions) | Currently MariaDB 10.4 only |
| Medium | Waiting list when a course is full (auto-book on cancellation) | New `waitlist` table + job |
| Medium | Course content: lessons, materials, attendance and certificates | Extends the course model |
| Medium | Ratings and reviews after completion | Only for students who attended |
| Medium | Payments (a sandbox gateway first) and invoices | Explicitly out of scope today |
| Medium | Image resizing / thumbnails (enable `php-gd` or use an image service) | Smaller pages |
| Low | Full-text search (MySQL FULLTEXT or Meilisearch) | Relevance ranking |
| Low | Arabic / RTL interface and i18n | Tailwind logical properties already help |
| Low | Automated accessibility audit (axe) in the E2E tests | |
| Low | Export reports to CSV / PDF | |
| Low | Calendar (ICS) export of booked courses | |
| Low | Multi-browser E2E (Firefox, WebKit) and parallel workers | Needs the Playwright browser download, blocked on the reference machine |
| Low | Set a password on the XAMPP `root` account / use a managed database | Residual risk S-1 |
