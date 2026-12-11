import { useEffect, useState } from 'react';

/** Retorna Date.now() atualizado a cada `intervalMs` (derivado do relógio, então não "deriva" em segundo plano). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
