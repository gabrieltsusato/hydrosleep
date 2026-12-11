const nf = new Intl.NumberFormat('pt-BR');

export const formatNumber = (n: number) => nf.format(Math.round(n));
export const formatMl = (ml: number) => `${formatNumber(ml)} ml`;

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}min`;
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

/** hh:mm:ss para o cronômetro */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const pluralDays = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export function formatPercentDiff(n: number): string {
  const v = n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return `${n > 0 ? '+' : ''}${v}%`;
}

/** weekEnd é exclusivo (00:00 do dia seguinte), então exibimos o dia anterior. */
export function formatWeekRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
  const end = new Date(new Date(endIso).getTime() - 60_000);
  return `${fmt.format(new Date(startIso))} – ${fmt.format(end)}`.replace(/\./g, '');
}
