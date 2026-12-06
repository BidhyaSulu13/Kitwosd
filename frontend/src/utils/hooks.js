import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Safely write text to the browser clipboard without throwing in restricted contexts.
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard?.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Manage temporary "copied" feedback state with unmount-safe timer cleanup.
 */
export function useCopyFeedback(duration = 1800) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const triggerCopy = useCallback(
    async (text) => {
      await copyToClipboard(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), duration);
    },
    [duration]
  );

  return [copied, triggerCopy];
}

/**
 * Track whether window scroll exceeds a threshold with hysteresis to prevent flicker.
 */
export function useScrolled({ collapseAt = 32, expandAt = 12, enabled = true } = {}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let rafId = null;

    const syncScroll = () => {
      rafId = null;
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > expandAt : y > collapseAt));
    };

    syncScroll();
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(syncScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [collapseAt, expandAt, enabled]);

  return scrolled;
}

/**
 * Drive cursor-tracked CSS custom properties without causing React re-renders.
 */
export function usePointerSpotlight(xVar = '--mx', yVar = '--my', opacityVar = '--spot') {
  const ref = useRef(null);

  const onPointerMove = useCallback(
    (e) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty(xVar, `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty(yVar, `${(e.clientY - rect.top).toFixed(1)}px`);
      el.style.setProperty(opacityVar, '1');
    },
    [xVar, yVar, opacityVar]
  );

  const onPointerLeave = useCallback(() => {
    if (ref.current) {
      ref.current.style.setProperty(opacityVar, '0');
    }
  }, [opacityVar]);

  return [ref, onPointerMove, onPointerLeave];
}

/**
 * Lock body scroll, bind Escape key dismissal, and restore trigger focus for modals.
 */
export function useDialogBehavior(open, onClose, initialFocusRef = null) {
  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusId = requestAnimationFrame(() => {
      initialFocusRef?.current?.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [open, onClose, initialFocusRef]);
}
