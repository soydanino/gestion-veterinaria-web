'use client';
/**
 * Landing pública para presentar y vender el sistema.
 * Si el usuario ya inició sesión, se redirige directo a /inicio.
 */
import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useSession } from '@/lib/session';
import { Hero, Logo } from '@/components/ui/svg';
import { reduced } from '@/components/ui/anim';
import './landing.css';

const PAINS = [
  { icon: 'ph-files', title: 'Información dispersa', text: 'Historias en papel, citas en cuadernos e inventario en hojas de cálculo que nadie cruza.' },
  { icon: 'ph-clock-countdown', title: 'Seguimiento que se pierde', text: 'Vacunas que vencen sin aviso, exámenes sin resultado y pacientes hospitalizados sin registro diario.' },
  { icon: 'ph-buildings', title: 'Sedes desconectadas', text: 'Cada sede maneja su agenda y su stock por separado, sin una vista de toda la clínica.' },
];

const FEATURES = [
  { icon: 'ph-paw-print', tone: 'green', title: 'Mascotas e historia clínica', text: 'Ficha de cada paciente con consultas, vacunas, cirugías, hospitalizaciones y laboratorio en una sola línea de tiempo.', a: 'stamp' },
  { icon: 'ph-calendar-dots', tone: 'blue', title: 'Agenda inteligente', text: 'Citas por sede, servicio y profesional. El sistema solo muestra horarios libres y evita choques.', a: 'pop' },
  { icon: 'ph-syringe', tone: 'peach', title: 'Vacunación al día', text: 'Detecta dosis vencidas o próximas a vencer y avisa a los propietarios automáticamente.', a: 'swing' },
  { icon: 'ph-bed', tone: 'violet', title: 'Hospitalización y cirugía', text: 'Programa cirugías, registra seguimientos diarios y altas con todo el contexto clínico.', a: 'bob' },
  { icon: 'ph-flask', tone: 'yellow', title: 'Laboratorio aliado', text: 'Solicitudes de examen en un tablero: solicitado, en proceso y resultado en la historia clínica.', a: 'bubble' },
  { icon: 'ph-scissors', tone: 'pink', title: 'Peluquería', text: 'Agenda de estética, registro de servicios realizados y comportamiento de la mascota.', a: 'snip' },
  { icon: 'ph-shopping-cart', tone: 'green', title: 'Punto de venta', text: 'Ventas rápidas con recibo; el inventario de la sede se descuenta en el mismo momento.', a: 'pop' },
  { icon: 'ph-package', tone: 'blue', title: 'Inventario por sede', text: 'Existencias, mínimos y ajustes por sede, con alertas cuando un producto se está agotando.', a: 'shuffle' },
];

const JOBS = [
  { h: '1:00 a.m.', icon: 'ph-database', title: 'Mantiene la base de datos', text: 'Limpia datos temporales y reorganiza índices.' },
  { h: '6:00 a.m.', icon: 'ph-calendar-check', title: 'Recuerda las citas de mañana', text: 'Avisa a cada propietario por WhatsApp o correo.' },
  { h: '7:00 a.m.', icon: 'ph-syringe', title: 'Detecta vacunas pendientes', text: 'Notifica dosis vencidas o de esta semana.' },
  { h: '10:00 p.m.', icon: 'ph-package', title: 'Alerta inventario bajo', text: 'Informa al administrador qué reponer y dónde.' },
];

const ROLES = [
  { icon: 'ph-shield-check', name: 'Administrador', text: 'Sedes, servicios, personal, productos y reportes.' },
  { icon: 'ph-identification-card', name: 'Recepción', text: 'Propietarios, mascotas, citas y recordatorios.' },
  { icon: 'ph-stethoscope', name: 'Veterinario', text: 'Atenciones, vacunas, cirugías y laboratorio.' },
  { icon: 'ph-scissors', name: 'Peluquería', text: 'Su agenda de estética y servicios realizados.' },
  { icon: 'ph-storefront', name: 'Ventas', text: 'Punto de venta y consulta de inventario.' },
];

