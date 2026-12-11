import type { PublicUser } from './types';

const TOKEN_KEY = 'hs_token';
const USER_KEY = 'hs_user';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const userStorage = {
  get: (): PublicUser | null => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as PublicUser) : null;
    } catch {
      return null;
    }
  },
  set: (u: PublicUser) => localStorage.setItem(USER_KEY, JSON.stringify(u)),
};
