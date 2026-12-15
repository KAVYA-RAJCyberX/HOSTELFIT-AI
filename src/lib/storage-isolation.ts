export const ACTIVE_USER_KEY = "hostelfit_active_user_v2";
export const LEGACY_STORAGE_KEY = "hostelfit_ai_state_v1";

export function userStorageKey(userId: string): string {
  return `hostelfit_ai_state_v2_${userId}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveUserScopedState(
  storage: StorageLike,
  userId: string,
  state: unknown
): void {
  storage.setItem(ACTIVE_USER_KEY, userId);
  storage.setItem(userStorageKey(userId), JSON.stringify(state));
}

export function loadUserScopedState<T>(
  storage: StorageLike,
  userId?: string
): T | null {
  const targetId = userId || storage.getItem(ACTIVE_USER_KEY);
  if (!targetId) return null;
  const raw = storage.getItem(userStorageKey(targetId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function clearUserScopedState(
  storage: StorageLike,
  userId?: string
): void {
  const activeId = userId || storage.getItem(ACTIVE_USER_KEY);
  if (activeId) {
    storage.removeItem(userStorageKey(activeId));
  }
  storage.removeItem(ACTIVE_USER_KEY);
  storage.removeItem(LEGACY_STORAGE_KEY);
}
