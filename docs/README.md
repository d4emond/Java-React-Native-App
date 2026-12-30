# PharmaCare — Design Documentation

Planning and design documents for **PharmaCare**, a pharmacy management app for Android, iOS and web.
The app uses Expo and one shared SQLite-compatible (Turso) database. Mermaid diagrams render directly on GitHub.

| # | Document | What's inside |
| --- | --- | --- |
| 1 | [Requirements](01-requirements.md) | Problem, objectives, scope, actors, 20 functional + 12 non-functional requirements, assumptions |
| 2 | [ERD & database design](02-erd-and-database.md) | Conceptual + logical ERD, relationships and cardinality, design decisions, normalisation (3NF), constraints, indexes, worked examples, how to draw the ERD |
| 3 | [Data dictionary](03-data-dictionary.md) | Every table and column: type, null, default, constraint, meaning |
| — | [`erd/pharmacare-erd.png`](erd/pharmacare-erd.png) · [`.svg`](erd/pharmacare-erd.svg) · [`.dbml`](erd/pharmacare.dbml) | The ERD as an image, and as DBML for **dbdiagram.io** |
| 4 | [System diagrams](04-system-diagrams.md) | Use case, [context diagram](diagrams/context-diagram.svg), [processing diagram](diagrams/processing-diagram.svg) (DFD level 1), activity diagrams, checkout sequence diagram, order & batch state diagrams, architecture |
| 5 | [UI / UX](05-ui-ux.md) | Navigation map, screen specs with wireframes, design system |
| 6 | [Business rules](06-business-rules.md) | 22 rules (and where each is enforced), field validation, permission matrix, security |
| 7 | [Reports](07-reports.md) | Exact definitions for dashboard figures and reports, integrity checks |
| 8 | [Testing & plan](08-testing-and-plan.md) | Acceptance tests, manual test script, implementation status, roadmap, checklist |
| 9 | [Screen design: input and output](09-screen-io-design.md) | Each screen with its input fields, validation rules and output |

## Main design decisions

| Decision | Why |
| --- | --- |
| **11 tables**, including `prescriptions` and `app_settings` | Rx-only medicines need a verified prescription record; thresholds should be settings, not code |
| Sale ↔ batch link is **`stock_movements.order_item_id`**, not a batch on the order line | FEFO can split one order line over several batches; one `batch_id` column can't hold that |
| **Three roles**: Admin, Pharmacist, Cashier | Makes every permission testable |
| `generic_name`, `order_number`, `subtotal`/`discount_amount`/`refunded_amount`, `quantity_returned`, `WRITE_OFF` and `REFUNDED` | Search by ingredient, readable receipts, discounts, partial refunds, expiry disposal |
| `quantity_remaining` is maintained by a **trigger** from the movement ledger | The cached stock can't drift from the history |
| Most business rules enforced **in the database** (CHECKs + triggers), not only in the app | They hold even for SQL typed into the console |
| Expiry warning after 90 days by default | Can be changed in Settings |
| Precise definitions for "sellable", "low stock", "net sales", "gross profit" | So the dashboard and reports agree |

## Where the design lives in the code

| Design | Code |
| --- | --- |
| Tables, constraints, triggers, views | `src/db/schema.ts` |
| Business logic + permissions | `src/services/*.impl.ts`, `server/rpc.ts` |
| Read queries and reports | `src/db/repository.impl.ts`, `src/db/reports.impl.ts` |
| Sample data | `src/db/seed.ts` |
| Tests | `tests/` |
