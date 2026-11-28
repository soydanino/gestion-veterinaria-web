'use client';
/** Sedes y servicios (solo Administrador): sedes, matriz servicios × sedes, catálogo, profesionales y usuarios. */
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { initials, money, today } from '@/lib/format';
import type { Profesional, Rol, Sede, Servicio, Usuario } from '@/lib/types';
import { flashId, View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { arr, Field, Form, FormFooter, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';

const ROLES: Rol[] = ['Administrador', 'Recepcionista', 'Veterinario', 'Peluquero', 'Ventas'];

function SedeModal({ sede, servicios, close }: { sede?: Sede; servicios: Servicio[]; close: () => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const preset = servicios.slice(0, 2).map((s) => s.id);
  return (
    <Modal title={sede ? 'Editar sede' : 'Nueva sede'} icon="ph-buildings" size="md" footer={<FormFooter form="sd-form" />}>
      <Form id="sd-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!str(d.nombre)) errs.nombre = 'Escribe el nombre.';
        if (!str(d.telefono)) errs.telefono = 'Escribe el teléfono.';
        if (!str(d.direccion)) errs.direccion = 'Escribe la dirección.';
        if (Object.keys(errs).length) return f.fail(errs);
        const body = { nombre: str(d.nombre), telefono: str(d.telefono), direccion: str(d.direccion) };
        const s = sede
          ? await api.patch<Sede>(`/sedes/${sede.id}`, body)
          : await api.post<Sede>('/sedes', { ...body, servicios: arr(d.servicios).map(Number) });
        close();
        await refresh();
        flashId(`sede-${s.id}`);
        toast(sede ? 'Sede actualizada' : `${s.nombre} creada (inventario en cero)`);
      }}>
        <Field label="Nombre" name="nombre" defaultValue={sede?.nombre} required placeholder="Ej. Sede Oeste" />
        <Field label="Teléfono" name="telefono" defaultValue={sede?.telefono} required />
        <Field label="Dirección" name="direccion" defaultValue={sede?.direccion} required full />
        {!sede && (
          <Field label="Servicios que ofrece" name="servicios" full>
            <div className="checks">
              {servicios.map((v) => <label className="check" key={v.id}><input type="checkbox" name="servicios" value={v.id} defaultChecked={preset.includes(v.id)} />{v.nombre}</label>)}
            </div>
          </Field>
        )}
      </Form>
    </Modal>
  );
}

function ServicioModal({ svc, close }: { svc?: Servicio; close: () => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  return (
    <Modal title={svc ? 'Editar servicio' : 'Nuevo servicio'} icon="ph-list-plus" size="md" footer={<FormFooter form="sv-form" />}>
      <Form id="sv-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        const duracion = num(d.duracion), precio = num(d.precio);
        if (!str(d.nombre)) errs.nombre = 'Escribe el nombre.';
        if (!duracion || duracion < 10) errs.duracion = 'Mínimo 10 minutos.';
        if (!precio || precio <= 0) errs.precio = 'Precio mayor a cero.';
        if (Object.keys(errs).length) return f.fail(errs);
        const body = { nombre: str(d.nombre), tipo: str(d.tipo), duracion, precio };
        const s = svc ? await api.patch<Servicio>(`/servicios/${svc.id}`, body) : await api.post<Servicio>('/servicios', body);
        close();
        await refresh();
        flashId(`svc-${s.id}`);
        toast(svc ? 'Servicio actualizado' : `${s.nombre} creado. Actívalo en las sedes que lo ofrezcan.`);
      }}>
        <Field label="Nombre" name="nombre" defaultValue={svc?.nombre} required full />
        <Field label="Tipo" name="tipo" type="select" defaultValue={svc?.tipo} full options={[
          { value: 'clinico', label: 'Clínico (lo atiende un veterinario)' }, { value: 'peluqueria', label: 'Peluquería (lo atiende un peluquero)' }]} />
        <Field label="Duración (min)" name="duracion" type="number" defaultValue={svc?.duracion ?? 30} required inputProps={{ min: 10, step: 10 }} />
        <Field label="Precio (COP)" name="precio" type="number" defaultValue={svc?.precio} required inputProps={{ min: 0, step: 1000 }} />
      </Form>
    </Modal>
  );
}

function ProfesionalModal({ sedes, close }: { sedes: Sede[]; close: () => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  return (
    <Modal title="Nuevo profesional" icon="ph-user-plus" size="md" footer={<FormFooter form="pf-form" />}>
      <Form id="pf-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!str(d.nombre)) errs.nombre = 'Escribe el nombre.';
        if (!str(d.especialidad)) errs.especialidad = 'Escribe la especialidad.';
        if (Object.keys(errs).length) return f.fail(errs);
        const sedeId = Number(str(d.sedeId));
        const p = await api.post<Profesional>('/profesionales', { nombre: str(d.nombre), rol: str(d.rol), sedeId, especialidad: str(d.especialidad) });
        close();
        await refresh();
        flashId(`prof-${p.id}`);
        toast(`${p.nombre} agregado a ${sedes.find((s) => s.id === sedeId)?.nombre ?? 'la sede'}`);
      }}>
        <Field label="Nombre completo" name="nombre" required full placeholder="Ej. Dra. Natalia Ríos" />
        <Field label="Rol" name="rol" type="select" options={['Veterinario', 'Peluquero']} />
        <Field label="Sede" name="sedeId" type="select" options={sedes.map((s) => ({ value: s.id, label: s.nombre }))} />
        <Field label="Especialidad" name="especialidad" required full />
      </Form>
    </Modal>
  );
}