const ICON_LOOP: Record<string, (el: Element) => gsap.core.Animation> = {
  stamp: (el) => gsap.timeline({ repeat: -1, repeatDelay: 2.4 }).to(el, { scale: 1.15, rotation: -8, duration: 0.25 }).to(el, { scale: 1, rotation: 0, duration: 0.6, ease: 'elastic.out(1,.4)' }),
  pop: (el) => gsap.timeline({ repeat: -1, repeatDelay: 2.2 }).to(el, { scale: 1.18, duration: 0.2 }).to(el, { scale: 1, duration: 0.5, ease: 'back.out(3)' }),
  swing: (el) => gsap.fromTo(el, { rotation: -10 }, { rotation: 10, duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
  bob: (el) => gsap.to(el, { y: -6, duration: 1.2, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
  bubble: (el) => gsap.timeline({ repeat: -1, repeatDelay: 1.6 }).to(el, { y: -5, rotation: -8, duration: 0.3 }).to(el, { y: 0, rotation: 8, duration: 0.3 }).to(el, { rotation: 0, duration: 0.6, ease: 'elastic.out(1,.4)' }),
  snip: (el) => gsap.timeline({ repeat: -1, repeatDelay: 1.8 }).to(el, { scaleX: 0.8, duration: 0.12 }).to(el, { scaleX: 1, duration: 0.14 }).to(el, { scaleX: 0.8, duration: 0.12 }).to(el, { scaleX: 1, duration: 0.3, ease: 'back.out(3)' }),
  shuffle: (el) => gsap.timeline({ repeat: -1, repeatDelay: 2 }).to(el, { x: -5, rotation: -6, duration: 0.15 }).to(el, { x: 5, rotation: 6, duration: 0.15 }).to(el, { x: 0, rotation: 0, duration: 0.45, ease: 'back.out(3)' }),
};

export default function Landing() {
  const { status } = useSession();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => { if (status === 'authenticated') router.replace('/inicio'); }, [status, router]);

  useGSAP(() => {
    if (reduced()) return;
    // Hero
    gsap.from('.lp-hero .lp-in', { y: 28, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.lp-hero .hero-svg .h-dog', { y: 60, opacity: 0, duration: 0.9, delay: 0.25, ease: 'back.out(1.6)' });
    gsap.from('.lp-hero .hero-svg .h-cat', { y: 60, opacity: 0, duration: 0.9, delay: 0.4, ease: 'back.out(1.6)' });
    gsap.to('.lp-hero .hero-svg .h-card', { y: '-=10', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.6, delay: 1.2 });
    gsap.to('.lp-hero .hero-svg .h-tail', { rotate: 14, transformOrigin: '0% 100%', duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.from('.lp-float', { scale: 0.6, opacity: 0, duration: 0.7, stagger: 0.18, delay: 0.8, ease: 'back.out(2)' });
    gsap.to('.lp-float', { y: '-=12', duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.5, delay: 1.6 });
    // Secciones al hacer scroll
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const items = e.target.querySelectorAll('.lp-rv');
      gsap.fromTo(items, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' });
      e.target.querySelectorAll('[data-a]').forEach((el, i) => { ICON_LOOP[(el as HTMLElement).dataset.a!]?.(el).delay(0.8 + i * 0.1); });
      const fill = e.target.querySelector('.lp-clock-fill');
      if (fill) gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'power2.inOut', delay: 0.3 });
    }), { threshold: 0.15 });
    root.current?.querySelectorAll('.lp-section').forEach((s) => {
      s.querySelectorAll('.lp-rv').forEach((el) => gsap.set(el, { opacity: 0 }));
      io.observe(s);
    });
    return () => io.disconnect();
  }, { scope: root });

  return (
    <div className="lp" ref={root}>
      <header className="lp-nav">
        <Link href="/" className="lp-brand"><Logo /><span>Gestión Veterinaria</span></Link>
        <nav className="lp-links">
          <a href="#funciones">Funciones</a><a href="#agente">Automatización</a><a href="#roles">Roles</a>
        </nav>
        <div className="lp-nav-cta">
          <Link href="/presentacion" className="btn btn-ghost lp-hide-sm"><i className="ph-bold ph-presentation-chart" />Presentación</Link>
          <Link href="/login" className="btn btn-primary"><i className="ph-bold ph-sign-in" />Probar demo</Link>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <span className="eyebrow lp-in">Software para clínicas veterinarias</span>
          <h1 className="lp-in">Toda tu clínica, <em>en un solo lugar.</em></h1>
          <p className="lp-in">Historia clínica, citas, vacunación, laboratorio, peluquería, ventas e inventario de todas tus sedes, conectados y con recordatorios automáticos para tus clientes.</p>
          <div className="lp-cta lp-in">
            <Link href="/login" className="btn btn-primary lp-btn-lg"><i className="ph-bold ph-play-circle" />Probar la demo</Link>
            <a href="#funciones" className="btn lp-btn-outline lp-btn-lg"><i className="ph-bold ph-squares-four" />Ver funciones</a>
          </div>
          <ul className="lp-trust lp-in">
            <li><i className="ph-duotone ph-buildings" />Multisede</li>
            <li><i className="ph-duotone ph-users-three" />5 roles</li>
            <li><i className="ph-duotone ph-device-mobile" />Funciona en el celular</li>
            <li><i className="ph-duotone ph-robot" />Recordatorios automáticos</li>
          </ul>
        </div>
        <div className="lp-hero-art">
          <Hero />
          <div className="lp-float f1"><i className="ph-duotone ph-calendar-check" /><div><b>Cita programada</b><small>Luna · mañana 08:30</small></div></div>
          <div className="lp-float f2"><i className="ph-duotone ph-syringe" /><div><b>Vacuna por vencer</b><small>Rabia · en 5 días</small></div></div>
          <div className="lp-float f3"><i className="ph-duotone ph-chat-circle-text" /><div><b>Recordatorio enviado</b><small>WhatsApp · 6:00 a.m.</small></div></div>
        </div>
      </section>

      <section className="lp-section lp-pains">
        <div className="lp-head lp-rv"><span className="eyebrow">El problema</span><h2>¿Tu clínica todavía funciona así?</h2></div>
        <div className="lp-grid3">
          {PAINS.map((p) => (
            <article key={p.title} className="lp-pain lp-rv"><i className={`ph-duotone ${p.icon}`} /><h3>{p.title}</h3><p>{p.text}</p></article>
          ))}
        </div>
      </section>

      <section className="lp-section lp-showcase">
        <div className="lp-head lp-rv"><span className="eyebrow">La solución</span><h2>Un sistema que se ve y se usa como tu clínica trabaja</h2>
          <p>Cada persona entra con su usuario y ve solo lo que necesita. La información se comparte entre sedes al instante.</p></div>
        <div className="lp-shots lp-rv">
          <div className="lp-browser">
            <div className="lp-browser-bar"><span /><span /><span /><em>gestion-veterinaria · Inicio</em></div>
            <Image src="/landing/desk-inicio.jpg" alt="Panel de inicio del administrador con citas del día, alertas y actividad del agente" width={2160} height={1350} priority />
          </div>
          <div className="lp-phone">
            <Image src="/landing/mob-citas.jpg" alt="Agenda de citas en el celular" width={780} height={1688} />
          </div>
        </div>
      </section>

      <section className="lp-section" id="funciones">
        <div className="lp-head lp-rv"><span className="eyebrow">Funciones</span><h2>Todo lo que una clínica veterinaria necesita</h2></div>
        <div className="lp-features">
          {FEATURES.map((f) => (
            <article key={f.title} className={`lp-feature lp-rv t-${f.tone}`}>
              <span className="lp-ico"><i className={`ph-duotone ${f.icon}`} data-a={f.a} /></span>
              <h3>{f.title}</h3><p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section lp-agent" id="agente">
        <div className="lp-head lp-rv"><span className="eyebrow">Automatización</span><h2>Un asistente que trabaja mientras la clínica duerme</h2>
          <p>El agente del sistema ejecuta tareas a una hora fija, sin que nadie tenga que acordarse.</p></div>
        <div className="lp-clock lp-rv"><div className="lp-clock-line"><div className="lp-clock-fill" /></div></div>
        <div className="lp-jobs">
          {JOBS.map((j) => (
            <article key={j.h} className="lp-job lp-rv">
              <span className="lp-time">{j.h}</span>
              <i className={`ph-duotone ${j.icon}`} />
              <h3>{j.title}</h3><p>{j.text}</p>
            </article>
          ))}
        </div>
        <div className="lp-agent-shot lp-rv">
          <Image src="/landing/desk-agente.jpg" alt="Panel del agente con la línea de 24 horas, tareas programadas y recordatorios enviados" width={2160} height={1350} />
        </div>
      </section>

      <section className="lp-section" id="roles">
        <div className="lp-head lp-rv"><span className="eyebrow">Roles y permisos</span><h2>Cada quien ve lo que le corresponde</h2></div>
        <div className="lp-roles">
          {ROLES.map((r) => (
            <article key={r.name} className="lp-role lp-rv"><i className={`ph-duotone ${r.icon}`} /><div><h3>{r.name}</h3><p>{r.text}</p></div></article>
          ))}
        </div>
        <div className="lp-pair lp-rv">
          <div className="lp-browser">
            <div className="lp-browser-bar"><span /><span /><span /><em>gestion-veterinaria · Ventas</em></div>
            <Image src="/landing/desk-ventas.jpg" alt="Punto de venta con productos y carrito" width={2160} height={1350} />
          </div>
          <ul className="lp-checks">
            <li><i className="ph-bold ph-check-circle" />Inicio de sesión seguro con permisos por rol</li>
            <li><i className="ph-bold ph-check-circle" />Diseño responsive: escritorio, tablet y celular</li>
            <li><i className="ph-bold ph-check-circle" />Validaciones que evitan citas cruzadas y ventas sin stock</li>
            <li><i className="ph-bold ph-check-circle" />Datos en la nube, disponibles desde cualquier sede</li>
          </ul>
        </div>
      </section>

      <section className="lp-section lp-final">
        <div className="lp-final-box lp-rv">
          <div>
            <h2>Conoce el sistema por dentro</h2>
            <p>Entra a la demo con cualquiera de los roles y recorre la clínica completa.</p>
          </div>
          <div className="lp-cta">
            <Link href="/login" className="btn btn-primary lp-btn-lg"><i className="ph-bold ph-play-circle" />Probar la demo</Link>
            <Link href="/presentacion" className="btn lp-btn-outline lp-btn-lg"><i className="ph-bold ph-presentation-chart" />Ver presentación</Link>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-brand"><Logo /><span>Gestión Veterinaria</span></div>
        <p>Proyecto de Ingeniería de Software · Pontificia Universidad Javeriana Cali · 2026-2<br />David Nino · Isabella Ramirez · Isabella Arango</p>
        <div className="lp-foot-links">
          <a href="https://github.com/soydanino/gestion-veterinaria-web" target="_blank" rel="noopener"><i className="ph-bold ph-github-logo" />Web</a>
          <a href="https://github.com/soydanino/gestion-veterinaria-api" target="_blank" rel="noopener"><i className="ph-bold ph-github-logo" />API</a>
        </div>
      </footer>
    </div>
  );
}
