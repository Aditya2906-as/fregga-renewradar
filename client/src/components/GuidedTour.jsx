import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const PAD = 8;      // breathing room around the highlighted element
const GAP = 14;     // space between the element and the card
const MARGIN = 12;  // minimum distance from the screen edges
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

// target = value of a data-tour="..." attribute on the page (null = centred welcome card)
const STEPS = [
  {
    target: null,
    title: 'Welcome to RenewRadar 👋',
    body: 'In about a minute you will learn how to track every subscription, see what renews soon, and find what is worth cancelling.',
    tip: 'Use the → and ← keys to move, or press Esc to skip.',
  },
  {
    target: 'form',
    title: '1. Add a subscription',
    body: 'Enter the name, cost, billing cycle and the date you were first charged. RenewRadar works out the next renewal date for you.',
    tip: 'Rate usage honestly: 1 means you barely use it, 5 means every day. This powers the cancel suggestions.',
  },
  {
    target: 'list',
    title: '2. Manage each one',
    body: 'Edit the details, Pause (stops counting it without deleting), Resume, Cancel (keeps the history) or Delete (permanent).',
    tip: 'Paused and cancelled subscriptions are left out of every total.',
  },
  {
    target: 'filters',
    title: '3. Find things fast',
    body: 'Search by name, filter by status or category, and sort by next renewal, highest cost, name or newest.',
    tip: 'Sorting by "Next renewal" shows what is about to charge you first.',
  },
  {
    target: 'insights',
    title: '4. Your money at a glance',
    body: 'See your monthly total, yearly projection, spend by category, and everything renewing in the next 30 days.',
    tip: 'Weekly, quarterly and yearly plans are converted to a monthly figure so you can compare them fairly.',
  },
  {
    target: 'review',
    title: '5. Worth reviewing',
    body: 'Subscriptions you rated 1 or 2 for usage appear here, with the money you could save each month.',
    tip: null,
  },
  {
    target: 'analyser',
    title: '6. AI Analyser',
    body: 'Press the button for a health score, plain-language advice, and a list of what to cancel, pause or review.',
    tip: 'Run it again after you change your subscriptions.',
  },
  {
    target: 'help',
    title: 'Need this again?',
    body: 'Click "How to use" any time to replay this tour.',
    tip: null,
  },
];

const sameSpot = (a, b) =>
  a === b ||
  (a && b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

const findTarget = (step) =>
  step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;

export default function GuidedTour({ open, onClose }) {
  const [index, setIndex] = useState(0);
  // spot = highlighted box (null means no target, so a centred card)
  // card = where the tooltip card goes. Starts off-screen until the first measurement.
  const [layout, setLayout] = useState({ spot: null, card: { top: -9999, left: -9999 } });
  const cardRef = useRef(null);
  const nextRef = useRef(null);

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  const close = useCallback(() => {
    setIndex(0);
    onClose();
  }, [onClose]);

  const next = useCallback(() => {
    if (isLast) close();
    else setIndex((i) => i + 1);
  }, [isLast, close]);

  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // 1. Bring the target into view whenever the step changes
  useEffect(() => {
    if (!open) return;
    const el = findTarget(step);
    if (!el) return;
    const tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
    el.scrollIntoView({ block: tall ? 'start' : 'center' });
  }, [open, step]);

  // 2. Re-measure on EVERY animation frame, so the spotlight can never drift
  //    (scrolling, resizing, data loading, animations, layout shifts all handled)
  useEffect(() => {
    if (!open) return undefined;
    let frame;

    const tick = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const el = findTarget(step);
      const r = el ? el.getBoundingClientRect() : null;
      const usable = r && (r.width > 0 || r.height > 0); // hidden elements fall back to a centred card

      const spot = usable
        ? {
            top: Math.round(r.top - PAD),
            left: Math.round(r.left - PAD),
            width: Math.round(r.width + PAD * 2),
            height: Math.round(r.height + PAD * 2),
          }
        : null;

      const c = cardRef.current?.getBoundingClientRect();
      let card = { top: -9999, left: -9999 };
      if (c) {
        if (!spot) {
          card = {
            top: Math.round((vh - c.height) / 2),
            left: Math.round((vw - c.width) / 2),
          };
        } else {
          let top = spot.top + spot.height + GAP;                       // 1st choice: below
          if (top + c.height > vh - MARGIN) top = spot.top - c.height - GAP; // 2nd: above
          if (top < MARGIN) top = vh - c.height - MARGIN;               // 3rd: dock at the bottom
          card = {
            top: Math.round(top),
            left: Math.round(clamp(spot.left, MARGIN, vw - c.width - MARGIN)),
          };
        }
      }

      // Only re-render when something actually moved
      setLayout((prev) =>
        sameSpot(prev.spot, spot) && prev.card.top === card.top && prev.card.left === card.left
          ? prev
          : { spot, card }
      );
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, step]);

  // 3. Keyboard shortcuts
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') back();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close, next, back]);

  // 4. Move focus to the primary button on every step
  useEffect(() => {
    if (open) nextRef.current?.focus({ preventScroll: true });
  }, [open, index]);

  if (!open) return null;

  // The portal puts the overlay directly under <body>, so no ancestor
  // (transform, animation, filter, overflow) can shift position: fixed.
  return createPortal(
    <div className="tour-root" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-blocker" />
      {layout.spot ? (
        <div className="tour-spot" style={layout.spot} />
      ) : (
        <div className="tour-dim" />
      )}

      <div className="tour-card" ref={cardRef} style={{ top: layout.card.top, left: layout.card.left }}>
        <div className="tour-top">
          <span className="tour-count">Step {index + 1} of {STEPS.length}</span>
          <button className="tour-skip" onClick={close}>Skip tour</button>
        </div>
        <div className="tour-bar"><span style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} /></div>

        <h2 id="tour-title">{step.title}</h2>
        <p>{step.body}</p>
        {step.tip && <p className="tour-tip"><strong>Tip:</strong> {step.tip}</p>}

        <div className="tour-actions">
          <button onClick={back} disabled={index === 0}>Back</button>
          <button ref={nextRef} className="btn-primary" onClick={next}>{isLast ? 'Finish' : 'Next'}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}