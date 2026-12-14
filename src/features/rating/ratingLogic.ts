export const RATING_MODULES = [
  'Dashboard',
  'Profit Calculator',
  'Orders Management',
  'Inventory Management',
  'Courier Calculator',
  'Ads Calculator',
  'Expenses',
  'Analytics',
  'Reports',
  'Settings',
] as const;

export type RatingModule = (typeof RATING_MODULES)[number];

export interface RatingState {
  enabled: boolean;
  rating: number | null;
  ratedAt: string | null;
  dismissedAt: string | null;
  lastPromptAt: string | null;
  promptCount: number;
  firstVisitSeen: boolean;
  completedActions: string[];
}

export const defaultRatingState: RatingState = {
  enabled: true,
  rating: null,
  ratedAt: null,
  dismissedAt: null,
  lastPromptAt: null,
  promptCount: 0,
  firstVisitSeen: false,
  completedActions: [],
};

export const RATING_STORAGE_KEY = 'profitpilot-rating-preferences-v1';
export const MEANINGFUL_ACTION_EVENT = 'profitpilot:meaningful-action';
export const RATING_PREFERENCES_EVENT = 'profitpilot:rating-preferences';

const DAY = 24 * 60 * 60 * 1000;
export const PROMPT_COOLDOWN_MS = 3 * DAY;
export const DISMISS_COOLDOWN_MS = 7 * DAY;

const time = (value: string | null) => (value ? Date.parse(value) : Number.NaN);

export function shouldShowFirstVisit(state: RatingState, now = Date.now()): boolean {
  if (!state.enabled || state.rating || state.firstVisitSeen) return false;
  const dismissedAt = time(state.dismissedAt);
  return Number.isNaN(dismissedAt) || now - dismissedAt >= DISMISS_COOLDOWN_MS;
}

export function actionKey(module: RatingModule, action: string): string {
  return `${module}:${action}`;
}

export function shouldShowForAction(
  state: RatingState,
  module: RatingModule,
  action: string,
  now = Date.now(),
): boolean {
  if (!state.enabled || state.rating) return false;
  if (state.completedActions.includes(actionKey(module, action))) return false;
  const dismissedAt = time(state.dismissedAt);
  if (!Number.isNaN(dismissedAt) && now - dismissedAt < DISMISS_COOLDOWN_MS) return false;
  const lastPromptAt = time(state.lastPromptAt);
  return Number.isNaN(lastPromptAt) || now - lastPromptAt >= PROMPT_COOLDOWN_MS;
}

export function loadRatingState(): RatingState {
  try {
    const raw = localStorage.getItem(RATING_STORAGE_KEY);
    if (!raw) return { ...defaultRatingState };
    const parsed = JSON.parse(raw) as Partial<RatingState>;
    return {
      ...defaultRatingState,
      ...parsed,
      rating:
        typeof parsed.rating === 'number' && parsed.rating >= 1 && parsed.rating <= 5
          ? Math.round(parsed.rating)
          : null,
      completedActions: Array.isArray(parsed.completedActions)
        ? parsed.completedActions.filter((item): item is string => typeof item === 'string')
        : [],
    };
  } catch {
    return { ...defaultRatingState };
  }
}

export function saveRatingState(state: RatingState): RatingState {
  try {
    localStorage.setItem(RATING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Rating feedback is optional; the app remains usable without storage.
  }
  window.dispatchEvent(new CustomEvent(RATING_PREFERENCES_EVENT, { detail: state }));
  return state;
}

export function notifyMeaningfulAction(module: RatingModule, action: string): void {
  window.dispatchEvent(
    new CustomEvent(MEANINGFUL_ACTION_EVENT, { detail: { module, action } }),
  );
}
