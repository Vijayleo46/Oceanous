import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  suffix = '',
  decimals = 0,
  className = '',
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prevVal = useRef<number>(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      el.textContent = `${value.toFixed(decimals)}${suffix}`;
      prevVal.current = value;
      return;
    }

    const obj = { val: prevVal.current };
    const tween = gsap.to(obj, {
      val: value,
      duration: 0.65,
      ease: 'power3.out',
      onUpdate: () => {
        if (ref.current) {
          ref.current.textContent = `${obj.val.toFixed(decimals)}${suffix}`;
        }
      },
      onComplete: () => {
        prevVal.current = value;
      },
    });

    return () => {
      tween.kill();
    };
  }, [value, suffix, decimals]);

  return (
    <span ref={ref} className={`tabular-nums font-mono ${className}`}>
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
