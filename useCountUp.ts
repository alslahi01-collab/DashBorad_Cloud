import { useEffect, useRef, useState } from 'react';

/**
 * Animates a number from its previous value to the new one.
 * Respects prefers-reduced-motion and the `enabled` flag, and jumps straight to the value when either applies.
 */
export function useCountUp(target: number | null, enabled: boolean, durationMs = 600): number {
  const [shown, setShown] = useState<number>(target ?? 0);
  const current = useRef<number>(target ?? 0);

  useEffect(() => {
    if (target === null) return;
    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || reduce || current.current === target) {
      current.current = target;
      setShown(target);
      return;
    }
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * eased;
      current.current = v;
      setShown(v);
      if (p < 1) frame = requestAnimationFrame(tick);
      else current.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, enabled, durationMs]);

  return shown;
}
