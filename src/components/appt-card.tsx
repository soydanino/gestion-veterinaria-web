'use client';
/** Tarjeta de cita (Citas, Peluquería, detalle de mascota) con acciones según rol. */
import type { Lookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { fshort } from '@/lib/format';
import type { Cita } from '@/lib/types';
import { PetAvatar } from './ui/svg';
import { StatusBadge } from './ui/common';
import { useCancelCita, useCitaModal } from './forms/cita';
import { useAtencionModal, useGroomModal } from './forms/clinica';

export function ApptCard({ c, L, showDate }: { c: Cita; L: Lookups; showDate?: boolean }) {
  const { can } = useSession();
  const editCita = useCitaModal();
  const cancelCita = useCancelCita();
  const atender = useAtencionModal();
  const groom = useGroomModal();
  const m = L.pet(c.mascotaId), s = L.svc(c.servicioId), o = L.owner(m.propietarioId);
  const isGroom = s.tipo === 'peluqueria';

  return (
    <article className={`card appt anim ${c.estado === 'Cancelada' ? 'cancel' : ''}`} id={`appt-${c.id}`}>
      <div className="time">{c.hora}<small>{showDate ? fshort(c.fecha) : `${s.duracion} min`}</small></div>
      <div className="info">
        <PetAvatar pet={m} size={48} />
        <div style={{ minWidth: 0 }}>
          <b>{m.nombre}</b> <small style={{ display: 'inline' }}>· {o.nombre}</small>
          <div className="tags">
            <span className={`badge ${isGroom ? 'b-coral' : 'b-ok'}`}><i className={`ph-bold ${s.icon}`} />{s.nombre}</span>
            <span className="badge b-muted"><i className="ph-bold ph-user" />{L.prof(c.profesionalId).nombre}</span>
            <span className="badge b-muted"><i className="ph-bold ph-map-pin" />{L.sede(c.sedeId).nombre}</span>
            <StatusBadge estado={c.estado} />
          </div>
          {c.notas ? <small style={{ marginTop: 4 }}>{c.notas}</small> : null}
        </div>
      </div>
      <div className="row-actions actions">
        {c.estado === 'Programada' && (
          <>
            {!isGroom && can('Administrador', 'Veterinario') && (
              <button className="btn btn-teal btn-sm" onClick={() => atender({ citaId: c.id, mascotaId: c.mascotaId })}><i className="ph-bold ph-stethoscope" />Atender</button>
            )}
            {isGroom && can('Administrador', 'Peluquero') && (
              <button className="btn btn-teal btn-sm" onClick={() => groom(c.id)}><i className="ph-bold ph-scissors" />Registrar servicio</button>
            )}
            {can('Administrador', 'Recepcionista') && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => editCita({ citaId: c.id })}><i className="ph ph-calendar-blank" />Reprogramar</button>
                <button className="icon-btn" onClick={() => cancelCita(c.id)} aria-label="Cancelar cita"><i className="ph ph-x-circle" /></button>
              </>
            )}
          </>
        )}
      </div>
    </article>
  );
}
