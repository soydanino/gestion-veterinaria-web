'use client';
/**
 * Formularios no controlados con validación y errores por campo.
 *
 *   <Form id="cita-form" className="form-grid" onSubmit={async (d, f) => {
 *     if (!d.mascotaId) return f.fail({ mascotaId: 'Selecciona la mascota.' });  // validación local
 *     await api.post('/citas', {...});                                          // si la API responde 400 con
 *     close();                                                                  // { errors: {campo: msg} } se pintan solos
 *   }}>
 *     <Field label="Mascota" name="mascotaId" type="select" options={…} required full />
 *   </Form>
 *   <button className="btn btn-primary" type="submit" form="cita-form">Guardar</button>
 *
 * `d` es un objeto con los valores (strings recortados; campos repetidos → array).
 */
import { createContext, FormEvent, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import { shake } from './anim';
import { useOverlay } from './overlay';

export type FormValues = Record<string, string | string[]>;
interface FormApi { fail: (errors: Record<string, string>) => void; form: HTMLFormElement; setBusy: (b: boolean) => void }
interface Ctx { errors: Record<string, string>; clear: (name: string) => void }
const FormCtx = createContext<Ctx>({ errors: {}, clear: () => {} });

export function readForm(form: HTMLFormElement): FormValues {
  const o: FormValues = {};
  new FormData(form).forEach((v, k) => {
    const val = typeof v === 'string' ? v.trim() : '';
    if (o[k] !== undefined) o[k] = ([] as string[]).concat(o[k], val);
    else o[k] = val;
  });
  return o;
}

export function Form({ id, className, onSubmit, children, busyRef }: {
  id: string; className?: string; children: ReactNode;
  onSubmit: (d: FormValues, f: FormApi) => unknown | Promise<unknown>;
  busyRef?: (busy: boolean) => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const ref = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const { toast } = useOverlay();

  const apply = useCallback((errs: Record<string, string>) => {
    setErrors(errs);
    const keys = Object.keys(errs);
    if (!keys.length) return;
    requestAnimationFrame(() => {
      const form = ref.current;
      if (!form) return;
      keys.forEach((k) => shake(form.querySelector(`[data-field="${CSS.escape(k)}"]`)));
      form.querySelector<HTMLElement>(`[name="${CSS.escape(keys[0])}"]`)?.focus();
    });
  }, []);

  const clear = useCallback((name: string) => setErrors((e) => {
    if (!e[name]) return e;
    const n = { ...e }; delete n[name]; return n;
  }), []);

  const handle = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    let failed = false;
    const setBusy = (b: boolean) => {
      busy.current = b;
      busyRef?.(b);
      document.querySelectorAll<HTMLButtonElement>(`button[type=submit][form="${id}"]`).forEach((btn) => { btn.disabled = b; });
    };
    const api: FormApi = { fail: (errs) => { failed = true; apply(errs); }, form, setBusy };
    setErrors({});
    setBusy(true);
    try {
      await onSubmit(readForm(form), api);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrs = Object.fromEntries(Object.entries(err.errors).filter(([k]) => form.querySelector(`[data-field="${CSS.escape(k)}"]`)));
        if (Object.keys(fieldErrs).length) apply(fieldErrs);
        else toast(err.message, 'err');
      } else {
        toast('Ocurrió un error inesperado.', 'err');
        console.error(err);
      }
    } finally {
      setBusy(false);
    }
    void failed;
  };

  return (
    <FormCtx.Provider value={{ errors, clear }}>
      <form id={id} ref={ref} className={className} noValidate onSubmit={handle}>{children}</form>
    </FormCtx.Provider>
  );
}

export type Option = string | { value: string | number; label: string; disabled?: boolean };

/**
 * Campo con etiqueta, ayuda y error. Sin `children` genera el control según `type`;
 * con `children` envuelve un control propio (debe tener el mismo `name`).
 */
export function Field({ label, name, type = 'text', defaultValue, options, required, placeholder, hint, full, children, onChange, inputProps, value }: {
  label: ReactNode; name: string; type?: 'text' | 'number' | 'date' | 'email' | 'tel' | 'password' | 'select' | 'textarea' | 'time';
  defaultValue?: string | number | null; value?: string | number; options?: Option[]; required?: boolean; placeholder?: string; hint?: ReactNode; full?: boolean;
  children?: ReactNode; onChange?: (value: string) => void;
  inputProps?: Record<string, unknown>;
}) {
  const { errors, clear } = useContext(FormCtx);
  const err = errors[name];
  const fid = `f-${name}`;
  const common = {
    name, id: fid, required, 'aria-invalid': !!err || undefined,
    onChange: (e: { target: { value: string } }) => { clear(name); onChange?.(e.target.value); },
    ...(value !== undefined ? { value } : { defaultValue: defaultValue ?? undefined }),
    ...inputProps,
  };
  let control: ReactNode = children;
  if (!children) {
    if (type === 'select') {
      control = (
        <select {...common}>
          {(options ?? []).map((o) => {
            const v = typeof o === 'object' ? String(o.value) : o, l = typeof o === 'object' ? o.label : o;
            return <option key={v} value={v} disabled={typeof o === 'object' && o.disabled}>{l}</option>;
          })}
        </select>
      );
    } else if (type === 'textarea') control = <textarea rows={3} placeholder={placeholder} {...common} />;
    else control = <input type={type} placeholder={placeholder} {...common} />;
  }
  return (
    <div className={`field${full ? ' full' : ''}${err ? ' has-err' : ''}`} data-field={name} onInput={() => clear(name)}>
      <label htmlFor={fid}>{label}{required ? <> <b>*</b></> : null}</label>
      {control}
      {hint ? <small className="hint">{hint}</small> : null}
      <small className="err">{err ?? ''}</small>
    </div>
  );
}

/** Pie estándar de formulario en modal: Cancelar + Guardar. */
export function FormFooter({ form, label = 'Guardar', icon = 'ph-floppy-disk' }: { form: string; label?: string; icon?: string }) {
  return (
    <>
      <button className="btn btn-ghost" type="button" data-close>Cancelar</button>
      <button className="btn btn-primary" type="submit" form={form}><i className={`ph-bold ${icon}`} />{label}</button>
    </>
  );
}

/** Convierte strings de formulario a número (o null si está vacío). */
export const num = (v: string | string[] | undefined) => (v === undefined || v === '' || Array.isArray(v) ? null : Number(v));
export const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? '' : v ?? '');
export const arr = (v: string | string[] | undefined) => (v === undefined || v === '' ? [] : ([] as string[]).concat(v));
