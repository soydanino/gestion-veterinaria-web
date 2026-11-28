'use client';
/**
 * Inicio (página de referencia del patrón de vistas):
 *  - datos con useApi / useLookups
 *  - <Loading/> mientras carga, <LoadError/> si falla
 *  - <View ready> anima la entrada (.anim) una sola vez
 *  - acciones mediante hooks de components/forms/*
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi, useLookups } from '@/lib/data';
import { useSession } from '@/lib/session';
import { firstName, flong, hourNow, money, relDay, today } from '@/lib/format';
import { qs } from '@/lib/api';
import type { Cita, Dashboard, Venta } from '@/lib/types';
import { View } from '@/components/ui/anim';
import { Empty, Kpi, LoadError, Loading, StatusBadge } from '@/components/ui/common';
import { PetAvatar, WelcomeArt } from '@/components/ui/svg';
import { useOwnerModal } from '@/components/forms/clientes';
import { useCitaModal } from '@/components/forms/cita';
import { useAtencionModal, useLabModal, useVacunaModal } from '@/components/forms/clinica';
import { useProductModal } from '@/components/forms/comercial';

const JOBN: Record<string, string> = { j1: 'Mantener la base de datos', j2: 'Recordar citas de mañana', j3: 'Detectar vacunas pendientes', j4: 'Alertar inventario bajo' };

export default function InicioPage() {
  const { user, sede, can } = useSession();
  const router = useRouter();
  const L = useLookups();
  const dash = useApi<Dashboard>('/dashboard' + qs({ sedeId: sede }));
  const ventas = useApi<Venta[]>(user!.rol === 'Ventas' ? '/ventas' + qs({ sedeId: sede }) : null);
  const newCita = useCitaModal();
  const newOwner = useOwnerModal();
  const newAtencion = useAtencionModal();
  const newVacuna = useVacunaModal();
  const newLab = useLabModal();
  const newProduct = useProductModal();

  if (dash.error || L.error) return <LoadError error={dash.error || L.error} retry={() => dash.mutate()} />;
  if (!dash.data || !L.ready) return <Loading />;

  const d = dash.data, k = d.kpis, u = user!;
  const h = hourNow();
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const hoy = today();
  const ventasHoy = (ventas.data ?? []).filter((v) => v.fecha === hoy);
  const unidades = ventasHoy.reduce((s, v) => s + v.items.reduce((a, i) => a + i.cantidad, 0), 0);

  let kpis: React.ReactNode = null, quick: React.ReactNode = null;
  switch (u.rol) {
    case 'Administrador':
      kpis = <><Kpi icon="ph-calendar-check" tone="t-teal" value={k.citasHoy} label="Citas hoy" /><Kpi icon="ph-paw-print" tone="t-coral" value={L.mascotas.length} label="Mascotas registradas" />
        <Kpi icon="ph-bed" tone="t-violet" value={k.hospitalizados} label="Hospitalizados" /><Kpi icon="ph-currency-circle-dollar" tone="t-warn" value={k.ventasHoy} label="Ventas de hoy" isMoney /></>;
      quick = <><button className="btn btn-primary" onClick={() => newCita()}><i className="ph-bold ph-calendar-plus" />Nueva cita</button>
        <button className="btn btn-ghost" onClick={() => newProduct()}><i className="ph-bold ph-package" />Nuevo producto</button>
        <button className="btn btn-ghost" onClick={() => router.push('/agente')}><i className="ph-bold ph-robot" />Ver agente</button></>;
      break;
    case 'Recepcionista':
      kpis = <><Kpi icon="ph-calendar-check" tone="t-teal" value={k.citasHoy} label="Citas hoy" /><Kpi icon="ph-paw-print" tone="t-coral" value={L.mascotas.length} label="Mascotas" />
        <Kpi icon="ph-users-three" tone="t-violet" value={L.propietarios.length} label="Propietarios" /><Kpi icon="ph-chat-circle-text" tone="t-warn" value={k.recordatoriosHoy} label="Recordatorios hoy" /></>;
      quick = <><button className="btn btn-primary" onClick={() => newOwner()}><i className="ph-bold ph-user-plus" />Registrar propietario</button>
        <button className="btn btn-ghost" onClick={() => newCita()}><i className="ph-bold ph-calendar-plus" />Nueva cita</button>
        <button className="btn btn-ghost" onClick={() => newCita({ tipo: 'peluqueria' })}><i className="ph-bold ph-scissors" />Agendar peluquería</button></>;
      break;
    case 'Veterinario':
      kpis = <><Kpi icon="ph-calendar-check" tone="t-teal" value={k.citasPendientesHoy} label="Mis citas pendientes" /><Kpi icon="ph-bed" tone="t-coral" value={k.hospitalizados} label="Hospitalizados" />
        <Kpi icon="ph-syringe" tone="t-warn" value={k.vacunasPendientes} label="Vacunas por aplicar" /><Kpi icon="ph-flask" tone="t-violet" value={k.examenesEnCurso} label="Exámenes en curso" /></>;
      quick = <><button className="btn btn-primary" onClick={() => newAtencion()}><i className="ph-bold ph-clipboard-text" />Registrar atención</button>
        <button className="btn btn-ghost" onClick={() => newVacuna()}><i className="ph-bold ph-syringe" />Registrar vacuna</button>
        <button className="btn btn-ghost" onClick={() => newLab()}><i className="ph-bold ph-flask" />Solicitar examen</button></>;
      break;
    case 'Peluquero':
      kpis = <><Kpi icon="ph-scissors" tone="t-teal" value={k.citasHoy} label="Servicios hoy" /><Kpi icon="ph-hourglass-medium" tone="t-coral" value={k.citasPendientesHoy} label="Por atender" />
        <Kpi icon="ph-check-circle" tone="t-violet" value={k.citasAtendidasHoy} label="Atendidos hoy" /><Kpi icon="ph-calendar-dots" tone="t-warn" value={k.proximos7} label="Próximos 7 días" /></>;
      quick = <button className="btn btn-primary" onClick={() => router.push('/peluqueria')}><i className="ph-bold ph-scissors" />Ver mis servicios</button>;
      break;
    case 'Ventas':
      kpis = <><Kpi icon="ph-currency-circle-dollar" tone="t-teal" value={k.ventasHoy} label="Ventas de hoy" isMoney /><Kpi icon="ph-receipt" tone="t-coral" value={k.numVentasHoy} label="Transacciones hoy" />
        <Kpi icon="ph-shopping-bag" tone="t-violet" value={unidades} label="Unidades vendidas" /><Kpi icon="ph-warning" tone="t-err" value={k.bajoMinimo} label="Bajo el mínimo" /></>;
      quick = <><button className="btn btn-primary" onClick={() => router.push('/ventas')}><i className="ph-bold ph-shopping-cart" />Nueva venta</button>
        <button className="btn btn-ghost" onClick={() => router.push('/inventario')}><i className="ph-bold ph-package" />Consultar inventario</button></>;
      break;
  }

  const apptLi = (c: Cita) => {
    const m = L.pet(c.mascotaId), s = L.svc(c.servicioId);
    return (
      <div className="li" key={c.id}>
        <span className="time-pill">{c.hora}</span><PetAvatar pet={m} size={40} />
        <div className="grow"><b className="ellipsis">{m.nombre} · {s.nombre}</b>
          <small className="ellipsis" style={{ display: 'block' }}>{L.owner(m.propietarioId).nombre} · {L.prof(c.profesionalId).nombre} · {L.sede(c.sedeId).nombre}</small></div>
        <StatusBadge estado={c.estado} />
      </div>
    );
  };

  return (
    <View ready>
      <section className="card welcome anim">
        <div>
          <span className="eyebrow" style={{ color: 'var(--peach)' }}>{flong(hoy)}</span>
          <h2>{saludo}, {firstName(u.nombre)}</h2>
          <p>{sede === 'all' ? 'Estás viendo la información de todas las sedes.' : `Estás viendo ${L.sede(sede).nombre}.`}</p>
          <div className="quick">{quick}</div>
        </div>
        <div className="welcome-art"><WelcomeArt /></div>
      </section>
      <section className="grid g4">{kpis}</section>
      <section className="grid g-main">
        {u.rol === 'Ventas' ? (
          <div className="card anim">
            <div className="card-head"><h3><i className="ph-duotone ph-receipt" />Ventas recientes</h3><Link href="/ventas">Ir a ventas</Link></div>
            {(ventas.data ?? []).slice(0, 5).map((v) => (
              <div className="li" key={v.id}>
                <span className="time-pill">{v.hora}</span><span className="ico-sq t-teal"><i className="ph-duotone ph-shopping-bag" /></span>
                <div className="grow"><b>{v.items.length} producto{v.items.length > 1 ? 's' : ''} · {L.sede(v.sedeId).nombre}</b>
                  <small>{relDay(v.fecha)} · {v.propietarioId ? L.owner(v.propietarioId).nombre : 'Cliente ocasional'}</small></div>
                <b>{money(v.total)}</b>
              </div>
            ))}
            {!ventas.data?.length && <Empty title="Sin ventas" text="Aún no hay ventas registradas." />}
          </div>
        ) : (
          <div className="card anim">
            <div className="card-head"><h3><i className="ph-duotone ph-calendar-dots" />{u.profesionalId ? 'Mi agenda de hoy' : 'Agenda de hoy'}</h3>
              <Link href={u.rol === 'Peluquero' ? '/peluqueria' : '/citas'}>Ver todo</Link></div>
            <div className="list">{d.citasHoy.length ? d.citasHoy.map(apptLi) : <Empty title="Sin citas para hoy" text="Cuando se programen citas aparecerán aquí." />}</div>
          </div>
        )}
        <div className="stack">
          <div className="card anim">
            <div className="card-head"><h3><i className="ph-duotone ph-bell-ringing" />Alertas</h3></div>
            <div className="list">
              {d.alertas.length ? d.alertas.map((a) => (
                <button key={a.title} className="li" style={{ textAlign: 'left', width: '100%' }} onClick={() => router.push('/' + a.go)}>
                  <span className={`ico-sq ${a.tone}`}><i className={`ph-duotone ${a.icon}`} /></span>
                  <span className="grow"><b>{a.title}</b><small>{a.text}</small></span><i className="ph ph-caret-right" />
                </button>
              )) : <Empty title="Todo en orden" text="No hay alertas pendientes." />}
            </div>
          </div>
          <div className="card anim">
            <div className="card-head"><h3><i className="ph-duotone ph-robot" />Actividad del agente</h3>{can('Administrador', 'Recepcionista') && <Link href="/agente">Ver bitácora</Link>}</div>
            <div className="list">
              {d.bitacora.map((l) => (
                <div className="li" key={l.id}><span className="time-pill">{l.fecha.slice(11)}</span><div className="grow"><b>{JOBN[l.job]}</b><small>{l.detalle}</small></div></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </View>
  );
}
