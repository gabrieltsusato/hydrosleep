import { AlertCircle, CheckCircle2, Droplets, Loader2, Moon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { meApi } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { formatDuration, formatNumber, minutesToHoursField, parseDecimal } from '../lib/format';
import type { PublicUser, UpdateProfileInput } from '../lib/types';

const MIN_SLEEP = 60;
const MAX_SLEEP = 1440;
const WATER_ML_PER_KG = 35;

function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
}

function listTimezones(current: string): string[] {
  const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] })
    .supportedValuesOf;
  const base = supported ? supported('timeZone') : [];
  const set = new Set<string>(base.length ? base : ['America/Sao_Paulo', 'UTC']);
  set.add(current);
  set.add(deviceTimezone());
  return [...set].sort((a, b) => a.localeCompare(b));
}

interface FormState {
  name: string;
  weight: string;
  timezone: string;
  minHours: string;
  limitMax: boolean;
  maxHours: string;
}

function toForm(u: PublicUser): FormState {
  return {
    name: u.name,
    weight: String(u.weightKg).replace('.', ','),
    timezone: u.timezone,
    minHours: minutesToHoursField(u.sleepGoalMinMinutes),
    limitMax: u.sleepGoalMaxMinutes !== null,
    maxHours: minutesToHoursField(u.sleepGoalMaxMinutes ?? Math.max(u.sleepGoalMinMinutes + 120, 540)),
  };
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState<FormState | null>(user ? toForm(user) : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const touched = useRef(false);

  // Garante que o formulário parta do perfil mais recente do servidor (o cache local pode estar velho).
  useEffect(() => {
    let alive = true;
    meApi
      .get()
      .then((fresh) => {
        if (!alive) return;
        updateUser(fresh);
        // Só substitui o formulário se o usuário ainda não começou a editar.
        if (!touched.current) setForm(toForm(fresh));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [updateUser]);

  const timezones = useMemo(() => listTimezones(user?.timezone ?? deviceTimezone()), [user?.timezone]);

  if (!user || !form) return null;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    touched.current = true;
    setSaved(false);
    setError(null);
    setForm((f) => (f ? { ...f, [key]: value } : f));
  };

  const weightKg = parseDecimal(form.weight);
  const weightValid = Number.isFinite(weightKg) && weightKg >= 20 && weightKg <= 400;
  const newWaterGoal = weightValid ? Math.round(weightKg * WATER_ML_PER_KG) : null;
  const waterDelta = newWaterGoal === null ? 0 : newWaterGoal - user.dailyWaterGoalMl;

  const minMinutes = Math.round(parseDecimal(form.minHours) * 60);
  const maxMinutes = Math.round(parseDecimal(form.maxHours) * 60);
  const minValid = Number.isFinite(minMinutes) && minMinutes >= MIN_SLEEP && minMinutes <= MAX_SLEEP;
  const maxValid =
    !form.limitMax ||
    (Number.isFinite(maxMinutes) && maxMinutes >= MIN_SLEEP && maxMinutes <= MAX_SLEEP && maxMinutes > minMinutes);
  const nameValid = form.name.trim().length >= 2 && form.name.trim().length <= 100;

  const validationMessage = !nameValid
    ? 'Informe um nome com pelo menos 2 caracteres.'
    : !weightValid
      ? 'Informe um peso entre 20 e 400 kg.'
      : !minValid
        ? 'A meta mínima de sono deve ficar entre 1 e 24 horas.'
        : !maxValid
          ? 'O limite máximo de sono deve ser maior que o mínimo (e de até 24 horas).'
          : null;

  // Envia apenas o que mudou.
  const payload: UpdateProfileInput = {};
  if (nameValid && form.name.trim() !== user.name) payload.name = form.name.trim();
  if (weightValid && weightKg !== user.weightKg) payload.weightKg = weightKg;
  if (form.timezone !== user.timezone) payload.timezone = form.timezone;
  if (minValid && minMinutes !== user.sleepGoalMinMinutes) payload.sleepGoalMinMinutes = minMinutes;
  const nextMax = form.limitMax ? (maxValid ? maxMinutes : user.sleepGoalMaxMinutes) : null;
  if (nextMax !== user.sleepGoalMaxMinutes) payload.sleepGoalMaxMinutes = nextMax;

  const dirty = Object.keys(payload).length > 0;
  const goalsChanged =
    payload.weightKg !== undefined ||
    payload.timezone !== undefined ||
    payload.sleepGoalMinMinutes !== undefined ||
    payload.sleepGoalMaxMinutes !== undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    if (!dirty) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await meApi.update(payload);
      updateUser(updated);
      setForm(toForm(updated));
      touched.current = false;
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <h1 className="text-2xl font-bold">Perfil e metas</h1>
        <p className="text-sm text-muted">{user.email}</p>
      </div>

      <section className="card space-y-4" aria-labelledby="profile-data">
        <h2 id="profile-data" className="text-lg font-semibold">
          Seus dados
        </h2>

        <div>
          <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium">
            Nome
          </label>
          <input
            id="profile-name"
            className="input"
            autoComplete="name"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="profile-timezone" className="mb-1.5 block text-sm font-medium">
            Fuso horário
          </label>
          <select
            id="profile-timezone"
            className="input"
            value={form.timezone}
            onChange={(e) => set('timezone', e.target.value)}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          {form.timezone !== deviceTimezone() && (
            <button
              type="button"
              onClick={() => set('timezone', deviceTimezone())}
              className="mt-1.5 text-xs font-medium text-sky-400 underline-offset-2 hover:underline"
            >
              Usar o fuso deste aparelho ({deviceTimezone().replace(/_/g, ' ')})
            </button>
          )}
          <p className="mt-1.5 text-xs text-muted">Define quando o seu dia começa e termina.</p>
        </div>
      </section>

      <section className="card space-y-4" aria-labelledby="profile-water">
        <h2 id="profile-water" className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-500/15 text-sky-400">
            <Droplets size={20} aria-hidden />
          </span>
          Hidratação
        </h2>

        <div>
          <label htmlFor="profile-weight" className="mb-1.5 block text-sm font-medium">
            Peso corporal (kg)
          </label>
          <input
            id="profile-weight"
            className="input"
            inputMode="decimal"
            value={form.weight}
            onChange={(e) => set('weight', e.target.value.replace(/[^\d.,]/g, ''))}
            aria-describedby="profile-water-goal"
          />
        </div>

        <div
          id="profile-water-goal"
          aria-live="polite"
          className="flex items-center justify-between rounded-2xl bg-surface2 px-4 py-3"
        >
          <div>
            <p className="text-xs text-muted">Meta diária de água</p>
            <p className="text-2xl font-bold tabular-nums text-sky-400">
              {newWaterGoal === null ? '—' : `${formatNumber(newWaterGoal)} ml`}
            </p>
          </div>
          <p className="text-right text-xs text-muted">
            35 ml por kg
            {newWaterGoal !== null && waterDelta !== 0 && (
              <>
                <br />
                <span className={waterDelta > 0 ? 'text-amber-500' : 'text-emerald-500'}>
                  {waterDelta > 0 ? '+' : '−'}
                  {formatNumber(Math.abs(waterDelta))} ml em relação à atual
                </span>
              </>
            )}
          </p>
        </div>
      </section>

      <section className="card space-y-4" aria-labelledby="profile-sleep">
        <h2 id="profile-sleep" className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Moon size={20} aria-hidden />
          </span>
          Sono
        </h2>

        <div>
          <label htmlFor="profile-sleep-min" className="mb-1.5 block text-sm font-medium">
            Meta mínima (horas)
          </label>
          <input
            id="profile-sleep-min"
            className="input"
            inputMode="decimal"
            value={form.minHours}
            onChange={(e) => set('minHours', e.target.value.replace(/[^\d.,]/g, ''))}
          />
          {minValid && (
            <p className="mt-1.5 text-xs text-muted">= {formatDuration(minMinutes)} por noite</p>
          )}
        </div>

        <div className="space-y-3">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              className="h-5 w-5 rounded accent-indigo-500"
              checked={form.limitMax}
              onChange={(e) => set('limitMax', e.target.checked)}
            />
            Definir limite máximo de sono
          </label>

          {form.limitMax ? (
            <div>
              <label htmlFor="profile-sleep-max" className="mb-1.5 block text-sm font-medium">
                Limite máximo (horas)
              </label>
              <input
                id="profile-sleep-max"
                className="input"
                inputMode="decimal"
                value={form.maxHours}
                onChange={(e) => set('maxHours', e.target.value.replace(/[^\d.,]/g, ''))}
              />
              <p className="mt-1.5 text-xs text-muted">
                Dormir mais que isso deixa a noite fora da meta.
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted">
              Sem limite: a meta é batida sempre que você dormir pelo menos o mínimo.
            </p>
          )}
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {saved && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-500"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
          Alterações salvas. Suas sequências foram recalculadas com as metas atuais.
        </p>
      )}

      {dirty && goalsChanged && !saved && (
        <p className="text-xs text-muted">
          Ao salvar, as sequências (streaks) são recalculadas a partir do seu histórico com as novas
          metas.
        </p>
      )}

      <button
        type="submit"
        disabled={saving || !dirty}
        className="btn h-12 w-full bg-sky-500 text-white hover:bg-sky-400"
      >
        {saving && <Loader2 size={18} className="animate-spin" aria-hidden />}
        Salvar alterações
      </button>
    </form>
  );
}
