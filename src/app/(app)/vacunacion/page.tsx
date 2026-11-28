'use client';
/** Vacunación: última dosis de cada vacuna por mascota, con estado y próxima dosis. */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { fdate, relDay } from '@/lib/format';
import type { Vacuna } from '@/lib/types';
import { View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead, VacBadge } from '@/components/ui/common';
import { PetAvatar } from '@/components/ui/svg';
import { useCitaModal } from '@/components/forms/cita';
import { useVacunaModal } from '@/components/forms/clinica';

type Filtro = 'pendientes' | 'vencida' | 'proxima' | 'aldia' | 'todas';

export default function VacunacionPage() {
  const { can } = useSession();
  const router = useRouter();
  const L = useLookups();
  const vacs = useApi<Vacuna[]>('/vacunas?vista=ultimas');
  const newVacuna = useVacunaModal();
  const newCita = useCitaModal();
  const [F, setF] = useState<Filtro>('pendientes');

  if (vacs.error || L.error) return <LoadError error={vacs.error || L.error} retry={() => vacs.mutate()} />;
  if (!vacs.data || !L.ready) return <Loading />;

  const all = [...vacs.data].sort((a, b) => a.proxima.localeCompare(b.proxima));
  const c = { vencida: 0, proxima: 0, aldia: 0 };
  all.forEach((v) => c[v.estadoVacuna.key]++);
  const list = all.filter((v) => F === 'todas' || (F === 'pendientes' ? v.estadoVacuna.key !== 'aldia' : v.estadoVacuna.key === F));
  const vet = can('Administrador', 'Veterinario'), rec = can('Administrador', 'Recepcionista');
  const chips: [Filtro, string, number][] = [['pendientes', 'Pendientes', c.vencida + c.proxima], ['vencida', 'Vencidas', c.vencida], ['proxima', 'Esta semana', c.proxima], ['aldia', 'Al día', c.aldia], ['todas', 'Todas', all.length]];

  return (
    <View ready>
      <PageHead title="Vacunación" subtitle="Vacunas aplicadas y próximas dosis de cada mascota"
        actions={vet ? <button className="btn btn-primary" onClick={() => newVacuna()}><i className="ph-bold ph-syringe" />Registrar vacuna</button> : null} />
      <section className="grid g3">
        <div className="card kpi hv anim"><div className="hv-ico t-err"><i className="ph-duotone ph-warning-circle" /></div><div><b data-count={c.vencida}>{c.vencida}</b><span>Vencidas</span></div></div>
        <div className="card kpi hv anim"><div className="hv-ico t-warn"><i className="ph-duotone ph-clock" /></div><div><b data-count={c.proxima}>{c.proxima}</b><span>Vencen esta semana</span></div></div>
        <div className="card kpi hv anim"><div className="hv-ico t-teal"><i className="ph-duotone ph-shield-check" /></div><div><b data-count={c.aldia}>{c.aldia}</b><span>Al día</span></div></div>
      </section>
      <div className="toolbar anim">
        <div className="chips">
          {chips.map(([k, l, n]) => <button key={k} className={`chip ${F === k ? 'on' : ''}`} onClick={() => setF(k)}>{l}<span className="n">{n}</span></button>)}
        </div>
        <div className="spacer" />
        <span className="badge b-muted"><i className="ph-bold ph-robot" />El agente revisa esta lista todos los días a las 7:00 a.m.</span>
      </div>
      <div className="card anim">
        {list.length ? (
          <div className="table-wrap" style={{ margin: -20 }}>
            <table>
              <thead><tr><th>Mascota</th><th>Vacuna</th><th>Última dosis</th><th>Próxima dosis</th><th>Estado</th><th>Propietario</th><th /></tr></thead>
              <tbody>
                {list.map((v) => {
                  const p = L.pet(v.mascotaId), o = L.owner(p.propietarioId), pend = v.estadoVacuna.key !== 'aldia';
                  return (
                    <tr key={v.id}>
                      <td><div className="cell-pet"><PetAvatar pet={p} size={36} /><div><b>{p.nombre}</b><small>{p.especie} · {p.raza}</small></div></div></td>
                      <td><b>{v.vacuna}</b></td>
                      <td>{fdate(v.fecha)}</td>
                      <td>{fdate(v.proxima)}<br /><small style={{ color: 'var(--muted)' }}>{relDay(v.proxima)}</small></td>
                      <td><VacBadge s={v.estadoVacuna} /></td>
                      <td>{o.nombre}<br /><small style={{ color: 'var(--muted)' }}>{o.telefono || o.correo || 'Sin contacto'}</small></td>
                      <td>
                        <div className="row-actions">
                          {vet && pend && <button className="btn btn-teal btn-sm" onClick={() => newVacuna({ mascotaId: p.id, vacuna: v.vacuna })}><i className="ph-bold ph-syringe" />Aplicar</button>}
                          {rec && pend && <button className="btn btn-ghost btn-sm" onClick={() => newCita({ mascotaId: p.id, servicioId: L.servicios.find((s) => s.nombre === 'Vacunación')?.id })}><i className="ph ph-calendar-plus" />Agendar</button>}
                          <button className="icon-btn" onClick={() => router.push(`/mascotas/${p.id}`)} aria-label="Ver historia"><i className="ph ph-arrow-right" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty title="Nada por aquí" text="No hay vacunas en este filtro." />}
      </div>
    </View>
  );
}
