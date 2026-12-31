<div align="center">
  <h1>Minoiya</h1>
  <p><strong>Modular TypeScript ESM MVC/MPA HTTP/HTTPS Starter for Node.js</strong></p>
  <p>A lightweight, production-ready Express 5 full-stack starter built with TypeScript ESM, Nunjucks templates, Vite asset bundling, Bootstrap 5, AdminLTE v4, Drizzle ORM (PostgreSQL), JWT cookie/bearer authentication, role-based access guards, Pino logging with daily rotation, and automated formatting/linting hooks.</p>
</div>

---

## Overview

**Minoiya** provides a clean, modular foundation for building scalable TypeScript web applications and APIs without unnecessary boilerplate. The application runs on Node.js with Express 5, Nunjucks server-side views, Vite-bundled frontend assets (separate `web`, `admin`, and `shared` entries), PostgreSQL + Drizzle ORM, structured logging via Pino, optional HTTPS certificate loading, graceful shutdown on `SIGTERM`/`SIGINT` (including database pool cleanup), and automatic port fallback when a port is occupied.

- **Express 5 + Native HTTP/HTTPS Entrypoint:** Serves HTML pages (Nunjucks) and standardized JSON API responses (`success`, `data`/`error`, `meta.requestId`) with `helmet`, `cors`, and `x-request-id` tracing. Supports `ENABLE_HTTPS=true` with `SSL_KEY_FILE` and `SSL_CERT_FILE`.
- **Subdomain-Compatible Multi-Area Routing:** Cleanly separates `api`, `web`, and `admin` namespaces. Supports both subdomain routing (`admin.example.com`) and path fallback (`/admin`) via `adminBasePath` (`setAdminBasePath` middleware).
- **Nunjucks MPA Views + Vite Asset Pipeline:** Uses separate `resources/web/web.ts` (Bootstrap 5 + user profile dropdown) and `resources/admin/admin.ts` (AdminLTE v4 + DataTables v2) bundles with a dynamic `viteAssets()` helper and `layouts`/`partials` structure for both web and admin areas.
- **PostgreSQL & Drizzle ORM:** Schema-first database setup with `drizzle-kit` migrations, admin seeder (`db:seed`), and `users` table modeling.
- **PostgreSQL-Backed JWT Authentication & Guest Redirects:** Short-lived access tokens and long-lived refresh tokens signed with separate secrets (`jose`), `scrypt` password hashing (`node:crypto`), HttpOnly cookie support (`access_token`/`refresh_token`), and `POST /api/v1/auth/refresh` rotation. Revoked refresh tokens, password reset tokens, and OTP codes are stored as SHA-256 hashes with TTL expiration in PostgreSQL (`src/database/models/auth.ts`) for stateless, multi-instance safety, paired with `attachCurrentUser`, `redirectIfAuthenticated`, and `redirectIfAdminAuthenticated` middlewares.
- **Admin Dashboard & User Management CRUD:** Populated AdminLTE v4 dashboard with live user statistics (total users, admins, new users in 7 days, recent registrations) and server runtime info, plus server-side DataTables v2 user management with Bootstrap 5 modals and Axios handlers (`create`, `edit`, `delete`, and `toggle role`).
- **Role-Based Access Control (Admin Guard):** `requireAuth`, `requireAdmin`, and `requireAdminPage` middlewares, self-or-admin profile access checks, role management endpoint (`PATCH /api/v1/users/:userId/role`), and `LAST_ADMIN` protection.
- **Request Validation:** Constant `ValidationChain[]` rules using `express-validator` paired with a centralized `validateRequest` middleware.
- **Structured Logging with Daily Rotation:** `pino` + `pino-http` with `pino-roll` daily log rotation (`logs/app-YYYY-MM-DD.log`), sensitive field redaction (`authorization`, `cookie`, passwords, `refreshToken`), `pino-pretty` in development, and automatic silencing during tests.
- **TypeScript ESM & Subpath Aliases:** Configured with `"type": "module"`, `module: "nodenext"`, `strict: true`, `#*` subpath imports, and `tsx` for watch-mode development.
- **Pre-Commit Quality Gates:** Uses Husky (`pre-commit`) + `lint-staged` with `oxlint` and `prettier`.

---

## Project Structure

```txt
mvc-platform/
├── .husky/
│   └── _/
├── drizzle/
│   └── meta/
├── resources/
│   ├── admin/
│   │   ├── auth/
│   │   └── users/
│   ├── shared/
│   └── web/
│       └── auth/
├── scripts/
├── src/
│   ├── config/
│   ├── contracts/
│   ├── controllers/
│   │   └── api/
│   ├── database/
│   │   ├── models/
│   │   └── seeders/
│   ├── middlewares/
│   ├── routes/
│   │   └── api/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── validators/
├── tests/
└── views/
    ├── admin/
    │   ├── auth/
    │   └── users/
    ├── layouts/
    ├── partials/
    │   ├── admin/
    │   └── web/
    └── web/
        └── auth/
```

---

## Routes & API Endpoints

### System

| Method | Path      | Auth | Description                           |
| :----- | :-------- | :--- | :------------------------------------ |
| `GET`  | `/health` | No   | Health check (excluded from auto-log) |

### Web Pages

