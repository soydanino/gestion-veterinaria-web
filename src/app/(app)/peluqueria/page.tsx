'use client';
/** Peluquería: citas de estética por pestañas (hoy / próximas / atendidas). */
import { useState } from 'react';
import { qs } from '@/lib/api';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { money, today } from '@/lib/format';
import type { Cita } from '@/lib/types';
import { View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { ApptCard } from '@/components/appt-card';
import { useCitaModal } from '@/components/forms/cita';

type Tab = 'hoy' | 'proximas' | 'atendidas';

export default function PeluqueriaPage() {
  const { user, can, inSede } = useSession();
  const L = useLookups();
  const citas = useApi<Cita[]>('/citas' + qs({ tipo: 'peluqueria' }));
  const newCita = useCitaModal();
  const [tab, setTab] = useState<Tab>('hoy');

  if (citas.error || L.error) return <LoadError error={citas.error || L.error} retry={() => citas.mutate()} />;
  if (!citas.data || !L.ready) return <Loading />;

  const hoy = today();
  const mine = user!.rol === 'Peluquero';
  const all = citas.data.filter((c) => inSede(c) && (!mine || c.profesionalId === user!.profesionalId));
  const sets: Record<Tab, Cita[]> = {
    hoy: all.filter((c) => c.fecha === hoy && c.estado !== 'Cancelada'),
    proximas: all.filter((c) => c.fecha > hoy && c.estado === 'Programada'),
    atendidas: all.filter((c) => c.estado === 'Atendida'),
  };
  const list = [...sets[tab]].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const servs = L.servicios.filter((s) => s.tipo === 'peluqueria');
  const tabs: [Tab, string, string][] = [['hoy', 'Hoy', 'ph-sun'], ['proximas', 'Próximas', 'ph-calendar-dots'], ['atendidas', 'Atendidas', 'ph-check-circle']];

  return (
    <View ready>
      <PageHead title="Peluquería" subtitle={mine ? 'Tus citas asignadas y servicios realizados' : 'Citas de estética y servicios realizados'}
        actions={can('Administrador', 'Recepcionista') ? <button className="btn btn-primary" onClick={() => newCita({ tipo: 'peluqueria' })}><i className="ph-bold ph-calendar-plus" />Agendar peluquería</button> : null} />
      <section className="grid g2">
        {servs.map((s) => (
          <div className="card kpi hv anim" key={s.id}>
            <div className="hv-ico t-coral"><i className={`ph-duotone ${s.icon}`} /></div>
            <div style={{ flex: 1 }}><b style={{ fontSize: 19 }}>{s.nombre}</b><span>{s.duracion} min · {money(s.precio)} · {L.sedes.filter((x) => x.servicios.includes(s.id)).map((x) => x.nombre).join(', ')}</span></div>
          </div>
        ))}
      </section>
      <div className="toolbar anim">
        <div className="tabs">
          {tabs.map(([k, l, i]) => <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}><i className={`ph-duotone ${i}`} />{l} <span className="badge b-muted">{sets[k].length}</span></button>)}
        </div>
      </div>
      <div className="stack">
        {list.map((c) => <ApptCard key={c.id} c={c} L={L} showDate={tab !== 'hoy'} />)}
        {!list.length && <div className="card anim"><Empty title="Sin servicios" text="No hay citas de peluquería en esta pestaña." /></div>}
      </div>
    </View>
  );
}
