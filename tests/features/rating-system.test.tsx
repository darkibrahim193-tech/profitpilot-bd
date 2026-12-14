import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  RATING_MODULES,
  RATING_STORAGE_KEY,
  defaultRatingState,
  loadRatingState,
  saveRatingState,
  shouldShowFirstVisit,
  shouldShowForAction,
} from '../../src/features/rating/ratingLogic';
import { RatingPopup } from '../../src/components/feedback/RatingPopup';

describe('smart local rating system', () => {
  beforeEach(() => localStorage.clear());

  it('shows first-visit prompt once and respects dismissal cooldown', () => {
    expect(shouldShowFirstVisit(defaultRatingState)).toBe(true);
    expect(shouldShowFirstVisit({ ...defaultRatingState, firstVisitSeen: true })).toBe(false);
    expect(
      shouldShowFirstVisit({
        ...defaultRatingState,
        dismissedAt: new Date().toISOString(),
      }),
    ).toBe(false);
  });

  it('has a meaningful-action trigger policy for every module', () => {
    expect(RATING_MODULES).toHaveLength(10);
    for (const module of RATING_MODULES) {
      expect(shouldShowForAction(defaultRatingState, module, 'completed-action')).toBe(true);
    }
  });

  it('prevents duplicates, enforces cooldown, dismissal, rating and disabled state', () => {
    const now = Date.now();
    expect(
      shouldShowForAction(
        { ...defaultRatingState, completedActions: ['Orders Management:created-order'] },
        'Orders Management',
        'created-order',
        now,
      ),
    ).toBe(false);
    expect(
      shouldShowForAction(
        { ...defaultRatingState, lastPromptAt: new Date(now).toISOString() },
        'Expenses',
        'added-expense',
        now,
      ),
    ).toBe(false);
    expect(
      shouldShowForAction(
        { ...defaultRatingState, dismissedAt: new Date(now).toISOString() },
        'Reports',
        'downloaded-pdf-report',
        now,
      ),
    ).toBe(false);
    expect(shouldShowForAction({ ...defaultRatingState, rating: 5 }, 'Settings', 'saved-settings', now)).toBe(false);
    expect(shouldShowForAction({ ...defaultRatingState, enabled: false }, 'Dashboard', 'reviewed', now)).toBe(false);
  });

  it('stores rating preferences separately from business records', () => {
    saveRatingState({ ...defaultRatingState, rating: 4, enabled: false });
    expect(localStorage.getItem(RATING_STORAGE_KEY)).toContain('"rating":4');
    expect(loadRatingState()).toMatchObject({ rating: 4, enabled: false });
  });

  it('renders accessible stars and saves a selected local rating', async () => {
    saveRatingState({ ...defaultRatingState, firstVisitSeen: false });
    render(<RatingPopup />);
    const fiveStars = await screen.findByRole('radio', { name: '5 stars' }, { timeout: 3000 });
    fireEvent.click(fiveStars);
    fireEvent.click(screen.getByRole('button', { name: 'Submit rating' }));
    expect(await screen.findByText('Thank you!')).toBeInTheDocument();
    expect(loadRatingState().rating).toBe(5);
    expect(screen.getByText(/saved only on this device/i)).toBeInTheDocument();
  });
});
