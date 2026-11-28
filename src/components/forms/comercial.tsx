'use client';
/** Formularios del módulo comercial: producto (crear / editar). */
import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useRefresh } from '@/lib/data';
import { flashId } from '@/components/ui/anim';
import { Field, Form, FormFooter, num, str } from '@/components/ui/form';
import { Modal, useOverlay } from '@/components/ui/overlay';
import type { Producto, Sede } from '@/lib/types';

/** "Nuevo producto" / "Editar producto". */
export function useProductModal() {
  const { open, toast } = useOverlay();
  const refresh = useRefresh();

  return useCallback(async (id?: number) => {
    let product: Producto | null = null;
    let sedes: Sede[] = [];
    try {
      [product, sedes] = await Promise.all([
        id ? api.get<Producto>(`/productos/${id}`) : Promise.resolve(null),
        api.get<Sede[]>('/sedes'),
      ]);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo abrir el formulario.', 'err');
      return;
    }
    const p = product;
    await open((close) => (
      <Modal title={p ? 'Editar producto' : 'Nuevo producto'} subtitle={p ? p.nombre : 'Se crea con existencias en cada sede'} icon="ph-package" size="md"
        footer={<FormFooter form="pr-form" />}>
        <Form id="pr-form" className="form-grid" onSubmit={async (d, f) => {
          const errs: Record<string, string> = {};
          const nombre = str(d.nombre), precio = num(d.precio), minimo = num(d.minimo);
          if (!nombre) errs.nombre = 'Escribe el nombre.';
          if (precio === null || !Number.isInteger(precio) || precio <= 0) errs.precio = 'Precio mayor a cero.';
          if (minimo === null || !Number.isInteger(minimo) || minimo < 0) errs.minimo = 'Valor no válido.';
          const existencias: Record<string, number> = {};
          if (!p) {
            sedes.forEach((s) => {
              const n = num(d[`existencias.${s.id}`]) ?? 0;
              if (!Number.isInteger(n) || n < 0) errs[`existencias.${s.id}`] = 'No puede ser negativo.';
              existencias[s.id] = n;
            });
          }
          if (Object.keys(errs).length) return f.fail(errs);
          const body = { nombre, categoria: str(d.categoria), precio, minimo };
          const saved = p
            ? await api.patch<Producto>(`/productos/${p.id}`, body)
            : await api.post<Producto>('/productos', { ...body, existencias });
          close();
          await refresh();
          flashId(`prod-${saved.id}`);
          toast(p ? 'Producto actualizado' : `${nombre} creado`);
        }}>
          <Field label="Nombre" name="nombre" defaultValue={p?.nombre} required full placeholder="Ej. Alimento perro senior 8 kg" />
          <Field label="Categoría" name="categoria" type="select" defaultValue={p?.categoria} options={['Medicamento', 'Alimento']} />
          <Field label="Precio de venta (COP)" name="precio" type="number" defaultValue={p?.precio} required inputProps={{ min: 0, step: 100 }} />
          <Field label="Existencia mínima" name="minimo" type="number" defaultValue={p?.minimo ?? 5} required inputProps={{ min: 0 }} hint="Bajo este valor el agente genera alerta." />
          {!p && (
            <>
              <div className="form-section"><i className="ph-duotone ph-buildings" />Existencias iniciales</div>
              {sedes.map((s) => <Field key={s.id} label={s.nombre} name={`existencias.${s.id}`} type="number" defaultValue={0} inputProps={{ min: 0 }} />)}
            </>
          )}
        </Form>
      </Modal>
    ));
  }, [open, toast, refresh]);
}
