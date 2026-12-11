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
| POST | /water/quick `{ amountMl }` | JWT |
| POST | /sleep/start | JWT |
| PATCH | /sleep/finish `{ qualityScore? }` | JWT |
| GET | /dashboard/today | JWT |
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
