# UML class diagram (domain model and services)

```mermaid
classDiagram
    class User {
        +int id
        +string name
        +string email
        +Role role
        +UserStatus status
        +string phone
        +string bio
        +datetime last_login_at
        +isAdmin() bool
        +isInstructor() bool
        +isStudent() bool
        +isActive() bool
    }
    class InstructorProfile {
        +string headline
        +string expertise
        +string website
    }
    class Category { +string name +string slug }
    class Language { +string name +string code +bool is_active }
    class Course {
        +string title
        +string slug
        +string summary
        +text description
        +CourseLevel level
        +date start_date
        +date end_date
        +int duration_hours
        +int capacity
        +bool enrollment_open
        +CourseStatus status
        +string rejection_reason
        +enrollmentStatus() string
        +scopePubliclyListed()
    }
    class Booking {
        +string reference
        +BookingStatus status
        +int active
        +datetime booked_at
        +datetime cancelled_at
        +string cancellation_reason
        +generateReference() string
    }
    class NewsletterSubscriber { +string email +bool is_active }
    class ActivityLog { +string action +string description +record() }

    class BookingService {
        +book(User, Course) Booking
        +cancel(Booking, User, reason) Booking
        +canCancel(Booking) bool
        +cancellationDeadline(Booking) datetime
    }
    class CourseService {
        +create() Course
        +update() Course
        +submit() Course
        +approve() Course
        +reject() Course
        +publish() Course
        +unpublish() Course
        +delete()
    }
    class StatsService {
        +publicStats()
        +admin()
        +reports()
        +student()
        +instructor()
    }
    class CoursePolicy
    class BookingPolicy
    class UserPolicy

    User "1" -- "0..1" InstructorProfile
    User "1" -- "0..*" Course : teaches
    User "1" -- "0..*" Booking : makes
    Course "1" -- "0..*" Booking
    Category "1" -- "0..*" Course
    Language "1" -- "0..*" Course
    User "1" -- "0..*" ActivityLog
    BookingService ..> Booking
    BookingService ..> Course
    CourseService ..> Course
    CoursePolicy ..> Course
    BookingPolicy ..> Booking
    UserPolicy ..> User
```
