# Communication diagram – course approval

Numbered messages show the order of the interaction between the objects.

```mermaid
flowchart LR
    I([Instructor]) -- "1: submit course" --> C[Instructor CourseController]
    C -- "2: submit()" --> CS[CourseService]
    CS -- "3: status = pending" --> CM[(Course)]
    CS -- "4: notify admins" --> N[DatabaseNotice]
    A([Administrator]) -- "5: approve / reject(reason)" --> AC[Admin CourseController]
    AC -- "6: approve()/reject()" --> CS
    CS -- "7: status = approved|rejected" --> CM
    CS -- "8: notify instructor" --> N
    CS -- "9: record" --> L[ActivityLog]
    I -- "10: publish (approved only)" --> C
    C -- "11: publish()" --> CS
    CS -- "12: status = published" --> CM
```
