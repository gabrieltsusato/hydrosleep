-- Rode dentro de uma migration:
--   npx prisma migrate dev --name init            (gera as tabelas)
--   npx prisma migrate dev --create-only --name extra_constraints
--   (cole este SQL no migration.sql gerado) && npx prisma migrate dev

-- Garante no banco "no máximo 1 sono em andamento por usuário" (evita race condition)
CREATE UNIQUE INDEX "SleepSession_one_in_progress_per_user"
  ON "SleepSession" ("userId")
  WHERE "status" = 'IN_PROGRESS';

-- Nota de qualidade de 1 a 5
ALTER TABLE "SleepSession"
  ADD CONSTRAINT "SleepSession_qualityScore_range"
  CHECK ("qualityScore" IS NULL OR ("qualityScore" BETWEEN 1 AND 5));
