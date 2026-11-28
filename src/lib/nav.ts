import type { Rol } from './types';

export const ALL: Rol[] = ['Administrador', 'Recepcionista', 'Veterinario', 'Peluquero', 'Ventas'];

export const ROLES: Record<Rol, { icon: string; desc: string; user: string }> = {
  Administrador: { icon: 'ph-shield-check', desc: 'Sedes, servicios, productos y personal', user: 'admin' },
  Recepcionista: { icon: 'ph-identification-card', desc: 'Propietarios, mascotas y citas', user: 'recepcion' },
  Veterinario: { icon: 'ph-stethoscope', desc: 'Historia clínica y atenciones', user: 'lgomez' },
  Peluquero: { icon: 'ph-scissors', desc: 'Citas y servicios de peluquería', user: 'shenao' },
  Ventas: { icon: 'ph-storefront', desc: 'Ventas y consulta de inventario', user: 'cdiaz' },
};

/** Clave de badge que se resuelve con los KPIs del dashboard. */
export type BadgeKey = 'vacunasPendientes' | 'examenesSolicitados' | 'bajoMinimo';

export interface NavItem { id: string; label: string; short: string; icon: string; roles: Rol[]; badge?: BadgeKey }
export interface NavGroup { group: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  { group: 'General', items: [
    { id: 'inicio', label: 'Inicio', short: 'Inicio', icon: 'ph-house-line', roles: ALL },
    { id: 'mascotas', label: 'Propietarios y mascotas', short: 'Mascotas', icon: 'ph-paw-print', roles: ['Administrador', 'Recepcionista', 'Veterinario'] },
    { id: 'citas', label: 'Citas', short: 'Citas', icon: 'ph-calendar-dots', roles: ['Administrador', 'Recepcionista', 'Veterinario'] },
  ] },
  { group: 'Clínica', items: [
    { id: 'vacunacion', label: 'Vacunación', short: 'Vacunas', icon: 'ph-syringe', roles: ['Administrador', 'Recepcionista', 'Veterinario'], badge: 'vacunasPendientes' },
    { id: 'clinica', label: 'Hospitalización y cirugía', short: 'Clínica', icon: 'ph-bed', roles: ['Administrador', 'Veterinario'] },
    { id: 'laboratorio', label: 'Laboratorio', short: 'Lab', icon: 'ph-flask', roles: ['Administrador', 'Veterinario'], badge: 'examenesSolicitados' },
  ] },
  { group: 'Servicios', items: [
    { id: 'peluqueria', label: 'Peluquería', short: 'Peluquería', icon: 'ph-scissors', roles: ['Administrador', 'Recepcionista', 'Peluquero'] },
    { id: 'ventas', label: 'Ventas', short: 'Ventas', icon: 'ph-shopping-cart', roles: ['Administrador', 'Ventas'] },
    { id: 'inventario', label: 'Productos e inventario', short: 'Inventario', icon: 'ph-package', roles: ['Administrador', 'Ventas'], badge: 'bajoMinimo' },
  ] },
  { group: 'Administración', items: [
    { id: 'sedes', label: 'Sedes y servicios', short: 'Sedes', icon: 'ph-buildings', roles: ['Administrador'] },
    { id: 'agente', label: 'Recordatorios y agente', short: 'Agente', icon: 'ph-robot', roles: ['Administrador', 'Recepcionista'] },
  ] },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items);
export const navFor = (rol: Rol) => NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(rol)) })).filter((g) => g.items.length);
export const canSee = (rol: Rol, id: string) => !!NAV_ITEMS.find((i) => i.id === id)?.roles.includes(rol);

/** Próxima tarea programada del agente (para el pie del menú). */
export function nextAgentJob(hour: number) {
  const jobs: [number, string, string][] = [[1, 'Mantener la base de datos', '1:00 a.m.'], [6, 'Recordar citas de mañana', '6:00 a.m.'], [7, 'Detectar vacunas pendientes', '7:00 a.m.'], [22, 'Alertar inventario bajo', '10:00 p.m.']];
  const n = jobs.find((j) => j[0] > hour) ?? jobs[0];
  return { name: n[1], label: n[2] };
}
