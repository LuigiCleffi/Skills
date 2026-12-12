---
name: architecture
description: "Turn a settled, technology-agnostic product plan and checked spec into an architecture the engineer chooses, in four steps and always in this order: confirm the architecture drivers (load, latency, availability, data, integrations, compliance, team, budget) in product terms; suggest code architectures (modular monolith, microservices, hexagonal layering, event-driven) and infrastructure architectures (managed platform, containers, serverless, edge, datastores by kind) without naming any technology; then suggest the technologies for each slot (React, Angular, Vue or none on the client, TypeScript, Java with Spring Boot, C# with .NET, Node.js with NestJS, Hono or Fastify, Go, Python, datastores, cloud, infrastructure as code); then lead the engineer through the engineering conversation: folder and module layout, how modules talk, API gateway, BFF, REST, GraphQL, tRPC or gRPC, component structure such as atomic design, state, debug mode, observability, configuration, testing layout, environments. Recommends at every step; the engineer decides every choice (with a non-technical person, questions are about outcomes and the data lives in a local test database, PGlite or SQLite, with the production database deferred to an engineer), and each confirmed decision becomes an ADR. Writes docs/architecture/Architecture.md. Use after spec-checklist (and strategy) and before ddd, bdd, uiux and dev, for a new product, or a feature that needs a structure, technology or convention the ADRs do not settle yet."
---

# architecture — From Product to Architecture, Decided by the Engineer

## Purpose and ownership

The plan and the spec say what the product must do, without naming technology. Someone still has to decide how it is built: the shape of the code, where it runs, what it is written in, and the conventions every later session follows. Left implicit, an agent picks whatever it knows best, and the project ends up with several answers to one question.

`architecture` makes those choices explicit, in an order that keeps technology out until the product is understood:

1. **Drivers.** The product facts that decide architecture, in product terms.
2. **Shapes.** Code and infrastructure architectures, technology-agnostic.
3. **Technologies.** Concrete frameworks, languages, datastores, and platforms for each slot of the chosen shapes.
4. **Engineering conversation.** How the engineer wants the code organized, connected, debugged, tested, and shipped.

At every step the agent **recommends; the engineer decides.** The product engineer or software engineer running the kit owns every choice. A recommendation that nobody confirmed is not a decision.

`architecture` owns the **architecture blueprint** (`docs/architecture/Architecture.md`). Each decision it confirms is also written as an ADR through `actions/adr.md` (record mode), because ADRs are what later stages consult and must follow. It does not change product intent, write production code, or write tests.

## Position in the workflow

```text
plan → [research] → spec-definition → spec-checklist → [strategy] → architecture → [ddd] → bdd → uiux → dev
  technology-agnostic: no stack named ───────────────────────────┘      │
                                                                         └─ every confirmed choice → ADR
```

