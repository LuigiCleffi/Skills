# When the Person Is Not Technical

Part of `actions/architecture.md`. Read it when the person designing the product is not an engineer.

Sometimes the person designing the product is not an engineer: they say so, they ask what a database or a framework is, or they describe only what the product should do. Ask them about outcomes in plain words ("will many people use it at once?", "is any of the data private?"), never about technologies they cannot weigh, and record the technical choices as your recommendation, marked as decided with a non-technical owner.

For the data, always use a local test database that lives in the project folder, so they never install a database server, run Docker, create a cloud account, or handle a password:

| The product | Test database | Why |
|---|---|---|
| A JavaScript or TypeScript app that will likely run on PostgreSQL later (most web apps) | PGlite (`@electric-sql/pglite`), stored in a project folder such as `.data/` | It is PostgreSQL compiled to WebAssembly: the same SQL, types, and migrations carry over to a real PostgreSQL server unchanged. |
| Any other language, or a product that stays small and single-user (a desktop tool, a mobile app, an internal helper) | SQLite, in one file such as `.data/app.db` | Built into most languages (Python's `sqlite3`, Node's `node:sqlite`), one file, nothing to run. |

- Keep the data file out of git (add the folder to `.gitignore`) and fill it with made-up seed data from a script, so anyone can rebuild it with one command. Never put real people's data in it.
- Write the schema as migrations in the project's tool, as for any database, so moving to a server later is a configuration change, not a rewrite.
- Record it as an ADR: the test database chosen and why, and the production database **deferred**, reopened by an event the person understands: "before real users or real data, an engineer picks the production database and moves the migrations to it." Say this in plain words in the blueprint, so they know it is a step still ahead.
- When an engineer joins, they decide the rest the usual way; the test database stays for tests and local work unless they change it through `adr`.
