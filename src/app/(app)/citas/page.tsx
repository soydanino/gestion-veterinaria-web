'use client';
/** Citas (VIEWS.citas del prototipo): tira de días, filtro por profesional y lista de tarjetas. */
import { useEffect, useState } from 'react';
import { qs } from '@/lib/api';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { dayName, dISO, fdate, relDay, today } from '@/lib/format';
import type { Cita } from '@/lib/types';
import { View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { ApptCard } from '@/components/appt-card';
import { CITAS_DAY_EVENT, CITAS_DAY_KEY, useCitaModal } from '@/components/forms/cita';

export default function CitasPage() {
  const { user, sede, can } = useSession();
  const L = useLookups();
  const newCita = useCitaModal();
  const [day, setDay] = useState(() => {
    const saved = typeof window !== 'undefined' ? window.sessionStorage.getItem(CITAS_DAY_KEY) : null;
    return saved && saved >= today() ? saved : today();
  });
  const [prof, setProf] = useState<'all' | number>(user?.rol === 'Veterinario' && user.profesionalId ? user.profesionalId : 'all');

  useEffect(() => {
    const on = (e: Event) => setDay((e as CustomEvent<string>).detail);
    window.addEventListener(CITAS_DAY_EVENT, on);
    return () => window.removeEventListener(CITAS_DAY_EVENT, on);
  }, []);
  const pick = (d: string) => { setDay(d); window.sessionStorage.setItem(CITAS_DAY_KEY, d); };

  const days: string[] = [];
  for (let i = -1; i <= 12; i++) days.push(dISO(i));
  const desde = days[0] < day ? days[0] : day, hasta = days[days.length - 1] > day ? days[days.length - 1] : day;
  const citas = useApi<Cita[]>('/citas' + qs({ desde, hasta, sedeId: sede }));

  if (citas.error || L.error) return <LoadError error={citas.error || L.error} retry={() => citas.mutate()} />;
  if (!citas.data || !L.ready) return <Loading />;

  const filt = (c: Cita) => prof === 'all' || c.profesionalId === prof;
  const all = citas.data;
  const list = all.filter((c) => c.fecha === day && filt(c)).sort((a, b) => a.hora.localeCompare(b.hora));
  const profs = L.profesionales.filter((p) => sede === 'all' || p.sedeId === sede);
  const programadas = list.filter((c) => c.estado === 'Programada').length, atendidas = list.filter((c) => c.estado === 'Atendida').length;

  return (
    <View ready>
      <PageHead title="Citas" subtitle="Programación por servicio, sede, horario y profesional"
        actions={can('Administrador', 'Recepcionista') ? <button className="btn btn-primary" onClick={() => newCita()}><i className="ph-bold ph-calendar-plus" />Nueva cita</button> : undefined} />
      <div className="days anim">
        {days.map((d) => {
          const n = all.filter((c) => c.fecha === d && c.estado !== 'Cancelada' && filt(c)).length;
          return (
            <button key={d} className={`day ${d === day ? 'on' : ''} ${d === today() ? 'today' : ''}`} onClick={() => pick(d)}>
              <small>{dayName(d)}</small><b>{Number(d.slice(8))}</b><span className="cnt">{n ? `${n} cita${n > 1 ? 's' : ''}` : '—'}</span>
            </button>
          );
        })}
      </div>
      <div className="toolbar anim">
        <h3 style={{ fontSize: 18 }}>{relDay(day)} · {fdate(day)}</h3>
        <span className="badge b-info">{programadas} programadas</span><span className="badge b-ok">{atendidas} atendidas</span>
        <div className="spacer" />
        <select className="inline-select" aria-label="Profesional" value={String(prof)} onChange={(e) => setProf(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">Todos los profesionales</option>
          {profs.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </div>
      <div className="stack" id="appt-list">
        {list.length ? list.map((c) => <ApptCard key={c.id} c={c} L={L} />)
          : <div className="card anim"><Empty title="No hay citas este día" text="Elige otro día o programa una nueva cita." /></div>}
      </div>
    </View>
  );
}