- **Before it**, the plan and the spec stay technology-agnostic (see the plan's *Technology stays out of the plan*). The only technologies they carry are **constraints** the user stated with a reason ("must run on the company's Azure tenant", "the team only knows C#"); `architecture` treats those as given, not as options.
- **After it**, `ddd` places the model in the chosen layers and modules, `uiux` designs for the chosen client technology and component structure, and `dev` builds inside the conventions. If `ddd` finds bounded contexts that do not fit the chosen modules or services, `architecture` goes back to `pending` and the engineer revisits the boundary.

Run it when:

- the product is new (greenfield), so nothing is decided yet;
- a feature needs a structure, technology, integration style, or convention that `docs/architecture/Architecture.md` and the ADR gate do not settle (a first background job, a first external API, a second client, a move to services).

Skip it when the blueprint and the ADRs already cover everything the feature touches. Record `skipped: covered by Architecture.md and ADR-NNNN, ADR-MMMM`, naming the records that cover it.

## Skill boundaries

- `plan`, `spec-definition`: decide **what** and **why**. An architecture question that turns out to be a product question ("do we support offline?") goes back to them.
- `adr`: owns the decision records and the gate. `architecture` decides with the engineer; `adr` records each decision. Pass the ADR gate before step 2, so earlier decisions are followed instead of re-decided.
- `ddd`: owns the domain model. `architecture` decides the modules, services, and layers; `ddd` decides which concepts live in each.
- `uiux`: owns screens, flows, and the design system. `architecture` decides the client technology, rendering, state, and component structure; `uiux` designs within them.
- `dev`, `tdd`: build inside the blueprint and its ADRs.

Do not copy another skill's full workflow into this skill. Invoke it and use its output.

## Inputs and source of truth

- The settled product plan and the checked spec (`SpecifyRequirements.md`, with its non-functional requirements and success criteria).
- The strategy brief, when it exists (target customer and first release shape scale and time-to-market).
- The ADR gate (`docs/adr/README.md`) and an existing `docs/architecture/Architecture.md`.
- The repository: existing code is a decision already made. Look for `package.json`, `pom.xml`, `build.gradle`, `*.csproj`, `go.mod`, `pyproject.toml`, `Dockerfile`, `docker-compose.yml`, infrastructure as code, and CI files. An undocumented decision the code already embodies is recorded retroactively through `adr`, not re-decided.
- The engineer: team size and skills, what they have run in production before, budget, deadlines, company standards.

Never invent load figures, team skills, budgets, or compliance obligations. Ask, or record a working assumption the engineer accepts.

## Reference library

Read only what the current question needs, through each library's `README.md` when installed:

| Question | Read |
|---|---|
| Reliability, scalability, maintainability as drivers | `DataSystems/Foundations/ReliableScalableMaintainable/` |
| Data model and datastore kind | `DataSystems/Foundations/DataModelsAndQueryLanguages/`, `DataSystems/Foundations/StorageAndRetrieval/` |
| Contracts between services and schema evolution | `DataSystems/Foundations/EncodingAndEvolution/` |
| Replication, partitioning, transactions, consistency | `DataSystems/DistributedData/` |
| Queues, streams, batch jobs | `DataSystems/DerivedData/` |
| Layers and isolating the domain | `DDD/BuildingBlocks/IsolatingTheDomain/`, `CleanCode/Systems/systems.md`, `CleanCode/Boundaries/boundaries.md` |
| Module and service boundaries, context maps | `DDD/StrategicDesign/ModelIntegrity/`, `DDD/StrategicDesign/LargeScaleStructure/` |
| Delivery, infrastructure as code, monitoring | `DevOps/Practices/README.md`, then `DevOps/AWS/` or `DevOps/Azure/` for the chosen platform only |
| Relational schema and engine | `DBA/README.md`, then the engine folder chosen |
| Client implementation and design system | `UIUX/Implementation/implementation.md`, `JavaScript/README.md` |
| LLM or ML components | `LLM/README.md` |
| Threat model, security policy, authentication and access control, cryptography, privacy, assurance | `Security/README.md`, then only the chapters it routes to |

## How to run the conversation

The same rules hold in every step:

- **One decision at a time.** Group questions only when they are answered together (the client framework and its language, say).
- **Recommend, with options.** For each decision give your recommendation first, two or three real alternatives, and the trade-off of each **for this product's drivers**, not in general. Always leave room for another answer: the catalogs below are a starting point, not a limit.
- **Tie every recommendation to a driver.** "Modular monolith, because one team of four ships the first release in three months and the load fits one region" — not "modular monolith is simpler".
- **The engineer decides.** Record the choice in their words. Silence is not consent, and a default is never applied without saying so.
- **Deferring is a decision too.** The engineer may defer a topic ("no API gateway until a second client exists"). Record what holds meanwhile and the event that reopens it.
- **Record as you go.** After each confirmed decision, write its ADR (`actions/adr.md`, record mode) and its line in the blueprint, so a stopped session loses nothing.
- **Check for contradictions.** After each answer, check it against the earlier ones (microservices with a team of one, gRPC to a browser without a proxy) and raise any conflict before moving on.

## When the person is not technical

When the person designing the product is not an engineer (they say so, ask what a database or framework is, or describe only what the product should do), read `actions/architecture/non-technical.md`: ask about outcomes in plain words, and give the product a local test database (PGlite or SQLite) with the production database deferred in an ADR.

## Workflow

### Step 0 — Pass the ADR gate and read the repository

State what the run is about to decide ("the whole architecture of a new product", or "how the new reporting feature runs background jobs"), pass the ADR gate (`actions/adr.md`, consult mode), and inspect the repository. List what is already decided, by ADR or by code, and do not reopen it unless the engineer asks to. For an existing product, run only the steps the feature needs.

### Step 1 — Architecture drivers (technology-agnostic)

Extract the drivers from the plan, the spec, and the strategy brief; ask the engineer for what is missing. Present them back as one table and have the engineer confirm or correct it.

| Driver | What to establish |
|---|---|
| Users and load | Who uses it, how many, peak versus average, growth expected in a year |
| Latency and interaction | Interactive, real-time or collaborative, batch, offline-capable |
| Availability | Acceptable downtime, maintenance windows, what fails gracefully |
| Data | Shape (records, documents, graphs, files, events, time series), volume, retention, consistency needs, reporting |
| Integrations | External systems, who calls whom, sync or async, contracts that others depend on |
| Clients | Web, mobile, desktop, public API, other services, AI agents |
| Security and compliance | Authentication, roles, tenancy, personal data, data residency, audits, regulations |
| Team | Size, skills, production experience, how many teams will work on it |
| Constraints | Budget, deadline, company standards, mandated platforms or vendors (with the reason) |
| Change | Which parts will change often, which are stable, expected lifespan |

No technology is named in this step, except constraints the user already stated.

### Step 2 — Architecture shapes (technology-agnostic)

Suggest **two or three candidates** for the code and for the infrastructure, each with how it fits the drivers, what it costs, and what it makes hard later. Recommend one per area. Still no frameworks, languages, or vendors.

**Code architecture** — decide the deployable units, then the structure inside each:

| Decision | Candidates |
|---|---|
| Deployable units | Single application (modular monolith), a few services around clear boundaries, microservices, serverless functions, a mix |
| Internal structure | Layered, hexagonal (ports and adapters), clean architecture, vertical slices by feature |
| Interaction style | Request and response, events and messaging, event sourcing with CQRS, workflows and sagas |
| Client architecture | Server-rendered pages, single-page app, hybrid rendering, native mobile, no client (API only) |
| Edge | Clients call the services directly, one API gateway, a backend for each client (BFF), a gateway plus BFFs |

**Infrastructure architecture**:

| Decision | Candidates |
|---|---|
| Compute | Managed application platform, containers on an orchestrator, serverless, virtual machines, edge runtime |
| Data | Relational, document, key-value, search, graph, time series, object storage, a cache; one store or several by purpose |
| Messaging | None, a queue, a log or stream, publish and subscribe |
| Topology | One region, several regions, on-premises, hybrid; how many environments (local, preview, staging, production) |
| Delivery | Continuous deployment, scheduled releases; blue-green, canary, rolling |
| Observability | Logs, metrics, traces, error reporting, alerting, who is paged |

Default toward the simplest shape the drivers allow, and say what would justify moving up ("split into services when a second team owns billing"). Confirm each shape with the engineer, then record its ADR.

### Step 3 — Technologies (only now, after the plan is settled)

For each slot the chosen shapes open, recommend a technology with two or three alternatives. Weigh, in this order: the constraints, the team's skills and production experience, the fit to the drivers, the ecosystem and hiring, and the cost. Name the trade-off the team accepts with each.

| Slot | Typical options (not a limit) |
|---|---|
| Client framework | React (with Next.js, Remix, or Vite), Angular, Vue (with Nuxt), Svelte (with SvelteKit), Solid, server-rendered templates, none |
| Mobile | Native (Swift, Kotlin), React Native, Flutter, a progressive web app |
| Client language | TypeScript (strict or not), JavaScript, Dart, Kotlin, Swift |
| Server language and framework | Java or Kotlin with Spring Boot or Quarkus; C# with ASP.NET Core (.NET); Node.js with NestJS, Hono, Fastify, or Express; Go; Python with FastAPI or Django; Ruby on Rails; Elixir with Phoenix; Rust |
| Runtime | Node.js, Bun, Deno, the JVM, .NET, an edge runtime |
| Datastores | PostgreSQL, MySQL, SQL Server, Oracle, MongoDB, DynamoDB, Cosmos DB, Redis, Elasticsearch or OpenSearch, S3 or Blob storage |
| Data access | ORM (Prisma, Drizzle, TypeORM, Hibernate, Entity Framework), query builder, plain SQL |
| Messaging | RabbitMQ, Kafka, SQS and SNS, Azure Service Bus, NATS, Redis streams |
| Cloud and hosting | AWS, Azure, Google Cloud, a platform service (Vercel, Railway, Fly.io, Render), on-premises |
| Infrastructure as code | Terraform or OpenTofu, AWS CDK, CloudFormation, Bicep, Pulumi |
| CI/CD | GitHub Actions, GitLab CI, Azure DevOps, CodePipeline |
| Authentication | A managed identity provider, a self-hosted one, the framework's own |
| AI components | Model provider and model, retrieval, evaluation (see `LLM/README.md`) |

Confirm each slot with the engineer and record its ADR. Stacks are chosen per slot but checked as a whole: flag pairings that fight each other. Once the languages are chosen, list each one with the folders it covers under *Project Languages* in `AGENTS.md`, so every later example and test is written in them.

### Step 4 — The engineering conversation

Now ask the engineer how they want to build it. Walk through the topics that apply to the chosen shapes and stack, one at a time, recommending at each. Skip a topic that does not apply and say why (no component structure for an API-only product). The engineer may add any topic not listed.

| Topic | Questions to settle |
|---|---|
| Repository | One repository or several; a monorepo tool (workspaces, Nx, Turborepo); where shared code lives |
| Folder and module layout | By feature or by layer; module and package boundaries; naming conventions; which module may import which (and how that is enforced: lint rule, architecture test) |
| How modules talk | In-process calls through interfaces, domain events, an internal bus, HTTP or messages between services; sync or async; who owns which data |
| Edge and API | API gateway or not; BFF per client or not; REST, GraphQL, tRPC, gRPC, or WebSockets; contract-first (OpenAPI, schema, `.proto`) or code-first; versioning; pagination and error format |
| Shared types and contracts | Types shared between client and server, generated clients, schema registry |
| Client component structure | Recommend atomic design (atoms, molecules, organisms, templates, pages) with the project's own versioned design system package (`UIUX/AtomicDesign/atomicDesign.md`, when installed) by default, for every client. When the engineer does not want it, offer the alternatives that fit what the product decided (an existing component library, feature-sliced design, container and presentational, platform defaults), each with its trade-off. Also: the level names, the import rule between levels, where components, hooks, and styles live |
| Client state and data | Server-state cache (recommend one by default: the UI/UX standards assume data already seen comes back instantly), global store, URL as state, forms and validation; routing |
| Rendering and styling | Client, server, static, or hybrid rendering; styling approach and design tokens |
| Type safety | TypeScript strictness on client and server, runtime validation at the edges, nullability rules |
| Debug mode | Whether there is one; how it is turned on (environment variable, flag, header for allowed users); what it shows (verbose logs, request traces, a debug panel, source maps); and how it is kept out of production or restricted there |
| Local development | How to run everything locally (containers, compose file, emulators), seed data, hot reload, debugger attach configuration |
| Observability | Log format and levels, correlation IDs across services, metrics, tracing, error reporting, dashboards |
| Errors | Error types, what reaches the user, what is logged, retries, idempotence |
| Configuration and secrets | Where configuration lives per environment, how secrets are stored and rotated, feature flags |
| Security conventions | Where authentication and authorization are checked, input validation, tenancy isolation in code |
| Testing layout | Unit, integration, contract, end-to-end; where tests live; test data; which tools |
| Code quality | Linter, formatter, commit message format, pre-commit hooks, review rules |
| Environments and delivery | Branching, preview environments, the pipeline stages, database migrations in deployment |

Each confirmed answer that is architectural (`actions/adr.md`, *What counts as an architectural decision*) becomes its own ADR. Conventions too small for an ADR (a naming rule, say) go in the blueprint's Engineering Conventions only.

### Step 5 — Write the blueprint and hand off

Write `docs/architecture/Architecture.md`, then check that every decision in it has its ADR or is a convention listed only there, and that the ADR gate routes to each ADR. Run `node harness/gate.mjs validate architecture docs/architecture/Architecture.md` when the harness is installed.

Hand off: `ddd` gets the modules and layers, `uiux` the client technology, rendering, and component structure, `dev` the stack and conventions, and the DevOps knowledge base the platform. If a later stage finds a choice that does not hold, the stage goes back to `pending` and the engineer revisits it here.

## Blueprint format (`docs/architecture/Architecture.md`)

```markdown
# Architecture: [product name]

**Status:** Draft | Agreed   **Date:** YYYY-MM-DD   **Decided by:** [the engineer or team who confirmed it]
**Inputs:** plan, SpecifyRequirements.md, StrategyBrief.md (if any)

## Architecture Drivers
The confirmed drivers table from step 1, with the constraints the user stated and their reasons.

## Code Architecture
Deployable units, internal structure, interaction style, client architecture, edge; the reason each fits the drivers, and what would justify changing it. A diagram when it helps (Mermaid).

## Infrastructure Architecture
Compute, data, messaging, topology and environments, delivery, observability, and why.

## Technology Stack
| Slot | Choice | Why | ADR |
|---|---|---|---|

## Engineering Conventions
One subsection per topic from step 4: the decision, in the engineer's words where possible, the ADR when there is one, and any topic deferred with what holds meanwhile and what reopens it.

## Decisions
| ADR | Decision | Status |
|---|---|---|

Open Questions: None.
```

## Guardrails

- Never name a technology in steps 1 and 2, apart from constraints the user stated with a reason.
- Never decide for the engineer. Recommend, explain the trade-off for this product, and record their choice; mark anything unconfirmed as an open question.
- Never reopen a decision an accepted ADR or the existing code already made, unless the engineer asks; then supersede it through `adr`.
- Never recommend a shape larger than the drivers need without saying what it costs.
- Never record a product decision or a business rule as an architecture decision; send it back to the plan, the spec, or the knowledge base.
- Do not write production code, tests, or infrastructure code.
- Preserve unrelated user changes in the repository.

## Completion criteria

`architecture` is complete when the drivers are confirmed; a code and an infrastructure shape are chosen with their reasons; every technology slot the shapes open is chosen or deferred by the engineer; every applicable engineering topic is decided or explicitly deferred; each architectural decision has its own ADR routed by the gate; and `docs/architecture/Architecture.md` has every section filled and says **Open Questions: None.**
