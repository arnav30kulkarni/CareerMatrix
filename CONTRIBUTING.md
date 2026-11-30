# Contributing to Career Matrix

Thanks for helping. This guide covers how to set up, the conventions the codebase follows, and the steps for the most common changes.

## Contents

- [Getting set up](#getting-set-up)
- [Workflow](#workflow)
- [Before you open a pull request](#before-you-open-a-pull-request)
- [Coding conventions](#coding-conventions)
- [Common changes](#common-changes)
  - [Add or change an API endpoint](#add-or-change-an-api-endpoint)
  - [Change the database schema](#change-the-database-schema)
  - [Add a question set](#add-a-question-set)
  - [Add or edit a career](#add-or-edit-a-career)
  - [Change the scoring](#change-the-scoring)
  - [Change the UI](#change-the-ui)
- [Reporting bugs and security issues](#reporting-bugs-and-security-issues)

## Getting set up

Follow [Run locally for development](README.md#run-locally-for-development) in the README. You should end up with:

- Postgres running (`docker compose up -d db`)
- The API on http://localhost:4000 (`cd server && npm run dev`)
- The frontend on http://localhost:5173 (`cd client && npm run dev`)

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` and re-run `npm run db:seed` if you need an admin account.

## Workflow

1. Branch from `main` with a short, descriptive name:
   - `feat/<what>` for new features, e.g. `feat/counsellor-dashboard`
   - `fix/<what>` for bug fixes, e.g. `fix/likert-reverse-scoring`
   - `docs/<what>`, `chore/<what>`, `refactor/<what>` for everything else
2. Keep each pull request to one change. Split unrelated work into separate PRs.
3. Write commit messages in the imperative, with a short summary line:
   ```
   Add a retake limit per student

   Students could retake the assessment as often as they liked.
   Allow three retakes per 30 days and show when the next one opens.
   ```
4. Open a pull request saying what changed, why, and how you tested it. Add screenshots for UI changes, in both light and dark mode.

## Before you open a pull request

Run these and make sure they pass:

```bash
# API
cd server
npm run typecheck
npm test

# Frontend
cd client
npm run build        # type-checks, then builds
```

Also check:

- [ ] New logic in `server/src/domain/` has unit tests in `server/test/`.
- [ ] API changes are reflected in [docs/openapi.yaml](docs/openapi.yaml).
- [ ] Schema changes come with a migration (see [below](#change-the-database-schema)).
- [ ] New environment variables are added to `server/src/config/env.ts`, both `.env.example` files and the README.
- [ ] UI changes work in light mode, dark mode and on a narrow (mobile) screen.
- [ ] No secrets, `.env` files or generated code (`server/src/generated/`, `dist/`) are committed.

## Coding conventions

**General**
- TypeScript in strict mode everywhere. Avoid `any`. Narrow `unknown` instead.
- Match the existing formatting: 2-space indent, single quotes, semicolons, trailing commas.
- Name things for what they are. Comments explain *why*, not *what*.

**Server**
- **Respect the layers.** `routes/` only parse input, check auth and call a service. `services/` do database work. `domain/` stays pure: no Prisma, no Express, no `process.env`.
- **Validate every input with zod** using `parse(schema, data)` from `lib/validate.ts`. It throws a `400 VALIDATION_ERROR` listing each problem.
- **Throw `AppError`** (or helpers like `notFound`, `conflict`) for expected failures. The error handler turns them into `{ error: { code, message, details } }`. Use stable `SCREAMING_SNAKE_CASE` codes, because the frontend relies on them.
- **Use a transaction** whenever a request reads and then writes. The attempt services use `pg_advisory_xact_lock` to process concurrent requests for the same attempt one at a time; follow that pattern for similar cases.
- **Never send scoring internals to the client.** `isCorrect`, interest `tags` and career `weights` stay on the server.
- **Ownership checks return 404**, not 403, so other students' IDs aren't confirmed.
- Imports use the `.js` extension (`NodeNext` module resolution), even for `.ts` files.

**Client**
- Functional components and hooks. Shared state lives in context (`lib/auth.tsx`) or in `App.tsx`. There's no global store.
- Call the API only through `src/api/client.ts`, and keep `src/api/types.ts` in sync with the server.
- Style with the CSS variables in `styles.css`, never hard-coded colours, so dark mode keeps working. Each section's colours come from `--subj-<slug>`, `--subj-<slug>-soft` and `--subj-<slug>-ink`.
- Keep controls accessible: real `<button>` elements, `role="radio"`/`"checkbox"` with `aria-checked` for answer options, labels on every input, and visible focus.

## Common changes

### Add or change an API endpoint

1. Add the zod schema and handler in `server/src/routes/<area>.ts`. Put database logic in `server/src/services/`.
2. Add unit tests for any new logic in `domain/`.
3. Document the endpoint, request body, responses and error codes in [docs/openapi.yaml](docs/openapi.yaml).
4. Add a typed method to `client/src/api/client.ts` and the response types to `client/src/api/types.ts`.

### Change the database schema

1. Edit `server/prisma/schema.prisma`.
2. Create a migration against your local database:
   ```bash
   cd server
   npm run db:migrate -- --name short_description
   ```
3. Commit the new folder under `server/prisma/migrations/` together with the schema change.
4. Never edit a migration that has already been merged. Add a new one instead.

Migrations run automatically when the API container starts (`prisma migrate deploy`).

### Add a question set

Tests don't use one set at a time. Each test draws random questions per section from the **question bank**, which is every question in every active set. Adding a set grows the bank, so retakes get more variety. A set must still cover all ten sections. The rules are enforced by `questionSetSchema` in `server/src/domain/questionSetSchema.ts`:

| Section | Type | Rules |
|---|---|---|
| `MATH`, `SCIENCE`, `LANGUAGE`, `COMMERCE` | Aptitude | 3–15 questions, 2–6 distinct options each, one `correct` index |
| `CREATIVITY`, `PERSONALITY`, `LEADERSHIP`, `EQ`, `TECHNICAL` | Likert (1–5) | 3–15 statements. Mark reverse-worded statements `reverse: true` |
| `INTEREST` | Multi-select | Exactly one question with 2–12 options, each tagged with 1–4 score dimensions |

There are two ways to add one:

- **Seed file** (for sets that ship with the app): copy `server/prisma/data/setC.ts` to `setD.ts`, give it a new `code` (e.g. `SET_D`), add it to the list in `server/prisma/seed.ts`, and add it to `SETS` in `server/test/questionSets.test.ts`. The tests check that no question repeats an existing one.
- **Admin API** (for sets added at runtime): `POST /api/admin/question-sets` with the same JSON shape.

Guidelines for question content:
- Aim for Class 10 difficulty, matching the existing sets so scores stay comparable across sets.
- Double-check every `correct` index. A wrong answer key gives students wrong scores without anyone noticing.
- Write at least as many questions per section as a test draws (5, 6 for Personality). More is fine.
- For Personality, keep about a third of the statements reverse-worded (`reverse: true`). Draws keep the bank's share of reverse statements.
- **Don't edit a set that students have already taken.** Past attempts point at its questions. Create a new set and turn off the old one instead.
- To change how many questions a test draws per section, edit `drawCount` in `server/src/domain/categories.ts`.

### Add or edit a career

Careers are in `server/prisma/data/careers.ts`. Each career needs a unique `slug` and weights from 0 to 1 across the ten dimensions (`math`, `science`, `communication`, `business`, `creativity`, `leadership`, `emotionalIntelligence`, `technical`, `social`, `logical`). Run `npm run db:seed` to apply changes. Careers are updated by `slug`.

Existing results don't change, because their top careers were saved when they were submitted.

### Change the scoring

The scoring functions in `server/src/domain/scoring.ts` are pure and tested in `server/test/scoring.test.ts`. When you change a formula:

1. Update or add tests that show the new behaviour.
2. Update [How scoring works](README.md#how-scoring-works) in the README.
3. Remember that past results won't change. Mention in the PR that old and new results aren't directly comparable.

### Change the UI

- Screens are in `client/src/components/`. Which screen shows is decided by the view state in `App.tsx`.
- Scores are shown as meter lists (`Meter` in `components/ui.tsx`): one hue, ranked, with the value next to each bar. Prefer them over pie or radar charts.
- Colours: violet accent plus three section-group hues (`--g-analytical`, `--g-people`, `--g-self`), checked for colour-blind separation and contrast in both themes. Don't add new hues for data; text always uses the `--text*` tokens.
- Animations use Motion (`motion/react`). Reuse `Reveal`, `staggerParent`/`staggerChild` and `ease` from `components/ui.tsx`, and keep them short. `MotionConfig reducedMotion="user"` in `App.tsx` respects the student's reduced-motion setting.
- The PDF layout is in `client/src/lib/pdf.ts`. The standard PDF fonts can't draw symbols such as `₹` or `→`, so add new symbols to the `clean()` replacements there.

## Reporting bugs and security issues

- **Bugs:** open an issue with steps to reproduce, what you expected, what happened, and your browser and OS. Include the API error `code` if there is one.
- **Security issues:** don't open a public issue. Contact the maintainers privately with details and a way to reproduce it.
