# Product Breakdown Structure (PBS)

```mermaid
flowchart TB
    R[Online Course Booking<br/>and Management System]
    R --> F[Frontend application]
    R --> B[Backend API]
    R --> D[Database]
    R --> Q[Quality assurance]
    R --> X[Documentation]

    F --> F1[Public pages<br/>Home · Courses · Course detail · About]
    F --> F2[Authentication pages]
    F --> F3[Student area<br/>dashboard · bookings]
    F --> F4[Instructor area<br/>dashboard · courses · students]
    F --> F5[Admin area<br/>9 management pages]
    F --> F6[Shared UI library + API client]

    B --> B1[Authentication & authorisation]
    B --> B2[Course management & approval]
    B --> B3[Booking engine]
    B --> B4[Notifications & activity log]
    B --> B5[Admin & reports]

    D --> D1[Migrations]
    D --> D2[Seeders / factories]

    Q --> Q1[PHPUnit tests]
    Q --> Q2[Vitest tests]
    Q --> Q3[Playwright E2E]

    X --> X1[SRS · architecture · DB design]
    X --> X2[API reference + OpenAPI]
    X --> X3[Security · testing reports]
    X --> X4[User & installation guides]
```
