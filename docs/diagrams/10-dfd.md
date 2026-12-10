# Data-flow diagrams

## Level 0 (context)

```mermaid
flowchart LR
    S([Student]) -- "credentials, search filters,<br/>booking / cancel requests" --> P((Online Course Booking<br/>and Management System))
    I([Instructor]) -- "course data, images,<br/>submit / publish requests" --> P
    A([Administrator]) -- "approvals, user & catalogue<br/>management" --> P
    G([Guest]) -- "browse requests, newsletter e-mail" --> P
    P -- "courses, bookings, notifications,<br/>dashboards" --> S
    P -- "enrolled students, statistics,<br/>review results" --> I
    P -- "reports, activity log, queues" --> A
    P -- "public catalogue" --> G
```

## Level 1

```mermaid
flowchart TB
    S([Student]) --> P1((1. Authenticate))
    I([Instructor]) --> P1
    A([Administrator]) --> P1
    P1 <--> D1[(D1 Users)]

    I --> P2((2. Manage courses))
    P2 <--> D2[(D2 Courses)]
    P2 <--> D6[(D6 Course images)]

    A --> P3((3. Review & publish))
    P3 <--> D2
    P3 --> D5[(D5 Notifications)]

    S --> P4((4. Browse catalogue))
    G([Guest]) --> P4
    P4 --> D2

    S --> P5((5. Book / cancel))
    P5 <--> D3[(D3 Bookings)]
    P5 --> D2
    P5 --> D5

    A --> P6((6. Administer))
    P6 <--> D1
    P6 <--> D4[(D4 Categories, languages)]
    P6 <--> D7[(D7 Newsletter, activity log)]
    G --> P7((7. Subscribe))
    P7 --> D7
```
