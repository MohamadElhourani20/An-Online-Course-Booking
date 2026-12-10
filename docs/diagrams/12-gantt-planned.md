# Planned schedule (Gantt)

> This is the **planned** schedule for the project phases. It is a planning artefact, not a record of
> when the work was actually done. Durations are indicative and can be adjusted by the author.

```mermaid
gantt
    title Project plan (planned)
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b
    section Preparation
    Audit and backup of the original project   :a1, 2027-02-01, 3d
    Environment setup                          :a2, after a1, 2d
    Requirements and architecture              :a3, after a2, 5d
    section Design
    Database design                            :b1, after a3, 4d
    UI design (design tokens, layouts)         :b2, after a3, 5d
    section Implementation
    Backend: auth and roles                    :c1, after b1, 5d
    Backend: courses and approval              :c2, after c1, 6d
    Backend: booking engine                    :c3, after c2, 5d
    Frontend migration to React                :c4, after b2, 14d
    Dashboards and reports                     :c5, after c3, 6d
    Integration                                :c6, after c5, 4d
    section Quality
    Security review                            :d1, after c6, 3d
    Automated testing                          :d2, after c6, 7d
    section Delivery
    Documentation and diagrams                 :e1, after c6, 8d
    Screenshots and final verification         :e2, after d2, 3d
```
