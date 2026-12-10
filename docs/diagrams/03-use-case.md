# Use-case diagram

```mermaid
flowchart LR
    G([Guest])
    S([Student])
    I([Instructor])
    A([Administrator])

    subgraph SYS["Online Course Booking and Management System"]
        UC1(Browse / search / filter courses)
        UC2(View course details)
        UC3(Subscribe to newsletter)
        UC4(Register)
        UC5(Log in / out · reset password)
        UC6(Book a course)
        UC7(Cancel a booking)
        UC8(View booking history)
        UC9(Manage profile)
        UC10(Read notifications)
        UC11(Create / edit own course)
        UC12(Submit course for approval)
        UC13(Publish / unpublish approved course)
        UC14(View enrolled students)
        UC15(Approve / reject courses)
        UC16(Manage users · suspend / reactivate)
        UC17(Manage categories and languages)
        UC18(Manage bookings)
        UC19(Manage newsletter subscribers)
        UC20(View reports and activity log)
    end

    G --> UC1 & UC2 & UC3 & UC4 & UC5
    S --> UC1 & UC2 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10
    I --> UC5 & UC9 & UC10 & UC11 & UC12 & UC13 & UC14
    A --> UC5 & UC9 & UC15 & UC16 & UC17 & UC18 & UC19 & UC20
    UC6 -. include .-> UC5
    UC12 -. include .-> UC11
```
