# Software Requirements Specification (SRS)

## 1. Introduction
### 1.1 Purpose
This document specifies the functional and non-functional requirements of the *Online Course Booking and
Management System*.
### 1.2 Intended readers
Project supervisor and examiners, developers and testers.
### 1.3 Definitions
| Term | Meaning |
|---|---|
| Course | A scheduled offering with capacity, dates and an instructor |
| Booking | A student's reservation of one seat in one course |
| Published course | A course that was approved and published; only these are listed publicly |
| SPA | Single-page application |

## 2. Overall description
* **Product perspective:** a new full-stack web application that replaces a static HTML prototype.
* **User classes:** Guest, Student, Instructor, Administrator.
* **Operating environment:** modern browsers; PHP 8.2+, MySQL 5.7+/MariaDB 10.4+, Node 20+.
* **Constraints:** no payment gateway, no live streaming, no microservices; fictional demo data only.
* **Assumptions:** one course = one seat per student; online delivery (no rooms).

## 3. Functional requirements
Priority: **M** = must, **S** = should.

### 3.1 Authentication and accounts
| ID | Requirement | Pri |
|---|---|---|
| FR-1 | A visitor can register as a student or an instructor; administrators cannot be created by registration. | M |
| FR-2 | Users log in with e-mail and password and log out. | M |
| FR-3 | Passwords must be ≥ 8 characters with upper-case, lower-case and a digit; they are stored hashed. | M |
| FR-4 | Users can request a password reset link and set a new password. | M |
| FR-5 | Users can edit their profile and change their password. | M |
| FR-6 | A suspended user cannot log in and an active session is rejected. | M |
| FR-7 | Repeated failed logins are rate-limited. | M |

### 3.2 Catalogue
| ID | Requirement | Pri |
|---|---|---|
| FR-8 | Only published courses that have not finished are visible publicly. | M |
| FR-9 | Search by text and filter by category, level, language, availability; sort; paginate. | M |
| FR-10 | Course detail shows schedule, capacity, seats taken, instructor and booking state. | M |
| FR-11 | Newsletter sign-up stores a valid, unique e-mail. | S |

### 3.3 Instructor
| ID | Requirement | Pri |
|---|---|---|
| FR-12 | Create, edit and delete own courses (title, summary, description, category, language, level, dates, duration, capacity, image). | M |
| FR-13 | Submit a draft/rejected course for approval; a pending course is locked. | M |
| FR-14 | Publish an approved course and unpublish a published one. | M |
| FR-15 | A published course allows only schedule, capacity and enrollment changes; capacity cannot go below the confirmed bookings. | M |
| FR-16 | View the students enrolled in own courses only. | M |
| FR-17 | Dashboard with real statistics. | M |

### 3.4 Student booking
| ID | Requirement | Pri |
|---|---|---|
| FR-18 | Book a seat in a published, open, not-started, not-full course. | M |
| FR-19 | A student cannot hold two active bookings for the same course. | M |
| FR-20 | Concurrent requests must never exceed the capacity. | M |
| FR-21 | Cancel a booking while the course starts in more than 24 h (configurable); administrators can override. | M |
| FR-22 | Booking history with references (`BK-XXXXXXXX`), statuses and dates. | M |
| FR-23 | Confirmation and cancellation produce notifications (student, instructor). | S |
| FR-24 | Student dashboard (upcoming, completed, cancelled, notifications). | M |

### 3.5 Administration
| ID | Requirement | Pri |
|---|---|---|
| FR-25 | List / create / edit / suspend / reactivate / delete users (with safeguards). | M |
| FR-26 | Approve or reject pending courses (rejection needs a reason); publish / unpublish / delete courses. | M |
| FR-27 | List and cancel bookings. | M |
| FR-28 | Manage categories and languages (cannot delete ones in use). | M |
| FR-29 | Manage newsletter subscribers. | S |
| FR-30 | Dashboard, reports and activity log computed from the database. | M |

## 4. Non-functional requirements
| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Security | Server-side authorisation for every protected endpoint; CSRF protection; rate limiting; protection against SQL injection, XSS and IDOR; secure uploads. |
| NFR-2 | Data integrity | Database constraints (unique, foreign keys) back every business rule that can be expressed there. |
| NFR-3 | Usability | Responsive layout from 360 px; clear error messages; loading, empty and error states on every data view. |
| NFR-4 | Accessibility | Semantic HTML, labelled fields, keyboard operable dialogs, skip link, reduced-motion support. |
| NFR-5 | Performance | Lazy-loaded routes, paginated lists, no web fonts, indexed queries, no N+1 queries on list endpoints. |
| NFR-6 | Maintainability | Layered back end (controller → service → model), typed front end, linting and formatting, automated tests. |
| NFR-7 | Reliability | Errors are returned as JSON `{message, code, errors?}`; no stack traces are exposed. |
| NFR-8 | Portability | Runs on Windows/Linux/macOS with PHP, Composer, Node and MySQL/MariaDB. |

## 5. External interfaces
* **User interface:** React SPA (see `screenshots/`).
* **API:** REST/JSON, documented in `docs/API_DOCUMENTATION.md` and `docs/openapi.yaml`.
* **Database:** MySQL protocol, schema in `docs/DATABASE_DESIGN.md`.
* **E-mail:** Laravel mail; the `log` driver is used in development (messages are written to the log).

## 6. Traceability
The automated tests that exercise these requirements are listed per area in `docs/TESTING_REPORT.md`; areas that are not covered by automated tests are stated there as well.
