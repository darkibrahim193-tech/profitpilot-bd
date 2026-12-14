import { useEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import {
  MEANINGFUL_ACTION_EVENT,
  actionKey,
  loadRatingState,
  saveRatingState,
  shouldShowFirstVisit,
  shouldShowForAction,
  type RatingModule,
  type RatingState,
} from '../../features/rating/ratingLogic';
import { Button } from '../ui/Button';

interface PromptContext {
  title: string;
  text: string;
  actionKey?: string;
}

export function RatingPopup() {
  const [state, setState] = useState<RatingState>(() => loadRatingState());
  const [prompt, setPrompt] = useState<PromptContext | null>(null);
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [thanks, setThanks] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const initial = loadRatingState();
    setState(initial);
    if (!shouldShowFirstVisit(initial)) return;
    const timer = window.setTimeout(() => {
      const latest = loadRatingState();
      if (!shouldShowFirstVisit(latest)) return;
      const next = {
        ...latest,
        firstVisitSeen: true,
        lastPromptAt: new Date().toISOString(),
        promptCount: latest.promptCount + 1,
      };
      setState(saveRatingState(next));
      setPrompt({
        title: 'Welcome to ProfitPilot BD',
        text: 'How would you rate your first impression?',
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onAction = (event: Event) => {
      const detail = (event as CustomEvent<{ module: RatingModule; action: string }>).detail;
      if (!detail) return;
      const latest = loadRatingState();
      const key = actionKey(detail.module, detail.action);
      const withAction = latest.completedActions.includes(key)
        ? latest
        : { ...latest, completedActions: [...latest.completedActions, key] };
      if (!shouldShowForAction(latest, detail.module, detail.action)) {
        setState(saveRatingState(withAction));
        return;
      }
      const next = {
        ...withAction,
        lastPromptAt: new Date().toISOString(),
        promptCount: latest.promptCount + 1,
      };
      setState(saveRatingState(next));
      setSelected(0);
      setThanks(false);
      setPrompt({
        title: 'How is ProfitPilot BD helping?',
        text: `You just completed an action in ${detail.module}. Your local feedback helps you remember your experience on this device.`,
        actionKey: key,
      });
    };
    window.addEventListener(MEANINGFUL_ACTION_EVENT, onAction);
    return () => window.removeEventListener(MEANINGFUL_ACTION_EVENT, onAction);
  }, []);

  useEffect(() => {
    if (prompt) closeRef.current?.focus();
  }, [prompt]);

  if (!prompt) return null;

  const dismiss = () => {
    const next = { ...loadRatingState(), dismissedAt: new Date().toISOString() };
    setState(saveRatingState(next));
    setPrompt(null);
  };

  const submit = () => {
    if (!selected) return;
    const next = {
      ...loadRatingState(),
      rating: selected,
      ratedAt: new Date().toISOString(),
      dismissedAt: null,
    };
    setState(saveRatingState(next));
    setThanks(true);
    window.setTimeout(() => setPrompt(null), 1400);
  };

  const disable = () => {
    const next = { ...loadRatingState(), enabled: false, dismissedAt: new Date().toISOString() };
    setState(saveRatingState(next));
    setPrompt(null);
  };

  return (
    <div className="rating-backdrop" role="presentation">
      <section
        className="rating-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rating-title"
        aria-describedby="rating-description"
        onKeyDown={(event) => {
          if (event.key === 'Escape') dismiss();
        }}
      >
        <button
          ref={closeRef}
          type="button"
          className="rating-close"
          onClick={dismiss}
          aria-label="Close rating popup"
        >
          <X size={19} aria-hidden="true" />
        </button>
        <span className="eyebrow">Local feedback</span>
        <h2 id="rating-title">{thanks ? 'Thank you!' : prompt.title}</h2>
        <p id="rating-description">
          {thanks
            ? 'Your rating was saved only on this device.'
            : prompt.text}
        </p>

        {!thanks ? (
          <>
            <div className="rating-stars" role="radiogroup" aria-label="Choose a rating from 1 to 5 stars">
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= (hovered || selected);
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected === value}
                    aria-label={`${value} star${value === 1 ? '' : 's'}`}
                    className={active ? 'rating-star active' : 'rating-star'}
                    onMouseEnter={() => setHovered(value)}
                    onMouseLeave={() => setHovered(0)}
                    onFocus={() => setHovered(value)}
                    onBlur={() => setHovered(0)}
                    onClick={() => setSelected(value)}
                  >
                    <Star size={34} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <p className="rating-note">
              This is local feedback stored on this device, not a public or
              aggregated rating from all users.
            </p>
            <div className="button-row rating-actions">
              <Button onClick={submit} disabled={!selected}>Submit rating</Button>
              <Button variant="secondary" onClick={dismiss}>Skip / Maybe later</Button>
            </div>
            <button type="button" className="rating-disable" onClick={disable}>
              Do not show rating prompts again
            </button>
          </>
        ) : null}
        <span className="sr-only" aria-live="polite">
          {state.rating ? `Saved local rating ${state.rating} stars` : ''}
        </span>
      </section>
    </div>
  );
}
