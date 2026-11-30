# Judge Jev

Judge a **state** (text or JSON) against an **Eval** built from decision model primitives.

## Concepts

- **Category**: a named container for Evals, stored as a collection (`collectionId`). Evals without one show under Default.
- **Eval**: a name, a description (what MCP clients choose it by), the decision model that judges it, and its checks, keyed by check id in the decision model's schema format.
- **Check**: Yes / No (`noul`), Score or Choice. `instructions` is a string or an object with a `question`; `criteria` is optional for Yes / No; `pass` is optional.
- **State**: what you bring, as text or JSON, judged against one Eval. Results show on the page and are not saved.
- **Judgement**: the decision model's answer per check, turned into Pass or Fail when the check has a pass marker.

The decision model only receives `instructions` and `criteria`. The pass marker stays in the app.

## Run

Needs Docker and [Task](https://taskfile.dev) (`brew install go-task`). Run `task` to list everything.

```bash
task dev     # develop: Postgres in Docker (port 5433), migrations + seed, then Next.js locally with hot reload on :3000
task up      # the full app in Docker: production-style image + Postgres on :3000 (APP_PORT=3001 task up to change it)
task down    # stop the containers; data is kept
task test    # unit tests, then the store tests against the judgejev_test database (emptied on each run)
task check   # typecheck, all tests and a production build
task psql    # psql on the dev database
task reset   # delete the database volume and reseed (asks first)
```

`task dev` creates `.env.local` from `.env.example` the first time. The npm scripts behind these (`db:setup`, `test:db`, `dev`, …) still work on their own.

Local development runs Next.js on your machine rather than in a container: hot reload is faster than through a macOS bind mount, and there are no Linux `node_modules` to keep in sync. `task up` uses the `Dockerfile` (standalone `next build`, non-root user); a one-off `migrate` service applies migrations before the app starts.

## Where things are

- `src/lib/schema.ts`: the Zod model (types come from `z.infer`), plus JSON parsing that reports line and column.
- `src/lib/judge.ts`: asks the eval's decision model (TypeSafe, `@typesafe-ai/sdk`) every check in one `systemOne` call and turns answers into Pass/Fail. `src/lib/decision.ts` reads each TypeSafe answer back as the app's answer, confidence and percentages. Needs `TYPESAFE_API_KEY` in `.env.local` (and in your shell for `task up`, or judging reports the key as missing).
- `src/lib/store.ts`: the Postgres store (postgres.js, `DATABASE_URL`). Everything is validated with zod on the way in and out. Checks are a `json` column (not `jsonb`, which re-sorts keys and would scramble check and option order). Writes report outcomes (`"id-taken"`, `"collection-gone"`) rather than throwing; `searchEvals` does case-insensitive substring search on name and description.
- `db/migrations`: the schema, applied in name order by `db/setup.mjs`. A trigram index (`evals_search_trgm`) serves search across collections; deleting a collection moves its evals to Default through `on delete set null`.
- `data/db.json`: the old file store, kept only as the seed source for `db:setup`.
- `src/app/evals/[id]`: the Eval page and the server action that judges a state.
- `src/app/evals/new`: create an Eval in three tabs. **Details**: name, description, model (`MODELS` in `src/lib/schema.ts`) and category; `?collection=<id>` preselects one. **Checks**: built in place, laid out like the eval page (Builder), or written as Jev JSON (JSON). **Review**: the eval as it will look, anything still missing, then Create. In the builder people type names; `src/lib/checkDrafts.ts` makes the check ids and option keys from them and converts between the two modes. Categories are added from the New menu (`src/app/actions.ts`). Validation for both lives in `src/lib/newEval.ts`.
- `src/components/evaluation`: the evaluation view (sidebar, collapsible submission form, check panel) and `src/lib/analyse.ts`, which reads each answer distribution.
- `spec/`: the exported design canvas, kept as reference.
