# User guide

Open the application at **http://localhost:5173**. Screenshots of every screen are in the `screenshots/` folder
(see the list at the end).

## Everybody
* **Home** – statistics, newest courses, categories and a newsletter box.
* **Courses** – type in the search box or use the filters (category, level, language, sort, "only courses with
  free seats"). The address bar keeps your filters, so you can bookmark or share a result list.
* **Course page** – dates, duration, language, level, seats and the instructor. The yellow button books a seat
  (students only).
* **Sign up / Log in** – choose *Student* to book courses or *Instructor* to teach. Passwords need 8+ characters
  with upper-case, lower-case and a number. *Forgot password?* sends a reset link (in development the e-mail is
  written to the log).
* **Bell icon** – unread notifications; **My profile** – edit your details and change your password.

## Student
1. **Dashboard** – active / upcoming / completed / cancelled bookings and recent notifications.
2. **Book:** open a course → *Book my seat* → *Confirm booking*. You receive a reference such as `BK-7F3KQ9AD`.
   A course that is full, closed, already started or already booked by you cannot be booked again.
3. **My bookings** – full history with filter. *Cancel* is available until 24 hours before the start date; after
   that, ask the administrator.

## Instructor
1. **Dashboard** – your courses by status, enrolled students and the latest bookings.
2. **My courses → New course** – fill in the details and optionally add an image (JPG / PNG / WebP, max 2 MB).
   The course is saved as **Draft**.
3. **Submit** a draft for approval → status **Pending** (locked while the administrator reviews it).
4. If **Rejected**, read the reason, edit the course (it becomes Draft again) and submit it again.
5. When **Approved**, press **Publish** to show it in the catalogue; **Unpublish** hides it again.
6. A **published** course can only change its schedule, capacity and enrollment switch; unpublish it to edit the
   rest. Capacity can never go below the number of confirmed bookings.
7. **Students** – list of the students enrolled in a course.

## Administrator
| Menu | What you can do |
|---|---|
| Dashboard | Live totals, charts, courses waiting for approval, recent activity |
| Users | Search / filter; create, edit, suspend (ends their sessions), reactivate, delete |
| Courses | Approve, reject (reason required), publish, unpublish, delete |
| Bookings | Search and cancel any booking |
| Categories / Languages | Add, rename, delete unused ones (deactivate languages in use) |
| Newsletter | See subscribers, deactivate / reactivate, remove |
| Reports | Bookings and users per month, courses by status and category, popular courses, top instructors |
| Activity log | Who did what and when |

## Screenshot index
| Folder | Content |
|---|---|
| `screenshots/public` | Home, courses, filters, course detail, login, register, About, 404, mobile views |
| `screenshots/student` | Dashboard, bookings, booking confirmation, profile, notifications |
| `screenshots/instructor` | Dashboard, courses, course editor, students |
| `screenshots/admin` | Dashboard, users, courses, bookings, categories, languages, newsletter, reports, activity |
| `screenshots/database` | Database tables / data (captured from the real database) |
| `screenshots/testing` | Test run output |
