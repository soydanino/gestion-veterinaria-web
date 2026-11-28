'use client';
/**
 * Modales y toasts (reemplazan alert/confirm). Uso:
 *
 *   const { open, confirm, info, toast } = useOverlay();
 *   open((close) => <MiFormulario onDone={close} />);          // abre un modal con contenido propio
 *   if (await confirm({ title: '¿Cancelar?', danger: true })) …
 *   toast('Cita programada');                                  // 'ok' | 'warn' | 'err' | 'info'
 *
 * El contenido del modal debe envolverse en <Modal title=… icon=… footer=…>.
 * Cualquier botón con el atributo data-close dentro del modal lo cierra.
 */
import { createContext, ReactNode, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { reduced } from './anim';

type ToastType = 'ok' | 'warn' | 'err' | 'info';
interface Entry { id: number; render: (close: (r?: unknown) => void) => ReactNode; resolve: (r: unknown) => void }
interface ConfirmOpts { title?: string; message?: ReactNode; confirmText?: string; cancelText?: string; danger?: boolean; icon?: string }
interface InfoOpts { title: string; message: ReactNode; icon?: string; tone?: '' | 'success' | 'warn' | 'danger'; okText?: string }
interface Overlay {
  open: <T = unknown>(render: (close: (r?: T) => void) => ReactNode) => Promise<T | undefined>;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  info: (o: InfoOpts) => Promise<void>;
  toast: (msg: ReactNode, type?: ToastType) => void;
}

const OverlayCtx = createContext<Overlay | null>(null);
interface EntryCtxValue { requestClose: (r?: unknown) => void; register: (fn: () => Promise<void>) => void; index: number }
const EntryCtx = createContext<EntryCtxValue | null>(null);

let seq = 0;

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [toasts, setToasts] = useState<{ id: number; msg: ReactNode; type: ToastType }[]>([]);
  // true solo en el cliente (el portal necesita document.body)
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const remove = useCallback((id: number) => setEntries((e) => e.filter((x) => x.id !== id)), []);

  const open = useCallback<Overlay['open']>((render) => new Promise((resolve) => {
    const id = ++seq;
    setEntries((e) => [...e, { id, render: render as Entry['render'], resolve: resolve as Entry['resolve'] }]);
  }), []);

  const toast = useCallback<Overlay['toast']>((msg, type = 'ok') => {
    const id = ++seq;
    setToasts((t) => [...t, { id, msg, type }]);
  }, []);

  const confirm = useCallback<Overlay['confirm']>((o) => open<boolean>((close) => (
    <Modal title={o.title ?? '¿Confirmar?'} icon={o.icon ?? (o.danger ? 'ph-warning-octagon' : 'ph-question')} size="sm" tone={o.danger ? 'danger' : ''}
      footer={<><button className="btn btn-ghost" data-close>{o.cancelText ?? 'Cancelar'}</button>
        <button className={`btn ${o.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)} autoFocus>{o.confirmText ?? 'Confirmar'}</button></>}>
      <div className="modal-msg">{o.message}</div>
    </Modal>
  )).then((r) => r === true), [open]);

  const info = useCallback<Overlay['info']>((o) => open((close) => (
    <Modal title={o.title} icon={o.icon ?? 'ph-info'} size="sm" tone={o.tone ?? ''}
      footer={<button className="btn btn-primary" onClick={() => close()} autoFocus>{o.okText ?? 'Entendido'}</button>}>
      <div className="modal-msg">{o.message}</div>
    </Modal>
  )).then(() => undefined), [open]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', entries.length > 0);
  }, [entries.length]);

  const value = useMemo(() => ({ open, confirm, info, toast }), [open, confirm, info, toast]);

  return (
    <OverlayCtx.Provider value={value}>
      {children}
      {mounted && createPortal(
        <>
          <div id="modal-root">
            {entries.map((e, i) => <EntryHost key={e.id} entry={e} index={i} onRemoved={remove} />)}
          </div>
          <div id="toast-root" aria-live="polite">
            {toasts.map((t) => <Toast key={t.id} {...t} onDone={() => setToasts((x) => x.filter((y) => y.id !== t.id))} />)}
          </div>
        </>, document.body)}
    </OverlayCtx.Provider>
  );
}

/** Estado mutable por modal (animación de salida registrada por <Modal> y bandera de cierre). */
const entryStates = new Map<number, { out: (() => Promise<void>) | null; closing: boolean }>();
const entryState = (id: number) => {
  let st = entryStates.get(id);
  if (!st) { st = { out: null, closing: false }; entryStates.set(id, st); }
  return st;
};

function EntryHost({ entry, index, onRemoved }: { entry: Entry; index: number; onRemoved: (id: number) => void }) {
  const requestClose = useCallback(async (r?: unknown) => {
    const st = entryState(entry.id);
    if (st.closing) return;
    st.closing = true;
    entry.resolve(r);
    if (st.out) await st.out();
    entryStates.delete(entry.id);
    onRemoved(entry.id);
  }, [entry, onRemoved]);
  const ctx = useMemo(() => ({ requestClose, register: (fn: () => Promise<void>) => { entryState(entry.id).out = fn; }, index }), [requestClose, index, entry.id]);
  return <EntryCtx.Provider value={ctx}>{entry.render(requestClose)}</EntryCtx.Provider>;
}

/** Marco visual del modal. Debe usarse dentro de una función pasada a open(). */
export function Modal({ title, subtitle, icon = 'ph-paw-print', size = 'md', tone = '', footer, locked = false, children }: {
  title: ReactNode; subtitle?: ReactNode; icon?: string; size?: 'sm' | 'md' | 'lg'; tone?: '' | 'success' | 'warn' | 'danger';
  footer?: ReactNode; locked?: boolean; children: ReactNode;
}) {
  const ctx = useContext(EntryCtx);
  if (!ctx) throw new Error('<Modal> debe abrirse con useOverlay().open()');
  const wrap = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<Element | null>(null);
  const lockedRef = useRef(locked);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

  useLayoutEffect(() => {
    prevFocus.current = document.activeElement;
    const m = modal.current!, b = backdrop.current!;
    const sheet = window.matchMedia('(max-width: 680px)').matches;
    if (!reduced()) {
      gsap.fromTo(b, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      if (sheet) gsap.fromTo(m, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: 'power3.out' });
      else gsap.fromTo(m, { y: 40, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.5)' });
      const items = m.querySelectorAll('.modal-body > *, .modal-body .field, .modal-body .stagger');
      if (items.length) gsap.from(items, { y: 14, opacity: 0, duration: 0.4, stagger: 0.035, delay: 0.12, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
    ctx.register(() => new Promise<void>((res) => {
      if (reduced()) return res();
      if (sheet) gsap.to(m, { yPercent: 100, duration: 0.28, ease: 'power2.in' });
      else gsap.to(m, { y: 24, scale: 0.96, opacity: 0, duration: 0.25, ease: 'power2.in' });
      gsap.to(b, { opacity: 0, duration: 0.3, onComplete: () => res() });
    }));
    const t = setTimeout(() => {
      if (m.contains(document.activeElement)) return;
      const f = m.querySelector<HTMLElement>('input:not([type=hidden]):not([readonly]):not([type=checkbox]), select, textarea');
      if (f && !sheet) f.focus();
      else m.querySelector<HTMLElement>('.modal-foot .btn-primary, .modal-foot .btn-danger')?.focus();
    }, 90);
    return () => {
      clearTimeout(t);
      (prevFocus.current as HTMLElement | null)?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || lockedRef.current) return;
      const all = document.querySelectorAll('#modal-root .modal-wrap');
      if (all[all.length - 1] === wrap.current) ctx.requestClose(undefined);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ctx]);

  const titleId = useId();
  return (
    <div className="modal-wrap" ref={wrap} onClick={(e) => {
      const t = e.target as Element;
      if (t.closest('[data-close]') && !lockedRef.current) ctx.requestClose(undefined);
      else if (t === backdrop.current && !lockedRef.current) ctx.requestClose(undefined);
    }}>
      <div className="modal-backdrop" ref={backdrop} />
      <div className={`modal modal-${size} ${tone ? 'modal-' + tone : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={modal}>
        <header className="modal-head">
          <div className="modal-ico"><i className={`ph-duotone ${icon}`} /></div>
          <div className="modal-titles"><h3 id={titleId}>{title}</h3>{subtitle ? <p>{subtitle}</p> : null}</div>
          {!locked && <button className="icon-btn modal-x" data-close aria-label="Cerrar"><i className="ph ph-x" /></button>}
        </header>
        <div className="modal-body">{children}</div>
        {footer ? <footer className="modal-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}
const noopSubscribe = () => () => {};

/** Cierra el modal actual desde cualquier componente hijo. */
export function useModalClose() {
  const ctx = useContext(EntryCtx);
  return ctx?.requestClose ?? (() => {});
}

function Toast({ msg, type, onDone }: { msg: ReactNode; type: ToastType; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const mobile = window.matchMedia('(max-width: 1000px)').matches;
    gsap.fromTo(el, mobile ? { y: 30, opacity: 0 } : { x: 60, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.7)' });
    const t = setTimeout(() => gsap.to(el, { ...(mobile ? { y: 30 } : { x: 60 }), opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: onDone }), 3400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const icon = { ok: 'ph-check-circle', warn: 'ph-warning', err: 'ph-x-circle', info: 'ph-info' }[type];
  return <div ref={ref} className={`toast toast-${type}`} role="status"><i className={`ph-duotone ${icon}`} /><span>{msg}</span></div>;
}

export function useOverlay() {
  const o = useContext(OverlayCtx);
  if (!o) throw new Error('useOverlay debe usarse dentro de <OverlayProvider>');
  return o;
}
