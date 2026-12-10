# Technology stack

Diagram: [`diagrams/02-technology-stack.md`](diagrams/02-technology-stack.md).

## Versions used in this project (as installed)
| Component | Version | Why |
|---|---|---|
| PHP | 8.2.12 (XAMPP) | Required by Laravel 12 (≥ 8.2) |
| Laravel | 12.76 | Mature, secure defaults, great ecosystem for a graduation project |
| Laravel Sanctum | 4.5 | First-party SPA cookie authentication |
| Composer | 2.9 | PHP dependencies |
| MariaDB | 10.4.32 (MySQL-compatible) | Shipped with XAMPP; the schema is plain MySQL |
| Node.js / npm | 22 / 10 | Front-end tooling |
| React | 19.3 | Component model, large community |
| TypeScript | 5.9 | Type safety between API types and UI |
| Vite | 8.4 | Fast dev server and production build |
| Tailwind CSS | 4.3 | Utility-first styling with design tokens |
| React Router | 8.5 | Client-side routing, lazy routes |
| Axios | 1.x | HTTP client with interceptors (CSRF retry, error mapping) |
| react-hook-form + zod | 7.x / 4.x | Performant forms with schema validation |
| lucide-react | latest | Tree-shaken icons (replaces the Font Awesome CDN) |
| PHPUnit | 11.5 | Back-end tests |
| Vitest + Testing Library | 5.x | Front-end unit / component tests |
| Playwright | 1.65 | End-to-end tests and screenshots |
| ESLint 10, Prettier, Laravel Pint | – | Static analysis and formatting |

## Deliberately **not** used
| Item | Reason |
|---|---|
| Payment gateways, live streaming | Out of scope |
| Redux / TanStack Query / chart libraries | The scope is small: a 40-line `useAsync` hook and CSS bar charts keep the bundle small and the code easy to explain |
| Web fonts | System font stack → no extra downloads on slow connections |
| Docker, queues, Redis | Not needed; `sync` queue and database cache/session are enough locally |

## Tools
Git, npm, Composer, Playwright (Microsoft Edge was used as the browser engine in this environment, see
`docs/TESTING_REPORT.md`).
