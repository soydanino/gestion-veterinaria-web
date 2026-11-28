'use client';
/** Detalle de mascota / historia clínica (VIEWS.mascota del prototipo). */
import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { age, fdate, fshort } from '@/lib/format';
import type { Atencion, Cirugia, Cita, Examen, Historial, Hospitalizacion, Vacuna } from '@/lib/types';
import { View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, VacBadge } from '@/components/ui/common';
import { PetAvatar } from '@/components/ui/svg';
import { ApptCard } from '@/components/appt-card';
import { usePetModal } from '@/components/forms/clientes';
import { useCitaModal } from '@/components/forms/cita';
import { useAtencionModal, useLabModal, useVacunaModal } from '@/components/forms/clinica';

type Tab = 'historia' | 'vacunas' | 'citas';

export default function MascotaPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { can } = useSession();
  const L = useLookups();
  const hist = useApi<Historial>(Number.isInteger(id) ? `/mascotas/${id}/historial` : null);
  const vacs = useApi<Vacuna[]>(Number.isInteger(id) ? `/vacunas?mascotaId=${id}&vista=ultimas` : null);
  const citas = useApi<Cita[]>(Number.isInteger(id) ? `/citas?mascotaId=${id}` : null);
  const atencion = useAtencionModal();
  const vacuna = useVacunaModal();
  const lab = useLabModal();
  const newCita = useCitaModal();
  const petModal = usePetModal();
  const [tab, setTab] = useState<Tab>('historia');

  if (L.error || hist.error) return <LoadError error={L.error || hist.error} retry={() => hist.mutate()} />;
  if (!L.ready || !hist.data) return <Loading />;

  const m = L.mascotas.find((x) => x.id === id);
  if (!m) return <div className="card anim"><Empty title="Mascota no encontrada" text="Puede que haya sido eliminada." /></div>;

  const o = L.owner(m.propietarioId);
  const vet = can('Administrador', 'Veterinario'), rec = can('Administrador', 'Recepcionista');
  const vacList = [...(vacs.data ?? [])].sort((a, b) => a.proxima.localeCompare(b.proxima));
  const citaList = [...(citas.data ?? [])].sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));

  let tabBody: ReactNode;
  if (tab === 'historia') tabBody = <Timeline h={hist.data} L={L} />;
  else if (tab === 'vacunas') {
    tabBody = vacList.length ? (
      <div className="card anim"><div className="table-wrap" style={{ margin: -20 }}><table>
        <thead><tr><th>Vacuna</th><th>Aplicada</th><th>Próxima dosis</th><th>Estado</th><th>Lote</th></tr></thead>
        <tbody>{vacList.map((v) => (
          <tr key={v.id}><td><b>{v.vacuna}</b></td><td>{fdate(v.fecha)}</td><td>{fdate(v.proxima)}</td><td><VacBadge s={v.estadoVacuna} /></td><td>{v.lote}</td></tr>
        ))}</tbody>
      </table></div></div>
    ) : <Empty title="Sin vacunas registradas" text="Registra la primera vacuna de esta mascota." />;
  } else {
    tabBody = citaList.length
      ? <div className="stack">{citaList.map((c) => <ApptCard key={c.id} c={c} L={L} showDate />)}</div>
      : <Empty title="Sin citas" text="Esta mascota no tiene citas registradas." />;
  }

  return (
    <View ready>
      <div className="anim"><div className="crumbs"><Link href="/mascotas">Propietarios y mascotas</Link><i className="ph ph-caret-right" />{m.nombre}</div></div>
      <section className="card pet-hero anim" id={`pet-${m.id}`}>
        <PetAvatar pet={m} size={104} />
        <div>
          <h1>{m.nombre}</h1>
          <div className="facts">
            <div className="fact"><small>Especie</small><b>{m.especie}</b></div>
            <div className="fact"><small>Raza</small><b>{m.raza}</b></div>
            <div className="fact"><small>Sexo</small><b>{m.sexo}</b></div>
            <div className="fact"><small>Edad</small><b>{age(m.nacimiento)}</b></div>
            <div className="fact"><small>Peso</small><b>{m.peso} kg</b></div>
          </div>
          <div className="page-actions" style={{ marginTop: 16 }}>
            {vet && <>
              <button className="btn btn-primary btn-sm" onClick={() => atencion({ mascotaId: id })}><i className="ph-bold ph-clipboard-text" />Registrar atención</button>
              <button className="btn btn-soft btn-sm" onClick={() => vacuna({ mascotaId: id })}><i className="ph-bold ph-syringe" />Vacuna</button>
              <button className="btn btn-soft btn-sm" onClick={() => lab({ mascotaId: id })}><i className="ph-bold ph-flask" />Examen</button>
            </>}
            {rec && <button className={`btn ${vet ? 'btn-ghost' : 'btn-primary'} btn-sm`} onClick={() => newCita({ mascotaId: id })}><i className="ph-bold ph-calendar-plus" />Nueva cita</button>}
            {(rec || can('Veterinario')) && <button className="btn btn-ghost btn-sm" onClick={() => petModal({ id })}><i className="ph-bold ph-pencil-simple" />Editar</button>}
          </div>
        </div>
        <div className="owner-box"><span className="eyebrow">Propietario</span><b style={{ fontSize: 15 }}>{o.nombre}</b>
          <div><i className="ph-duotone ph-identification-card" />CC {o.documento}</div>
          <div><i className="ph-duotone ph-phone" />{o.telefono || <span style={{ color: 'var(--muted)' }}>Sin teléfono</span>}</div>
          <div><i className="ph-duotone ph-envelope-simple" />{o.correo || <span style={{ color: 'var(--muted)' }}>Sin correo</span>}</div></div>
      </section>
      <div className="toolbar anim"><div className="tabs">
        <button className={`tab ${tab === 'historia' ? 'on' : ''}`} onClick={() => setTab('historia')}><i className="ph-duotone ph-clipboard-text" />Historia clínica</button>
        <button className={`tab ${tab === 'vacunas' ? 'on' : ''}`} onClick={() => setTab('vacunas')}><i className="ph-duotone ph-syringe" />Vacunas</button>
        <button className={`tab ${tab === 'citas' ? 'on' : ''}`} onClick={() => setTab('citas')}><i className="ph-duotone ph-calendar-dots" />Citas</button>
      </div></div>
      <div key={tab}>{tabBody}</div>
    </View>
  );
}

