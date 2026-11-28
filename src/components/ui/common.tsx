'use client';
/** Piezas de UI compartidas por todas las vistas. */
import type { ReactNode } from 'react';
import { money } from '@/lib/format';
import type { EstadoCita, EstadoVacuna } from '@/lib/types';
import { EmptyArt } from './svg';

export function Empty({ title, text }: { title: string; text: string }) {
  return <div className="empty anim"><EmptyArt /><h4>{title}</h4><p>{text}</p></div>;
}

/** Esqueleto mientras cargan los datos de la vista. */
export function Loading() {
  return (
    <div className="sk-page" aria-busy="true" aria-label="Cargando">
      <div className="skeleton sk-head" />
      <div className="sk-row">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton sk-card" />)}</div>
      <div className="skeleton sk-block" />
    </div>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry?: () => void }) {
  const msg = error instanceof Error ? error.message : 'No se pudieron cargar los datos.';
  return (
    <div className="load-error anim">
      <i className="ph-duotone ph-cloud-warning" />
      <div className="grow"><b>No se pudo cargar la información</b>{msg}</div>
      {retry && <button className="btn btn-ghost btn-sm" onClick={retry}><i className="ph ph-arrow-clockwise" />Reintentar</button>}
    </div>
  );
}

export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head anim">
      <div><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}</div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function Kpi({ icon, tone, value, label, isMoney }: { icon: string; tone: string; value: number; label: string; isMoney?: boolean }) {
  return (
    <div className="card kpi hv anim">
      <div className={`hv-ico ${tone}`}><i className={`ph-duotone ${icon}`} /></div>
      <div><b data-count={value} data-money={isMoney ? '1' : undefined}>{isMoney ? money(value) : value}</b><span>{label}</span></div>
    </div>
  );
}

export function StatusBadge({ estado }: { estado: EstadoCita | string }) {
  if (estado === 'Programada') return <span className="badge b-info"><i className="ph-bold ph-clock" />Programada</span>;
  if (estado === 'Atendida') return <span className="badge b-ok"><i className="ph-bold ph-check" />Atendida</span>;
  if (estado === 'Cancelada') return <span className="badge b-muted"><i className="ph-bold ph-x" />Cancelada</span>;
  return <span className="badge b-muted">{estado}</span>;
}

export function VacBadge({ s }: { s: EstadoVacuna }) {
  const cls = s.key === 'vencida' ? 'b-err' : s.key === 'proxima' ? 'b-warn' : 'b-ok';
  const icon = s.key === 'vencida' ? 'ph-warning-circle' : s.key === 'proxima' ? 'ph-clock' : 'ph-check-circle';
  return <span className={`badge ${cls}`}><i className={`ph-bold ${icon}`} />{s.label}</span>;
}

export function Avatar({ name, tone = '', size }: { name: string; tone?: '' | 'coral'; size?: number }) {
  const initials = name.replace(/^(Dra?\.)\s*/, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <span className={`avatar ${tone}`} style={size ? { width: size, height: size, fontSize: size * 0.38 } : undefined}>{initials}</span>;
}
