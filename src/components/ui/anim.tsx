'use client';
/** Animaciones GSAP reutilizables (entrada de vistas, contadores, destello y hover delegado). */
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { money } from '@/lib/format';

gsap.registerPlugin(useGSAP);

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Anima la entrada de los elementos `.anim` dentro de root, los contadores [data-count] y las barras. */
export function enter(root: Element | null) {
  if (!root || reduced()) return;
  const items = root.querySelectorAll('.anim');
  if (items.length) gsap.from(items, { y: 22, opacity: 0, duration: 0.55, stagger: 0.045, ease: 'power3.out', clearProps: 'transform,opacity' });
  root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count), isMoney = el.dataset.money === '1', o = { v: 0 };
    gsap.to(o, { v: target, duration: 1.1, ease: 'power2.out', onUpdate: () => { el.textContent = isMoney ? money(Math.round(o.v)) : String(Math.round(o.v)); } });
  });
  root.querySelectorAll('.bar-fill').forEach((el) => gsap.from(el, { scaleX: 0, transformOrigin: 'left', duration: 0.9, ease: 'power3.out', delay: 0.2 }));
}

/** Destello coral para resaltar una fila o tarjeta recién creada/actualizada. */
export function flash(el: Element | null) {
  if (el) gsap.fromTo(el, { backgroundColor: '#FBE3D6' }, { backgroundColor: 'rgba(251,227,214,0)', duration: 1.6, ease: 'power1.out', clearProps: 'backgroundColor' });
}
/** Destella el elemento con ese id cuando ya esté en el DOM (tras revalidar datos). */
export function flashId(id: string) {
  let tries = 0;
  const tick = () => { const el = document.getElementById(id); if (el) flash(el); else if (tries++ < 20) setTimeout(tick, 100); };
  setTimeout(tick, 60);
}

/** Sacude un elemento (validación). */
export function shake(el: Element | null) {
  if (el) gsap.fromTo(el, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .3)' });
}

/**
 * Contenedor de vista: cuando `ready` pasa a true anima la entrada una sola vez
 * (las revalidaciones posteriores no vuelven a animar).
 */
export function View({ ready, children, className = 'view-inner' }: { ready: boolean; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  useEffect(() => {
    if (ready && !done.current) { done.current = true; enter(ref.current); }
  }, [ready]);
  return <div ref={ref} className={className} style={{ display: 'contents' }}>{children}</div>;
}

/** Hover con GSAP delegado al documento (igual que el prototipo). Montar una sola vez. */
export function GsapHover() {
  useEffect(() => {
    if (reduced()) return;
    const SEL = '.hv, .btn, .nav-item, .chip, .icon-btn, .day, .tab';
    const q = (el: Element, s: string) => el.querySelector(s);
    const hoverIn = (el: HTMLElement) => {
      if ((el as HTMLButtonElement).disabled) return;
      if (el.classList.contains('hv')) {
        gsap.to(el, { y: -5, boxShadow: '0 18px 36px rgba(19,58,56,.13)', duration: 0.3, ease: 'power2.out' });
        const ic = q(el, '.hv-ico'); if (ic) gsap.to(ic, { rotate: -8, scale: 1.12, duration: 0.35, ease: 'back.out(3)' });
      } else if (el.classList.contains('nav-item')) {
        const i = q(el, 'i'); if (i) gsap.to(i, { x: 3, scale: 1.12, duration: 0.25, ease: 'back.out(3)' });
      } else if (el.classList.contains('icon-btn')) {
        gsap.to(el, { scale: 1.1, duration: 0.2, ease: 'power2.out' });
      } else {
        gsap.to(el, { y: -2, scale: 1.03, duration: 0.2, ease: 'power2.out' });
        const i = q(el, 'i'); if (i && el.classList.contains('btn')) gsap.to(i, { rotate: 10, duration: 0.25 });
      }
    };
    const hoverOut = (el: HTMLElement) => {
      if (el.classList.contains('hv')) {
        gsap.to(el, { y: 0, boxShadow: '0 1px 2px rgba(19,58,56,.04)', duration: 0.35, ease: 'power2.out' });
        const ic = q(el, '.hv-ico'); if (ic) gsap.to(ic, { rotate: 0, scale: 1, duration: 0.3 });
      } else if (el.classList.contains('nav-item')) {
        const i = q(el, 'i'); if (i) gsap.to(i, { x: 0, scale: 1, duration: 0.25 });
      } else {
        gsap.to(el, { y: 0, scale: 1, duration: 0.25, ease: 'power2.out' });
        const i = q(el, 'i'); if (i && el.classList.contains('btn')) gsap.to(i, { rotate: 0, duration: 0.25 });
      }
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = (e.target as Element).closest<HTMLElement>(SEL);
      if (!el || el.contains(e.relatedTarget as Node)) return;
      hoverIn(el);
    };
    const out = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = (e.target as Element).closest<HTMLElement>(SEL);
      if (!el || el.contains(e.relatedTarget as Node)) return;
      hoverOut(el);
    };
    const down = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLButtonElement>('.btn');
      if (el && !el.disabled) gsap.fromTo(el, { scale: 0.96 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('pointerdown', down);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('pointerdown', down);
    };
  }, []);
  return null;
}
