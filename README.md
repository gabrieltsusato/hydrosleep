# HydroSleep

[![CI](https://github.com/gabrieltsusato/hydrosleep/actions/workflows/ci.yml/badge.svg)](https://github.com/gabrieltsusato/hydrosleep/actions/workflows/ci.yml)

Aplicação full-stack (API REST + PWA) para gestão diária de hidratação e sono, com metas calculadas dinamicamente, ofensivas (streaks) e relatórios semanais automáticos.

<!-- Demo online: adicione aqui o link do deploy na Vercel -->

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/dashboard.png" width="220" alt="Painel de hidratação"><br><sub>Hidratação</sub></td>
    <td align="center"><img src="docs/screenshots/sleep-manual.png" width="220" alt="Painel de sono"><br><sub>Sono</sub></td>
    <td align="center"><img src="docs/screenshots/profile.png" width="220" alt="Perfil e metas"><br><sub>Perfil e metas</sub></td>
    <td align="center"><img src="docs/screenshots/reports.png" width="220" alt="Relatórios semanais"><br><sub>Relatórios</sub></td>
  </tr>
</table>

> Prints gerados com dados fictícios.

## Funcionalidades

- Autenticação com JWT e meta hídrica calculada pelo peso (`35 ml/kg`).
- Registro rápido de água (`+250`, `+500`, `+750 ml`) com atualização otimista e botão **Desfazer**.
- Sono por cronômetro (**Fui dormir** / **Acordei**) ou **registro manual**, com nota de qualidade (1 a 5) e exclusão de registros.
- **Meta de sono flexível:** mínimo obrigatório e máximo opcional.
- Tela de **Perfil**: peso, fuso horário e metas, com recálculo da meta de água em tempo real.
- Ofensivas (streaks) atuais e recordes para água e sono.
- Relatórios semanais gerados por job agendado (domingo, 23:55), comparando com a semana anterior.
- PWA instalável em celular e desktop.

## Decisões técnicas

- **Streaks determinísticos:** em vez de incrementar um contador a cada ação, a ofensiva é recalculada a partir do histórico. Assim, apagar ou inserir um registro antigo nunca deixa o contador inconsistente.
- **Concorrência:** mutações por usuário são serializadas com `SELECT ... FOR UPDATE` na linha de streak.
- **Fuso horário correto:** o "dia" do usuário é calculado no fuso dele (`AT TIME ZONE` no SQL e `luxon` no código). O dia de um sono é o dia em que ele terminou.
- **Expiração automática:** sessões de sono abertas há mais de 16 h viram `EXPIRED` e o usuário é avisado na interface.
- **Validação ponta a ponta com Zod:** os schemas definem validação, tipos e respostas da API.
- **Migrations incrementais:** evolução do schema sem resetar o banco em produção, incluindo `ADD VALUE` de enum em migration separada.
- **Lógica de ofensiva isolada** em função pura (`streak-calc`), coberta por testes unitários.

## Arquitetura

```mermaid
flowchart LR
  PWA["PWA<br/>React + Vite<br/>(Vercel)"] -->|HTTPS + JWT| API["API REST<br/>Fastify + Prisma<br/>(Render)"]
  API --> DB[("PostgreSQL<br/>(Neon)")]
  CRON["node-cron<br/>relatório semanal"] --> API
```

## Stack

| Camada | Tecnologias |
| --- | --- |
| API (`hydrosleep-api`) | Node.js 22, TypeScript, Fastify 5, Zod, Prisma, PostgreSQL, JWT, bcrypt, node-cron, luxon |
| Web (`hydrosleep-web`) | React 18, TypeScript, Vite, Tailwind CSS, vite-plugin-pwa |
| Infra | Docker Compose (dev), Neon, Render, Vercel, GitHub Actions |

## Como executar localmente

Pré-requisitos: Node.js 22+ e Docker.

### 1. Backend

```bash
cd hydrosleep-api
cp .env.example .env     # ajuste JWT_SECRET (mínimo 32 caracteres)
npm install
npm run db:up
npx prisma migrate dev
npm run dev              # http://localhost:3333
```

### 2. Frontend

```bash
cd hydrosleep-web
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

## Testes e CI

```bash
cd hydrosleep-api
npm test          # testes unitários do cálculo de streaks
npm run typecheck
```

O workflow em `.github/workflows/ci.yml` roda typecheck, testes e build da API, e o build do frontend, a cada push na `main` e em pull requests.

## Deploy

- **Banco (Neon):** `prisma migrate deploy` deve usar a connection string **direta** (sem `-pooler`). Para a aplicação em runtime, pode-se usar a string com pooler.
- **Banco existente:** após migrar, rode `npm run job:recompute-streaks` para recalcular as ofensivas com a lógica nova.
- **API (Render):** `npm run build` e `npm start`, com as variáveis do `.env.example`.
- **Web (Vercel):** defina `VITE_API_URL` apontando para a API e ajuste `CORS_ORIGIN` na API para o domínio do frontend.

## Endpoints

Todas as rotas, exceto `/auth/*`, exigem `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/auth/register` | Cadastro |
| POST | `/auth/login` | Login |
| GET | `/me` | Perfil e metas |
| PATCH | `/me` | Atualiza peso, fuso e metas |
| GET | `/dashboard/today` | Resumo do dia, registros e streaks |
| POST | `/water/quick` | Registra água |
| DELETE | `/water/:id` | Remove registro de água |
| POST | `/sleep/start` | Inicia sessão de sono |
| PATCH | `/sleep/finish` | Finaliza sessão |
| POST | `/sleep/manual` | Registra sono manualmente |
| DELETE | `/sleep/:id` | Remove sessão de sono |
| GET | `/reports/weekly` | Relatórios semanais |

