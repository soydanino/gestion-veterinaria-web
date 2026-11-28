'use client';
/** Modales de propietario y mascota (portados de ownerModal / petModal del prototipo). */
import { ReactNode, useCallback, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useApi, useRefresh } from '@/lib/data';
import { today } from '@/lib/format';
import type { Mascota, Propietario } from '@/lib/types';
import { flashId } from '@/components/ui/anim';
import { Field, Form, FormFooter, FormValues, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';

/** La vista de Mascotas escucha este evento para cambiar de pestaña tras crear algo. */
export const PET_TAB_EVENT = 'gv:pet-tab';
const setPetTab = (tab: 'mascotas' | 'propietarios') => window.dispatchEvent(new CustomEvent(PET_TAB_EVENT, { detail: tab }));

type Errs = Record<string, string>;

function validateOwner(d: FormValues): Errs {
  const e: Errs = {};
  const nombre = str(d.nombre), doc = str(d.documento), tel = str(d.telefono), correo = str(d.correo);
  if (!nombre || nombre.length < 3) e.nombre = 'Escribe el nombre completo.';
  if (!/^\d{5,15}$/.test(doc)) e.documento = 'Solo números, entre 5 y 15 dígitos.';
  if (tel && !/^[\d\s+]{7,15}$/.test(tel)) e.telefono = 'Teléfono no válido.';
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) e.correo = 'Correo no válido.';
  return e;
}

function validatePet(d: FormValues, prefix = ''): Errs {
  const e: Errs = {};
  const nac = str(d[prefix + 'nacimiento']);
  if (!str(d[prefix + 'nombre'])) e[prefix + 'nombre'] = 'Escribe el nombre.';
  if (!str(d[prefix + 'raza'])) e[prefix + 'raza'] = 'Escribe la raza (o “Criollo”).';
  if (!nac) e[prefix + 'nacimiento'] = 'Indica la fecha de nacimiento.';
  else if (nac > today()) e[prefix + 'nacimiento'] = 'La fecha no puede ser futura.';
  const peso = Number(str(d[prefix + 'peso']));
  if (!peso || peso <= 0 || peso > 120) e[prefix + 'peso'] = 'Peso entre 0.1 y 120 kg.';
  return e;
}

const petBody = (d: FormValues, prefix: string) => ({
  nombre: str(d[prefix + 'nombre']), especie: str(d[prefix + 'especie']), raza: str(d[prefix + 'raza']), sexo: str(d[prefix + 'sexo']),
  nacimiento: str(d[prefix + 'nacimiento']), peso: num(d[prefix + 'peso']), color: str(d[prefix + 'color']),
});

/** Campos de la mascota (con prefijo opcional para el formulario de propietario). */
function PetFields({ p, prefix = '' }: { p?: Partial<Mascota>; prefix?: string }): ReactNode {
  return (
    <>
      <Field label="Nombre de la mascota" name={prefix + 'nombre'} defaultValue={p?.nombre} required={!prefix} placeholder="Ej. Luna" />
      <Field label="Especie" name={prefix + 'especie'} type="select" defaultValue={p?.especie || 'Perro'} options={['Perro', 'Gato', 'Otro']} />
      <Field label="Raza" name={prefix + 'raza'} defaultValue={p?.raza} placeholder="Ej. Criollo" />
      <Field label="Sexo" name={prefix + 'sexo'} type="select" defaultValue={p?.sexo || 'Hembra'} options={['Hembra', 'Macho']} />
      <Field label="Fecha de nacimiento" name={prefix + 'nacimiento'} type="date" defaultValue={p?.nacimiento} inputProps={{ max: today() }} />
      <Field label="Peso (kg)" name={prefix + 'peso'} type="number" defaultValue={p?.peso} inputProps={{ step: '0.1', min: '0.1' }} />
      <Field label="Color del pelaje" name={prefix + 'color'} hint="Se usa en el avatar de la mascota.">
        <input type="color" name={prefix + 'color'} id={`f-${prefix}color`} defaultValue={p?.color || '#C79A6B'} />
      </Field>
    </>
  );
}

/** Convierte los errores `mascota.campo` de la API a los nombres `p_campo` del formulario. */
function remap(err: unknown): Errs | null {
  if (!(err instanceof ApiError)) return null;
  const out: Errs = {};
  for (const [k, v] of Object.entries(err.errors)) out[k.startsWith('mascota.') ? 'p_' + k.slice(8) : k] = v;
  return Object.keys(out).length ? out : null;
}

