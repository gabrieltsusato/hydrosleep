export interface PublicUser {
  id: string;
  name: string;
  email: string;
  weightKg: number;
  timezone: string;
  sleepGoalMinMinutes: number;
  /** null = sem limite máximo de sono */
  sleepGoalMaxMinutes: number | null;
  dailyWaterGoalMl: number;
}

export interface UpdateProfileInput {
  name?: string;
  weightKg?: number;
  timezone?: string;
  sleepGoalMinMinutes?: number;
  /** null remove o limite máximo */
  sleepGoalMaxMinutes?: number | null;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  weightKg: number;
  timezone: string;
}

export interface StreakPair {
  current: number;
  best: number;
}

export interface WaterLogDto {
  id: string;
  amountMl: number;
  loggedAt: string;
}

export interface LastSleepSession {
  sessionId: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  qualityScore: number | null;
  metGoal: boolean;
}

export interface DashboardToday {
  date: string;
  timezone: string;
  /** true quando uma sessão aberta há mais de 16h foi descartada nesta chamada */
  hadExpiredSession: boolean;
  water: {
    consumedMl: number;
    goalMl: number;
    percentComplete: number;
    goalReached: boolean;
    todayLogs: WaterLogDto[];
  };
  sleep: {
    status: 'SLEEPING' | 'AWAKE';
    goal: { minMinutes: number; maxMinutes: number | null };
    inProgress: { sessionId: string; startedAt: string; elapsedMinutes: number } | null;
    lastSession: LastSleepSession | null;
    recentSessions: LastSleepSession[];
  };
  streaks: { water: StreakPair; sleep: StreakPair };
}

export interface QuickWaterResponse {
  log: { id: string; amountMl: number; loggedAt: string };
  totalTodayMl: number;
  goalMl: number;
  percentComplete: number;
  goalReachedNow: boolean;
  streak: StreakPair;
}

export interface SleepSessionDto {
  id: string;
  startedAt: string;
  endedAt: string | null;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED';
  qualityScore: number | null;
}

export interface StartSleepResponse {
  session: SleepSessionDto;
  hadExpiredSession: boolean;
}

export interface FinishSleepResponse {
  session: SleepSessionDto;
  durationMinutes: number;
  metGoal: boolean;
  streak: StreakPair;
}

export interface ManualSleepInput {
  startedAt: string;
  endedAt: string;
  qualityScore?: number;
}

export interface ManualSleepResponse extends FinishSleepResponse {
  hadExpiredSession: boolean;
}

export interface DeleteWaterResponse {
  deletedId: string;
  totalTodayMl: number;
  goalMl: number;
  percentComplete: number;
  goalReached: boolean;
  streak: StreakPair;
}

export interface DeleteSleepResponse {
  deletedId: string;
  streak: StreakPair;
}

export interface WeeklyReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  avgWaterMl: number;
  avgSleepMinutes: number;
  waterDiffPercent: number;
  sleepDiffPercent: number;
  createdAt: string;
}
