/** Formatos y fechas. La clínica opera en hora de Colombia (America/Bogota). */
export const TZ = 'America/Bogota';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

const parse = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Fecha de hoy en Colombia, desplazada `off` días. */
export function dISO(off = 0) {
  const base = parse(new Date().toLocaleDateString('en-CA', { timeZone: TZ }));
  base.setDate(base.getDate() + off);
  return toISO(base);
}
export const today = () => dISO(0);
export const addDays = (iso: string, n: number) => { const d = parse(iso); d.setDate(d.getDate() + n); return toISO(d); };

/** Hora actual en Colombia 'HH:mm'. */
export const nowHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
export const hourNow = () => Number(nowHM().slice(0, 2));

export const money = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0);
export const fdate = (iso?: string | null) => { if (!iso) return '—'; const d = parse(iso); return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`; };
export const fshort = (iso: string) => { const d = parse(iso); return `${d.getDate()} ${MESES[d.getMonth()]}`; };
export const flong = (iso: string) => parse(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const dayName = (iso: string) => DIAS[parse(iso).getDay()];
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
export function relDay(iso: string) {
  const n = daysBetween(today(), iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  return n > 0 ? `En ${n} días` : `Hace ${-n} días`;
}
export function age(iso?: string | null) {
  if (!iso) return 'Edad desconocida';
  const b = parse(iso), now = parse(today());
  let m = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) m--;
  if (m < 12) return `${Math.max(m, 0)} ${m === 1 ? 'mes' : 'meses'}`;
  const y = Math.floor(m / 12);
  return `${y} ${y === 1 ? 'año' : 'años'}`;
}
export const initials = (name: string) => name.replace(/^(Dra?\.)\s*/, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const firstName = (name: string) => name.replace(/^Dra?\.\s*/, '').split(' ')[0];
export const plural = (n: number, s: string, p = s + 's') => (n === 1 ? s : p);
export const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
