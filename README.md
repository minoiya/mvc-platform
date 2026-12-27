<div align="center">
  <h1>Minoiya</h1>
  <p><strong>Modular TypeScript ESM HTTP/HTTPS Starter for Node.js</strong></p>
  <p>A lightweight, production-ready Express 5 backend starter built with TypeScript ESM, Drizzle ORM (PostgreSQL), JWT access/refresh authentication, role-based access guards, Pino logging with daily rotation, and automated formatting/linting hooks.</p>
</div>

---

## Overview

**Minoiya** provides a clean, modular foundation for building scalable TypeScript backend services without unnecessary boilerplate. The application runs on Node.js with Express 5, PostgreSQL + Drizzle ORM, structured logging via Pino, optional HTTPS certificate loading, graceful shutdown on `SIGTERM`/`SIGINT` (including database pool cleanup), and automatic port fallback when a port is occupied.

- **Express 5 + Native HTTP/HTTPS Entrypoint:** Serves standardized JSON responses (`success`, `data`/`error`, `meta.requestId`) with `helmet`, `cors`, and `x-request-id` tracing. Supports `ENABLE_HTTPS=true` with `SSL_KEY_FILE` and `SSL_CERT_FILE`.
- **PostgreSQL & Drizzle ORM:** Schema-first database setup with `drizzle-kit` migrations, admin seeder (`db:seed`), and `users` table modeling.
- **JWT Authentication & Token Rotation:** Short-lived access tokens and long-lived refresh tokens signed with separate secrets (`jose`), `scrypt` password hashing (`node:crypto`), and `POST /v1/auth/refresh` rotation.
- **Role-Based Access Control (Admin Guard):** `requireAuth` and `requireAdmin` middlewares, self-or-admin profile access checks, role management endpoint (`PATCH /v1/users/:userId/role`), and `LAST_ADMIN` protection.
- **Request Validation:** Constant `ValidationChain[]` rules using `express-validator` paired with a centralized `validateRequest` middleware.
- **Structured Logging with Daily Rotation:** `pino` + `pino-http` with `pino-roll` daily log rotation (`logs/app-YYYY-MM-DD.log`), sensitive field redaction (`authorization`, `cookie`, passwords, `refreshToken`), `pino-pretty` in development, and automatic silencing during tests.
- **TypeScript ESM & Subpath Aliases:** Configured with `"type": "module"`, `module: "nodenext"`, `strict: true`, `#*` subpath imports, and `tsx` for watch-mode development.
- **Pre-Commit Quality Gates:** Uses Husky (`pre-commit`) + `lint-staged` with `oxlint` and `prettier`.

---

## Project Structure

```text
typescript-blank/
├── .husky/
│   ├── _/
│   └── pre-commit
├── drizzle/
│   ├── meta/
│   │   ├── 0000_snapshot.json
│   │   └── _journal.json
│   └── 0000_salty_young_avengers.sql
├── scripts/
│   └── init-env.ts
├── src/
│   ├── config/
│   │   ├── env.ts
│   │   ├── logger.ts
│   │   └── security.ts
│   ├── contracts/
│   │   ├── auth.ts
│   │   ├── common.ts
│   │   └── user.ts
│   ├── controllers/
│   │   ├── auth.ts
│   │   ├── index.ts
│   │   └── user.ts
│   ├── database/
│   │   ├── models/
│   │   │   └── user.ts
│   │   ├── seeders/
│   │   │   └── user.ts
│   │   ├── index.ts
│   │   └── schema.ts
│   ├── middlewares/
│   │   ├── auth.ts
│   │   ├── common.ts
│   │   ├── error.ts
│   │   └── validate.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   └── users.ts
│   ├── services/
│   │   ├── auth.ts
│   │   └── user.ts
│   ├── types/
│   │   └── express.d.ts
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── network.ts
│   │   └── password.ts
│   ├── validators/
│   │   ├── auth.ts
│   │   └── user.ts
│   └── app.ts
├── tests/
│   └── api.test.ts
├── .dockerignore
├── .editorconfig
├── .env.example
├── .gitattributes
├── .gitignore
├── .oxlintrc.json
├── .prettierignore
├── .prettierrc
├── docker-compose.yml
├── Dockerfile
├── drizzle.config.ts
├── LICENSE
├── main.ts
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── README.md
└── tsconfig.json
```

---

## API Endpoints

### System

| Method | Path      | Auth | Description                           |
| :----- | :-------- | :--- | :------------------------------------ |
| `GET`  | `/health` | No   | Health check (excluded from auto-log) |

### Auth (`/v1/auth`)

| Method | Path                        | Auth | Description                                      |
| :----- | :-------------------------- | :--- | :----------------------------------------------- |
| `POST` | `/v1/auth/sign-up`          | No   | Register a new user account                      |
| `POST` | `/v1/auth/sign-in`          | No   | Authenticate and receive access + refresh tokens |
| `POST` | `/v1/auth/refresh`          | No   | Rotate refresh token and issue a new token pair  |
| `POST` | `/v1/auth/sign-out`         | No   | Revoke refresh token                             |
| `POST` | `/v1/auth/forgot-password`  | No   | Request password reset / OTP                     |
| `POST` | `/v1/auth/reset-password`   | No   | Reset password with reset token                  |
| `POST` | `/v1/auth/otp-verification` | No   | Verify OTP code                                  |

### Users (`/v1/users`)

