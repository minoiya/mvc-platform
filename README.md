<div align="center">
  <h1>Minoiya</h1>
  <p><strong>Minimal TypeScript ESM HTTP Starter for Node.js</strong></p>
  <p>A lightweight Node.js HTTP/HTTPS starter built with TypeScript ESM, native subpath imports, and automated formatting/linting hooks.</p>
</div>

---

## Overview

**Minoiya** provides a minimal foundation for building modular TypeScript backend services without coupling early prototypes to a heavy web framework. The current entry point uses Node.js `http` and `https` directly, with optional HTTPS certificate loading, graceful shutdown on `SIGTERM`/`SIGINT`, and automatic port fallback when a port is occupied.

- **Native HTTP/HTTPS Entrypoint:** Serves `GET /` JSON responses from `main.ts` and supports `ENABLE_HTTPS=true` with `SSL_KEY_FILE` and `SSL_CERT_FILE`.
- **TypeScript ESM Setup:** Configured with `"type": "module"`, `module: "nodenext"`, `strict: true`, and `tsx` for watch-mode development.
- **Pre-Commit Quality Gates:** Uses Husky (`pre-commit`) + `lint-staged` with `oxlint` and `prettier`.

---

## Project Structure

```text
typescript-blank/
├── .husky/
│   ├── _/
│   └── pre-commit
├── src/
├── .dockerignore
├── .editorconfig
├── .env.example
├── .gitignore
├── .oxlintrc.json
├── .prettierignore
├── .prettierrc
├── docker-compose.yml
├── Dockerfile
├── main.ts
├── package.json
├── pnpm-workspace.yaml
├── README.md
└── tsconfig.json
```

---

## Quick Start

### Prerequisites

- Node.js with `pnpm` (`packageManager`: `pnpm@12.30.1`)
- Docker & Docker Compose (optional, for containerized runs)

### Local Development

```bash
pnpm install
pnpm start:dev
```

### Build & Run Production Output

```bash
pnpm build
pnpm start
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

Copy `.env.example` to `.env` and adjust as needed:

| Variable        | Default      | Description                                         |
| :-------------- | :----------- | :-------------------------------------------------- |
| `TZ`            | `UTC`        | Process/container timezone                          |
| `PORT`          | `3000`       | Starting port; scans upward until `65535` if busy   |
| `DEBUG`         | -            | Optional debug namespace flags                      |
| `NODE_ENV`      | `production` | Runtime environment (`development` or `production`) |
| `CORS_ORIGIN`   | `*`          | Allowed CORS origin (`*` enables reflective origin) |
| `ENABLE_HTTPS`  | `false`      | Set to `true` to start an HTTPS server              |
| `SSL_KEY_FILE`  | -            | Required when `ENABLE_HTTPS=true`                   |
| `SSL_CERT_FILE` | -            | Required when `ENABLE_HTTPS=true`                   |

---

## Engineering Conventions

- **Code & Formatting:** Enforced via `.editorconfig`, `.prettierrc`, `.prettierignore`, and `.oxlintrc.json`.
- **Commit Hooks:** `.husky/pre-commit` runs `pnpm exec lint-staged` on staged files (update `package.json` `lint-staged` globs if you need `.ts` files linted on commit).
- **Planned Extensions:** Add modules under `src/`, configure `imports` (`#*`) in `package.json` when adopting subpath aliases, and add test runner scripts or `CHANGELOG.md` when ready.

---

## License

Licensed under the [MIT License](https://opensource.org/licenses/MIT).
