'use client';
/** Modales clínicos: atención, vacuna, examen de laboratorio y servicio de peluquería. */
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { addDays, fshort, today } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Cita } from '@/lib/types';
import { flashId } from '@/components/ui/anim';
import { Field, Form, FormFooter, arr, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';

const SELECCIONA = { value: '', label: 'Selecciona' };
const GROOM = ['Baño', 'Corte de pelo', 'Corte de uñas', 'Limpieza de oídos', 'Deslanado', 'Cepillado dental', 'Perfume y moño'];

/* ---------------- Atención clínica ---------------- */
function AtencionForm({ close, mascotaId, citaId }: { close: () => void; mascotaId?: number; citaId?: number }) {
  const { user } = useSession();
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const examenes = useApi<string[]>('/laboratorio/examenes');
  const cita = useApi<Cita>(citaId ? `/citas/${citaId}` : null).data;
  const mid0 = mascotaId ?? cita?.mascotaId;
  const [mid, setMid] = useState(mid0 ? String(mid0) : '');
  const [peso, setPeso] = useState<string | null>(null);
  const petPeso = mid ? L.pet(Number(mid)).peso : null;
  const pesoVal = peso ?? (petPeso != null ? String(petPeso) : '');
  const vetId = user?.rol === 'Veterinario' && user.profesionalId ? user.profesionalId : cita?.profesionalId;

  return (
    <Modal title="Registrar atención" subtitle="Se guarda en la historia clínica de la mascota" icon="ph-clipboard-text" size="md"
      footer={<FormFooter form="at-form" label="Guardar en historia clínica" />}>
      <Form id="at-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!d.mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!d.profesionalId) errs.profesionalId = 'Selecciona el veterinario.';
        if (d.peso && (Number(d.peso) <= 0 || Number(d.peso) > 120)) errs.peso = 'Peso entre 0.1 y 120 kg.';
        if (!d.motivo) errs.motivo = 'Describe el motivo.';
        if (!d.diagnostico) errs.diagnostico = 'Registra el diagnóstico.';
        if (!d.tratamiento) errs.tratamiento = 'Registra el tratamiento.';
        if (Object.keys(errs).length) return f.fail(errs);
        const examen = str(d.examen);
        await api.post('/atenciones', {
          mascotaId: num(d.mascotaId), profesionalId: num(d.profesionalId), ...(citaId ? { citaId } : {}),
          subtipo: str(d.subtipo), fecha: str(d.fecha) || today(), ...(d.peso ? { peso: num(d.peso) } : {}),
          motivo: d.motivo, diagnostico: d.diagnostico, tratamiento: d.tratamiento,
          examen: examen || 'Ninguno', hospitalizar: !!d.hosp,
        });
        const extra = [examen && examen !== 'Ninguno' ? `examen “${examen}” solicitado` : '', d.hosp ? 'hospitalización abierta' : ''].filter(Boolean);
        close(); refresh();
        toast(`Atención de ${L.pet(Number(d.mascotaId)).nombre} guardada${extra.length ? ' · ' + extra.join(', ') : ''}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" value={mid} options={L.petOptions()} onChange={(v) => { setMid(v); setPeso(null); }} required full />
        <Field label="Tipo de atención" name="subtipo" type="select" options={['Consulta general', 'Control', 'Urgencia']} />
        <Field label="Veterinario" name="profesionalId" type="select" defaultValue={vetId ?? ''} options={[SELECCIONA, ...L.vetOptions()]} required />
        <Field label="Peso actual (kg)" name="peso" type="number" value={pesoVal} onChange={setPeso} hint="Actualiza el peso de la mascota." inputProps={{ step: '0.1', min: '0.1' }} />
        <Field label="Fecha" name="fecha" type="date" defaultValue={today()} inputProps={{ max: today() }} />
        <Field label="Motivo de consulta" name="motivo" defaultValue={cita?.notas ?? ''} key={cita?.id ?? 'x'} required full placeholder="Ej. Vómito desde hace 2 días" />
        <Field label="Diagnóstico" name="diagnostico" type="textarea" required full />
        <Field label="Tratamiento y medicamentos" name="tratamiento" type="textarea" required full placeholder="Medicamento, dosis, frecuencia y duración" />
        <div className="form-section"><i className="ph-duotone ph-list-checks" />Órdenes</div>
        <Field label="Solicitar examen de laboratorio" name="examen" type="select" options={['Ninguno', ...(examenes.data ?? [])]} />
        <div className="field"><label>Hospitalización</label><label className="check"><input type="checkbox" name="hosp" value="1" />Ordenar hospitalización</label></div>
      </Form>
    </Modal>
  );
}

/** "Registrar atención clínica" (desde una cita o una mascota). */
export function useAtencionModal() {
  const { open } = useOverlay();
  return useCallback((preset: { mascotaId?: number; citaId?: number } = {}) => {
    void open((close) => <AtencionForm close={close} mascotaId={preset.mascotaId} citaId={preset.citaId} />);
  }, [open]);
}

/* ---------------- Vacuna ---------------- */
function VacunaForm({ close, mascotaId, vacuna }: { close: () => void; mascotaId?: number; vacuna?: string }) {
  const { user } = useSession();
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const catalogo = useApi<Record<string, string[]>>('/vacunas/catalogo').data;
  const [mid, setMid] = useState(mascotaId ? String(mascotaId) : '');
  const [fecha, setFecha] = useState(today());
  const [proxima, setProxima] = useState(addDays(today(), 365));
  const especie = mid ? L.pet(Number(mid)).especie : '';
  const lista = (especie && catalogo?.[especie]) || [];
  const opciones = lista.length ? lista : [{ value: '', label: 'Primero elige la mascota' }];

  return (
    <Modal title="Registrar vacuna" subtitle="La próxima dosis alimenta los recordatorios automáticos" icon="ph-syringe" size="md"
      footer={<FormFooter form="vac-form" label="Registrar vacuna" icon="ph-syringe" />}>
      <Form id="vac-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!d.mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!d.vacuna) errs.vacuna = 'Selecciona la vacuna.';
        if (!d.fecha) errs.fecha = 'Indica la fecha.'; else if (str(d.fecha) > today()) errs.fecha = 'No puede ser una fecha futura.';
        if (!d.proxima) errs.proxima = 'Indica la próxima dosis.'; else if (d.fecha && str(d.proxima) <= str(d.fecha)) errs.proxima = 'Debe ser posterior a la aplicación.';
        if (!d.lote) errs.lote = 'Registra el lote.';
        if (!d.profesionalId) errs.profesionalId = 'Selecciona el veterinario.';
        if (Object.keys(errs).length) return f.fail(errs);
        await api.post('/vacunas', { mascotaId: num(d.mascotaId), vacuna: d.vacuna, fecha: d.fecha, proxima: d.proxima, profesionalId: num(d.profesionalId), lote: d.lote });
        close(); refresh();
        toast(`${str(d.vacuna)} aplicada a ${L.pet(Number(d.mascotaId)).nombre} · próxima ${fshort(str(d.proxima))}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" value={mid} options={L.petOptions()} onChange={setMid} required full />
        <Field label="Vacuna" name="vacuna" type="select" options={opciones} defaultValue={vacuna && lista.includes(vacuna) ? vacuna : undefined} required full key={especie + (catalogo ? '1' : '0')} />
        <Field label="Fecha de aplicación" name="fecha" type="date" value={fecha} required inputProps={{ max: today() }}
          onChange={(v) => { setFecha(v); if (v) setProxima(addDays(v, 365)); }} />
        <Field label="Próxima dosis" name="proxima" type="date" value={proxima} onChange={setProxima} required hint="Por defecto, un año después." />
        <Field label="Lote" name="lote" required placeholder="Ej. RB-2450" />
        <Field label="Veterinario" name="profesionalId" type="select" defaultValue={user?.rol === 'Veterinario' ? user.profesionalId ?? '' : ''} options={[SELECCIONA, ...L.vetOptions()]} required />
      </Form>
    </Modal>
  );
}

/** "Registrar vacuna". `vacuna` preselecciona una del catálogo (botón "Aplicar"). */
export function useVacunaModal() {
  const { open } = useOverlay();
  return useCallback((preset: { mascotaId?: number; vacuna?: string } = {}) => {
    void open((close) => <VacunaForm close={close} mascotaId={preset.mascotaId} vacuna={preset.vacuna} />);
  }, [open]);
}

/* ---------------- Laboratorio ---------------- */
function LabForm({ close, mascotaId }: { close: () => void; mascotaId?: number }) {
  const { user } = useSession();
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const examenes = useApi<string[]>('/laboratorio/examenes').data ?? [];

  return (
    <Modal title="Solicitar examen" subtitle="Se envía al laboratorio aliado" icon="ph-flask" size="md"
      footer={<FormFooter form="lab-form" label="Solicitar" icon="ph-paper-plane-tilt" />}>
      <Form id="lab-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!d.mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!d.examen) errs.examen = 'Selecciona el examen.';
        if (!d.profesionalId) errs.profesionalId = 'Selecciona el veterinario.';
        if (Object.keys(errs).length) return f.fail(errs);
        await api.post('/laboratorio', { mascotaId: num(d.mascotaId), examen: d.examen, profesionalId: num(d.profesionalId), prioridad: d.prioridad, laboratorio: d.laboratorio });
        close(); refresh();
        toast(`${str(d.examen)} solicitado para ${L.pet(Number(d.mascotaId)).nombre}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" defaultValue={mascotaId ?? ''} options={L.petOptions()} required full />
        <Field label="Examen" name="examen" type="select" options={examenes} required />
        <Field label="Prioridad" name="prioridad" type="select" options={['Normal', 'Urgente']} />
        <Field label="Veterinario" name="profesionalId" type="select" defaultValue={user?.rol === 'Veterinario' ? user.profesionalId ?? '' : ''} options={[SELECCIONA, ...L.vetOptions()]} required />
        <Field label="Laboratorio" name="laboratorio" defaultValue="LabVet Aliado" inputProps={{ readOnly: true }} />
        <Field label="Observaciones" name="obs" type="textarea" full placeholder="Ayuno, muestra, sospecha clínica…" hint="Solo informativo: la API aún no guarda observaciones." />
      </Form>
    </Modal>
  );
}

/** "Solicitar examen de laboratorio". */
export function useLabModal() {
  const { open } = useOverlay();
  return useCallback((preset: { mascotaId?: number } = {}) => {
    void open((close) => <LabForm close={close} mascotaId={preset.mascotaId} />);
  }, [open]);
}

/* ---------------- Peluquería ---------------- */
function GroomForm({ close, citaId }: { close: () => void; citaId: number }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const cita = useApi<Cita>(`/citas/${citaId}`).data;
  const m = cita ? L.pet(cita.mascotaId) : null;

  return (
    <Modal title="Registrar servicio de peluquería" subtitle={cita && m ? `${m.nombre} · ${L.svc(cita.servicioId).nombre}` : undefined} icon="ph-scissors" size="md"
      footer={<FormFooter form="gr-form" label="Marcar como atendida" icon="ph-check" />}>
      <Form id="gr-form" className="form-grid" onSubmit={async (d, f) => {
        const servicios = arr(d.servicios);
        if (!servicios.length) return f.fail({ servicios: 'Marca al menos un servicio.' });
        await api.post(`/citas/${citaId}/peluqueria`, { servicios, comportamiento: d.comportamiento, observaciones: str(d.obs) });
        close(); refresh();
        toast(`Servicio de ${m?.nombre ?? 'la mascota'} registrado`);
        flashId(`appt-${citaId}`);
      }}>
        <Field label="Servicios realizados" name="servicios" full required>
          <div className="checks">
            {GROOM.map((g, i) => <label className="check" key={g}><input type="checkbox" name="servicios" value={g} defaultChecked={i === 0} />{g}</label>)}
          </div>
        </Field>
        <Field label="Comportamiento" name="comportamiento" type="select" options={['Tranquilo', 'Nervioso', 'Agresivo']} />
        <Field label="Observaciones" name="obs" placeholder="Ej. piel sensible en el lomo" />
      </Form>
    </Modal>
  );
}

/** "Registrar servicio de peluquería" para una cita de peluquería. */
export function useGroomModal() {
  const { open } = useOverlay();
  return useCallback((citaId: number) => { void open((close) => <GroomForm close={close} citaId={citaId} />); }, [open]);
}
