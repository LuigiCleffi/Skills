---
name: design-preview
description: "Show the user the classes and tables a development plan will create or change, before they approve it: a class view (Mermaid class diagram plus a declaration-only sketch in the project's language, with public and private attributes and methods, every type, constructors that follow the ADRs, and one-to-one, one-to-many and many-to-many relationships as the code will hold them) and a table view (Mermaid ER diagram plus the column changes in the engine's dialect: new tables, columns, types, keys, constraints, indexes, and relationships). Use when dev plans tasks, when a Scrum Dev or DBA task adds or changes a class, interface, table or column, before the sprint plan approval, or when the user asks to see what a plan will build."
---

# design-preview — See the Design Before Approving It

## Purpose and ownership

A plan written as prose ("add enrollment to students") asks the user to approve something they cannot see. `design-preview` turns the plan into the shapes the code and the database will have, so the user approves the classes, attributes, methods, constructors, tables, and relationships themselves, and spots a wrong type or a missing link before any code exists.

Screens are previewed by `uiux` (`actions/uiux.md`, *Show how each screen behaves*, with the method in `actions/uiux/behavior-preview.md`): a state diagram per screen, driven by the actions the spec names, and a prototype for a new screen. `design-preview` covers the code and the data behind them.

`design-preview` draws what the earlier records decided; it does not decide. Names and aggregates come from `DomainModel.md` (`actions/ddd.md`), constructors and layering from the accepted ADRs (`actions/adr.md`) and `docs/architecture/Architecture.md`, column types from the engine folder under `DBA/README.md`. When the preview needs a choice none of them settles, stop and raise it: a domain question goes to `ddd`, an architectural one to `adr`.

## When to run it

Before the user approves any plan that adds or changes a class, interface, enum, table, column, constraint, or index:

- `actions/dev.md`, *Plan the tasks*: the preview goes in the tasks record, above the tasks.
- Scrum Sprint Planning: Dev draws the class view and the DBA the table view for their tasks; the PO shows both in the sprint plan approval.
- A Dev or DBA task outside a sprint, before its owner starts.

When the plan changes no class or table, say "Design preview: no class or table changes" and skip it. Draw the class view when code structure changes, the table view when the schema changes, and both when both change.

## Scope: what changes, not the whole model

Draw only what the plan creates or changes, plus the classes or tables it references, shown by name only. A diagram of the whole model hides what the user is approving (`DDD/ModelInPractice/UbiquitousLanguage/ubiquitousLanguage.md`). Split a preview with more than about eight boxes by module or aggregate.

## The class view

### 1. The diagram

A Mermaid class diagram of the classes the plan creates or changes:

- **Every member with its visibility:** `+` public, `-` private, `#` protected, `~` package or internal. Static members end with `$`, abstract ones with `*`.
- **Every type, in the project's language** (*Project Languages* in `AGENTS.md`): `string`, `Course[]` in TypeScript; `String`, `List~Course~` in Java (Mermaid writes generics with `~`).
- **The constructor first**, with its parameters and their types. A constructor the ADRs make private (creation through a factory) is shown with `-`.
- **The kind** as an annotation: `<<entity>>`, `<<value object>>`, `<<aggregate root>>`, `<<interface>>`, `<<enum>>`, `<<service>>`.
- **Every relationship with its multiplicity on both ends** and a label in the ubiquitous language:

| Relationship | Mermaid | Reads |
|---|---|---|
| One to one | `Student "1" -- "1" StudentCard` | a student has one card |
| One to many | `Course "1" -- "*" Lesson` | a course has many lessons |
| Many to many | `Student "*" -- "*" Course` | a student takes many courses; a course has many students |
| Composition | `Order "1" *-- "1..*" OrderLine` | the lines live and die with the order |
| Holds a reference one way | `Enrollment "*" --> "1" Student` | the enrollment knows the student, not the reverse |
| Implements | `SqlStudentRepository ..|> StudentRepository` | |
| Extends | `Animal <|-- Dog` | |
| Depends on | `EnrollStudent ..> StudentRepository` | uses it without holding it |

```mermaid
classDiagram
  class Student {
    <<aggregate root>>
    -id: StudentId
    -name: string
    -courses: Course[]
    +Student(id: StudentId, name: string)
    +enroll(course: Course) void
    +isEnrolledIn(course: Course) boolean
  }
  class Course {
    <<entity>>
  }
  class StudentRepository {
    <<interface>>
    +findById(id: StudentId) Student
    +save(student: Student) void
  }
  Student "*" -- "*" Course : enrolled in
  StudentRepository ..> Student : stores
```

