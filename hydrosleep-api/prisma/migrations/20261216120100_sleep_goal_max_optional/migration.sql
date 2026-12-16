-- Meta máxima de sono passa a ser opcional (NULL = sem limite).
-- Usuários existentes mantêm o valor atual (540), preservando o comportamento de hoje.
ALTER TABLE "User" ALTER COLUMN "sleepGoalMaxMinutes" DROP NOT NULL;
ALTER TABLE "User" ALTER COLUMN "sleepGoalMaxMinutes" DROP DEFAULT;

-- OPCIONAL: tornar flexível quem nunca escolheu o limite (ficou com o antigo padrão de 9h).
-- Descomente se quiser que esses usuários passem a ter apenas a meta mínima.
-- UPDATE "User" SET "sleepGoalMaxMinutes" = NULL WHERE "sleepGoalMaxMinutes" = 540;
