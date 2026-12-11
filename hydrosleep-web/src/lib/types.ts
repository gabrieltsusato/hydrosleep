export interface PublicUser {
  id: string;
  name: string;
  email: string;
  weightKg: number;
  timezone: string;
  sleepGoalMinMinutes: number;
  sleepGoalMaxMinutes: number;
  dailyWaterGoalMl: number;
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
  water: {
    consumedMl: number;
    goalMl: number;
    percentComplete: number;
    goalReached: boolean;
  };
  sleep: {
    status: 'SLEEPING' | 'AWAKE';
    goal: { minMinutes: number; maxMinutes: number };
    inProgress: { sessionId: string; startedAt: string; elapsedMinutes: number } | null;
    lastSession: LastSleepSession | null;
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
  status: 'IN_PROGRESS' | 'COMPLETED';
  qualityScore: number | null;
}

export interface FinishSleepResponse {
  session: SleepSessionDto;
  durationMinutes: number;
  metGoal: boolean;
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
