FROM node:24-alpine AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.30.1 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.json vite.config.ts ./

RUN pnpm install --frozen-lockfile

COPY main.ts ./
COPY src ./src
COPY resources ./resources
COPY views ./views

RUN pnpm build && pnpm prune --prod

FROM node:24-alpine AS runner

ENV NODE_ENV=production
ENV PORT=3000
ENV ENABLE_HTTPS=false

WORKDIR /app

RUN addgroup -S minoiya && adduser -S minoiya -G minoiya \
  && mkdir -p /app/logs \

  && chown -R minoiya:minoiya /app
COPY --from=builder --chown=minoiya:minoiya /app/package.json ./package.json
COPY --from=builder --chown=minoiya:minoiya /app/node_modules ./node_modules
COPY --from=builder --chown=minoiya:minoiya /app/dist ./dist
COPY --from=builder --chown=minoiya:minoiya /app/views ./views
COPY --from=builder --chown=minoiya:minoiya /app/public ./public


USER minoiya

EXPOSE 3000

CMD ["node", "dist/main.js"]
