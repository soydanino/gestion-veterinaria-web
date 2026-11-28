'use client';
/** Hospitalización y cirugía: hospitalizados, cirugías programadas/realizadas y altas recientes. */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { useSession } from '@/lib/session';
import { addDays, daysBetween, fshort, relDay, today } from '@/lib/format';
import type { Cirugia, Hospitalizacion } from '@/lib/types';
import { flashId, View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { Field, Form, FormFooter, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';
import { PetAvatar } from '@/components/ui/svg';

const SV_CIRUGIA = 3, SV_HOSP = 4;

function HospForm({ close }: { close: () => void }) {
  const { user, sede } = useSession();
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const sedes = L.sedeOptions(SV_HOSP);
  const [sedeId, setSedeId] = useState(sedes.some((s) => s.value === String(sede)) ? String(sede) : sedes[0]?.value ?? '');
  const vets = L.vetOptions(Number(sedeId));
  const mine = user?.rol === 'Veterinario' && user.profesionalId ? String(user.profesionalId) : '';
  return (
    <Modal title="Nueva hospitalización" subtitle="Solo en sedes que ofrecen hospitalización" icon="ph-bed" size="md" footer={<FormFooter form="h-form" label="Hospitalizar" icon="ph-bed" />}>
      <Form id="h-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!d.mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!d.profesionalId) errs.profesionalId = 'Esta sede no tiene veterinarios.';
        if (!d.motivo) errs.motivo = 'Indica el motivo.';
        if (Object.keys(errs).length) return f.fail(errs);
        const h = await api.post<Hospitalizacion>('/hospitalizaciones', { mascotaId: num(d.mascotaId), sedeId: num(d.sedeId), profesionalId: num(d.profesionalId), motivo: d.motivo, nota: str(d.nota) || undefined });
        close(); refresh(); flashId(`hosp-${h.id}`);
        toast(`${L.pet(Number(d.mascotaId)).nombre} hospitalizada en ${L.sede(Number(d.sedeId)).nombre}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" options={L.petOptions()} required full />
        <Field label="Sede" name="sedeId" type="select" options={sedes} value={sedeId} onChange={setSedeId} required />
        <Field label="Veterinario" name="profesionalId" type="select" options={vets} defaultValue={vets.some((v) => v.value === mine) ? mine : undefined} key={sedeId} required />
        <Field label="Motivo de ingreso" name="motivo" required full />
        <Field label="Nota de ingreso" name="nota" type="textarea" full placeholder="Estado general, tratamiento inicial…" />
      </Form>
    </Modal>
  );
}

function CirugiaForm({ close }: { close: () => void }) {
  const { sede } = useSession();
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const sedes = L.sedeOptions(SV_CIRUGIA);
  const [sedeId, setSedeId] = useState(sedes.some((s) => s.value === String(sede)) ? String(sede) : sedes[0]?.value ?? '');
  const vets = L.vetOptions(Number(sedeId));
  return (
    <Modal title="Programar cirugía" subtitle="Solo en sedes con quirófano" icon="ph-heartbeat" size="md" footer={<FormFooter form="q-form" label="Programar" icon="ph-calendar-check" />}>
      <Form id="q-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!d.mascotaId) errs.mascotaId = 'Selecciona la mascota.';
        if (!d.procedimiento) errs.procedimiento = 'Describe el procedimiento.';
        if (!d.profesionalId) errs.profesionalId = 'Esta sede no tiene cirujanos.';
        if (!d.fecha || str(d.fecha) < today()) errs.fecha = 'Elige una fecha desde hoy.';
        if (Object.keys(errs).length) return f.fail(errs);
        const c = await api.post<Cirugia>('/cirugias', { mascotaId: num(d.mascotaId), sedeId: num(d.sedeId), profesionalId: num(d.profesionalId), fecha: d.fecha, procedimiento: d.procedimiento, notas: str(d.notas) });
        close(); refresh(); flashId(`cir-${c.id}`);
        toast(`Cirugía de ${L.pet(Number(d.mascotaId)).nombre} programada para ${fshort(str(d.fecha))}`);
      }}>
        <Field label="Mascota" name="mascotaId" type="select" options={L.petOptions()} required full />
        <Field label="Procedimiento" name="procedimiento" required full placeholder="Ej. Ovariohisterectomía" />
        <Field label="Sede" name="sedeId" type="select" options={sedes} value={sedeId} onChange={setSedeId} required />
        <Field label="Cirujano" name="profesionalId" type="select" options={vets} key={sedeId} required />
        <Field label="Fecha" name="fecha" type="date" defaultValue={addDays(today(), 1)} required inputProps={{ min: today() }} />
        <Field label="Indicaciones previas" name="notas" placeholder="Ayuno, exámenes prequirúrgicos…" />
      </Form>
    </Modal>
  );
}

export default function ClinicaPage() {
  const { can, inSede } = useSession();
  const router = useRouter();
  const { open, toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const hosp = useApi<Hospitalizacion[]>('/hospitalizaciones');
  const cirs = useApi<Cirugia[]>('/cirugias');
  const vet = can('Administrador', 'Veterinario');

  if (hosp.error || cirs.error || L.error) return <LoadError error={hosp.error || cirs.error || L.error} retry={() => { hosp.mutate(); cirs.mutate(); }} />;
  if (!hosp.data || !cirs.data || !L.ready) return <Loading />;

  const hoy = today();
  const act = hosp.data.filter((h) => h.estado === 'Activa' && inSede(h));
  const altas = hosp.data.filter((h) => h.estado === 'Alta' && inSede(h)).sort((a, b) => (b.alta ?? '').localeCompare(a.alta ?? ''));
  const cir = cirs.data.filter(inSede).sort((a, b) => (a.estado === b.estado ? a.fecha.localeCompare(b.fecha) : a.estado === 'Programada' ? -1 : 1));

  const follow = (h: Hospitalizacion) => {
    const p = L.pet(h.mascotaId);
    void open((close) => (
      <Modal title="Agregar seguimiento" subtitle={`${p.nombre} · día ${daysBetween(h.ingreso, hoy)}`} icon="ph-note-pencil" size="sm" footer={<FormFooter form="fu-form" label="Agregar" />}>
        <Form id="fu-form" className="form-grid" onSubmit={async (d, f) => {
          if (!d.nota) return f.fail({ nota: 'Escribe la evolución.' });
          await api.post(`/hospitalizaciones/${h.id}/seguimientos`, { nota: d.nota });
          close(); refresh(); flashId(`hosp-${h.id}`); toast('Seguimiento registrado');
        }}>
          <Field label="Evolución" name="nota" type="textarea" required full placeholder="Temperatura, apetito, medicación administrada…" />
        </Form>
      </Modal>
    ));
  };

  const alta = (h: Hospitalizacion) => {
    const p = L.pet(h.mascotaId);
    void open((close) => (
      <Modal title={`Dar de alta a ${p.nombre}`} subtitle={`${daysBetween(h.ingreso, hoy)} días hospitalizada`} icon="ph-door-open" size="sm" footer={<FormFooter form="alta-form" label="Confirmar alta" icon="ph-check" />}>
        <Form id="alta-form" className="form-grid" onSubmit={async (d, f) => {
          if (!d.nota) return f.fail({ nota: 'Escribe las indicaciones.' });
          await api.post(`/hospitalizaciones/${h.id}/alta`, { nota: d.nota });
          close(); refresh(); toast(`${p.nombre} fue dada de alta`);
        }}>
          <Field label="Indicaciones de alta" name="nota" type="textarea" required full placeholder="Medicación en casa, dieta, control…" />
        </Form>
      </Modal>
    ));
  };

  const done = (c: Cirugia) => {
    const p = L.pet(c.mascotaId);
    void open((close) => (
      <Modal title="Registrar cirugía realizada" subtitle={`${p.nombre} · ${c.procedimiento}`} icon="ph-heartbeat" size="sm" footer={<FormFooter form="qd-form" label="Registrar" icon="ph-check" />}>
        <Form id="qd-form" className="form-grid" onSubmit={async (d, f) => {
          if (!d.notas) return f.fail({ notas: 'Escribe las observaciones.' });
          await api.post(`/cirugias/${c.id}/realizada`, { notas: d.notas, hospitalizar: !!d.hosp });
          close(); refresh(); flashId(`cir-${c.id}`);
          toast(`Cirugía de ${p.nombre} registrada${d.hosp ? ' · hospitalización abierta' : ''}`);
        }}>
          <Field label="Observaciones" name="notas" type="textarea" required full placeholder="Hallazgos, complicaciones, anestesia…" />
          <label className="check full" style={{ gridColumn: '1/-1' }}><input type="checkbox" name="hosp" value="1" defaultChecked />Pasa a hospitalización postoperatoria</label>
        </Form>
      </Modal>
    ));
  };

  return (
    <View ready>
      <PageHead title="Hospitalización y cirugía" subtitle="Seguimientos, procedimientos y altas"
        actions={vet ? (
          <>
            <button className="btn btn-ghost" onClick={() => void open((close) => <CirugiaForm close={close} />)}><i className="ph-bold ph-heartbeat" />Programar cirugía</button>
            <button className="btn btn-primary" onClick={() => void open((close) => <HospForm close={close} />)}><i className="ph-bold ph-bed" />Nueva hospitalización</button>
          </>
        ) : null} />
      <h3 className="anim" style={{ fontSize: 18, display: 'flex', gap: 8, alignItems: 'center' }}>
        <i className="ph-duotone ph-bed" style={{ color: 'var(--coral-dark)' }} />Hospitalizados ahora <span className="badge b-coral">{act.length}</span>
      </h3>
      {act.length ? (
        <div className="grid g-auto" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))' }}>
          {act.map((h) => {
            const p = L.pet(h.mascotaId), dias = daysBetween(h.ingreso, hoy);
            return (
              <article className="card hosp-card hv anim" id={`hosp-${h.id}`} key={h.id}>
                <div className="top">
                  <PetAvatar pet={p} size={52} />
                  <div><h3 style={{ fontSize: 17 }}>{p.nombre}</h3><small style={{ color: 'var(--muted)' }}>{h.motivo}</small></div>
                  <div className="days-in"><b>{dias}</b><small>día{dias !== 1 ? 's' : ''}</small></div>
                </div>
                <div className="chips">
                  <span className="badge b-muted"><i className="ph-bold ph-user" />{L.prof(h.profesionalId).nombre}</span>
                  <span className="badge b-muted"><i className="ph-bold ph-map-pin" />{L.sede(h.sedeId).nombre}</span>
                  <span className="badge b-muted">Ingreso {fshort(h.ingreso)}</span>
                </div>
                <div className="followups">
                  {[...h.seguimientos].reverse().map((s) => <div className="fu" key={s.id}><time>{fshort(s.fecha)}</time><span>{s.nota}</span></div>)}
                </div>
                {vet && (
                  <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
                    <button className="btn btn-soft btn-sm" onClick={() => follow(h)}><i className="ph-bold ph-note-pencil" />Seguimiento</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => alta(h)}><i className="ph-bold ph-door-open" />Dar de alta</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : <div className="card anim"><Empty title="Sin hospitalizados" text="No hay mascotas hospitalizadas en este momento." /></div>}
      <section className="grid g-main">
        <div className="card anim">
          <div className="card-head"><h3><i className="ph-duotone ph-heartbeat" />Cirugías</h3></div>
          {cir.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Fecha</th><th>Mascota</th><th>Procedimiento</th><th>Cirujano</th><th>Estado</th><th /></tr></thead>
                <tbody>
                  {cir.map((c) => {
                    const p = L.pet(c.mascotaId);
                    return (
                      <tr id={`cir-${c.id}`} key={c.id}>
                        <td><b>{fshort(c.fecha)}</b><br /><small style={{ color: 'var(--muted)' }}>{relDay(c.fecha)}</small></td>
                        <td><div className="cell-pet"><PetAvatar pet={p} size={32} /><b>{p.nombre}</b></div></td>
                        <td>{c.procedimiento}{c.notas ? <><br /><small style={{ color: 'var(--muted)' }}>{c.notas}</small></> : null}</td>
                        <td>{L.prof(c.profesionalId).nombre}</td>
                        <td>{c.estado === 'Realizada'
                          ? <span className="badge b-ok"><i className="ph-bold ph-check" />Realizada</span>
                          : <span className="badge b-info"><i className="ph-bold ph-clock" />Programada</span>}</td>
                        <td>{c.estado === 'Programada' && vet && <button className="btn btn-teal btn-sm" onClick={() => done(c)}><i className="ph-bold ph-check" />Registrar</button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty title="Sin cirugías" text="No hay cirugías registradas." />}
        </div>
        <div className="card anim">
          <div className="card-head"><h3><i className="ph-duotone ph-door-open" />Altas recientes</h3></div>
          <div className="list">
            {altas.length ? altas.map((h) => {
              const p = L.pet(h.mascotaId);
              return (
                <button className="li" key={h.id} onClick={() => router.push(`/mascotas/${p.id}`)} style={{ textAlign: 'left', width: '100%' }}>
                  <PetAvatar pet={p} size={38} />
                  <div className="grow"><b>{p.nombre}</b><small>{h.motivo} · {daysBetween(h.ingreso, h.alta ?? hoy)} días</small></div>
                  <span className="badge b-ok">{h.alta ? fshort(h.alta) : ''}</span>
                </button>
              );
            }) : <Empty title="Sin altas" text="Aún no hay altas registradas." />}
          </div>
        </div>
      </section>
    </View>
  );
}
