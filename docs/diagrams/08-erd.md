# Entity-relationship diagram

```mermaid
erDiagram
    USERS ||--o| INSTRUCTOR_PROFILES : has
    USERS ||--o{ COURSES : "teaches (instructor_id)"
    USERS ||--o{ BOOKINGS : "makes (user_id)"
    USERS ||--o{ ACTIVITY_LOGS : performs
    USERS ||--o{ NOTIFICATIONS : receives
    CATEGORIES ||--o{ COURSES : groups
    LANGUAGES ||--o{ COURSES : "taught in"
    COURSES ||--o{ BOOKINGS : receives

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        enum role "student|instructor|admin"
        enum status "active|suspended"
        string phone
        text bio
        timestamp last_login_at
        timestamp deleted_at
    }
    INSTRUCTOR_PROFILES {
        bigint id PK
        bigint user_id FK,UK
        string headline
        string expertise
        string website
    }
    CATEGORIES {
        bigint id PK
        string name UK
        string slug UK
        string description
    }
    LANGUAGES {
        bigint id PK
        string name UK
        string code UK
        boolean is_active
    }
    COURSES {
        bigint id PK
        bigint instructor_id FK
        bigint category_id FK
        bigint language_id FK
        string title
        string slug UK
        string summary
        text description
        enum level
        string image_path
        date start_date
        date end_date
        smallint duration_hours
        smallint capacity
        boolean enrollment_open
        enum status "draft|pending|approved|rejected|published"
        text rejection_reason
        timestamp submitted_at
        timestamp reviewed_at
        bigint reviewed_by FK
        timestamp published_at
        timestamp deleted_at
    }
    BOOKINGS {
        bigint id PK
        string reference UK
        bigint user_id FK
        bigint course_id FK
        enum status "confirmed|cancelled"
        tinyint active "1 when confirmed, NULL when cancelled"
        timestamp booked_at
        timestamp cancelled_at
        bigint cancelled_by FK
        string cancellation_reason
    }
    NEWSLETTER_SUBSCRIBERS {
        bigint id PK
        string email UK
        boolean is_active
        timestamp subscribed_at
        timestamp unsubscribed_at
    }
    ACTIVITY_LOGS {
        bigint id PK
        bigint user_id FK
        string action
        string subject_type
        bigint subject_id
        string description
        string ip_address
        timestamp created_at
    }
    NOTIFICATIONS {
        uuid id PK
        string type
        string notifiable_type
        bigint notifiable_id
        json data
        timestamp read_at
    }
```
