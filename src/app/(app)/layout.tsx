'use client';
/** Shell autenticado: menú lateral, barra superior, navegación inferior en mobile. */
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/data';
import { canSee, navFor, nextAgentJob, NAV_ITEMS, ROLES } from '@/lib/nav';
import { hourNow } from '@/lib/format';
import type { Dashboard, Mascota, Propietario, Sede } from '@/lib/types';
import { Logo, PetAvatar } from '@/components/ui/svg';
import { reduced } from '@/components/ui/anim';
import { Modal, useOverlay } from '@/components/ui/overlay';
import { Avatar, Empty } from '@/components/ui/common';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { status, user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useOverlay();
  const section = pathname.split('/')[1] || 'inicio';

  useEffect(() => { if (status === 'anonymous') router.replace('/login'); }, [status, router]);
  useEffect(() => {
    if (user && !canSee(user.rol, section)) { toast('Tu rol no tiene acceso a ese módulo', 'warn'); router.replace('/inicio'); }
  }, [user, section, router, toast]);

  if (status !== 'authenticated' || !user) return <div className="boot"><Logo /></div>;
  return <Shell section={section}>{children}</Shell>;
}

function Shell({ section, children }: { section: string; children: ReactNode }) {
  const { user, sede, setSede, logout, confirm } = { ...useSession(), ...useOverlay() };
  const { open, toast } = useOverlay();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: sedes } = useApi<Sede[]>('/sedes');
  const { data: dash } = useApi<Dashboard>('/dashboard' + (sede !== 'all' ? `?sedeId=${sede}` : ''));
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLDivElement>(null);
  const groups = navFor(user!.rol);
  const nj = nextAgentJob(hourNow());
  const badge = (k?: keyof Dashboard['kpis']) => (k && dash ? dash.kpis[k] : 0);

  useLayoutEffect(() => {
    if (reduced()) return;
    gsap.from('.sidebar', { x: -40, opacity: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.sidebar .nav-item, .sidebar .nav-group', { x: -16, opacity: 0, duration: 0.4, stagger: 0.03, delay: 0.1, ease: 'power2.out', clearProps: 'transform,opacity' });
    gsap.from('.topbar', { y: -20, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' });
  }, []);

  // Indicador animado del ítem activo
  const hasDash = !!dash;
  useLayoutEffect(() => {
    const act = navRef.current?.querySelector<HTMLElement>(`.nav-item[data-nav="${section}"]`), ind = indRef.current;
    if (!act || !ind) return;
    const props = { y: act.offsetTop, height: act.offsetHeight, opacity: 1 };
    if (reduced()) gsap.set(ind, props); else gsap.to(ind, { ...props, duration: 0.45, ease: 'power3.out' });
    window.scrollTo(0, 0);
    const item = NAV_ITEMS.find((i) => i.id === section);
    document.title = `${item?.label ?? 'Inicio'} · Gestión Veterinaria`;
  }, [section, pathname, hasDash]);

  const showAlerts = () => open((close) => (
    <Modal title="Alertas" subtitle="Lo que requiere atención hoy" icon="ph-bell-ringing" size="sm" footer={<button className="btn btn-ghost" data-close>Cerrar</button>}>
      {dash?.alertas.length ? (
        <div className="list">{dash.alertas.map((a) => (
          <button key={a.title} className="li stagger" style={{ textAlign: 'left', width: '100%' }} onClick={() => { close(); router.push('/' + a.go); }}>
            <span className={`ico-sq ${a.tone}`}><i className={`ph-duotone ${a.icon}`} /></span>
            <span className="grow"><b>{a.title}</b><small>{a.text}</small></span><i className="ph ph-caret-right" />
          </button>))}
        </div>
      ) : <Empty title="Todo en orden" text="No hay alertas pendientes para tu rol." />}
    </Modal>
  ));

  const userMenu = () => open((close) => (
    <Modal title={user!.nombre} subtitle={`Sesión iniciada como ${user!.rol}`} icon={ROLES[user!.rol].icon} size="sm"
      footer={<><button className="btn btn-ghost" data-close>Cerrar</button>
        <button className="btn btn-dark" onClick={async () => {
          close();
          if (await confirm({ title: '¿Cerrar sesión?', message: 'Volverás a la pantalla de ingreso. Los datos registrados se conservan en el servidor.', confirmText: 'Cerrar sesión', icon: 'ph-sign-out' })) {
            logout(); router.replace('/login');
          }
        }}><i className="ph-bold ph-sign-out" />Cerrar sesión</button></>}>
      <div className="list">
        <div className="li"><span className="ico-sq t-teal"><i className="ph-duotone ph-user-circle" /></span><span className="grow"><b>Usuario</b><small>{user!.username}</small></span></div>
        <div className="li"><span className="ico-sq t-coral"><i className="ph-duotone ph-key" /></span><span className="grow"><b>Permisos</b><small>{ROLES[user!.rol].desc}</small></span></div>
        <div className="li"><span className="ico-sq t-violet"><i className="ph-duotone ph-database" /></span><span className="grow"><b>Datos</b><small>Guardados en PostgreSQL vía la API</small></span></div>
      </div>
    </Modal>
  ));

  // Barra inferior mobile: 4 accesos + menú
  const flat = groups.flatMap((g) => g.items);
  const bottom = flat.slice(0, 4);

  return (
    <div className="shell">
      <div className={`sidebar-backdrop ${menu ? 'open' : ''}`} onClick={() => setMenu(false)} />
      <aside className={`sidebar ${menu ? 'open' : ''}`} id="sidebar">
        <div className="brand"><Logo /><div><b>Gestión Veterinaria</b><span>{user!.rol}</span></div></div>
        <nav className="nav" id="nav" ref={navRef}>
          <div className="nav-indicator" ref={indRef} />
          {groups.map((g) => (
            <div key={g.group} style={{ display: 'contents' }}>
              <div className="nav-group">{g.group}</div>
              {g.items.map((n) => {
                const b = badge(n.badge);
                return (
                  <Link key={n.id} href={`/${n.id}`} className={`nav-item ${section === n.id ? 'active' : ''}`} data-nav={n.id} onClick={() => setMenu(false)}>
                    <i className={`ph-duotone ${n.icon}`} /><span>{n.label}</span>{b ? <span className="badge">{b}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot"><i className="ph-duotone ph-robot" /><div><b>Próxima tarea del agente</b>{nj.name} · {nj.label}</div></div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-label="Abrir menú"><i className="ph ph-list" /></button>
          <GlobalSearch />
          <div className="top-right">
            <select className="sede-select" aria-label="Filtrar por sede" value={String(sede)} onChange={(e) => {
              const v = e.target.value === 'all' ? 'all' : Number(e.target.value);
              setSede(v);
              toast(v === 'all' ? 'Mostrando todas las sedes' : `Filtrando por ${sedes?.find((s) => s.id === v)?.nombre}`, 'info');
            }}>
              <option value="all">Todas las sedes</option>
              {sedes?.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
            <button className="icon-btn" onClick={showAlerts} aria-label="Alertas">
              <i className="ph-duotone ph-bell" />{dash?.alertas.length ? <span className="dot-badge">{dash.alertas.length}</span> : null}
            </button>
            <button className="user-chip" onClick={userMenu}><Avatar name={user!.nombre} /><div><b>{user!.nombre}</b><small>{user!.rol}</small></div><i className="ph ph-caret-down" /></button>
          </div>
        </header>
        <main className="view" id="view" key={pathname}>{children}</main>
      </div>
      <nav className="bottom-nav" aria-label="Navegación principal">
        {bottom.map((n) => {
          const b = badge(n.badge);
          return (
            <Link key={n.id} href={`/${n.id}`} className={section === n.id ? 'on' : ''}>
              <i className={`ph-${section === n.id ? 'fill' : 'duotone'} ${n.icon}`} /><span className="lbl">{n.short}</span>
              {b ? <span className="bn-badge">{b}</span> : null}
            </Link>
          );
        })}
        <button onClick={() => setMenu(true)} className={!bottom.some((n) => n.id === section) ? 'on' : ''}>
          <i className="ph-duotone ph-dots-three-outline" /><span className="lbl">Más</span>
        </button>
      </nav>
    </div>
  );
}

/** Búsqueda global de mascotas por nombre, raza, propietario o documento. Atajo: "/". */
function GlobalSearch() {
  const [q, setQ] = useState('');
  const [openBox, setOpen] = useState(false);
  const [idx, setIdx] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { data: mascotas } = useApi<Mascota[]>('/mascotas');
  const { data: propietarios } = useApi<Propietario[]>('/propietarios');
  const owners = new Map((propietarios ?? []).map((o) => [o.id, o]));
  const s = q.trim().toLowerCase();
  const results = s ? (mascotas ?? []).filter((m) => {
    const o = owners.get(m.propietarioId);
    return [m.nombre, m.raza, m.especie, o?.nombre, o?.documento].some((v) => String(v ?? '').toLowerCase().includes(s));
  }).slice(0, 7) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '');
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !document.querySelector('.modal-wrap')) { e.preventDefault(); input.current?.focus(); }
    };
    const onClick = (e: MouseEvent) => { if (!(e.target as Element).closest('#gsearch')) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  useLayoutEffect(() => {
    if (openBox && s && box.current && !reduced()) gsap.from(box.current.querySelectorAll('.sr-item'), { x: -8, opacity: 0, duration: 0.25, stagger: 0.03 });
  }, [s, openBox]);

  const go = (id: number) => { setQ(''); setOpen(false); input.current?.blur(); router.push(`/mascotas/${id}`); };

  return (
    <div className="search" id="gsearch">
      <i className="ph ph-magnifying-glass" />
      <input ref={input} type="search" placeholder="Buscar mascota, propietario o documento…" autoComplete="off" aria-label="Buscar mascotas"
        value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setIdx(-1); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); if (!results.length) return;
            setIdx((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
          } else if (e.key === 'Enter') { const r = results[idx] ?? results[0]; if (r) go(r.id); }
          else if (e.key === 'Escape') { setQ(''); setOpen(false); input.current?.blur(); }
        }} />
      <kbd>/</kbd>
      <div className={`search-results ${openBox && s ? 'open' : ''}`} ref={box} role="listbox">
        {results.length ? results.map((m, i) => (
          <button key={m.id} className={`sr-item ${i === idx ? 'focus' : ''}`} onClick={() => go(m.id)}>
            <PetAvatar pet={m} size={36} /><div><b>{m.nombre}</b><small>{m.raza} · {owners.get(m.propietarioId)?.nombre}</small></div>
          </button>
        )) : <div className="sr-empty">Sin resultados para “{q}”</div>}
      </div>
    </div>
  );
}
