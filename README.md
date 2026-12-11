# HydroSleep

Aplicação full-stack (API REST + PWA) para gestão diária de hidratação e sono, com cálculo dinâmico de metas, controle de ofensivas (streaks) e geração automatizada de relatórios semanais.

## Arquitetura e Tecnologias

- **Backend (`hydrosleep-api`):** Node.js, TypeScript, Fastify, Zod, Prisma ORM, PostgreSQL, JWT (`@fastify/jwt`) e `node-cron`.
- **Frontend (`hydrosleep-web`):** React, TypeScript, Vite, Tailwind CSS e `vite-plugin-pwa`.
- **Infraestrutura:** Docker Compose para o banco de dados PostgreSQL.

## Funcionalidades

- Autenticação com JWT e cadastro com cálculo automático de meta hídrica (`35 ml/kg`).
- Registro rápido de ingestão de água (`+250 ml`, `+500 ml`, `+750 ml`) com atualização otimista na interface.
- Controle de sessões de sono em andamento (`POST /sleep/start` e `PATCH /sleep/finish`) com cronômetro em tempo real e avaliação de qualidade (1 a 5).
- Motor de ofensivas (streaks) diárias e registro de recordes históricos para água e sono.
- Job agendado (`node-cron`) todos os domingos às 23:55 para consolidar médias e comparativos percentuais semanais.
- Suporte a instalação como Progressive Web App (PWA) em dispositivos móveis e desktop.

## Como executar localmente

### 1. Backend

```bash
cd hydrosleep-api
cp .env.example .env
npm install
npm run db:up
npx prisma migrate dev
npm run dev
```

### 2. Frontend

```bash
cd hydrosleep-web
cp .env.example .env
npm install
npm run dev
```