| Method | Path                     | Auth       | Description                                    |
| :----- | :----------------------- | :--------- | :--------------------------------------------- |
| `GET`  | `/`                      | Optional   | Public home page (shows user dropdown if auth) |
| `GET`  | `/auth/sign-in`          | Guest Only | Web sign-in page (redirects to `/` if auth)    |
| `GET`  | `/auth/sign-up`          | Guest Only | Web sign-up page                               |
| `GET`  | `/auth/forgot-password`  | Guest Only | Forgot password page                           |
| `GET`  | `/auth/reset-password`   | Guest Only | Reset password page                            |
| `GET`  | `/auth/otp-verification` | Guest Only | OTP verification page                          |

### Admin Pages (`/admin` or `admin.*` subdomain)

| Method | Path                     | Auth       | Description                                        |
| :----- | :----------------------- | :--------- | :------------------------------------------------- |
| `GET`  | `/`                      | Admin      | Admin dashboard (stats, recent users, server info) |
| `GET`  | `/users`                 | Admin      | User management (DataTables v2 + CRUD modals)      |
| `GET`  | `/auth/sign-in`          | Guest Only | Admin sign-in page                                 |
| `GET`  | `/auth/forgot-password`  | Guest Only | Admin forgot password page                         |
| `GET`  | `/auth/reset-password`   | Guest Only | Admin reset password page                          |
| `GET`  | `/auth/otp-verification` | Guest Only | Admin OTP verification page                        |

### Auth API (`/api/v1/auth`)

| Method | Path                            | Auth | Description                                     |
| :----- | :------------------------------ | :--- | :---------------------------------------------- |
| `POST` | `/api/v1/auth/sign-up`          | No   | Register a new user account                     |
| `POST` | `/api/v1/auth/sign-in`          | No   | Authenticate and issue cookies + JWT token pair |
| `POST` | `/api/v1/auth/refresh`          | No   | Rotate refresh token and issue a new token pair |
| `POST` | `/api/v1/auth/sign-out`         | No   | Revoke refresh token and clear auth cookies     |
| `POST` | `/api/v1/auth/forgot-password`  | No   | Request password reset / OTP                    |
| `POST` | `/api/v1/auth/reset-password`   | No   | Reset password with reset token                 |
| `POST` | `/api/v1/auth/otp-verification` | No   | Verify OTP code                                 |

### Users API (`/api/v1/users`)

| Method   | Path                            | Auth          | Description                                         |
| :------- | :------------------------------ | :------------ | :-------------------------------------------------- |
| `GET`    | `/api/v1/users`                 | Admin         | List users (supports DataTables server-side params) |
| `POST`   | `/api/v1/users`                 | Admin         | Create a new user                                   |
| `GET`    | `/api/v1/users/profile/:userId` | Owner / Admin | View user profile                                   |
| `PATCH`  | `/api/v1/users/profile/:userId` | Owner / Admin | Update user profile                                 |
| `PATCH`  | `/api/v1/users/:userId/role`    | Admin         | Promote/demote user admin role (`LAST_ADMIN` guard) |
| `DELETE` | `/api/v1/users/profile/:userId` | Admin         | Delete user (`LAST_ADMIN` guard)                    |

---

## Quick Start

### Prerequisites

- Node.js with `pnpm` (`packageManager`: `pnpm@12.30.1`)
- PostgreSQL database
- Docker & Docker Compose (optional, for containerized runs)

### Installation & Environment Setup

pnpm install
pnpm env:init

`pnpm env:init` copies `.env.example` to `.env` (if missing) and automatically fills empty `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values with cryptographically random 48-byte `base64url` strings. Update `DATABASE_URL` and `SEED_ADMIN_PASSWORD` in `.env` before running migrations.

### Database Migrations & Seeding

pnpm db:generate
pnpm db:migrate
pnpm db:seed

To push schema changes directly without generating migration files during rapid local prototyping:

pnpm db:push

### Local Development

Run the server and Vite client dev server:

pnpm start:dev
pnpm dev:client

### Build & Run Production Output

Build both the server (TypeScript) and frontend assets (Vite), then start the production server:

pnpm build:client
pnpm build
pnpm start

### Auth Token & OTP Cleanup

Expired revoked refresh tokens, password reset tokens, and OTP codes stored in PostgreSQL can be purged using:

```bash
pnpm auth:cleanup
```

### Testing

Uses Node.js built-in test runner (`node:test`) with `tsx` and dependency-injected fakes (no live database required):

pnpm test

### Checks, Linting & Formatting

pnpm check
pnpm typecheck
pnpm lint
pnpm lint:fix
pnpm format:check
pnpm format:fix

### Docker (Multi-Stage Alpine)

Build and run directly with Docker:

docker build -t minoiya:0.0.1 .
docker run --rm -p 3000:3000 --env-file .env --name minoiya-app minoiya:0.0.1

Or run with Docker Compose:

docker compose up --build -d
docker compose logs -f app
docker compose down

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
- **Path Aliases:** Uses `#*` subpath imports defined in `package.json` (`imports`) and mirrored in `tsconfig.json` (`paths`), plus `@/*` for frontend resources (`resources/tsconfig.json`).
- **Password Hashing:** Uses Node.js built-in `scryptSync` + `randomBytes` + `timingSafeEqual` (zero native dependencies, Alpine-friendly).
- **Production Secrets:** `src/config/security.ts` fails fast on startup in production if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is missing or shorter than 32 characters.

---

## License

Licensed under the [MIT License](./LICENSE).
