# The Table View

Part of `actions/design-preview.md`. Read it when the plan creates or changes tables, columns, keys, or relationships.

## 1. The diagram

A Mermaid ER diagram of the tables the plan creates or changes, with names, types, and defaults exactly as the migration will write them, in the engine's dialect (`uuid`, `timestamptz` for PostgreSQL; `NUMBER`, `VARCHAR2`, `TIMESTAMP WITH TIME ZONE` for Oracle):

- Each column as `type name keys "constraints"`, with keys `PK`, `FK`, `UK`, and in the quoted comment `NOT NULL`, the default, and any check.
- Each relationship with its cardinality: `||--||` one to one, `||--o{` one to zero or more, `||--|{` one to one or more, `}o--o|` many to zero or one.
- A many-to-many as its join table, with two one-to-many relationships.

```mermaid
erDiagram
  students ||--o{ enrollments : "takes"
  courses ||--o{ enrollments : "has"
  students {
    uuid id PK
    text name "NOT NULL"
  }
  courses {
    uuid id PK
    text title "NOT NULL"
  }
  enrollments {
    uuid student_id PK,FK "NOT NULL, references students(id)"
    uuid course_id PK,FK "NOT NULL, references courses(id)"
    timestamptz enrolled_at "NOT NULL DEFAULT now()"
  }
```

## 2. The changes

| Table | Column or object | Change | Type | Null | Default | Keys, constraints, indexes | Migration note |
|---|---|---|---|---|---|---|---|
| `enrollments` | (table) | new | | | | PK (`student_id`, `course_id`) | |
| `enrollments` | `student_id` | new | `uuid` | no | | FK `students(id)` on delete cascade | |
| `enrollments` | `course_id` | new | `uuid` | no | | FK `courses(id)`; index `enrollments_course_id_idx` for "students of a course" | |
| `students` | `email` | new | `text` | no | | UK | backfill before `NOT NULL`; rollback drops the column |

Name the index for every foreign key and every new query, and, for a change to an existing table, the lock it takes, the backfill, and the way back (`scrum/roles/dba.md`, *Working a task*, when installed).

## 3. Classes and tables together

When the plan has both views, map each relationship in the class view to the tables that store it (`Student.courses` → `enrollments`), and each value object to its columns or table. A class relationship with no storage, or a foreign key with no class relationship, is a question for the user before approval.
