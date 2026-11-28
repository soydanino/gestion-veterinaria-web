'use client';
/** Sesión: usuario autenticado (JWT), permisos por rol y filtro global de sede. */
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSWRConfig } from 'swr';
import { api, getToken, setToken, UNAUTHORIZED_EVENT } from './api';
import type { Rol, User } from './types';

interface Session {
  user: User | null;
  status: 'loading' | 'authenticated' | 'anonymous';
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
  /** ¿El usuario tiene alguno de estos roles? */
  can: (...roles: Rol[]) => boolean;
  /** Filtro de sede de la barra superior: 'all' o id de sede. */
  sede: number | 'all';
  setSede: (s: number | 'all') => void;
  /** Para filtrar listas por la sede elegida. */
  inSede: (x: { sedeId: number }) => boolean;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Session['status']>('loading');
  const [sede, setSedeState] = useState<number | 'all'>(() => {
    const saved = typeof window === 'undefined' ? null : window.sessionStorage.getItem('gv_sede');
    return saved && saved !== 'all' ? Number(saved) : 'all';
  });
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (!getToken()) { void Promise.resolve().then(() => setStatus('anonymous')); return; }
    api.get<User>('/auth/me')
      .then((u) => { setUser(u); setStatus('authenticated'); })
      .catch(() => { setToken(null); setStatus('anonymous'); });
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('anonymous');
    setSedeState('all');
    window.sessionStorage.removeItem('gv_sede');
    mutate(() => true, undefined, { revalidate: false });
  }, [mutate]);

  useEffect(() => {
    const onUnauth = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauth);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauth);
  }, [logout]);

  const login = useCallback(async (username: string, password: string) => {
    const r = await api.post<{ token: string; user: User }>('/auth/login', { username, password });
    setToken(r.token);
    setUser(r.user);
    setStatus('authenticated');
    return r.user;
  }, []);

  const value = useMemo<Session>(() => ({
    user, status, login, logout, sede,
    setSede: (s) => { setSedeState(s); window.sessionStorage.setItem('gv_sede', String(s)); },
    can: (...roles) => !!user && roles.includes(user.rol),
    inSede: (x) => sede === 'all' || x.sedeId === sede,
  }), [user, status, login, logout, sede]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return s;
}