function UsuarioModal({ profesionales, sedes, close }: { profesionales: Profesional[]; sedes: Sede[]; close: () => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const [rol, setRol] = useState<Rol>('Administrador');
  const needsProf = rol === 'Veterinario' || rol === 'Peluquero';
  const profs = profesionales.filter((p) => p.rol === rol);
  return (
    <Modal title="Nuevo usuario" subtitle="Acceso al sistema según el rol" icon="ph-user-circle-plus" size="md" footer={<FormFooter form="us-form" />}>
      <Form id="us-form" className="form-grid" onSubmit={async (d, f) => {
        const errs: Record<string, string> = {};
        if (!str(d.nombre)) errs.nombre = 'Escribe el nombre.';
        if (!/^[a-z0-9._-]{3,40}$/i.test(str(d.username))) errs.username = 'Usuario de 3 a 40 caracteres (letras, números, punto o guion).';
        if (str(d.password).length < 8) errs.password = 'La contraseña debe tener mínimo 8 caracteres.';
        if (needsProf && !str(d.profesionalId)) errs.profesionalId = 'Asocia el usuario a un profesional.';
        if (Object.keys(errs).length) return f.fail(errs);
        const u = await api.post<Usuario>('/usuarios', {
          username: str(d.username), password: str(d.password), nombre: str(d.nombre), rol: str(d.rol), profesionalId: needsProf ? num(d.profesionalId) : null,
        });
        close();
        await refresh();
        flashId(`usr-${u.id}`);
        toast(`Usuario ${u.username} creado`);
      }}>
        <Field label="Nombre completo" name="nombre" required full placeholder="Ej. Marcela Torres" />
        <Field label="Usuario" name="username" required placeholder="Ej. mtorres" />
        <Field label="Contraseña" name="password" type="password" required hint="Mínimo 8 caracteres." />
        <Field label="Rol" name="rol" type="select" value={rol} onChange={(v) => setRol(v as Rol)} options={ROLES} full />
        {needsProf && (
          <Field label={`Profesional (${rol.toLowerCase()})`} name="profesionalId" type="select" full
            options={[{ value: '', label: 'Selecciona un profesional' }, ...profs.map((p) => ({ value: p.id, label: `${p.nombre} · ${sedes.find((s) => s.id === p.sedeId)?.nombre ?? '—'}` }))]} />
        )}
      </Form>
    </Modal>
  );
}

export default function SedesPage() {
  const L = useLookups();
  const usuarios = useApi<Usuario[]>('/usuarios');
  const { open, confirm, toast } = useOverlay();
  const refresh = useRefresh();

  if (L.error || usuarios.error) return <LoadError error={L.error || usuarios.error} retry={() => usuarios.mutate()} />;
  if (!L.ready || !usuarios.data) return <Loading />;

  const toggle = async (s: Sede, v: Servicio) => {
    const on = s.servicios.includes(v.id);
    if (on) {
      let pend = 0;
      try {
        const citas = await api.get<{ sedeId: number; servicioId: number }[]>('/citas' + qs({ estado: 'Programada', desde: today(), sedeId: s.id }));
        pend = citas.filter((c) => c.servicioId === v.id).length;
      } catch { /* si falla el conteo, el servidor igualmente valida al desactivar */ }
      const ok = await confirm({
        title: `¿Desactivar ${v.nombre}?`, danger: pend > 0, confirmText: 'Desactivar',
        message: pend
          ? <><b>{s.nombre}</b> tiene <b>{pend} cita{pend > 1 ? 's' : ''} programada{pend > 1 ? 's' : ''}</b> de este servicio. Seguirán existiendo, pero no se podrán agendar nuevas.</>
          : `${s.nombre} dejará de ofrecer este servicio y no aparecerá al agendar citas.`,
      });
      if (!ok) return;
    }
    try {
      await api.put(`/sedes/${s.id}/servicios/${v.id}`, { activo: !on });
      await refresh();
      toast(`${v.nombre} ${on ? 'desactivado' : 'activado'} en ${s.nombre}`, on ? 'warn' : 'ok');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo actualizar el servicio.', 'err');
    }
  };

  return (
    <View ready>
      <PageHead title="Sedes y servicios" subtitle="Qué servicios ofrece cada sede y quién atiende"
        actions={<>
          <button className="btn btn-ghost" onClick={() => open((close) => <UsuarioModal profesionales={L.profesionales} sedes={L.sedes} close={close} />)}><i className="ph-bold ph-user-circle-plus" />Nuevo usuario</button>
          <button className="btn btn-ghost" onClick={() => open((close) => <ProfesionalModal sedes={L.sedes} close={close} />)}><i className="ph-bold ph-user-plus" />Nuevo profesional</button>
          <button className="btn btn-ghost" onClick={() => open((close) => <ServicioModal close={close} />)}><i className="ph-bold ph-list-plus" />Nuevo servicio</button>
          <button className="btn btn-primary" onClick={() => open((close) => <SedeModal servicios={L.servicios} close={close} />)}><i className="ph-bold ph-buildings" />Nueva sede</button>
        </>} />
      <section className="grid g3">
        {L.sedes.map((s) => {
          const team = L.profesionales.filter((p) => p.sedeId === s.id);
          return (
            <article className="card sede-card hv anim" id={`sede-${s.id}`} key={s.id}>
              <div className="top">
                <span className="ico-sq hv-ico t-dark"><i className="ph-duotone ph-buildings" /></span>
                <div style={{ flex: 1 }}><h3>{s.nombre}</h3><div className="addr">{s.direccion} · {s.telefono}</div></div>
                <button className="icon-btn" aria-label="Editar sede" onClick={() => open((close) => <SedeModal sede={s} servicios={L.servicios} close={close} />)}><i className="ph ph-pencil-simple" /></button>
              </div>
              <div>
                <span className="eyebrow" style={{ fontSize: 11 }}>Servicios · toca para activar o desactivar</span>
                <div className="svc-toggle" style={{ marginTop: 8 }}>
                  {L.servicios.map((v) => <button key={v.id} className={`chip ${s.servicios.includes(v.id) ? 'on' : ''}`} onClick={() => toggle(s, v)}><i className={`ph-bold ${v.icon}`} />{v.nombre}</button>)}
                </div>
              </div>
              <div>
                <span className="eyebrow" style={{ fontSize: 11 }}>Equipo ({team.length})</span>
                <div className="team" style={{ marginTop: 8 }}>
                  {team.map((p) => <span key={p.id}><span className={`avatar ${p.rol === 'Peluquero' ? 'coral' : ''}`}>{initials(p.nombre)}</span>{p.nombre}</span>)}
                  {!team.length && <small style={{ color: 'var(--muted)' }}>Sin profesionales</small>}
                </div>
              </div>
            </article>
          );
        })}
      </section>
      <section className="grid g2">
        <div className="card anim">
          <div className="card-head"><h3><i className="ph-duotone ph-list-checks" />Catálogo de servicios</h3></div>
          <div className="table-wrap"><table><thead><tr><th>Servicio</th><th>Tipo</th><th className="num">Duración</th><th className="num">Precio</th><th className="num">Sedes</th><th></th></tr></thead><tbody>
            {L.servicios.map((v) => (
              <tr key={v.id} id={`svc-${v.id}`}>
                <td><b><i className={`ph-duotone ${v.icon}`} style={{ color: 'var(--teal)' }} /> {v.nombre}</b></td>
                <td><span className={`badge ${v.tipo === 'peluqueria' ? 'b-coral' : 'b-ok'}`}>{v.tipo === 'peluqueria' ? 'Peluquería' : 'Clínico'}</span></td>
                <td className="num">{v.duracion} min</td><td className="num">{money(v.precio)}</td>
                <td className="num">{L.sedes.filter((s) => s.servicios.includes(v.id)).length}</td>
                <td><button className="icon-btn" aria-label="Editar" onClick={() => open((close) => <ServicioModal svc={v} close={close} />)}><i className="ph ph-pencil-simple" /></button></td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
        <div className="card anim">
          <div className="card-head"><h3><i className="ph-duotone ph-users-three" />Profesionales</h3></div>
          <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Rol</th><th>Sede</th><th>Especialidad</th></tr></thead><tbody>
            {L.profesionales.map((p) => (
              <tr key={p.id} id={`prof-${p.id}`}>
                <td><div className="cell-pet"><span className={`avatar ${p.rol === 'Peluquero' ? 'coral' : ''}`} style={{ width: 32, height: 32, fontSize: 12 }}>{initials(p.nombre)}</span><b>{p.nombre}</b></div></td>
                <td>{p.rol}</td><td>{L.sede(p.sedeId).nombre}</td><td>{p.especialidad}</td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      </section>
      <div className="card anim">
        <div className="card-head"><h3><i className="ph-duotone ph-user-circle" />Usuarios</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => open((close) => <UsuarioModal profesionales={L.profesionales} sedes={L.sedes} close={close} />)}><i className="ph-bold ph-plus" />Nuevo usuario</button></div>
        {usuarios.data.length ? (
          <div className="table-wrap"><table><thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Profesional</th><th>Estado</th></tr></thead><tbody>
            {usuarios.data.map((u) => (
              <tr key={u.id} id={`usr-${u.id}`}>
                <td><b>{u.username}</b></td><td>{u.nombre}</td><td><span className="badge b-info">{u.rol}</span></td>
                <td>{u.profesionalId ? L.prof(u.profesionalId).nombre : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                <td>{u.activo ? <span className="badge b-ok"><i className="ph-bold ph-check" />Activo</span> : <span className="badge b-muted">Inactivo</span>}</td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <Empty title="Sin usuarios" text="Crea el primer usuario del sistema." />}
      </div>
    </View>
  );
}
