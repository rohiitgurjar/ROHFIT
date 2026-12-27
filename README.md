# ROHFIT — Fitness & Health Tracking

ROHFIT is a full-stack web application for managing structured workouts, meals, hydration, body-weight records, and personal fitness goals in one place. Its dashboard summarizes activity and progress using data stored in a relational database.

**[Live application](https://rohfit.vercel.app)** · **[GitHub Actions](https://github.com/rohiitgurjar/ROHFIT/actions)** · **[API health](https://rohfit-api.onrender.com/api/health)**

## Features

- Account registration and login with JWT authentication and bcrypt password hashing.
- Workout builder with exercises, individual sets, weights, repetitions, duration, and notes.
- Workout history with server-side search, filters, sorting, and pagination.
- Meal and nutrition tracking with a reference food catalogue, private custom foods, and gram-based nutrient calculations.
- Water intake, body-weight records, and fitness goals with editable entries and progress charts.
- Dashboard analytics with date-scoped summaries and visualizations.
- Responsive interface, light/dark modes, lazy-loaded routes, and protected pages.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Recharts |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | PostgreSQL, node-postgres (`pg`) |
| Security | JWT, bcrypt, Helmet, CORS allowlist, rate limiting |
| CI | GitHub Actions, Node.js test runner, PostgreSQL service container |
| Hosting | Vercel (frontend), Render (API), Neon (database) |

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|HTTPS| F[React / Vercel]
    F -->|REST API + JWT| A[Express / Render]
    A --> M[Middleware]
    M --> C[Controllers]
    C --> R[Repositories]
    R -->|Parameterized SQL over TLS| D[(PostgreSQL / Neon)]
```

The backend separates HTTP routing, middleware, controllers, validation schemas, and database repositories. The PostgreSQL schema models users, workouts, exercises, sets, meals, foods, and health records using foreign keys, constraints, and indexes. Multi-record operations such as complete workout creation and meal editing use database transactions. Private records are scoped to the authenticated user.

## Repository structure

```text
ROHFIT/
├── client/
│   ├── src/             # React pages, components, layouts, auth, API services
│   ├── public/
│   └── vercel.json      # SPA rewrites and response security headers
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── repositories/
│   │   ├── middleware/
│   │   └── schemas/
│   ├── migrations/      # SQL schema initialization
│   ├── seeds/           # Reference catalogues and optional local demo data
│   ├── scripts/         # Database setup
│   └── test/            # Backend integration tests
└── .github/workflows/   # CI pipeline
```

## Run locally

### Prerequisites

- Node.js 24.x and npm
- PostgreSQL (the CI pipeline uses PostgreSQL 17)
- Git

Clone the repository and install dependencies:

```bash
git clone https://github.com/rohiitgurjar/ROHFIT.git
cd ROHFIT
npm --prefix server ci
npm --prefix client ci
```

For a **new clone**, create the local environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Start a local PostgreSQL instance and create a development database (using a PostgreSQL role with permission to create a database):

```bash
createdb rohfit_dev
```

Edit `server/.env` with the local PostgreSQL credentials, and generate a JWT secret with `openssl rand -hex 32`. Set `JWT_SECRET` to that generated value. The example files document the remaining settings. Keep real credentials out of Git.

Initialize the database schema and reference catalogues:

```bash
npm --prefix server run db:setup
```

Run the backend and frontend in separate terminals from the repository root:

```bash
npm --prefix server run dev
```

```bash
npm --prefix client run dev
```

Open <http://localhost:5173>. The local API uses <http://localhost:8000/api>.

## Selected API routes

All routes below use the `/api` prefix. Application data routes require a valid Bearer token; authentication and health routes are public.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health`, `/ready` | Process health and database readiness |
| POST | `/auth/register`, `/auth/login` | Create account and obtain token |
| GET, POST | `/workouts` | List and create workouts |
| POST | `/workouts/complete` | Create a workout with exercises and sets |
| GET | `/workouts/:id/details` | Retrieve structured workout details |
| GET | `/exercises` | Retrieve exercise catalogue |
| GET, POST | `/foods` | Search and create food records |
| GET, POST | `/meals` | List and create meals |
| GET, POST | `/water`, `/weight`, `/goals` | Track health records and goals |
| GET | `/dashboard`, `/analytics` | Retrieve user-specific summaries and trends |

The API also exposes update and delete operations for supported user-owned records. Input validation and authorization are enforced server-side.

## Tests and CI

With the local PostgreSQL configuration active (do not point tests at the production database):

```bash
npm --prefix server test
npm --prefix server run typecheck
npm --prefix client run lint
npm --prefix client run build
```

The integration suite uses a temporary database schema and covers authentication, cross-user isolation, transaction rollback, workout pagination, nutrition, health records, goal progress, and security configuration. GitHub Actions runs backend and frontend validation jobs on pushes and pull requests.

## Application Preview

### Login page

![ROHFIT Login](docs/screenshots/login1.png)

### Register Page

![ROHFIT register](docs/screenshots/register.png)

### Dashboard

![ROHFIT Dashboard](docs/screenshots/dashboard.png)

### Workout Management

![Workout Builder](docs/screenshots/workout1.png)
![Workout Builder](docs/screenshots/workout2.png)

### Nutrition Tracking

![Nutrition 1](docs/screenshots/nutrition1.png)
![Nutrition 2](docs/screenshots/nutrition2.png)

### Progress Tracking

![Progress 2](docs/screenshots/progress1.png)
![Progress 2](docs/screenshots/progress.png)


## Deployment

- Vercel serves the frontend from `client/` with `VITE_API_BASE_URL` pointing to the public API URL.
- Render builds and runs the Express service from `server/` using `npm ci --include=dev && npm run build` and `npm start`.
- Neon hosts the PostgreSQL database. Server-side environment variables include `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, and verified proxy settings.
- The database schema is initialized separately from the application deploy; production schema changes require controlled migrations.

The hosted application is a portfolio/demo deployment. The free hosting tiers may introduce cold starts and resource limits. Nutrition catalogue values are reference estimates; this application is intended for record keeping, not medical advice.

## Roadmap

- Dedicated migration version tracking and deployment-safe database changes.
- Refresh-token rotation and session revocation.
- Broader automated browser coverage, structured observability, and measured load testing.

## Author

**Rohit Raj** — B.Tech Computer Science and Engineering, NIT Agartala  
[GitHub](https://github.com/rohiitgurjar)
