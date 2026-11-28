'use client';
/**
 * Acceso a datos con SWR. `useApi('/mascotas')` hace GET a /api/mascotas y cachea.
 * Después de una mutación llama `refresh()` (de useRefresh) para revalidar todas las vistas.
 */
import useSWR, { useSWRConfig } from 'swr';
import { useCallback, useMemo } from 'react';
import { api } from './api';
import type { Mascota, Profesional, Propietario, Sede, Servicio } from './types';

export function useApi<T>(path: string | null) {
  return useSWR<T>(path, (p: string) => api.get<T>(p), { revalidateOnFocus: true, keepPreviousData: true });
}

/** Revalida todas las consultas cacheadas (equivale al refresh() del prototipo). */
export function useRefresh() {
  const { mutate } = useSWRConfig();
  return useCallback(() => mutate((key) => typeof key === 'string' && key.startsWith('/'), undefined, { revalidate: true }), [mutate]);
}

const FALLBACK = {
  sede: { id: 0, nombre: '—', direccion: '', telefono: '', servicios: [] } as Sede,
  svc: { id: 0, nombre: '—', tipo: 'clinico', duracion: 30, precio: 0, icon: 'ph-question' } as Servicio,
  prof: { id: 0, nombre: '—', rol: 'Veterinario', sedeId: 0, especialidad: '' } as Profesional,
  pet: { id: 0, nombre: '—', especie: 'Otro', raza: '', sexo: 'Macho', nacimiento: null, peso: null, propietarioId: 0, color: '#C79A6B' } as Mascota,
  owner: { id: 0, nombre: '—', documento: '', telefono: '', correo: '', direccion: '' } as Propietario,
};

/**
 * Catálogos que casi todas las vistas necesitan para mostrar nombres:
 * sedes, servicios, profesionales, mascotas y propietarios, con búsqueda por id.
 */
export function useLookups() {
  const sedes = useApi<Sede[]>('/sedes');
  const servicios = useApi<Servicio[]>('/servicios');
  const profesionales = useApi<Profesional[]>('/profesionales');
  const mascotas = useApi<Mascota[]>('/mascotas');
  const propietarios = useApi<Propietario[]>('/propietarios');

  return useMemo(() => {
    const idx = <T extends { id: number }>(list?: T[]) => new Map((list ?? []).map((x) => [x.id, x]));
    const S = idx(sedes.data), V = idx(servicios.data), P = idx(profesionales.data), M = idx(mascotas.data), O = idx(propietarios.data);
    const error = sedes.error || servicios.error || profesionales.error || mascotas.error || propietarios.error;
    return {
      ready: !!(sedes.data && servicios.data && profesionales.data && mascotas.data && propietarios.data),
      error,
      sedes: sedes.data ?? [],
      servicios: servicios.data ?? [],
      profesionales: profesionales.data ?? [],
      mascotas: mascotas.data ?? [],
      propietarios: propietarios.data ?? [],
      sede: (id?: number | null) => (id && S.get(id)) || FALLBACK.sede,
      svc: (id?: number | null) => (id && V.get(id)) || FALLBACK.svc,
      prof: (id?: number | null) => (id && P.get(id)) || FALLBACK.prof,
      pet: (id?: number | null) => (id && M.get(id)) || FALLBACK.pet,
      owner: (id?: number | null) => (id && O.get(id)) || FALLBACK.owner,
      /** Opciones para <select> de mascotas: "Luna (Perro) · María López". */
      petOptions: (ph = 'Selecciona una mascota') => [{ value: '', label: ph }].concat(
        [...(mascotas.data ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((m) => ({ value: String(m.id), label: `${m.nombre} (${m.especie}) · ${O.get(m.propietarioId)?.nombre ?? '—'}` }))),
      ownerOptions: (ph = 'Selecciona un propietario') => [{ value: '', label: ph }].concat(
        [...(propietarios.data ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((o) => ({ value: String(o.id), label: `${o.nombre} · CC ${o.documento}` }))),
      sedeOptions: (servicioId?: number) => (sedes.data ?? []).filter((s) => !servicioId || s.servicios.includes(servicioId)).map((s) => ({ value: String(s.id), label: s.nombre })),
      vetOptions: (sedeId?: number) => (profesionales.data ?? []).filter((p) => p.rol === 'Veterinario' && (!sedeId || p.sedeId === sedeId)).map((p) => ({ value: String(p.id), label: `${p.nombre} · ${S.get(p.sedeId)?.nombre ?? '—'}` })),
    };
  }, [sedes.data, servicios.data, profesionales.data, mascotas.data, propietarios.data, sedes.error, servicios.error, profesionales.error, mascotas.error, propietarios.error]);
}
export type Lookups = ReturnType<typeof useLookups>;
