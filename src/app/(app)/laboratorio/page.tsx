'use client';
/** Laboratorio: tablero Solicitado / En proceso / Resultado. */
import { api } from '@/lib/api';
import { useApi, useLookups, useRefresh } from '@/lib/data';
import { useSession } from '@/lib/session';
import { fdate, fshort } from '@/lib/format';
import type { Examen } from '@/lib/types';
import { flashId, View } from '@/components/ui/anim';
import { Field, Form, FormFooter, str } from '@/components/ui/form';
import { LoadError, Loading, PageHead } from '@/components/ui/common';
import { Modal, useOverlay } from '@/components/ui/overlay';
import { PetAvatar } from '@/components/ui/svg';
import { useLabModal } from '@/components/forms/clinica';

const COLS: [Examen['estado'], string, string][] = [['Solicitado', 'ph-file-plus', 't-coral'], ['En proceso', 'ph-hourglass-medium', 't-warn'], ['Resultado', 'ph-check-circle', 't-teal']];

export default function LaboratorioPage() {
  const { can } = useSession();
  const { open, info, toast } = useOverlay();
  const refresh = useRefresh();
  const L = useLookups();
  const labs = useApi<Examen[]>('/laboratorio');
  const newLab = useLabModal();
  const vet = can('Administrador', 'Veterinario');

  if (labs.error || L.error) return <LoadError error={labs.error || L.error} retry={() => labs.mutate()} />;
  if (!labs.data || !L.ready) return <Loading />;
  const data = labs.data;

  const send = async (l: Examen) => {
    try {
      await api.post(`/laboratorio/${l.id}/enviar`);
      refresh(); flashId(`lab-${l.id}`);
      toast(`${l.examen} enviado a ${l.laboratorio}`, 'info');
    } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo enviar el examen.', 'err'); }
  };

  const result = (l: Examen) => {
    const p = L.pet(l.mascotaId);
    void open((close) => (
      <Modal title="Registrar resultado" subtitle={`${l.examen} · ${p.nombre}`} icon="ph-clipboard-text" size="md" footer={<FormFooter form="lr-form" label="Guardar resultado" />}>
        <Form id="lr-form" className="form-grid" onSubmit={async (d, f) => {
          if (!d.resultado) return f.fail({ resultado: 'Escribe el resultado.' });
          await api.post(`/laboratorio/${l.id}/resultado`, { interpretacion: str(d.interpretacion), resultado: str(d.resultado) });
          close(); refresh(); flashId(`lab-${l.id}`);
          toast(`Resultado de ${p.nombre} agregado a su historia clínica`);
        }}>
          <Field label="Interpretación" name="interpretacion" type="select" options={['Dentro de rangos normales', 'Alterado', 'Requiere repetir muestra']} full />
          <Field label="Resultado entregado por el laboratorio" name="resultado" type="textarea" required full placeholder="Valores y observaciones" />
        </Form>
      </Modal>
    ));
  };

  const view = (l: Examen) => {
    const p = L.pet(l.mascotaId);
    void info({
      title: l.examen, icon: 'ph-flask', okText: 'Cerrar',
      message: (
        <>
          <div className="cell-pet" style={{ marginBottom: 12 }}><PetAvatar pet={p} size={40} /><div><b>{p.nombre}</b><small>Solicitado por {L.prof(l.profesionalId).nombre} · {fdate(l.fecha)}</small></div></div>
          <div className="receipt">{l.resultado}</div>
        </>
      ),
    });
  };

  return (
    <View ready>
      <PageHead title="Laboratorio" subtitle="Solicitudes enviadas al laboratorio aliado y sus resultados"
        actions={vet ? <button className="btn btn-primary" onClick={() => newLab()}><i className="ph-bold ph-flask" />Solicitar examen</button> : null} />
      <div className="kanban">
        {COLS.map(([estado, icon, tone]) => {
          const items = data.filter((l) => l.estado === estado).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
          return (
            <section className="col anim" key={estado}>
              <div className="col-head"><span className={`ico-sq ${tone}`} style={{ width: 32, height: 32, fontSize: 18 }}><i className={`ph-duotone ${icon}`} /></span><h3>{estado}</h3><span className="badge b-muted">{items.length}</span></div>
              {items.map((l) => {
                const p = L.pet(l.mascotaId);
                return (
                  <article className="card lab-card hv" id={`lab-${l.id}`} key={l.id}>
                    <h4>{l.examen}</h4>
                    <div className="who"><PetAvatar pet={p} size={30} /><span><b>{p.nombre}</b> · {L.prof(l.profesionalId).nombre}</span></div>
                    <div className="foot">
                      <span><i className="ph ph-calendar-blank" /> {fshort(l.fecha)} · {l.laboratorio}</span>
                      {estado === 'Solicitado' && vet && <button className="btn btn-soft btn-sm" onClick={() => send(l)}><i className="ph-bold ph-paper-plane-tilt" />Enviar</button>}
                      {estado === 'En proceso' && vet && <button className="btn btn-teal btn-sm" onClick={() => result(l)}><i className="ph-bold ph-clipboard-text" />Registrar resultado</button>}
                      {estado === 'Resultado' && <button className="btn btn-ghost btn-sm" onClick={() => view(l)}><i className="ph-bold ph-eye" />Ver resultado</button>}
                    </div>
                  </article>
                );
              })}
              {!items.length && <div className="empty" style={{ padding: 20 }}><p>Sin exámenes</p></div>}
            </section>
          );
        })}
      </div>
    </View>
  );
}