interface Ev { key: string; fecha: string; icon: string; tone: string; title: string; who: string; badge?: ReactNode; body: ReactNode }

function Timeline({ h, L }: { h: Historial; L: ReturnType<typeof useLookups> }) {
  const evs: Ev[] = h.eventos.map((e) => {
    const who = L.prof(e.profesionalId).nombre, key = `${e.tipo}-${e.id}`;
    switch (e.tipo) {
      case 'atencion':
      case 'peluqueria': {
        const a = e.data as Atencion, groom = a.tipo === 'Peluquería';
        return { key, fecha: e.fecha, icon: groom ? 'ph-scissors' : 'ph-stethoscope', tone: groom ? 't-violet' : 't-teal', title: a.subtipo || a.tipo, who,
          body: groom
            ? <><p><b>Servicios:</b> {a.diagnostico}</p>{a.tratamiento ? <p><b>Observaciones:</b> {a.tratamiento}</p> : null}</>
            : <><p><b>Motivo:</b> {a.motivo}</p><p><b>Diagnóstico:</b> {a.diagnostico}</p><p><b>Tratamiento:</b> {a.tratamiento}</p></> };
      }
      case 'vacuna': {
        const v = e.data as Vacuna;
        return { key, fecha: e.fecha, icon: 'ph-syringe', tone: 't-warn', title: `Vacuna: ${v.vacuna}`, who, body: <p><b>Lote:</b> {v.lote} · <b>Próxima dosis:</b> {fdate(v.proxima)}</p> };
      }
      case 'cirugia': {
        const c = e.data as Cirugia;
        return { key, fecha: e.fecha, icon: 'ph-heartbeat', tone: 't-err', title: `Cirugía: ${c.procedimiento}`, who,
          badge: c.estado === 'Realizada' ? <span className="badge b-ok">Realizada</span> : <span className="badge b-info">Programada</span>, body: c.notas ? <p>{c.notas}</p> : null };
      }
      case 'hospitalizacion': {
        const x = e.data as Hospitalizacion, n = x.seguimientos.length;
        return { key, fecha: e.fecha, icon: 'ph-bed', tone: 't-coral', title: `Hospitalización: ${x.motivo}`, who,
          badge: x.estado === 'Activa' ? <span className="badge b-coral">Activa</span> : <span className="badge b-ok">Alta {x.alta ? fshort(x.alta) : ''}</span>,
          body: <p>{n} seguimiento{n !== 1 ? 's' : ''}. Último: {x.seguimientos[n - 1]?.nota || '—'}</p> };
      }
      default: {
        const l = e.data as Examen;
        return { key, fecha: e.fecha, icon: 'ph-flask', tone: 't-violet', title: `Laboratorio: ${l.examen}`, who,
          badge: <span className={`badge ${l.estado === 'Resultado' ? 'b-ok' : 'b-info'}`}>{l.estado}</span>,
          body: l.resultado ? <p><b>Resultado:</b> {l.resultado}</p> : <p>Procesa: {l.laboratorio}</p> };
      }
    }
  });
  if (!evs.length) return <Empty title="Historia clínica vacía" text="Aún no hay atenciones registradas para esta mascota." />;
  return (
    <div className="timeline">
      {evs.map((e) => (
        <article className="tl-item anim" key={e.key}>
          <span className={`tl-dot ${e.tone}`}><i className={`ph-fill ${e.icon}`} /></span>
          <header><h4>{e.title}</h4><div className="chips">{e.badge}<span className="badge b-muted">{fdate(e.fecha)}</span></div></header>
          {e.body}
          <p style={{ marginTop: 4, fontSize: 12.5, color: 'var(--muted)' }}><i className="ph ph-user" /> {e.who}</p>
        </article>
      ))}
    </div>
  );
}
