# Sequence diagram – booking a course

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant UI as React SPA
    participant API as Laravel API
    participant BS as BookingService
    participant DB as Database

    S->>UI: Click "Book my seat" and confirm
    UI->>API: POST /api/bookings {course_id} (cookie + X-XSRF-TOKEN)
    API->>API: Sanctum, active-user, role:student, throttle:booking
    API->>API: BookingPolicy::create
    API->>BS: book(student, course)
    BS->>DB: BEGIN
    BS->>DB: SELECT … FROM courses WHERE id = ? FOR UPDATE
    Note over BS,DB: row lock serialises concurrent bookings of the same course
    BS->>DB: status = published? enrollment open? not started? seats left?
    BS->>DB: INSERT booking (active = 1)
    Note over BS,DB: UNIQUE(user_id, course_id, active) rejects a duplicate
    BS->>DB: INSERT notifications + activity_log
    BS->>DB: COMMIT
    BS-->>API: Booking
    API-->>UI: 201 {data: booking}
    UI-->>S: "Booking confirmed" + reference
    alt rule violated
        BS-->>API: ApiException (409 course_full / duplicate_booking / …)
        API-->>UI: {message, code}
        UI-->>S: Error message
    end
```
