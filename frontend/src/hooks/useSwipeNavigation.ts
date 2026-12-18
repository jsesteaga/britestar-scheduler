import { useEffect, useRef, useState } from "react";

// A finger has to travel this far sideways, and clearly more sideways than
// up/down, before it counts as a swipe — so scrolling the day list never does.
const SWIPE_DISTANCE = 60;
const SWIPE_RATIO = 1.5;
// Trackpad: sideways wheel travel that counts as one swipe, and how long the
// wheel has to be quiet (momentum included) before another swipe can start.
const WHEEL_DISTANCE = 80;
const WHEEL_IDLE_MS = 250;
// …and never sooner than this after a step, however the events are spaced.
const WHEEL_LOCK_MS = 500;

/** Typing somewhere, or a dialog/menu is open: arrows and swipes aren't ours. */
function isBusyTarget(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : null;
  if (el?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return true;
  return !!document.querySelector("[role=dialog], [role=menu]");
}

/**
 * Step to the previous/next week (or month) by swiping: a horizontal finger
 * swipe on touch screens, a two-finger sideways swipe on a trackpad, or the
 * ← → keys. `step` gets -1 (back) or +1 (forward); `isBlocked` can veto
 * (e.g. while a press-and-hold drag is in progress). Pass the returned
 * `ref` to the area that should respond to swipes; `el` is that element.
 * (A callback ref, not useRef, so the listeners follow the area as it
 * mounts and unmounts — on phones it's only there on the Schedule tab.)
 */
export function useSwipeNavigation(step: (delta: -1 | 1) => void, isBlocked: () => boolean = () => false) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  // Always call the latest callbacks without re-attaching the listeners.
  const latest = useRef({ step, isBlocked });
  useEffect(() => {
    latest.current = { step, isBlocked };
  });

  useEffect(() => {
    if (!el) return;

    // ---- Touch ----
    let touch: { x: number; y: number } | null = null;
    function onTouchStart(e: TouchEvent) {
      touch =
        e.touches.length === 1 && !isBusyTarget(e.target) && !latest.current.isBlocked()
          ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
          : null; // two fingers = pinch zoom, not a swipe
    }
    function onTouchMove(e: TouchEvent) {
      // A press-and-hold drag lifted mid-gesture: that's a drag, not a swipe.
      if (e.touches.length > 1 || latest.current.isBlocked()) touch = null;
    }
    function onTouchEnd(e: TouchEvent) {
      const start = touch;
      touch = null;
      if (!start || latest.current.isBlocked()) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > SWIPE_RATIO * Math.abs(dy)) {
        latest.current.step(dx < 0 ? 1 : -1); // finger moves left → next
      }
    }
    function onTouchCancel() {
      touch = null;
    }

    // ---- Trackpad ----
    let wheelTotal = 0;
    let wheelUsed = false; // this gesture already moved a week
    let lastWheelAt = -Infinity;
    let wheelStepAt = -Infinity;
    function onWheel(e: WheelEvent) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // ordinary scrolling
      if (isBusyTarget(e.target) || latest.current.isBlocked()) return;
      // Ours now: keep the browser from treating it as back/forward.
      e.preventDefault();
      // e.timeStamp is when the input happened, not when we got to it — so
      // a slow re-render after a step doesn't look like the gesture ended
      // (which would let its momentum move a second week).
      const now = e.timeStamp;
      if (now - lastWheelAt > WHEEL_IDLE_MS && now - wheelStepAt > WHEEL_LOCK_MS) {
        wheelTotal = 0;
        wheelUsed = false;
      }
      lastWheelAt = now;
      if (wheelUsed) return;
      wheelTotal += e.deltaX;
      if (Math.abs(wheelTotal) > WHEEL_DISTANCE) {
        wheelUsed = true;
        wheelStepAt = now;
        latest.current.step(wheelTotal > 0 ? 1 : -1); // fingers move left → next
      }
    }

    // ---- Keys ----
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (isBusyTarget(e.target) || latest.current.isBlocked()) return;
      e.preventDefault();
      latest.current.step(e.key === "ArrowLeft" ? -1 : 1);
    }

    // Mac browsers turn a sideways trackpad swipe at the page edge into
    // back/forward; this stops that while the schedule is on screen.
    const root = document.documentElement;
    const previousOverscroll = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = "none";

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchCancel);
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overscrollBehaviorX = previousOverscroll;
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [el]);

  return { ref: setEl, el };
}

/**
 * Slide `el`'s content in from the side it's travelling toward (reuses the
 * .week-slide-* animations in index.css, which prefers-reduced-motion turns off).
 */
export function playSlide(el: HTMLElement | null, direction: -1 | 1) {
  if (!el) return;
  el.classList.remove("week-slide-next", "week-slide-prev");
  void el.offsetWidth; // restart the animation if it's already running
  el.classList.add(direction > 0 ? "week-slide-next" : "week-slide-prev");
}
