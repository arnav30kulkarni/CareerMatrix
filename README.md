# Career Matrix

A career assessment platform for Class 10–12 students. Students answer ten short sections covering aptitude, personality, interests and skills. The platform scores them across ten dimensions, recommends a stream (Science, Commerce, Arts, Vocational) and ranks careers that fit their profile. Every result is saved to the student's account, can be explained in an AI-written report (Google Gemini), and can be downloaded as a PDF.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
  - [System overview](#system-overview)
  - [Assessment flow](#assessment-flow)
  - [Data model](#data-model)
  - [How scoring works](#how-scoring-works)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Run everything with Docker](#run-everything-with-docker)
  - [Run locally for development](#run-locally-for-development)
  - [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [API](#api)
- [Assessment rules](#assessment-rules)
- [Security](#security)
- [Contributing](#contributing)

## Features

**For students**
- Sign up and log in from a pop-up on any page. Progress and reports are tied to the account.
- A 10-section assessment: four aptitude sections with right answers, five agree/disagree (Likert) sections, and one multi-select interest section.
- Every question is mandatory. "Next" stays blocked until the section is complete, and unanswered questions are highlighted.
- Answers save after every section, so students can stop and resume later.
- A results dashboard with an animated overall score, personality type, recommended stream, ranked skill and stream meters, and the top 10 careers with courses, salary ranges and growth paths.
- An **AI career report** written by Google Gemini on request: a plain-language summary, strengths, growth areas with tips, advice for the top careers and a three-stage plan. It's saved with the result, so it's only generated once.
- A downloadable PDF report, including the AI report when one exists.
- A "My reports" page listing every past result and any unfinished assessment.
- A modern, animated interface (Motion) with a true-black dark mode and a light mode. The theme follows the system setting until the student picks one, and animations are reduced for students who turn on reduced motion.

**For admins**
- Add questions to the bank in batches ("question sets") through the API. Each set is validated before it's saved.
- Turn sets on or off to add their questions to the bank or take them out. At least one set always stays active.
- Search students and see each one's latest result.

**Integrity**
- **Random questions on every test.** Each test draws random questions for every section from a question bank (the questions of all active sets: 15 per section today, 18 for Personality). Questions the student hasn't seen come first, so retakes don't repeat questions until the bank runs out.
- Question and option order is shuffled too, so two students rarely see the same paper.
- Draws keep the bank's share of reverse-worded Personality statements (2 of 6), so a random draw can't tilt the score.
- Correct answers and scoring weights never reach the browser. Scoring runs on the server at submit time.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Motion (animations), jsPDF |
| AI | Google Gemini API via `@google/genai` (JSON-schema output, validated with zod); works on the free tier |
| Backend | Node.js 22, Express 5, TypeScript |
| Validation | zod |
| Database | PostgreSQL 17, Prisma ORM 7 (`@prisma/adapter-pg`) |
| Auth | JWT (HS256) in an httpOnly cookie, passwords hashed with bcrypt (`bcryptjs`) |
| Testing | Vitest |
| Deployment | Docker Compose: `db` (Postgres), `api` (Node), `web` (nginx serving the built client) |

## Architecture

### System overview

```mermaid
flowchart LR
  B["Browser<br/>React app"] -->|"HTTPS · same origin"| N["nginx (web)<br/>static files"]
  N -->|"/api/*"| A["Express API (api)<br/>auth · attempts · scoring"]
  A -->|"Prisma + pg"| D[("PostgreSQL (db)")]
```

- The browser only talks to one origin. nginx serves the React build and forwards `/api/*` to the API, so the auth cookie works without any CORS setup. In development, Vite's dev server does the same forwarding.
- The API holds all business logic: login, drawing questions from the bank, shuffling, checking answers, scoring and ranking careers.
- Results are saved as snapshots when an attempt is submitted. Past reports stay the same even if careers or weights change later.

Inside the API, code is split into layers:

```
routes/     HTTP: parse and validate input (zod), check auth, call a service
services/   database work in transactions (attempts, results, question sets)
domain/     pure logic with no I/O: categories, answer checks, scoring
lib/        shared pieces: env config, Prisma client, JWT/cookies, errors, shuffle
```

### Assessment flow

```mermaid
sequenceDiagram
  participant S as Student (React)
  participant API as API
  participant DB as Postgres

  S->>API: POST /auth/register or /auth/login
  API-->>S: Set-Cookie cm_token (httpOnly)
  S->>API: POST /attempts
  API->>DB: draw random questions per section from the bank (unseen first), shuffle options
  API-->>S: attempt (section 1 unlocked, later sections hidden)
  loop each of the 10 sections
    S->>API: PUT /attempts/:id/sections/:index (all answers)
    API->>API: reject if any question is missing or invalid
    API->>DB: save answers, unlock next section
  end
  S->>API: POST /attempts/:id/submit
  API->>DB: score, rank careers, save Result snapshot
  API-->>S: result (dashboard and PDF data)
```

### Data model

```mermaid
erDiagram
  User ||--o| StudentProfile : has
  User ||--o{ Attempt : takes
  QuestionSet ||--o{ Question : contains
  Question ||--o{ Option : has
  QuestionSet ||--o{ Attempt : "assigned to"
  Attempt ||--o{ AttemptItem : "shuffled questions + answers"
  Question ||--o{ AttemptItem : "appears in"
  Attempt ||--o| Result : produces
  Career
```

| Model | Purpose |
|---|---|
| `User`, `StudentProfile` | Account (email, bcrypt hash, role `STUDENT`/`ADMIN`) and class, age, gender, school |
| `QuestionSet`, `Question`, `Option` | A batch of questions covering all ten sections. The questions of all active sets make up the question bank. Options hold `isCorrect` (aptitude) or `tags` (interest) |
| `Attempt` | One test: status and how many sections are complete |
| `AttemptItem` | One question drawn for one attempt: its position, shuffled option order and the student's answer |
| `Result` | Saved scores, stream, stream affinity and top careers for a submitted attempt |
| `Career` | Career definitions and their weights across the ten dimensions |

The full schema is in [server/prisma/schema.prisma](server/prisma/schema.prisma).

### How scoring works

The logic is in [server/src/domain/scoring.ts](server/src/domain/scoring.ts) and covered by unit tests.

1. **Aptitude sections** (Maths, Science, Language, Commerce): percentage of correct answers.
2. **Likert sections** (Creativity, Personality, Leadership, EQ, Technical): the 1–5 average mapped onto 0–100. Reverse-worded statements are flipped first.
3. **Derived dimensions:** `social` is the average of extroversion, communication and leadership. `logical` is 70% maths plus 30% science.
4. **Interest boosts:** each selected interest adds 6 points to every dimension it's tagged with, capped at 100.
5. **Personality type:** extroversion below 40 is Introvert, above 60 is Extrovert, anything else is Ambivert.
6. **Stream:** the highest of Science (maths and science), Commerce (business and maths), Arts (communication, creativity, social) and Vocational (technical).
7. **Careers:** a weighted average of the ten dimensions using each career's weights. The top 10 are saved with the result.

## Project structure

```
career_matrix/
├── client/                     React frontend
│   ├── src/
│   │   ├── api/                typed API client and response types
│   │   ├── components/         Landing, AuthModal, Assessment, Dashboard, AiReportPanel, Reports, Topbar, ui (shared animated pieces)
│   │   ├── lib/                auth context, theme hook, PDF generator, section helpers
│   │   ├── App.tsx             view state and login pop-up state
│   │   └── styles.css          design tokens (light/dark) and styles
│   ├── nginx.conf.template     production static server + /api proxy (API_UPSTREAM, PORT)
│   └── Dockerfile
├── server/                     Express API
│   ├── prisma/
│   │   ├── schema.prisma       database schema
│   │   ├── migrations/         SQL migrations
│   │   ├── data/               seed data: question sets A, B and C, careers
│   │   └── seed.ts             seed script, safe to run more than once
│   ├── src/
│   │   ├── config/env.ts       environment validation
│   │   ├── domain/             categories, answer checks, scoring
│   │   ├── services/           attempts, results, question sets
│   │   ├── routes/             auth, attempts, results, admin
│   │   ├── middleware/         error handler
│   │   ├── lib/                Prisma client, JWT/cookies, errors, shuffle, validation
│   │   ├── app.ts              Express app
│   │   └── index.ts            entry point
│   ├── test/                   Vitest unit tests
│   └── Dockerfile
├── docs/
│   └── openapi.yaml            OpenAPI 3.1 spec of the API
├── docker-compose.yml
├── .env.example
├── CONTRIBUTING.md
└── README.md
```

## Getting started

### Prerequisites

- Node.js 22 or newer and npm
- Docker with Docker Compose, either for the full stack or just for Postgres
- Or any PostgreSQL 15+ database

### Run everything with Docker

```bash
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD and JWT_SECRET (e.g. openssl rand -base64 48)

docker compose up -d --build                  # db, api (runs migrations on start), web
docker compose exec api npx prisma db seed    # careers, question sets A, B and C, optional admin
```

Open http://localhost:8080.

To create an admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) in `.env` before seeding.

### Run locally for development

**1. Database**

```bash
docker compose up -d db
```

**2. API** (http://localhost:4000)

```bash
cd server
cp .env.example .env          # DATABASE_URL must match your database
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

**3. Frontend** (http://localhost:5173)

```bash
cd client
npm install
npm run dev
```

Vite forwards `/api` to `http://localhost:4000`. Set `API_URL` to point it somewhere else.

### Environment variables

Root `.env` (used by Docker Compose):

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_USER` | `career` | Database user |
| `POSTGRES_PASSWORD` | required | Database password |
| `POSTGRES_DB` | `career_matrix` | Database name |
| `POSTGRES_PORT` | `5432` | Host port for Postgres (bound to 127.0.0.1) |
| `API_PORT` | `4000` | Host port for the API (bound to 127.0.0.1) |
| `WEB_PORT` | `8080` | Host port for the web app |
| `JWT_SECRET` | required | At least 32 characters |
| `CLIENT_ORIGIN` | `http://localhost:8080` | Origins allowed by CORS, comma-separated |
| `COOKIE_SECURE` | `false` | Set `true` once the app is served over HTTPS |
| `GEMINI_API_KEY` | empty | Gemini API key for AI reports ([get one free](https://aistudio.google.com/apikey)). Leave empty to turn AI reports off |
| `AI_MODEL` | `gemini-3.8-flash` | Gemini model used for AI reports |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | empty | Optional admin created by the seed |

`server/.env` (used when running the API outside Docker):

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `4000` | API port |
| `DATABASE_URL` | required | Postgres connection string |
| `JWT_SECRET` | required | At least 32 characters |
| `JWT_TTL_HOURS` | `168` | Login lifetime (7 days) |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Origins allowed by CORS |
| `TRUST_PROXY` | `false` | Set `true` behind a reverse proxy so rate limits see real IPs |
| `COOKIE_SECURE` | `true` in production | Send the auth cookie over HTTPS only |
| `GEMINI_API_KEY` | empty | Gemini API key for AI reports. Leave empty to turn them off |
| `AI_MODEL` | `gemini-3.8-flash` | Gemini model used for AI reports |

The API checks its environment on startup and exits with a clear message if anything is missing or invalid.

## Scripts

**server/**

| Command | What it does |
|---|---|
| `npm run dev` | Start the API with auto-reload (tsx) |
| `npm run build` | Generate the Prisma client and compile to `dist/` |
| `npm start` | Run the compiled API |
| `npm run typecheck` | Type-check without emitting |
| `npm test` | Run the unit tests |
| `npm run db:migrate` | Create and apply a new migration (development) |
| `npm run db:deploy` | Apply pending migrations |
| `npm run db:seed` | Seed careers, question sets and the optional admin |
| `npm run db:studio` | Open Prisma Studio |

**client/**

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check without emitting |

## API

The full reference is [docs/openapi.yaml](docs/openapi.yaml) (OpenAPI 3.1). You can open it in Swagger Editor, Redocly or Postman.

- Base path: `/api`. Request and response bodies are JSON.
- Auth: the `cm_token` httpOnly cookie, set by register and login. An `Authorization: Bearer <token>` header also works.
- Errors always look like `{ "error": { "code": "...", "message": "...", "details": ... } }`.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check, including the database |
| POST | `/api/auth/register` | Create a student account and log in |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Clear the auth cookie |
| GET | `/api/auth/me` | Current user |
| POST | `/api/attempts` | Start an assessment, or resume the one in progress |
| GET | `/api/attempts/current` | The in-progress assessment, or `null` |
| GET | `/api/attempts/{id}` | One assessment with its sections and saved answers |
| PUT | `/api/attempts/{id}/sections/{index}` | Save every answer in one section |
| POST | `/api/attempts/{id}/submit` | Score and finish the assessment |
| DELETE | `/api/attempts/{id}` | Discard an unfinished assessment |
| GET | `/api/results` | The student's past results |
| GET | `/api/results/{attemptId}` | One full result |
| GET | `/api/results/{attemptId}/ai-report` | The saved AI report, or whether one can be generated |
| POST | `/api/results/{attemptId}/ai-report` | Generate the AI report (10 per hour per student) |
| GET | `/api/admin/question-sets` | List question sets (admin) |
| POST | `/api/admin/question-sets` | Create a question set (admin) |
| PATCH | `/api/admin/question-sets/{id}` | Turn a set on or off (admin) |
| GET | `/api/admin/students` | Search students (admin) |

## Assessment rules

The server enforces these rules. The frontend mirrors them for a better experience, but doesn't rely on them.

- **Every question is mandatory.** A section save is rejected with `422 INCOMPLETE_SECTION` unless every question is answered, and `details.problems` lists each issue.
- **No skipping ahead.** Sections unlock in order. Saving a later section returns `409 SECTION_LOCKED`, and locked sections' questions aren't sent to the browser.
- **Going back is allowed.** Completed sections can be changed until the assessment is submitted.
- **Submit needs everything.** Submitting early returns `409 INCOMPLETE_ATTEMPT`. Submitting twice returns the same result.
- **One assessment in progress at a time.** Starting again resumes the existing one.
- **Random questions per test.** Each new test draws 5 questions per section (6 for Personality, 1 for Career interest) from the bank, preferring questions that student hasn't seen. The draw sizes are `drawCount` in [server/src/domain/categories.ts](server/src/domain/categories.ts), and the draw logic is in [server/src/domain/draw.ts](server/src/domain/draw.ts).

## Security

- Passwords are hashed with bcrypt (cost 12). Login takes the same time whether or not the email exists.
- JWTs are signed with HS256 and stored in an httpOnly, SameSite=Lax cookie, marked `Secure` in production.
- Register and login are limited to 20 requests per 15 minutes per IP.
- All input is validated with zod. Request bodies are capped at 200 KB.
- `helmet` sets security headers. CORS only allows `CLIENT_ORIGIN`.
- Students can only see their own assessments and results. Other students' IDs return 404, not 403.
- Correct answers, interest tags and career weights never leave the server.
- The AI report sends Gemini only the student's class and scores: no name, email or school. This matters on the free tier, where Google may use prompts to improve its products. The API key stays on the server, and generation is rate limited.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow, coding conventions, and how to add question sets, careers and database migrations.
