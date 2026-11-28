'use client';
/** Modal de programar / reprogramar cita y cancelación (portado de citaModal del prototipo). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import useSWR from 'swr';
import { api, qs } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { useSession } from '@/lib/session';
import { fdate, fshort, money, today } from '@/lib/format';
import type { Cita, Mascota, Servicio, Slot } from '@/lib/types';
import { flashId, reduced } from '@/components/ui/anim';
import { Field, Form, FormFooter } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';

export interface CitaPreset { citaId?: number; mascotaId?: number; tipo?: 'clinico' | 'peluqueria'; servicioId?: number; fecha?: string }

/** Día seleccionado en la vista Citas (se comparte con el modal para sugerir la fecha y saltar al día creado). */
export const CITAS_DAY_KEY = 'gv_citas_day';
export const CITAS_DAY_EVENT = 'gv:citas-day';

const sel = (v: string) => (v === '' ? 0 : Number(v));

function CitaForm({ preset, close }: { preset: CitaPreset; close: (r?: boolean) => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const { user, sede: sessionSede } = useSession();
  const L = useLookups();
  const editId = preset.citaId;
  const tipo = preset.tipo ?? null;
  const ed = useApi<Cita>(editId ? `/citas/${editId}` : null);

  const [ready, setReady] = useState(!editId);
  const [mascotaId, setMascotaId] = useState(preset.mascotaId ? String(preset.mascotaId) : '');
  const [sedeRaw, setSedeRaw] = useState(sessionSede !== 'all' ? String(sessionSede) : '');
  const [servicioRaw, setServicioRaw] = useState(preset.servicioId ? String(preset.servicioId) : '');
  const [profRaw, setProfRaw] = useState('');
  const [fecha, setFecha] = useState(() => {
    if (preset.fecha) return preset.fecha;
    const saved = typeof window !== 'undefined' ? window.sessionStorage.getItem(CITAS_DAY_KEY) : null;
    return saved && saved >= today() ? saved : today();
  });
  const [horaRaw, setHoraRaw] = useState('');
  const [notas, setNotas] = useState('');

  // Reprogramar: cargar los datos actuales de la cita una sola vez.
  const loaded = useRef(false);
  useEffect(() => {
    const c = ed.data;
    if (!editId || !c || loaded.current) return;
    loaded.current = true;
    setMascotaId(String(c.mascotaId)); setSedeRaw(String(c.sedeId)); setServicioRaw(String(c.servicioId));
    setProfRaw(String(c.profesionalId)); setFecha(c.fecha); setHoraRaw(c.hora); setNotas(c.notas ?? '');
    setReady(true);
  }, [ed.data, editId]);

  // Valores efectivos (los dependientes se invalidan solos al cambiar sede/servicio).
  const sedeId = sedeRaw || String(user?.sedeId ?? L.sedes[0]?.id ?? '');
  const sd = L.sede(sel(sedeId));
  const svcList = L.servicios.filter((s) => sd.servicios.includes(s.id) && (!tipo || s.tipo === tipo));
  const servicioId = svcList.some((s) => String(s.id) === servicioRaw) ? servicioRaw : '';
  const svc = servicioId ? L.svc(sel(servicioId)) : null;
  const rol = svc ? (svc.tipo === 'peluqueria' ? 'Peluquero' : 'Veterinario') : null;
  const profList = L.profesionales.filter((p) => p.sedeId === sd.id && (!rol || p.rol === rol));
  const profesionalId = profList.some((p) => String(p.id) === profRaw) ? profRaw : '';

  const slotsKey = profesionalId && servicioId && fecha
    ? '/citas/disponibilidad' + qs({ profesionalId, servicioId, fecha, excluirId: editId }) : null;
  // Sin keepPreviousData: nunca mostrar franjas de otra fecha/profesional mientras carga la nueva consulta.
  const slots = useSWR<Slot[]>(slotsKey, (p: string) => api.get<Slot[]>(p), { keepPreviousData: false, revalidateOnFocus: true });
  const slotData = slotsKey ? slots.data : undefined;
  const hora = slotData?.some((s) => s.hora === horaRaw && s.disponible) ? horaRaw : '';
  const free = slotData?.filter((s) => s.disponible).length ?? 0;

  // Entrada con GSAP de los horarios cada vez que cambia el listado.
  // Solo se anima cuando cambia la consulta (profesional/servicio/fecha), no en cada revalidación de SWR.
  const box = useRef<HTMLDivElement>(null);
  const animatedKey = useRef<string | null>(null);
  useEffect(() => {
    if (!slotData || !slotsKey || animatedKey.current === slotsKey || reduced() || !box.current) return;
    animatedKey.current = slotsKey;
    const els = box.current.querySelectorAll('.slot');
    gsap.killTweensOf(els);
    gsap.fromTo(els, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, stagger: 0.008, ease: 'back.out(2)', clearProps: 'transform,opacity' });
  }, [slotData, slotsKey]);

  const isEdit = !!editId;
  const title = isEdit ? 'Reprogramar cita' : tipo === 'peluqueria' ? 'Agendar peluquería' : 'Nueva cita';
  const icon = tipo === 'peluqueria' ? 'ph-scissors' : 'ph-calendar-plus';

  if (!L.ready || !ready) {
    return <Modal title={title} subtitle="Se verifica sede, servicio y disponibilidad del profesional" icon={icon} size="lg"><p>{ed.error || L.error ? 'No se pudieron cargar los datos.' : 'Cargando…'}</p></Modal>;
  }

  const hint = !slotsKey ? 'Elige servicio, profesional y fecha para ver los horarios disponibles.'
    : !slotData ? 'Consultando disponibilidad…'
      : free ? `${free} horarios libres para ${L.prof(sel(profesionalId)).nombre}.` : 'No hay horarios libres este día. Prueba con otra fecha o profesional.';

  return (
    <Modal title={title} subtitle="Se verifica sede, servicio y disponibilidad del profesional" icon={icon} size="lg"
      footer={<FormFooter form="cita-form" icon="ph-check" label={isEdit ? 'Guardar cambios' : 'Programar cita'} />}>
      <Form id="cita-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!servicioId) errs.servicioId = 'Selecciona el servicio.';
        else if (!sd.servicios.includes(Number(servicioId))) errs.servicioId = 'Esta sede no ofrece el servicio.';
        if (!profesionalId) errs.profesionalId = 'Selecciona el profesional.';
        if (!fecha) errs.fecha = 'Selecciona la fecha.'; else if (fecha < today()) errs.fecha = 'La fecha no puede ser anterior a hoy.';
        if (!hora) errs.hora = 'Selecciona un horario disponible.';
        if (Object.keys(errs).length) return f.fail(errs);
        const body = { mascotaId: Number(mascotaId), servicioId: Number(servicioId), sedeId: Number(sedeId), profesionalId: Number(profesionalId), fecha, hora, notas: String(d.notas ?? '') };
        const saved = isEdit ? await api.patch<Cita>(`/citas/${editId}`, body) : await api.post<Cita>('/citas', body);
        close(true);
        window.sessionStorage.setItem(CITAS_DAY_KEY, fecha);
        window.dispatchEvent(new CustomEvent(CITAS_DAY_EVENT, { detail: fecha }));
        toast(`${isEdit ? 'Cita reprogramada' : 'Cita programada'}: ${L.pet(body.mascotaId).nombre} · ${fshort(fecha)}, ${hora}`);
        await refresh();
        flashId(`appt-${saved.id}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" value={mascotaId} onChange={setMascotaId} options={L.petOptions()} required full />
        <Field label="Sede" name="sedeId" type="select" value={sedeId} onChange={setSedeRaw} options={L.sedeOptions()} required />
        <Field label="Servicio" name="servicioId" type="select" value={servicioId} onChange={setServicioRaw} required
          options={[{ value: '', label: 'Selecciona un servicio' }].concat(svcList.map((s: Servicio) => ({ value: String(s.id), label: `${s.nombre} · ${s.duracion} min · ${money(s.precio)}` })))} />
        <Field label="Profesional" name="profesionalId" type="select" value={profesionalId} onChange={setProfRaw} required
          options={profList.length
            ? [{ value: '', label: 'Selecciona un profesional' }].concat(profList.map((p) => ({ value: String(p.id), label: `${p.nombre} · ${p.especialidad}` })))
            : [{ value: '', label: 'Sin profesionales disponibles en esta sede' }]} />
        <Field label="Fecha" name="fecha" type="date" value={fecha} onChange={setFecha} required inputProps={{ min: today() }} />
        <Field label="Hora" name="hora" required full hint={hint}>
          <div className="slots" ref={box} style={slots.isValidating && !slotData ? { opacity: 0.5 } : undefined}>
            {(slotData ?? []).map((s) => (
              <button key={s.hora} type="button" className={`slot ${hora === s.hora ? 'on' : ''}`} disabled={!s.disponible}
                title={s.disponible ? 'Disponible' : s.motivo ?? 'No disponible'}
                onClick={() => {
                  setHoraRaw(s.hora);
                  gsap.fromTo(`.slot[data-h="${s.hora}"]`, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' });
                }} data-h={s.hora}>{s.hora}</button>
            ))}
          </div>
          <input type="hidden" name="hora" id="f-hora" value={hora} readOnly />
        </Field>
        <Field label="Notas" name="notas" type="textarea" value={notas} onChange={setNotas} full placeholder="Motivo o indicaciones para el profesional" />
      </Form>
    </Modal>
  );
}

/** Abre "Nueva cita" / "Agendar peluquería" / "Reprogramar cita". */
export function useCitaModal() {
  const { open } = useOverlay();
  return useCallback((preset: CitaPreset = {}) => { open<boolean>((close) => <CitaForm preset={preset} close={close} />); }, [open]);
}

/** Pide confirmación y cancela la cita (POST /citas/:id/cancelar). */
export function useCancelCita() {
  const { confirm, toast } = useOverlay();
  const refresh = useRefresh();
  const servicios = useApi<Servicio[]>('/servicios');
  const mascotas = useApi<Mascota[]>('/mascotas');
  return useCallback(async (citaId: number) => {
    let c: Cita;
    try { c = await api.get<Cita>(`/citas/${citaId}`); } catch { toast('No se pudo cargar la cita.', 'err'); return; }
    const m = mascotas.data?.find((x) => x.id === c.mascotaId);
    const s = servicios.data?.find((x) => x.id === c.servicioId);
    const ok = await confirm({
      title: '¿Cancelar la cita?',
      message: <>La cita de <b>{m?.nombre ?? 'la mascota'}</b> ({s?.nombre ?? 'servicio'}) del {fdate(c.fecha)} a las {c.hora} quedará cancelada y el horario se liberará.</>,
      confirmText: 'Cancelar cita', cancelText: 'Volver', danger: true,
    });
    if (!ok) return;
    try {
      await api.post(`/citas/${citaId}/cancelar`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo cancelar la cita.', 'err');
      return;
    }
    toast(`Cita de ${m?.nombre ?? 'la mascota'} cancelada`, 'warn');
    await refresh();
  }, [confirm, toast, refresh, servicios.data, mascotas.data]);
}
