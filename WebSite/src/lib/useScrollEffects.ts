import { useEffect, useState, type PointerEvent } from 'react';

export function supportsNativeScrollAnimations(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)')
  );
}

export function supportsNativeScrollTimeline(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: scroll()')
  );
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Coordinates scroll-reveal behavior:
 * - On browsers supporting CSS View Timelines (`animation-timeline: view()`),
 *   pure compositor-driven CSS rules handle the reveal with zero JS overhead.
 * - On older browsers, falls back to a lightweight IntersectionObserver that
 *   adds `.is-visible` once elements enter the viewport.
 */
export function useScrollReveal(deps: unknown[] = []): void {
  const depKey = deps
    .map((d) => (d === null || d === undefined ? '' : String(d)))
    .join('|');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    if (prefersReducedMotion()) {
      root.classList.remove('nh-reveal-js');
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    if (supportsNativeScrollAnimations()) {
      root.classList.remove('nh-reveal-js');
      return;
    }

    root.classList.add('nh-reveal-js');
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [depKey]);
}

/**
 * Updates CSS variables `--spot-x` / `--spot-y` on mouse hover for the
 * interactive electric-blue radial border/surface spotlight (zero React re-renders).
 */
export function handleSpotlightMove(e: PointerEvent<HTMLElement>): void {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
  el.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
}

/**
 * Smooth ease-out cubic counter for stats strip metrics.
 */
export function useCountUp(target: number, active: boolean, durationMs = 900): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, durationMs, target]);

  return value;
}
