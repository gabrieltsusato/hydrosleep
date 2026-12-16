-- Novo estado para sessões de sono abertas há mais de 16h (auto-expiração).
-- Fica em migration própria: um valor novo de enum não pode ser usado na transação em que é criado.
ALTER TYPE "SleepStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';