### 2. The code shape

Under the diagram, the same classes as declarations in the project's language, with no bodies, so the user sees the exact syntax the code will have: modifiers, collection types, nullability, `readonly` or `final`. This is the part to read when the diagram's notation is unfamiliar.

```typescript
// Declarations only: the shape the code will have. Bodies come in dev.
export declare class Student {
  private readonly id: StudentId;
  private name: string;
  private readonly courses: Course[];
  constructor(id: StudentId, name: string);
  enroll(course: Course): void;
  isEnrolledIn(course: Course): boolean;
}
```

A relationship becomes a field whose type shows its multiplicity, in the project's own idiom:

| Language | One | Many (one-to-many or many-to-many) | Optional |
|---|---|---|---|
| TypeScript | `course: Course` | `courses: Course[]` | `course?: Course` or `Course \| null` |
| Java | `private Course course;` | `private final List<Course> courses;` | `Optional<Course>` as a return type |
| C# | `public Course Course { get; }` | `public IReadOnlyList<Course> Courses { get; }` | `Course?` |
| Python | `course: Course` | `courses: list[Course]` | `course: Course \| None` |
| Go | `Course Course` | `Courses []Course` | `Course *Course` |

Which side holds a many-to-many, and whether it holds the objects or their identities, comes from the model, not from habit: an object inside the same aggregate is held as the object (`Course[]`); another aggregate is held by its identity (`CourseId[]`), as `ddd` decided. A many-to-many that carries data of its own (an enrollment date, a grade) is a class of its own (`Enrollment`), and the diagram shows it.

### 3. Where each class comes from

| Class | Change | Kind | Constructor follows | Serves | File |
|---|---|---|---|---|---|
| `Student` | new | aggregate root | ADR-0004 (dependencies through the constructor), ADR-0007 (aggregates validate in the constructor) | FR-02, DM-01 | `src/enrollment/student.ts` (new) |
| `StudentRepository` | new | interface | none | FR-02 | `src/enrollment/student-repository.ts` (new) |
| `Course` | unchanged, referenced | entity | | | `src/catalog/course.ts` |

Every constructor names the ADR or convention that shapes it: what it receives (dependencies, required values), what it validates, whether creation goes through a factory, whether the object is immutable. When no ADR or convention settles how constructors work, that is an engineering convention to settle with the user through `actions/architecture.md` (Step 4) or `actions/adr.md`, not a guess.

## The table view

When the plan creates or changes tables, columns, keys, or relationships, read `actions/design-preview/table-view.md`: a Mermaid ER diagram of those tables in the engine's dialect, a changes table, and the mapping between classes and tables when the plan has both views.

## Show it and ask

1. Write the preview into the plan's record (the tasks record, or the item's task notes in a sprint), so the approval points to what was approved.
2. When `tools/mermaid-check.mjs` is installed, run it on that file; a diagram that does not parse is fixed before the user sees it.
3. Show the user the diagrams, the code shape, and the tables in the chat, not only a link. Mermaid renders in GitHub and most editors; where it does not, the code shape and the tables still read as text.
4. Ask one question with the plan: approve, or what to change. Record the answer with the plan's approval.

A change after approval (a renamed field, a new column, a different multiplicity) goes back through the preview and the user before the code follows it, routed as `actions/dev.md` *When the plan turns out wrong* says.

## Guardrails

- Draw from the records. A name, type, or relationship that is not in the model, the ADRs, or the existing code is a question, not a drawing.
- Write types in the project's language and the engine's dialect, never in a generic notation the code will not have.
- Show visibility on every member. A public field the ADRs or conventions do not allow is a finding, not a style.
- Keep the preview to what changes. Unchanged classes and tables appear by name only.
- The preview is not the code. It does not replace tests, the domain model, or the migration, and the code may add private helpers the preview did not show.

## Completion criteria

The preview is done when every class and table the plan creates or changes appears with its members or columns, every type is written as the code or migration will write it, every relationship shows its multiplicity and how it is held or stored, every constructor names the ADR or convention it follows, the diagrams parse, and the user has approved it or asked for changes.
