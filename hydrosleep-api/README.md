# HydroSleep API

Fastify + TypeScript + Prisma/PostgreSQL. Gestão de hidratação e sono.

## Subindo o projeto

```bash
cp .env.example .env
npm install
npm run db:up                 # PostgreSQL via Docker
npx prisma migrate dev --name init
# (recomendado) aplicar prisma/extra_constraints.sql numa migration --create-only
npm run dev
```

## Estrutura

```
prisma/schema.prisma          modelo de dados
prisma/extra_constraints.sql  índice único parcial (1 sono ativo/usuário) + CHECK da nota 1..5
src/
  app.ts / server.ts / env.ts / errors.ts
  lib/        prisma client, helpers de fuso horário (luxon)
  plugins/    auth (JWT), error-handler, cron
  schemas/    Zod (entrada e saída)
  services/   auth, water, sleep, streak, dashboard, report
  routes/     auth, water, sleep, dashboard, report
  jobs/       weekly-report.job.ts (+ execução manual)
```

## Endpoints

| Método | Rota | Auth |
|---|---|---|
| POST | /auth/register | - |
| POST | /auth/login | - |
| GET | /me | JWT |
| PATCH | /me `{ name?, weightKg?, timezone?, sleepGoalMinMinutes?, sleepGoalMaxMinutes? (nullable) }` | JWT |
| POST | /water/quick `{ amountMl }` | JWT |
| DELETE | /water/:id | JWT |
| POST | /sleep/start | JWT |
| PATCH | /sleep/finish `{ qualityScore? }` | JWT |
| POST | /sleep/manual `{ startedAt, endedAt, qualityScore? }` (ISO 8601 com fuso; fim > início, até 24h) | JWT |
| DELETE | /sleep/:id | JWT |
| GET | /dashboard/today (inclui `todayLogs`, `recentSessions` e `hadExpiredSession`) | JWT |
| GET | /reports/weekly?limit=12 | JWT |
| GET | /health | - |

## Exemplo

```bash
curl -X POST localhost:3333/auth/register -H 'content-type: application/json' \
  -d '{"name":"Ana","email":"ana@example.com","password":"senha-forte-123","weightKg":70}'

curl -X POST localhost:3333/water/quick -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' -d '{"amountMl":500}'
```

Rodar o relatório semanal manualmente: `npm run job:weekly`.

## Regras de negócio

- **Meta de sono:** batida quando `duração >= sleepGoalMinMinutes` e, se `sleepGoalMaxMinutes` não for `null`, `duração <= sleepGoalMaxMinutes`.
- **Auto-expiração:** sessão `IN_PROGRESS` aberta há mais de 16h vira `EXPIRED` ao chamar `GET /dashboard/today`, `POST /sleep/start`, `PATCH /sleep/finish` ou `POST /sleep/manual`. Não conta em streaks nem relatórios; as respostas trazem `hadExpiredSession`.
- **Streaks determinísticos:** `streak.service.ts` recalcula atual/recorde a partir do histórico real (`WaterLog` e `SleepSession` concluídas) a cada criação, finalização ou exclusão de registro e a cada mudança de peso, fuso ou metas de sono em `PATCH /me`. Os dias são avaliados com as metas **atuais** do usuário.

## Atualizando um banco existente (sem reset)

```bash
npx prisma migrate deploy       # aplica 20261216120000_sleep_status_expired e 20261216120100_sleep_goal_max_optional
npm run job:recompute-streaks   # uma vez: recalcula os streaks de todos os usuários (idempotente)
```

As migrations são incrementais: não apagam dados. Usuários existentes mantêm `sleepGoalMaxMinutes = 540`; para deixá-los sem limite, veja o `UPDATE` comentado em `prisma/migrations/20261216120100_sleep_goal_max_optional/migration.sql`.

Testes unitários (lógica pura de streak e meta de sono): `npm test`.
