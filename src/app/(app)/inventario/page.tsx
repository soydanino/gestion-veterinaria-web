'use client';
/** Productos e inventario: existencias por sede, alertas de mínimo y ajustes (solo Administrador). */
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { useSession } from '@/lib/session';
import { money } from '@/lib/format';
import type { Producto, Sede } from '@/lib/types';
import { flashId, View } from '@/components/ui/anim';
import { Empty, Kpi, LoadError, Loading, PageHead } from '@/components/ui/common';
import { Field, Form, FormFooter, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';
import { useProductModal } from '@/components/forms/comercial';

type Cat = 'Todos' | 'Medicamento' | 'Alimento';
interface Ajuste { productoId: number; sedeId: number; anterior: number; cantidad: number; minimo: number; bajoMinimo: boolean }

/** Contenido del modal "Ajustar existencias" con vista previa de la existencia resultante. */
function AdjustModal({ p, sedes, initialSede, close }: { p: Producto; sedes: Sede[]; initialSede: number; close: () => void }) {
  const { toast } = useOverlay();
  const refresh = useRefresh();
  const [sedeId, setSedeId] = useState(String(initialSede));
  const [tipo, setTipo] = useState('entrada');
  const [cant, setCant] = useState('');
  const st = p.existencias[sedeId] ?? 0, c = Number(cant || 0);
  const res = tipo === 'entrada' ? st + c : tipo === 'salida' ? st - c : c;

  return (
    <Modal title="Ajustar existencias" subtitle={p.nombre} icon="ph-arrows-down-up" size="md" footer={<FormFooter form="adj-form" label="Aplicar ajuste" icon="ph-check" />}>
      <Form id="adj-form" className="form-grid" onSubmit={async (d, f) => {
        const cantidad = num(d.cantidad), sid = Number(str(d.sedeId)), t = str(d.tipo);
        const actual = p.existencias[sid] ?? 0;
        if (cantidad === null || !Number.isInteger(cantidad) || cantidad < 0 || (t !== 'conteo' && cantidad === 0)) return f.fail({ cantidad: 'Escribe una cantidad válida.' });
        if (t === 'salida' && cantidad > actual) return f.fail({ cantidad: `Solo hay ${actual} unidades en esta sede.` });
        const r = await api.post<Ajuste>(`/inventario/${p.id}/ajuste`, { sedeId: sid, tipo: t, cantidad, motivo: str(d.motivo) || undefined });
        close();
        await refresh();
        flashId(`prod-${p.id}`);
        toast(`Existencias de ${p.nombre} en ${sedes.find((s) => s.id === sid)?.nombre ?? ''}: ${r.cantidad}${r.bajoMinimo ? ' (bajo el mínimo)' : ''}`, r.bajoMinimo ? 'warn' : 'ok');
      }}>
        <Field label="Sede" name="sedeId" type="select" value={sedeId} onChange={setSedeId} options={sedes.map((s) => ({ value: s.id, label: s.nombre }))} />
        <Field label="Movimiento" name="tipo" type="select" value={tipo} onChange={setTipo} options={[
          { value: 'entrada', label: 'Entrada (llegó pedido)' }, { value: 'salida', label: 'Salida (vencido, dañado)' }, { value: 'conteo', label: 'Conteo físico (fijar valor)' }]} />
        <Field label="Cantidad" name="cantidad" type="number" required value={cant} onChange={setCant} inputProps={{ min: 0 }} />
        <Field label="Motivo" name="motivo" placeholder="Ej. Pedido proveedor #455" />
        <div className="note"><i className="ph-duotone ph-info" /><span>Existencia actual: <b>{st}</b> → quedará en <b>{Math.max(res, 0)}</b> (mínimo {p.minimo}).</span></div>
      </Form>
    </Modal>
  );
}

export default function InventarioPage() {
  const { sede, can } = useSession();
  const L = useLookups();
  const { open } = useOverlay();
  const prods = useApi<Producto[]>('/productos');
  const productModal = useProductModal();
  const [cat, setCat] = useState<Cat>('Todos');
  const [query, setQuery] = useState('');

  if (prods.error || L.error) return <LoadError error={prods.error || L.error} retry={() => prods.mutate()} />;
  if (!prods.data || !L.ready) return <Loading />;

  const admin = can('Administrador');
  const sedes = sede === 'all' ? L.sedes : [L.sede(sede)];
  const q = query.toLowerCase();
  const list = prods.data.filter((p) => (cat === 'Todos' || p.categoria === cat) && (!q || p.nombre.toLowerCase().includes(q)));
  let und = 0, val = 0, low = 0;
  prods.data.forEach((p) => sedes.forEach((s) => {
    const n = p.existencias[s.id] ?? 0;
    und += n; val += n * p.precio;
    if (n < p.minimo) low++;
  }));

  const adjust = (p: Producto) => open((close) => (
    <AdjustModal p={p} sedes={L.sedes} initialSede={sede !== 'all' ? sede : L.sedes[0]?.id ?? 0} close={close} />
  ));

  return (
    <View ready>
      <PageHead title="Productos e inventario" subtitle={`Medicamentos y alimentos, con existencias independientes por sede${admin ? '' : ' · solo consulta'}`}
        actions={admin ? <button className="btn btn-primary" onClick={() => productModal()}><i className="ph-bold ph-plus" />Nuevo producto</button> : undefined} />
      <section className="grid g3">
        <Kpi icon="ph-package" tone="t-teal" value={und} label={`Unidades en ${sede === 'all' ? 'todas las sedes' : L.sede(sede).nombre}`} />
        <Kpi icon="ph-coins" tone="t-violet" value={val} label="Valor del inventario" isMoney />
        <Kpi icon="ph-warning" tone="t-err" value={low} label="Existencias bajo el mínimo" />
      </section>
      <div className="toolbar anim">
        <div className="search"><i className="ph ph-magnifying-glass" /><input type="search" placeholder="Buscar producto" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar producto" /></div>
        <div className="chips">
          {(['Todos', 'Medicamento', 'Alimento'] as Cat[]).map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c === 'Todos' ? c : c + 's'}</button>)}
        </div>
        <div className="spacer" /><span className="badge b-muted"><i className="ph-bold ph-map-pin" />Usa el selector de sede de arriba para ver una sola sede</span>
      </div>
      <div className="card anim" id="inv-table">
        {list.length ? (
          <div className="table-wrap" style={{ margin: -20 }}><table>
            <thead><tr><th>Producto</th><th>Categoría</th><th className="num">Precio</th><th className="num">Mínimo</th>{sedes.map((s) => <th key={s.id} className="num">{s.nombre}</th>)}{admin && <th></th>}</tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} id={`prod-${p.id}`}>
                  <td><div className="cell-pet"><span className={`ico-sq ${p.categoria === 'Alimento' ? 't-coral' : 't-teal'}`} style={{ width: 34, height: 34, fontSize: 18 }}><i className={`ph-duotone ${p.categoria === 'Alimento' ? 'ph-bowl-food' : 'ph-pill'}`} /></span><b>{p.nombre}</b></div></td>
                  <td><span className={`badge ${p.categoria === 'Alimento' ? 'b-coral' : 'b-ok'}`}>{p.categoria}</span></td>
                  <td className="num">{money(p.precio)}</td><td className="num">{p.minimo}</td>
                  {sedes.map((s) => { const n = p.existencias[s.id] ?? 0; return <td key={s.id} className="num"><span className={`stock ${n < p.minimo ? 'low' : ''}`} title={n < p.minimo ? 'Bajo el mínimo' : ''}>{n}</span></td>; })}
                  {admin && (
                    <td><div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => adjust(p)}><i className="ph ph-arrows-down-up" />Ajustar</button>
                      <button className="icon-btn" aria-label="Editar" onClick={() => productModal(p.id)}><i className="ph ph-pencil-simple" /></button>
                    </div></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Empty title="Sin productos" text="Prueba con otro filtro." />}
      </div>
    </View>
  );
}
