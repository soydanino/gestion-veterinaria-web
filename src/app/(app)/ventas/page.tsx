'use client';
/** Ventas: punto de venta con carrito, confirmación con recibo y ventas recientes. */
import { useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ApiError, api, qs } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { useSession } from '@/lib/session';
import { fdate, money, nowHM, relDay, today } from '@/lib/format';
import type { Producto, Venta } from '@/lib/types';
import { flashId, reduced, View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { Modal, useOverlay } from '@/components/ui/overlay';

interface CartItem { productoId: number; cantidad: number }
interface ReceiptData {
  items: { productoId: number; cantidad: number; precio: number }[]; total: number; sedeId: number;
  fecha: string; hora: string; propietarioId: number | null; vendedor: string;
}
type Cat = 'Todos' | 'Medicamento' | 'Alimento';

const icoOf = (p: Producto) => (p.categoria === 'Alimento' ? 'ph-bowl-food' : 'ph-pill');
const toneOf = (p: Producto) => (p.categoria === 'Alimento' ? 't-coral' : 't-teal');

export default function VentasPage() {
  const { user, sede } = useSession();
  const L = useLookups();
  const { open, confirm, info, toast } = useOverlay();
  const refresh = useRefresh();
  const prods = useApi<Producto[]>('/productos');
  const ventas = useApi<Venta[]>('/ventas' + qs({ sedeId: sede }));
  const [sedeSel, setSedeSel] = useState<number | null>(null);
  const [cat, setCat] = useState<Cat>('Todos');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cliente, setCliente] = useState('');
  const totalRef = useRef<HTMLElement>(null);
  const prodIdx = useMemo(() => new Map((prods.data ?? []).map((p) => [p.id, p])), [prods.data]);

  if (prods.error || ventas.error || L.error) return <LoadError error={prods.error || ventas.error || L.error} retry={() => { prods.mutate(); ventas.mutate(); }} />;
  if (!prods.data || !ventas.data || !L.ready) return <Loading />;

  const sd = sedeSel ?? (sede !== 'all' ? sede : L.sedes[0]?.id ?? 0);
  const stockOf = (id: number) => prodIdx.get(id)?.existencias[sd] ?? 0;
  const inCart = (id: number) => cart.find((i) => i.productoId === id)?.cantidad ?? 0;
  const total = cart.reduce((s, i) => s + i.cantidad * (prodIdx.get(i.productoId)?.precio ?? 0), 0);
  const q = query.toLowerCase();
  const list = prods.data.filter((p) => (cat === 'Todos' || p.categoria === cat) && (!q || p.nombre.toLowerCase().includes(q)));
  const recent = ventas.data.slice(0, 8);

  const receipt = (v: ReceiptData) => (
    <>
      <div className="receipt">
        {v.items.map((i) => <div className="r" key={i.productoId}><span>{i.cantidad} × {prodIdx.get(i.productoId)?.nombre ?? '—'}</span><span>{money(i.precio * i.cantidad)}</span></div>)}
        <div className="r tot"><span>Total</span><span>{money(v.total)}</span></div>
      </div>
      <p style={{ marginTop: 10, fontSize: 13, color: 'var(--muted)' }}>
        {L.sede(v.sedeId).nombre} · {fdate(v.fecha)} {v.hora} · {v.propietarioId ? L.owner(v.propietarioId).nombre : 'Cliente ocasional'} · Vendedor: {v.vendedor}
      </p>
    </>
  );

  const add = (id: number, from?: HTMLElement | null) => {
    if (inCart(id) >= stockOf(id)) { toast('No hay más unidades en esta sede', 'warn'); return; }
    setCart((c) => (c.some((i) => i.productoId === id) ? c.map((i) => (i.productoId === id ? { ...i, cantidad: i.cantidad + 1 } : i)) : [...c, { productoId: id, cantidad: 1 }]));
    const target = totalRef.current;
    if (!reduced() && from && target) {
      const r = from.getBoundingClientRect(), c = target.getBoundingClientRect(), dot = document.createElement('div');
      dot.style.cssText = `position:fixed;z-index:90;width:14px;height:14px;border-radius:50%;background:var(--coral);left:${r.left + r.width / 2}px;top:${r.top + 20}px;pointer-events:none`;
      document.body.appendChild(dot);
      gsap.to(dot, { left: c.left + c.width / 2, top: c.top, scale: 0.4, duration: 0.55, ease: 'power2.in', onComplete: () => dot.remove() });
      gsap.fromTo(target, { scale: 1.15, color: '#B4552A' }, { scale: 1, color: '#133A38', duration: 0.5, delay: 0.45, ease: 'back.out(3)' });
    }
  };
  const dec = (id: number) => setCart((c) => c.flatMap((i) => (i.productoId !== id ? [i] : i.cantidad > 1 ? [{ ...i, cantidad: i.cantidad - 1 }] : [])));

  const clear = async () => {
    if (await confirm({ title: '¿Vaciar la venta?', message: 'Se quitarán todos los productos del carrito.', confirmText: 'Vaciar', danger: true })) setCart([]);
  };
  const changeSede = async (v: number) => {
    if (cart.length && !(await confirm({ title: '¿Cambiar de sede?', message: 'El inventario es independiente por sede, así que se vaciará la venta actual.', confirmText: 'Cambiar y vaciar' }))) return;
    setSedeSel(v); setCart([]);
  };

  const insufficient = (names: string[]) => info({
    title: 'Existencias insuficientes', tone: 'warn', icon: 'ph-warning',
    message: <>No hay unidades suficientes de: <ul>{names.map((n) => <li key={n}>{n}</li>)}</ul></>,
  });

  const pay = async () => {
    const items = cart.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad, precio: prodIdx.get(i.productoId)?.precio ?? 0 }));
    const short = items.filter((i) => i.cantidad > stockOf(i.productoId));
    if (short.length) { await insufficient(short.map((i) => prodIdx.get(i.productoId)?.nombre ?? '—')); return; }
    const propietarioId = cliente ? Number(cliente) : null;
    const draft: ReceiptData = { items, total, sedeId: sd, fecha: today(), hora: nowHM(), propietarioId, vendedor: user!.nombre };
    const ok = await confirm({ title: 'Confirmar venta', icon: 'ph-shopping-cart', confirmText: `Cobrar ${money(total)}`, message: receipt(draft) });
    if (!ok) return;
    try {
      const r = await api.post<{ venta: Venta; bajoMinimo: string[] }>('/ventas', { sedeId: sd, propietarioId, items: items.map(({ productoId, cantidad }) => ({ productoId, cantidad })) });
      const v = r.venta;
      setCart([]); setCliente('');
      await refresh();
      flashId(`vt-${v.id}`);
      const done: ReceiptData = { items: v.items, total: v.total, sedeId: v.sedeId, fecha: v.fecha, hora: v.hora, propietarioId: v.propietarioId, vendedor: v.vendedor };
      void open(() => (
        <Modal title="Venta registrada" subtitle={`Inventario de ${L.sede(sd).nombre} actualizado`} icon="ph-check-circle" tone="success" size="sm"
          footer={<button className="btn btn-primary" data-close><i className="ph-bold ph-plus" />Nueva venta</button>}>
          {receipt(done)}
          {r.bajoMinimo.length > 0 && (
            <div className="note warn" style={{ marginTop: 12 }}><i className="ph-duotone ph-warning" />
              <span>Quedaron bajo el mínimo: <b>{r.bajoMinimo.join(', ')}</b>. El agente avisará al administrador a las 10:00 p.m.</span></div>
          )}
        </Modal>
      ));
    } catch (e) {
      if (e instanceof ApiError && e.message.startsWith('Existencias insuficientes')) {
        await refresh();
        const names = e.errors.items ? [e.errors.items.replace(/^No hay unidades suficientes de: /, '').replace(/\.$/, '')] : [];
        await insufficient(names);
      } else toast(e instanceof Error ? e.message : 'No se pudo registrar la venta.', 'err');
    }
  };

  return (
    <View ready>
      <PageHead title="Ventas" subtitle="Registro de productos vendidos con actualización automática del inventario"
        actions={<select className="sede-select" value={sd} onChange={(e) => changeSede(Number(e.target.value))} aria-label="Sede de la venta">
          {L.sedes.map((s) => <option key={s.id} value={s.id}>Vendiendo en {s.nombre}</option>)}</select>} />
      <div className="pos">
        <div className="stack">
          <div className="toolbar anim">
            <div className="search"><i className="ph ph-magnifying-glass" /><input type="search" placeholder="Buscar producto" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar producto" /></div>
            <div className="chips">
              {(['Todos', 'Medicamento', 'Alimento'] as Cat[]).map((c) => (
                <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
                  {c === 'Medicamento' ? <><i className="ph-duotone ph-pill" />Medicamentos</> : c === 'Alimento' ? <><i className="ph-duotone ph-bowl-food" />Alimentos</> : 'Todos'}
                </button>
              ))}
            </div>
          </div>
          <div className="products anim" id="products">
            {list.length ? list.map((p) => {
              const st = stockOf(p.id), left = st - inCart(p.id), low = st < p.minimo;
              return (
                <button key={p.id} className="card prod hv" disabled={left <= 0} onClick={(e) => add(p.id, e.currentTarget)}>
                  <span className={`ico-sq hv-ico ${toneOf(p)}`}><i className={`ph-duotone ${icoOf(p)}`} /></span>
                  <b>{p.nombre}</b>
                  <div className="row"><span className="price">{money(p.precio)}</span><span className={`stock ${low ? 'low' : ''}`}>{st === 0 ? 'Agotado' : `${left} disp.`}</span></div>
                </button>
              );
            }) : <Empty title="Sin productos" text="Prueba con otra búsqueda." />}
          </div>
        </div>
        <aside className="card cart anim" id="cart">
          <div className="card-head" style={{ marginBottom: 0 }}><h3><i className="ph-duotone ph-shopping-cart" />Venta actual</h3>{cart.length > 0 && <button className="link" onClick={clear}>Vaciar</button>}</div>
          <div className="field" data-field="cliente">
            <label htmlFor="pos-cliente">Cliente</label>
            <select id="pos-cliente" value={cliente} onChange={(e) => setCliente(e.target.value)}>
              {L.ownerOptions('Cliente ocasional (sin registrar)').map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="cart-items">
            {cart.length ? cart.map((i) => {
              const p = prodIdx.get(i.productoId);
              if (!p) return null;
              return (
                <div className="cart-item" key={p.id}>
                  <span className={`ico-sq ${toneOf(p)}`} style={{ width: 34, height: 34, fontSize: 18 }}><i className={`ph-duotone ${icoOf(p)}`} /></span>
                  <div className="grow"><b className="ellipsis">{p.nombre}</b><small>{money(p.precio)} c/u · {money(p.precio * i.cantidad)}</small></div>
                  <div className="qty">
                    <button onClick={() => dec(p.id)} aria-label="Quitar uno"><i className="ph-bold ph-minus" /></button><span>{i.cantidad}</span>
                    <button onClick={() => add(p.id, document.getElementById('cart'))} disabled={i.cantidad >= stockOf(p.id)} aria-label="Agregar uno"><i className="ph-bold ph-plus" /></button>
                  </div>
                </div>
              );
            }) : <div className="empty" style={{ padding: 16 }}><i className="ph-duotone ph-shopping-cart" style={{ fontSize: 40, color: 'var(--line)' }} /><p>Toca un producto para agregarlo.</p></div>}
          </div>
          <div className="cart-total"><span>Total</span><b id="cart-total" ref={totalRef}>{money(total)}</b></div>
          <button className="btn btn-primary" disabled={!cart.length} onClick={pay}><i className="ph-bold ph-check-circle" />Confirmar venta</button>
          <small style={{ color: 'var(--muted)', fontSize: 12, display: 'flex', gap: 6 }}><i className="ph ph-info" />Al confirmar se descuentan las existencias de {L.sede(sd).nombre} («include» Actualizar inventario).</small>
        </aside>
      </div>
      <div className="card anim">
        <div className="card-head"><h3><i className="ph-duotone ph-receipt" />Ventas recientes</h3></div>
        {recent.length ? (
          <div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Sede</th><th>Cliente</th><th>Productos</th><th className="num">Total</th><th></th></tr></thead><tbody>
            {recent.map((v) => (
              <tr key={v.id} id={`vt-${v.id}`}>
                <td><b>{relDay(v.fecha)}</b> · {v.hora}</td><td>{L.sede(v.sedeId).nombre}</td>
                <td>{v.propietarioId ? L.owner(v.propietarioId).nombre : <span style={{ color: 'var(--muted)' }}>Ocasional</span>}</td>
                <td>{v.items.reduce((s, i) => s + i.cantidad, 0)} und.</td><td className="num"><b>{money(v.total)}</b></td>
                <td><button className="icon-btn" aria-label="Ver detalle" onClick={() => info({ title: 'Detalle de la venta', icon: 'ph-receipt', okText: 'Cerrar', message: receipt(v) })}><i className="ph ph-receipt" /></button></td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <Empty title="Sin ventas" text="Aún no hay ventas registradas." />}
      </div>
    </View>
  );
}
