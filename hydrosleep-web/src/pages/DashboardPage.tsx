import { AlertCircle, MoonStar, RefreshCw, X } from 'lucide-react';
import { HydrationCard } from '../components/HydrationCard';
import { InstallPrompt } from '../components/InstallPrompt';
import { SleepCard } from '../components/SleepCard';
import { FullSpinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../hooks/useDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  const d = useDashboard();

  if (d.loading && !d.data) return <FullSpinner />;

  if (!d.data) {
    return (
      <div className="card mt-10 space-y-4 text-center">
        <AlertCircle className="mx-auto text-rose-500" size={36} aria-hidden />
        <p className="text-sm text-muted">{d.error ?? 'Não foi possível carregar seus dados.'}</p>
        <button type="button" onClick={d.reload} className="btn bg-sky-500 px-5 py-2.5 text-white">
          Tentar novamente
        </button>
      </div>
    );
  }

  const today = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Olá, {user?.name.split(' ')[0]} 👋</h1>
          <p className="text-sm capitalize text-muted">{today}</p>
        </div>
        <button
          type="button"
          onClick={d.reload}
          aria-label="Atualizar"
          className="rounded-xl p-2.5 text-muted transition hover:bg-surface2 hover:text-fg"
        >
          <RefreshCw size={20} className={d.loading ? 'animate-spin' : ''} aria-hidden />
        </button>
      </div>

      <InstallPrompt />

      {d.actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p className="flex-1">{d.actionError}</p>
          <button type="button" onClick={d.clearActionError} aria-label="Fechar">
            <X size={18} aria-hidden />
          </button>
        </div>
      )}

      {d.expiredNotice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-500"
        >
          <MoonStar size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p className="flex-1">
            Uma sessão de sono ficou aberta por mais de 16 horas e foi descartada, sem contar na sua
            sequência. Se você dormiu, use <strong>Registrar sono manualmente</strong>.
          </p>
          <button type="button" onClick={d.dismissExpiredNotice} aria-label="Fechar aviso">
            <X size={18} aria-hidden />
          </button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <HydrationCard
          water={d.data.water}
          streak={d.data.streaks.water}
          onAdd={d.addWater}
          onRemove={d.removeWater}
        />
        <SleepCard
          sleep={d.data.sleep}
          streak={d.data.streaks.sleep}
          busy={d.sleepBusy}
          onStart={d.startSleep}
          onFinish={d.finishSleep}
          onManual={d.addManualSleep}
          onDelete={d.removeSleep}
        />
      </div>
    </div>
  );
}
