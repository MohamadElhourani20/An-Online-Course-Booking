# Use cases

Diagram: [`diagrams/03-use-case.md`](diagrams/03-use-case.md). Activity diagrams of the workflows:
[`diagrams/09-activity-course-workflow.md`](diagrams/09-activity-course-workflow.md).

## Actors
Guest · Student · Instructor · Administrator

## UC-01 Register
* **Actor:** Guest. **Precondition:** none.
* **Main flow:** 1) opens *Sign up*; 2) enters name, e-mail, role (student or instructor) and password;
  3) the form validates locally; 4) the API validates again and creates the account; 5) the user is logged in
  and redirected to their dashboard.
* **Alternative:** e-mail already used → field error; weak password → field error.
* **Rule:** the role *admin* is never accepted by public registration.

## UC-02 Log in / log out
* **Main flow:** the user submits e-mail and password → session is created → redirected to the page they
  originally wanted (or their dashboard).
* **Alternatives:** wrong credentials → generic error ("Invalid email or password."); 5 failed attempts per minute
  → 429; suspended account → 403 `account_suspended`.

## UC-03 Browse and search courses
* **Actor:** Guest / Student. **Flow:** the user types a keyword or selects category, level, language, "only
  free seats" and sort; the URL is updated; results are paginated. **Alternative:** no results → empty state.

## UC-04 Book a course
* **Actor:** Student. **Precondition:** logged in as student; course published, open, not started, not full,
  not already booked by this student.
* **Main flow:** 1) opens the course; 2) *Book my seat*; 3) confirms; 4) the system books in a transaction;
  5) a confirmation with reference `BK-XXXXXXXX` is shown; student and instructor get notifications.
* **Alternatives:** full / closed / duplicate / started → 409 with a clear message.

## UC-05 Cancel a booking
* **Actor:** Student (or Administrator). **Rule:** a student may cancel only if the course starts in more than
  24 hours. The seat becomes free again; the cancelled row stays as history.

## UC-06 Create and submit a course
* **Actor:** Instructor. **Flow:** fills the form (with optional image) → saved as *Draft* → *Submit* →
  *Pending* (locked) → administrators are notified.

## UC-07 Review a course
* **Actor:** Administrator. **Flow:** opens *Courses → Pending* → *Approve* or *Reject* (reason mandatory).
  The instructor is notified; a rejected course can be edited (becomes *Draft*) and re-submitted.

## UC-08 Publish / unpublish
* **Actor:** Instructor (own) or Administrator. Only *Approved* can be published. Unpublishing hides the course
  from the public catalogue but keeps the bookings.

## UC-09 View enrolled students
* **Actor:** Instructor (own courses only) or Administrator.

## UC-10 Manage users
* **Actor:** Administrator. Create / edit / suspend / reactivate / delete. Safeguards: an administrator cannot
  suspend or delete themselves; deleting a student cancels their confirmed bookings; instructors who have
  published courses with enrolled students cannot be deleted.

## UC-11 Manage catalogue data
* **Actor:** Administrator. Categories and languages (in-use items cannot be deleted; languages can be
  deactivated).

## UC-12 Reports and activity
* **Actor:** Administrator. Dashboard and reports (bookings and users per month, courses by status / category,
  most popular courses, top instructors) calculated from the database; activity log of important actions.

## UC-13 Notifications
* **Actor:** all logged-in users. Bell with unread count, list, mark one / all as read.

## UC-14 Newsletter
* **Actor:** Guest subscribes; Administrator manages subscribers.
