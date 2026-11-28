'use client';
/** Propietarios y mascotas (VIEWS.mascotas del prototipo). */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { age, initials } from '@/lib/format';
import type { Hospitalizacion, Vacuna } from '@/lib/types';
import { reduced, View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { PetAvatar } from '@/components/ui/svg';
import { PET_TAB_EVENT, useOwnerModal, usePetModal } from '@/components/forms/clientes';

type Tab = 'mascotas' | 'propietarios';
const ESPECIES = ['Todas', 'Perro', 'Gato', 'Otro'] as const;

export default function MascotasPage() {
  const { can } = useSession();
  const router = useRouter();
  const L = useLookups();
  const vacs = useApi<Vacuna[]>('/vacunas?vista=ultimas');
  const hosp = useApi<Hospitalizacion[]>('/hospitalizaciones?estado=Activa');
  const newOwner = useOwnerModal();
  const petModal = usePetModal();
  const [tab, setTab] = useState<Tab>('mascotas');
  const [especie, setEspecie] = useState<(typeof ESPECIES)[number]>('Todas');
  const [query, setQuery] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const on = (e: Event) => setTab((e as CustomEvent<Tab>).detail);
    window.addEventListener(PET_TAB_EVENT, on);
    return () => window.removeEventListener(PET_TAB_EVENT, on);
  }, []);

  // Animación de la lista al cambiar de pestaña, especie o búsqueda (la entrada inicial la hace <View>).
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced() || !list.current) return;
    gsap.from(list.current.querySelectorAll('.anim'), { y: 10, opacity: 0, duration: 0.3, stagger: 0.02, clearProps: 'transform,opacity' });
  }, [tab, especie, query]);

  if (L.error) return <LoadError error={L.error} />;
  if (!L.ready) return <Loading />;

  const edit = can('Administrador', 'Recepcionista');
  const q = query.trim().toLowerCase();
  const counts: Record<string, number> = { Todas: L.mascotas.length };
  (['Perro', 'Gato', 'Otro'] as const).forEach((e) => { counts[e] = L.mascotas.filter((m) => m.especie === e).length; });
  const vencidas = new Set((vacs.data ?? []).filter((v) => v.estadoVacuna.key === 'vencida').map((v) => v.mascotaId));
  const hospitalizadas = new Set((hosp.data ?? []).map((h) => h.mascotaId));

  const pets = L.mascotas.filter((m) => {
    const o = L.owner(m.propietarioId);
    return (especie === 'Todas' || m.especie === especie) && (!q || [m.nombre, m.raza, o.nombre, o.documento].some((v) => String(v).toLowerCase().includes(q)));
  }).sort((a, b) => a.nombre.localeCompare(b.nombre));

  const owners = L.propietarios.filter((o) => !q || [o.nombre, o.documento, o.telefono, o.correo].some((v) => String(v).toLowerCase().includes(q)))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  return (
    <View ready>
      <PageHead title="Propietarios y mascotas" subtitle={`${L.propietarios.length} propietarios · ${L.mascotas.length} mascotas registradas`}
        actions={edit ? <>
          <button className="btn btn-ghost" onClick={() => petModal()}><i className="ph-bold ph-paw-print" />Agregar mascota</button>
          <button className="btn btn-primary" onClick={() => newOwner()}><i className="ph-bold ph-user-plus" />Registrar propietario</button>
        </> : undefined} />
      <div className="toolbar anim">
        <div className="tabs">
          <button className={`tab ${tab === 'mascotas' ? 'on' : ''}`} onClick={() => setTab('mascotas')}><i className="ph-duotone ph-paw-print" />Mascotas</button>
          <button className={`tab ${tab === 'propietarios' ? 'on' : ''}`} onClick={() => setTab('propietarios')}><i className="ph-duotone ph-users-three" />Propietarios</button>
        </div>
        <div className="search"><i className="ph ph-magnifying-glass" />
          <input type="search" placeholder="Filtrar por nombre, raza o documento" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filtrar" /></div>
        <div className="spacer" />
        {tab === 'mascotas' && (
          <div className="chips">
            {ESPECIES.map((e) => (
              <button key={e} className={`chip ${especie === e ? 'on' : ''}`} onClick={() => setEspecie(e)}>
                {e === 'Perro' ? <i className="ph-duotone ph-dog" /> : e === 'Gato' ? <i className="ph-duotone ph-cat" /> : null}
                {e === 'Otro' ? 'Otros' : e}<span className="n">{counts[e]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div id="pet-list" ref={list}>
        {tab === 'mascotas' ? (
          pets.length ? (
            <div className="grid g-auto">
              {pets.map((m) => {
                const o = L.owner(m.propietarioId), venc = vencidas.has(m.id), h = hospitalizadas.has(m.id);
                return (
                  <button key={m.id} id={`pet-${m.id}`} className="card pet-card hv anim" onClick={() => router.push(`/mascotas/${m.id}`)}>
                    <div className="top"><span className="hv-ico"><PetAvatar pet={m} size={60} /></span>
                      <div><h4>{m.nombre}</h4><div className="meta">{m.especie} · {m.raza}</div><div className="meta">{m.sexo} · {age(m.nacimiento)} · {m.peso} kg</div></div></div>
                    <div className="chips">
                      {h && <span className="badge b-coral"><i className="ph-bold ph-bed" />Hospitalizada</span>}
                      {venc && <span className="badge b-err"><i className="ph-bold ph-syringe" />Vacuna vencida</span>}
                      {!h && !venc && <span className="badge b-ok"><i className="ph-bold ph-check" />Sin pendientes</span>}
                    </div>
                    <div className="owner"><i className="ph-duotone ph-user" />{o.nombre}</div>
                  </button>
                );
              })}
            </div>
          ) : <Empty title="No encontramos mascotas" text="Prueba con otro nombre, raza o documento del propietario." />
        ) : owners.length ? (
          <div className="card anim"><div className="table-wrap" style={{ margin: -20 }}><table>
            <thead><tr><th>Propietario</th><th>Documento</th><th>Contacto</th><th>Mascotas</th>{edit && <th />}</tr></thead>
            <tbody>
              {owners.map((o) => {
                const op = L.mascotas.filter((m) => m.propietarioId === o.id);
                return (
                  <tr key={o.id} id={`owner-${o.id}`}>
                    <td><div className="cell-pet"><span className="avatar coral">{initials(o.nombre)}</span><div><b>{o.nombre}</b><small>{o.direccion || ''}</small></div></div></td>
                    <td>CC {o.documento}</td>
                    <td>
                      {o.telefono ? <div><i className="ph ph-phone" /> {o.telefono}</div> : null}
                      {o.correo ? <div><i className="ph ph-envelope-simple" /> {o.correo}</div> : null}
                      {!o.telefono && !o.correo ? <span className="badge b-warn"><i className="ph-bold ph-warning" />Sin contacto</span> : null}
                    </td>
                    <td><div className="chips">
                      {op.length ? op.map((m) => <button key={m.id} className="chip" onClick={() => router.push(`/mascotas/${m.id}`)}>{m.nombre}</button>)
                        : <small style={{ color: 'var(--muted)' }}>Sin mascotas</small>}
                    </div></td>
                    {edit && (
                      <td><div className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => petModal({ propietarioId: o.id })}><i className="ph ph-plus" />Mascota</button>
                        <button className="icon-btn" onClick={() => newOwner(o.id)} aria-label="Editar"><i className="ph ph-pencil-simple" /></button>
                      </div></td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table></div></div>
        ) : <Empty title="No encontramos propietarios" text="Prueba con otro nombre o documento." />}
      </div>
    </View>
  );
}