| Method   | Path                        | Auth          | Description                                         |
| :------- | :-------------------------- | :------------ | :-------------------------------------------------- |
| `GET`    | `/v1/users`                 | Admin         | List all users                                      |
| `POST`   | `/v1/users`                 | Admin         | Create a new user                                   |
| `GET`    | `/v1/users/profile/:userId` | Owner / Admin | View user profile                                   |
| `PATCH`  | `/v1/users/profile/:userId` | Owner / Admin | Update user profile                                 |
| `PATCH`  | `/v1/users/:userId/role`    | Admin         | Promote/demote user admin role (`LAST_ADMIN` guard) |
| `DELETE` | `/v1/users/profile/:userId` | Admin         | Delete user (`LAST_ADMIN` guard)                    |

---

## Quick Start

### Prerequisites

- Node.js with `pnpm` (`packageManager`: `pnpm@12.30.1`)
- PostgreSQL database
- Docker & Docker Compose (optional, for containerized runs)

### Installation & Environment Setup

```bash
pnpm install
pnpm env:init
```

`pnpm env:init` copies `.env.example` to `.env` (if missing) and automatically fills empty `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values with cryptographically random 48-byte `base64url` strings. Update `DATABASE_URL` and `SEED_ADMIN_PASSWORD` in `.env` before running migrations.

### Database Migrations & Seeding

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

To push schema changes directly without generating migration files during rapid local prototyping:

```bash
pnpm db:push
```

### Local Development

```bash
pnpm start:dev
```

### Build & Run Production Output

```bash
pnpm build
pnpm start
```

### Testing

Uses Node.js built-in test runner (`node:test`) with `tsx` and dependency-injected fakes (no live database required):

```bash
pnpm test
```

### Checks, Linting & Formatting

```bash
pnpm check
pnpm typecheck
pnpm lint
pnpm lint:fix
pnpm format:check
pnpm format:fix
```

### Docker (Multi-Stage Alpine)

Build and run directly with Docker:

```bash
docker build -t minoiya:0.0.1 .
docker run --rm -p 3000:3000 --env-file .env --name minoiya-app minoiya:0.0.1
```

Or run with Docker Compose:

```bash
docker compose up --build -d
docker compose logs -f app
docker compose down
```

For HTTPS inside the container, mount your certificate directory and set `ENABLE_HTTPS=true` along with `SSL_KEY_FILE` and `SSL_CERT_FILE` pointing to the mounted paths (for example, `-v ./certs:/run/secrets:ro`).

---

## Environment Variables

Copy `.env.example` to `.env` (or run `pnpm env:init`) and adjust as needed:

| Variable                         | Default                                                 | Description                                                  |
| :------------------------------- | :------------------------------------------------------ | :----------------------------------------------------------- |
| `TZ`                             | `UTC`                                                   | Process/container timezone                                   |
| `PORT`                           | `3000`                                                  | Starting port; scans upward until `65535` if busy            |
| `DEBUG`                          | -                                                       | Optional debug namespace flags                               |
| `NODE_ENV`                       | `production`                                            | Runtime environment (`development`, `test`, or `production`) |
| `CORS_ORIGIN`                    | `*`                                                     | Allowed CORS origin (`*` enables reflective origin)          |
| `ENABLE_HTTPS`                   | `false`                                                 | Set to `true` to start an HTTPS server                       |
| `SSL_KEY_FILE`                   | -                                                       | Required when `ENABLE_HTTPS=true`                            |
| `SSL_CERT_FILE`                  | -                                                       | Required when `ENABLE_HTTPS=true`                            |
| `JWT_ACCESS_SECRET`              | dev fallback (required & min 32 chars in prod)          | Secret used to sign and verify JWT access tokens             |
| `JWT_REFRESH_SECRET`             | dev fallback (required & min 32 chars in prod)          | Secret used to sign and verify JWT refresh tokens            |
| `JWT_EXPIRES_IN_SECONDS`         | `3600`                                                  | Access token lifetime in seconds                             |
| `JWT_REFRESH_EXPIRES_IN_SECONDS` | `604800`                                                | Refresh token lifetime in seconds (default 7 days)           |
| `LOG_LEVEL`                      | `info` (prod) / `debug` (dev)                           | Minimum Pino log level                                       |
| `LOG_DIR`                        | `logs`                                                  | Directory for daily rotated log files                        |
| `LOG_RETENTION_DAYS`             | `14`                                                    | Number of daily log files retained by `pino-roll`            |
| `DATABASE_URL`                   | `postgresql://postgres:postgres@127.0.0.1:5432/minoiya` | PostgreSQL connection string                                 |
| `SEED_ADMIN_USERNAME`            | `admin`                                                 | Initial admin username used by `pnpm db:seed`                |
| `SEED_ADMIN_FULL_NAME`           | `Administrator`                                         | Initial admin full name used by `pnpm db:seed`               |
| `SEED_ADMIN_PASSWORD`            | -                                                       | Required password for `pnpm db:seed`                         |

---

## Engineering Conventions

- **Code & Formatting:** Enforced via `.editorconfig`, `.prettierrc`, `.prettierignore`, and `.oxlintrc.json`.
- **Commit Hooks:** `.husky/pre-commit` runs `pnpm exec lint-staged` on staged files (`oxlint --fix` + `prettier` on `.ts/.tsx`).
- **Path Aliases:** Uses `#*` subpath imports defined in `package.json` (`imports`) and mirrored in `tsconfig.json` (`paths`).
- **Password Hashing:** Uses Node.js built-in `scryptSync` + `randomBytes` + `timingSafeEqual` (zero native dependencies, Alpine-friendly).
- **Production Secrets:** `src/config/security.ts` fails fast on startup in production if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is missing or shorter than 32 characters.

---

## License

Licensed under the [MIT License](./LICENSE).
