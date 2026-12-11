import { Loader2 } from 'lucide-react';

export function Spinner({ className = '', size = 20 }: { className?: string; size?: number }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} aria-hidden />;
}

export function FullSpinner() {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center text-sky-400" role="status" aria-label="Carregando">
      <Spinner size={32} />
    </div>
  );
}
