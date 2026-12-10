# Activity diagram – course publication workflow

```mermaid
stateDiagram-v2
    [*] --> Draft : instructor creates
    Draft --> Pending : submit for approval
    Rejected --> Pending : re-submit
    Rejected --> Draft : instructor edits
    Pending --> Approved : admin approves
    Pending --> Rejected : admin rejects (reason required)
    Approved --> Published : publish (instructor or admin)
    Published --> Approved : unpublish
    Draft --> [*] : delete
    Rejected --> [*] : delete
    note right of Pending : locked – cannot be edited
    note right of Published : only schedule, capacity\nand enrollment can change.\nVisible to the public.
```

# Activity diagram – booking

```mermaid
flowchart TD
    A([Student opens course page]) --> B{Logged in<br/>as student?}
    B -- no --> L[Redirect to login] --> A
    B -- yes --> C{Course published<br/>and enrollment open?}
    C -- no --> X1([Show: closed])
    C -- yes --> D{Already booked?}
    D -- yes --> X2([Show: booked + cancel option])
    D -- no --> E{Started already?}
    E -- yes --> X3([Reject 409])
    E -- no --> F[Lock course row]
    F --> G{Seats left?}
    G -- no --> X4([Reject 409: fully booked])
    G -- yes --> H[Create booking BK-XXXXXXXX]
    H --> I[Send notifications and log activity]
    I --> J([Show confirmation])
```
