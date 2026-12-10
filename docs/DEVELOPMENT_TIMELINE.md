# Development timeline

> The schedule below is a **plan** (see the Gantt chart in
> [`diagrams/12-gantt-planned.md`](diagrams/12-gantt-planned.md)). Actual dates are not recorded in this
> repository and are not invented here; the author can add them if the university requires a report of actual
> progress.

## Phases (in the order they are executed)
| # | Phase | Output |
|---|---|---|
| 1 | Audit and backup | `docs/PROJECT_AUDIT.md`, verified backup of the original project |
| 2 | Environment setup | Tool versions checked, databases created, project skeletons |
| 3 | Requirements and architecture | SRS, architecture, technology stack, use cases |
| 4 | Database design | Migrations, ERD, seeders and factories |
| 5 | Laravel back end | Models, enums, Form Requests, services, policies, resources, JSON error handling |
| 6 | Authentication | Sanctum SPA login / register / reset, roles, suspension, rate limits |
| 7 | Course management | Draft → Pending → Approved / Rejected → Published workflow, image upload |
| 8 | Booking | Transactional booking and cancellation, locking, constraints, notifications |
| 9 | React migration | Design system, layouts, public / auth pages |
| 10 | Dashboards | Student, instructor and admin areas with real statistics |
| 11 | Integration | Axios client, CSRF handling, error / loading / empty states |
| 12 | Security | Review, headers, rate limits, dependency audit |
| 13 | Testing | PHPUnit, Vitest, Playwright E2E |
| 14 | Documentation and diagrams | `docs/` |
| 15 | Screenshots | `screenshots/` |
| 16 | Final verification | Lint, build, test run, delivery report |

The current state of every phase is tracked in [`IMPLEMENTATION_STATUS.md`](IMPLEMENTATION_STATUS.md).
