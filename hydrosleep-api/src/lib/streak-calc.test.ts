import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSleepGoalMet } from './goals';
import { computeStreakFromDays } from './streak-calc';

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

test('sem histórico: tudo zerado', () => {
  assert.deepEqual(computeStreakFromDays([]), { current: 0, best: 0, lastDate: null });
});

test('dias consecutivos formam uma sequência e best acompanha', () => {
  const r = computeStreakFromDays([d('2026-12-01'), d('2026-12-02'), d('2026-12-03')]);
  assert.equal(r.current, 3);
  assert.equal(r.best, 3);
  assert.equal(r.lastDate?.toISOString(), '2026-12-03T00:00:00.000Z');
});

test('lacuna reinicia current mas preserva best', () => {
  const r = computeStreakFromDays([
    d('2026-12-01'),
    d('2026-12-02'),
    d('2026-12-03'),
    d('2026-12-05'),
    d('2026-12-06'),
  ]);
  assert.equal(r.current, 2);
  assert.equal(r.best, 3);
});

test('ordem embaralhada e duplicatas são ignoradas', () => {
  const r = computeStreakFromDays([d('2026-12-03'), d('2026-12-01'), d('2026-12-02'), d('2026-12-02')]);
  assert.equal(r.current, 3);
  assert.equal(r.best, 3);
});

test('excluir o dia do meio quebra a sequência (determinístico)', () => {
  const before = computeStreakFromDays([d('2026-12-01'), d('2026-12-02'), d('2026-12-03')]);
  const after = computeStreakFromDays([d('2026-12-01'), d('2026-12-03')]);
  assert.equal(before.best, 3);
  assert.equal(after.best, 1);
  assert.equal(after.current, 1);
});

test('virada de mês e de ano contam como consecutivas', () => {
  const r = computeStreakFromDays([d('2026-12-31'), d('2027-01-01'), d('2027-01-02')]);
  assert.equal(r.current, 3);
});

test('meta de sono: sem máximo, basta atingir o mínimo', () => {
  const goal = { sleepGoalMinMinutes: 420, sleepGoalMaxMinutes: null };
  assert.equal(isSleepGoalMet(419, goal), false);
  assert.equal(isSleepGoalMet(420, goal), true);
  assert.equal(isSleepGoalMet(900, goal), true);
});

test('meta de sono: com máximo, limites são inclusivos', () => {
  const goal = { sleepGoalMinMinutes: 420, sleepGoalMaxMinutes: 540 };
  assert.equal(isSleepGoalMet(419, goal), false);
  assert.equal(isSleepGoalMet(420, goal), true);
  assert.equal(isSleepGoalMet(540, goal), true);
  assert.equal(isSleepGoalMet(541, goal), false);
});
