import { DAY_MS } from './time';

export interface StreakResult {
  /** Tamanho da sequência que termina em `lastDate` (a mais recente). */
  current: number;
  /** Maior sequência consecutiva de todo o histórico. */
  best: number;
  /** Último dia válido (meia-noite UTC do dia civil local) ou null sem histórico. */
  lastDate: Date | null;
}

/**
 * Calcula streaks a partir dos dias válidos (cada dia = meia-noite UTC do dia civil local).
 * Função pura: aceita datas fora de ordem e duplicadas.
 */
export function computeStreakFromDays(days: Date[]): StreakResult {
  const sorted = [...new Set(days.map((d) => d.getTime()))].sort((a, b) => a - b);
  if (sorted.length === 0) return { current: 0, best: 0, lastDate: null };

  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diffDays = Math.round((sorted[i] - sorted[i - 1]) / DAY_MS);
    run = diffDays === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return { current: run, best, lastDate: new Date(sorted[sorted.length - 1]) };
}