function OwnerForm({ id, close }: { id?: number; close: (r?: boolean) => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const { data: owners, error } = useApi<Propietario[]>('/propietarios');
  const o = id ? owners?.find((x) => x.id === id) : undefined;
  const [tel, setTel] = useState(o?.telefono ?? '');
  const [mail, setMail] = useState(o?.correo ?? '');
  const noContact = !tel.trim() && !mail.trim();
  if (id && !o) return <Modal title="Editar propietario" icon="ph-user-plus" size="lg"><p>{error ? 'No se pudo cargar el propietario.' : 'Cargando…'}</p></Modal>;

  return (
    <Modal title={id ? 'Editar propietario' : 'Registrar propietario'} subtitle={id ? o?.nombre : 'Datos de contacto y primera mascota'} icon="ph-user-plus" size="lg"
      footer={<FormFooter form="owner-form" label={id ? 'Guardar cambios' : 'Registrar'} />}>
      <Form id="owner-form" className="form-grid" onSubmit={async (d, f) => {
        let errs = validateOwner(d);
        const withPet = !id && !!str(d.p_nombre);
        if (withPet) errs = { ...errs, ...validatePet(d, 'p_') };
        if (Object.keys(errs).length) return f.fail(errs);
        const data = { nombre: str(d.nombre), documento: str(d.documento), telefono: str(d.telefono), correo: str(d.correo), direccion: str(d.direccion) };
        try {
          if (id) await api.patch(`/propietarios/${id}`, data);
          else await api.post('/propietarios', withPet ? { ...data, mascota: petBody(d, 'p_') } : data);
        } catch (err) {
          const m = remap(err);
          if (m) return f.fail(m);
          throw err;
        }
        close(true);
        if (id) toast(`Propietario ${data.nombre} actualizado`);
        else {
          toast(`${data.nombre} registrado${withPet ? ` con ${str(d.p_nombre)}` : ''}`);
          setPetTab(withPet ? 'mascotas' : 'propietarios');
        }
        await refresh();
        if (id) flashId(`owner-${id}`);
      }}>
        <div className="form-section"><i className="ph-duotone ph-user" />Propietario</div>
        <Field label="Nombre completo" name="nombre" defaultValue={o?.nombre} required placeholder="Ej. María Fernanda López" />
        <Field label="Documento (CC)" name="documento" defaultValue={o?.documento} required placeholder="Solo números" inputProps={{ inputMode: 'numeric' }} />
        <Field label="Teléfono" name="telefono" defaultValue={o?.telefono} placeholder="300 000 0000" inputProps={{ inputMode: 'tel' }} onChange={setTel} />
        <Field label="Correo electrónico" name="correo" type="email" defaultValue={o?.correo} placeholder="nombre@correo.com" onChange={setMail} />
        <Field label="Dirección" name="direccion" defaultValue={o?.direccion} full placeholder="Calle, número, barrio" />
        {noContact && <div className="note warn"><i className="ph-duotone ph-warning" />Sin teléfono ni correo el propietario no recibirá recordatorios de citas ni de vacunas.</div>}
        {!id && (
          <>
            <div className="form-section"><i className="ph-duotone ph-paw-print" />Primera mascota <small style={{ fontFamily: 'var(--f-body)', color: 'var(--muted)', fontWeight: 600 }}>(opcional)</small></div>
            <PetFields prefix="p_" />
          </>
        )}
      </Form>
    </Modal>
  );
}

/** Abre el modal "Registrar/Editar propietario" (con mascota opcional al crear). */
export function useOwnerModal() {
  const { open } = useOverlay();
  return useCallback((id?: number) => { open<boolean>((close) => <OwnerForm id={id} close={close} />); }, [open]);
}

function PetForm({ id, propietarioId, close }: { id?: number; propietarioId?: number; close: (r?: boolean) => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const { data: owners } = useApi<Propietario[]>('/propietarios');
  const { data: pets, error } = useApi<Mascota[]>('/mascotas');
  const p = id ? pets?.find((x) => x.id === id) : undefined;
  if (!owners || (id && !p)) return <Modal title={id ? 'Editar mascota' : 'Agregar mascota'} icon="ph-paw-print" size="lg"><p>{error ? 'No se pudo cargar la mascota.' : 'Cargando…'}</p></Modal>;
  const options = [{ value: '', label: 'Selecciona un propietario' }].concat(
    [...owners].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((o) => ({ value: String(o.id), label: `${o.nombre} · CC ${o.documento}` })));

  return (
    <Modal title={id ? `Editar a ${p!.nombre}` : 'Agregar mascota'} subtitle="Datos básicos de la mascota" icon="ph-paw-print" size="lg"
      footer={<FormFooter form="pet-form" />}>
      <Form id="pet-form" className="form-grid" onSubmit={async (d, f) => {
        const errs = validatePet(d);
        if (!d.propietarioId) errs.propietarioId = 'Selecciona el propietario.';
        if (Object.keys(errs).length) return f.fail(errs);
        const body = { ...petBody(d, ''), propietarioId: Number(d.propietarioId) };
        const saved = id ? await api.patch<Mascota>(`/mascotas/${id}`, body) : await api.post<Mascota>('/mascotas', body);
        close(true);
        if (id) toast(`Datos de ${body.nombre} actualizados`);
        else {
          toast(`${body.nombre} agregada a ${owners.find((o) => o.id === body.propietarioId)?.nombre ?? 'su propietario'}`);
          setPetTab('mascotas');
        }
        await refresh();
        flashId(`pet-${saved.id}`);
      }}>
        <Field label="Propietario" name="propietarioId" type="select" defaultValue={String(p?.propietarioId ?? propietarioId ?? '')} options={options} required full />
        <PetFields p={p} />
      </Form>
    </Modal>
  );
}

/** Abre el modal "Agregar/Editar mascota". */
export function usePetModal() {
  const { open } = useOverlay();
  return useCallback((preset: { id?: number; propietarioId?: number } = {}) => {
    open<boolean>((close) => <PetForm id={preset.id} propietarioId={preset.propietarioId} close={close} />);
  }, [open]);
}
