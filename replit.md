# Das verschollene Manuskript

Ein offline nutzbarer Geschichts-Escape-Room für die 8. Klasse zur Wiederholung der Renaissance und zur gemeinsamen Beantwortung der Leitfrage, warum Menschen um 1500 eine neue Zeit wahrnahmen.

## Run & Operate

- `pnpm --filter @workspace/renaissance-escape-room run dev` — run the learning app
- `pnpm --filter @workspace/renaissance-escape-room run typecheck` — check the learning app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Learning app: no database, account, external API, or secret is required.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

The Renaissance escape-room artifact is in `artifacts/renaissance-escape-room`; its lesson content is kept separate from UI logic.

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

- For this Grade 8 history test-preparation app, students have already learned the material; reinforce connections instead of introducing new history content.
- The learning map may be used. Do not add scores, grades, timers, penalties, or game-over states.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
