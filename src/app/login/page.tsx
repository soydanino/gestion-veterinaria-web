'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useSession } from '@/lib/session';
import { ROLES, ALL } from '@/lib/nav';
import type { Rol } from '@/lib/types';
import { Field, Form } from '@/components/ui/form';
import { Hero, Logo } from '@/components/ui/svg';
import { reduced } from '@/components/ui/anim';
import { useOverlay } from '@/components/ui/overlay';

export default function LoginPage() {
  const { status, login } = useSession();
  const router = useRouter();
  const { toast } = useOverlay();
  const [role, setRole] = useState<Rol>('Recepcionista');
  const root = useRef<HTMLDivElement>(null);
  const userInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (status === 'authenticated') router.replace('/inicio'); }, [status, router]);

  useGSAP(() => {
    if (reduced()) return;
    gsap.from('.la', { y: 24, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.hero-svg .h-blob', { scale: 0.6, opacity: 0, transformOrigin: '50% 50%', duration: 1.2, ease: 'power3.out' });
    gsap.from('.hero-svg .h-dog', { y: 60, opacity: 0, duration: 0.9, delay: 0.2, ease: 'back.out(1.6)' });
    gsap.from('.hero-svg .h-cat', { y: 60, opacity: 0, duration: 0.9, delay: 0.35, ease: 'back.out(1.6)' });
    gsap.from('.hero-svg .h-card', { scale: 0.7, opacity: 0, transformOrigin: '50% 50%', duration: 0.7, delay: 0.6, stagger: 0.15, ease: 'back.out(2)' });
    gsap.to('.hero-svg .h-card', { y: '-=10', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.6, delay: 1.4 });
    gsap.to('.hero-svg .h-dot', { y: '-=14', duration: 2, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.4 });
    gsap.to('.hero-svg .h-tail', { rotate: 14, transformOrigin: '0% 100%', duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.hero-svg .h-tongue', { scaleY: 1.25, transformOrigin: '50% 0%', duration: 0.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.timeline({ repeat: -1, repeatDelay: 3 }).to('.hero-svg .h-eyes', { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.08 }).to('.hero-svg .h-eyes', { scaleY: 1, duration: 0.12 });
  }, { scope: root, dependencies: [status === 'anonymous'] });

  const pick = (r: Rol) => {
    setRole(r);
    if (userInput.current) userInput.current.value = ROLES[r].user;
    gsap.fromTo(`.role[data-role="${r}"] .hv-ico`, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  };

  if (status !== 'anonymous') return <div className="boot"><Logo /></div>;

  return (
    <div className="login" ref={root}>
      <section className="login-art">
        <div className="brand la"><Logo /><div><b>Gestión Veterinaria</b><span>Sistema de información clínico</span></div></div>
        <div>
          <h1 className="la">Toda la clínica, <em>en un solo lugar.</em></h1>
          <p className="lead la">Mascotas, citas, historia clínica, inventario y ventas de todas las sedes, conectados en un mismo sistema.</p>
        </div>
        <Hero />
        <div className="login-chips la">
          <span><i className="ph-duotone ph-clipboard-text" />Historia clínica</span>
          <span><i className="ph-duotone ph-calendar-dots" />Citas por sede</span>
          <span><i className="ph-duotone ph-package" />Inventario por sede</span>
          <span><i className="ph-duotone ph-robot" />Recordatorios automáticos</span>
        </div>
      </section>
      <section className="login-form">
        <div className="login-box">
          <span className="eyebrow la">Aplicación web · v1.0</span>
          <h2 className="la">Ingresa a tu cuenta</h2>
          <p className="la">Elige un rol de demostración o escribe tu usuario.</p>
          <div className="roles">
            {ALL.map((r) => (
              <button key={r} type="button" data-role={r} className={`role hv la ${role === r ? 'selected' : ''}`} onClick={() => pick(r)}>
                <span className="hv-ico"><i className={`ph-duotone ${ROLES[r].icon}`} /></span>
                <span><b>{r}</b><small>{ROLES[r].desc}</small></span>
              </button>
            ))}
          </div>
          <Form id="login-form" className="login-fields la" onSubmit={async (d, f) => {
            const errs: Record<string, string> = {};
            if (!d.username) errs.username = 'Escribe tu usuario.';
            if (!d.password) errs.password = 'Escribe tu contraseña.';
            if (Object.keys(errs).length) return f.fail(errs);
            const u = await login(String(d.username), String(d.password));
            toast(`Bienvenido(a), ${u.nombre}`);
            gsap.to('.login', { opacity: 0, scale: 0.98, duration: 0.35, ease: 'power2.in', onComplete: () => router.replace('/inicio') });
          }}>
            <Field label="Usuario" name="username" defaultValue={ROLES[role].user} inputProps={{ ref: userInput, autoComplete: 'username', autoCapitalize: 'none' }} />
            <Field label="Contraseña" name="password" type="password" inputProps={{ autoComplete: 'current-password' }} />
            <button className="btn btn-primary" type="submit" form="login-form"><i className="ph-bold ph-sign-in" />Ingresar</button>
          </Form>
          <p className="login-note la"><i className="ph-duotone ph-info" />Usuarios de demostración: admin, recepcion, lgomez, shenao y cdiaz. Pide la contraseña al equipo.</p>
        </div>
      </section>
    </div>
  );
}
