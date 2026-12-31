import gsap from 'gsap';
import { useEffect, type RefObject } from 'react';

/**
 * Attaches cohesive GSAP entrance choreography and tactile hover effects
 * to all marked elements within a page container:
 *  - [data-gsap="hero"]  : hero headline / lead staggered reveal
 *  - [data-gsap="card"]  : crisp elevated card reveal
 *  - [data-gsap-hover="card"] : smooth lift & crisp sheen on hover
 *  - [data-gsap-hover="btn"]  : pill button lift + [data-gsap="arrow"] glide
 */
export function useGsapPage(ref: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cleanups: Array<() => void> = [];

    const ctx = gsap.context(() => {
      if (!prefersReduced) {
        const heroes = root.querySelectorAll('[data-gsap="hero"]');
        if (heroes.length > 0) {
          gsap.fromTo(
            heroes,
            { opacity: 0.85, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.34,
              stagger: 0.04,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            },
          );
        }

        const cards = root.querySelectorAll('[data-gsap="card"]');
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { opacity: 0.82, y: 14, scale: 0.99 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.36,
              stagger: 0.04,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            },
          );
        }

        // Tactile hover lift for cards
        const hoverCards = root.querySelectorAll<HTMLElement>('[data-gsap-hover="card"]');
        hoverCards.forEach((card) => {
          const onEnter = () => {
            gsap.to(card, {
              y: -4,
              duration: 0.28,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          };
          const onLeave = () => {
            gsap.to(card, {
              y: 0,
              duration: 0.36,
              ease: 'power3.out',
              overwrite: 'auto',
            });
          };
          card.addEventListener('pointerenter', onEnter);
          card.addEventListener('pointerleave', onLeave);
          cleanups.push(() => {
            card.removeEventListener('pointerenter', onEnter);
            card.removeEventListener('pointerleave', onLeave);
          });
        });

        // Tactile hover micro-lift & diagonal arrow glide for pill CTAs
        const hoverBtns = root.querySelectorAll<HTMLElement>('[data-gsap-hover="btn"]');
        hoverBtns.forEach((btn) => {
          const arrow = btn.querySelector<HTMLElement>('[data-gsap="arrow"]');
          const onEnter = () => {
            gsap.to(btn, {
              y: -2,
              scale: 1.02,
              duration: 0.22,
              ease: 'power2.out',
              overwrite: 'auto',
            });
            if (arrow) {
              gsap.to(arrow, {
                x: 3,
                y: -2,
                duration: 0.22,
                ease: 'power2.out',
                overwrite: 'auto',
              });
            }
          };
          const onLeave = () => {
            gsap.to(btn, {
              y: 0,
              scale: 1,
              duration: 0.28,
              ease: 'power3.out',
              overwrite: 'auto',
            });
            if (arrow) {
              gsap.to(arrow, {
                x: 0,
                y: 0,
                duration: 0.28,
                ease: 'power3.out',
                overwrite: 'auto',
              });
            }
          };
          btn.addEventListener('pointerenter', onEnter);
          btn.addEventListener('pointerleave', onLeave);
          cleanups.push(() => {
            btn.removeEventListener('pointerenter', onEnter);
            btn.removeEventListener('pointerleave', onLeave);
          });
        });
      }
    }, root);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
