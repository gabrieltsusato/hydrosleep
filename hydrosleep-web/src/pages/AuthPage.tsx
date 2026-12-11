import { Droplets, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/errors';
import { formatNumber } from '../lib/format';

type Mode = 'login' | 'register';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const weightKg = Number(weight.replace(',', '.'));
  const weightValid = Number.isFinite(weightKg) && weightKg >= 20 && weightKg <= 400;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && !weightValid) {
      setError('Informe um peso válido entre 20 e 400 kg.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({
          name,
          email,
          password,
          weightKg,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo',
        });
      }
      // O redirecionamento acontece em <PublicOnly> quando `user` é definido.
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-b from-sky-400 to-indigo-500 text-white shadow-lg shadow-sky-500/20">
          <Droplets size={32} aria-hidden />
        </div>
        <h1 className="text-2xl font-bold">HydroSleep</h1>
        <p className="mt-1 text-sm text-muted">Hidratação e sono, um dia de cada vez.</p>
      </div>

      <div className="card">
        <div className="mb-5 grid grid-cols-2 rounded-2xl bg-surface2 p-1" role="tablist">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                mode === m ? 'bg-surface text-fg shadow-sm' : 'text-muted'
              }`}
            >
              {m === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate={false}>
          {mode === 'register' && (
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                Nome
              </label>
              <input
                id="name"
                className="input"
                autoComplete="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              className="input"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Senha
            </label>
            <input
              id="password"
              type="password"
              className="input"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Mínimo de 8 caracteres' : '••••••••'}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="weight" className="mb-1.5 block text-sm font-medium">
                Peso corporal (kg)
              </label>
              <input
                id="weight"
                className="input"
                inputMode="decimal"
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ''))}
                placeholder="Ex.: 70"
              />
              <p className="mt-1.5 text-xs text-muted">
                {weightValid ? (
                  <>
                    Sua meta diária de água será de{' '}
                    <strong className="text-sky-400">{formatNumber(weightKg * 35)} ml</strong> (35 ml por kg).
                  </>
                ) : (
                  'Usamos seu peso para calcular a meta diária de água (35 ml por kg).'
                )}
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn h-12 w-full bg-sky-500 text-white hover:bg-sky-400"
          >
            {loading && <Loader2 size={18} className="animate-spin" aria-hidden />}
            {mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>
      </div>
    </div>
  );
}
