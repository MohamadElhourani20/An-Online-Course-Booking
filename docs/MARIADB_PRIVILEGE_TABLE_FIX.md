# MariaDB privilege-table problem and how it was resolved

> **An Online Course Booking and Management System** · Student: Kareem Ribhy Jarbou (ID 20212404) · Supervisor: HAMZA ALHOURANI · Al Azhar University – Gaza, Computer Systems Engineering · 2026/2027

**Symptom.** On the local XAMPP server (MariaDB 10.4.32) `GRANT` statements failed with
`ERROR 1114 (HY000): The table 'db' is full`, so no dedicated application user could be created and the project
had to use `root` with an empty password (finding S-1 of an earlier version of `SECURITY_REPORT.md`).

**Diagnosis.** `CHECK TABLE` on the grant tables reported that five Aria tables (`tables_priv`, `columns_priv`,
`procs_priv`, `proxies_priv`, `roles_mapping`) were "from another system and must be converted". `mysql.db`
passed `CHECK TABLE` but still rejected inserts with error 1114, i.e. the table file was in a damaged state that
the check did not detect. The exact origin of the damage is not known; the server's own message suggests the
data directory contains Aria files created on another system or version.

**Safety measures before any change.**
* A backup of the grant tables was written to `backup/mysql-grants/` (it contains password hashes, therefore it is
  git-ignored and **excluded from the report package and ZIP**).
* The single row of `proxies_priv` was saved so that it could be restored.
* Only tables of the `mysql` schema that belong to the privilege system were touched. No project database and no
  database of another local project was modified (table counts of all other databases were compared before and
  after and were identical).

**Repair.**
1. `ALTER TABLE mysql.db ENGINE=Aria TRANSACTIONAL=1` (rebuilds the table), then the same for `columns_priv`,
   `procs_priv` and `proxies_priv` (the saved row was kept).
2. `REPAIR TABLE … USE_FRM` followed by the same `ALTER TABLE` for `tables_priv` and `roles_mapping`.
3. `FLUSH PRIVILEGES`.

**Verification (all executed).**
* `CHECK TABLE` returned *OK* for all 8 grant tables.
* A table-level `GRANT` followed by `REVOKE` worked.
* The application user `course_booking_app` was created for `127.0.0.1` and `localhost` with
  `SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES, LOCK TABLES` on the project databases
  (`course_booking`, `course_booking_test`, later `course_booking_e2e`) only. It sees only those databases and is
  denied on `furniro` (another project's database) and on the `mysql` schema.
* PHPUnit (98 tests), the authorisation matrix and the Playwright run were executed with this user.

**Result.** The application no longer needs `root`. The password of `course_booking_app` lives only in the
git-ignored `backend/.env`. The XAMPP `root` account still has XAMPP's default empty password (residual risk S-1).

**Other databases.** The server also hosts databases of other projects; none of them was changed by this work.
