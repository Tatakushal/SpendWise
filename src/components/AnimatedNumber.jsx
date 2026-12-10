import { useEffect, useRef, useState } from 'react';
import { usePrivacy } from '../context/PrivacyContext';

/**
 * Smoothly animates numeric values (scores, net worth, runway, targets)
 * whenever the target value changes.
 */
export default function AnimatedNumber({
  value = 0,
  duration = 550,
  decimals = 0,
  prefix = '',
  suffix = '',
  formatLocale = true,
  sensitive = true,
  className = '',
}) {
  const { privacyMode } = usePrivacy();
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const start = prevRef.current;
    const end = numericTarget;
    if (start === end) return;

    let rafId;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, duration]);

  const rounded =
    decimals > 0 ? Number(display.toFixed(decimals)) : Math.round(display);

  const formatted = formatLocale
    ? rounded.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : String(rounded);

  if (privacyMode && sensitive) {
    return <span className={`tabular-nums tracking-wider ${className}`}>•••••</span>;
  }

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
