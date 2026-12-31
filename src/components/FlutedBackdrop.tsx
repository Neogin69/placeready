import gsap from 'gsap';
import { useEffect, useRef } from 'react';

const RIBS = Array.from({ length: 14 }, (_, i) => i);

/**
 * Architectural vertical fluted glass backdrop with subtle analog film grain.
 * Dark mode: Deep obsidian fading into Teal-Emerald vertical glass columns.
 * Light mode: Crisp alabaster flowing into Cobalt-Azure vertical glass columns.
 * Animated gently with GSAP plus subtle pointer-follow parallax refraction.
 */
export function FlutedBackdrop({ intense = false }: { intense?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    let removeMove: (() => void) | undefined;

    const ctx = gsap.context(() => {
      // Gentle living wave across fluted glass ribs
      const ribs = el.querySelectorAll<HTMLElement>('.fluted-rib');
      gsap.to(ribs, {
        scaleY: () => gsap.utils.random(0.96, 1.05),
        opacity: () => gsap.utils.random(0.78, 1),
        duration: () => gsap.utils.random(3.2, 5.4),
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: { each: 0.18, from: 'end' },
      });

      // Soft drift on the underlying light field
      const field = el.querySelector('.fluted-field');
      if (field) {
        gsap.to(field, {
          xPercent: -2.5,
          yPercent: 1.5,
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      // Pointer-follow parallax refraction across the glass plane
      const ribsWrap = el.querySelector<HTMLElement>('.fluted-ribs-wrap');
      if (ribsWrap && field) {
        const xRibs = gsap.quickTo(ribsWrap, 'x', { duration: 1.1, ease: 'power3.out' });
        const xField = gsap.quickTo(field, 'x', { duration: 1.5, ease: 'power3.out' });
        const yField = gsap.quickTo(field, 'y', { duration: 1.5, ease: 'power3.out' });

        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          xRibs(nx * -22);
          xField(nx * 36);
          yField(ny * 20);
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        removeMove = () => window.removeEventListener('pointermove', onMove);
      }
    }, el);

    return () => {
      removeMove?.();
      ctx.revert();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fluted-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Underlying rich directional color light field */}
      <div
        className={`fluted-field absolute -inset-[10%] transition-opacity duration-500 ${
          intense ? 'opacity-100' : 'opacity-70 dark:opacity-60'
        }`}
      />

      {/* Sculptural vertical fluted glass columns on the right & across canvas */}
      <div
        className={`fluted-ribs-wrap absolute inset-y-0 right-0 flex w-full sm:w-[78%] lg:w-[68%] transition-opacity duration-500 ${
          intense ? 'opacity-100' : 'opacity-75 dark:opacity-65'
        }`}
      >
        {RIBS.map((idx) => (
          <div
            key={idx}
            className="fluted-rib flex-1 h-full origin-bottom"
            style={{
              opacity: Math.min(1, 0.28 + (idx / RIBS.length) * 0.72),
            }}
          />
        ))}
      </div>

      {/* Left readability scrim so text & inputs always have crisp contrast */}
      <div className="fluted-scrim absolute inset-0" />

      {/* Fine tactile analog film grain overlay */}
      <div className="fluted-grain absolute inset-0" />
    </div>
  );
}
