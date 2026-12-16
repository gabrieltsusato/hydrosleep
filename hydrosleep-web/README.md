# HydroSleep Web (PWA)

React + TypeScript + Vite + Tailwind (mobile-first, tema escuro por padrão) + Lucide + Axios + vite-plugin-pwa.

## Rodando

```bash
cp .env.example .env      # ajuste VITE_API_URL se necessário
npm install
npm run dev               # http://localhost:5173
```

A API precisa estar no ar e liberar a origem do front via CORS (`CORS_ORIGIN` no `.env` do backend).

## PWA

- `npm run build && npm run preview` — o service worker e o `manifest.json` só são gerados no build.
- **Android/Chrome:** aparece o botão "Adicionar à tela inicial" no card de instalação.
- **iPhone/Safari:** Compartilhar → Adicionar à Tela de Início (o app mostra a instrução).
- Instalação exige HTTPS em produção (localhost é exceção). Para testar no celular em dev, use um túnel HTTPS.
- Em hospedagem estática, configure o fallback de SPA para `/index.html` (já há `public/_redirects` para Netlify/Cloudflare).

## Estrutura

```
src/
  lib/         api (axios + interceptors), tipos, formatação, storage
  context/     AuthContext (sessão JWT)
  hooks/       useDashboard (otimista), useNow (cronômetro), useTheme
  components/  HydrationCard, SleepCard, CircularProgress, StarRating, DiffBadge, Layout...
  pages/       AuthPage, DashboardPage, ReportsPage, ProfilePage (perfil e metas)
```
