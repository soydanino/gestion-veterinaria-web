'use client';
/** Recordatorios y agente: reloj de 24 h, tareas programadas (ejecución manual), recordatorios y bitácora. */
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '@/lib/api';
import { useApi, useRefresh } from '@/lib/data';
import { nowHM, relDay, toMin } from '@/lib/format';
import type { AgenteLog, Recordatorio, ResultadoTarea, Tarea } from '@/lib/types';
import { reduced, View } from '@/components/ui/anim';
import { Empty, LoadError, Loading, PageHead } from '@/components/ui/common';
import { Modal, useOverlay } from '@/components/ui/overlay';

const X = (h: number) => 40 + (h / 24) * 920;

/** Línea de tiempo de 24 h con las tareas del agente y la marca "Ahora". */
function Clock({ tareas }: { tareas: Tarea[] }) {
  const root = useRef<SVGSVGElement>(null);
  const nx = X(toMin(nowHM()) / 60);
  useGSAP(() => {
    const now = root.current?.querySelector('.ck-now');
    if (!now || reduced()) return;
    gsap.fromTo(now, { attr: { transform: 'translate(40 0)' } }, { attr: { transform: `translate(${nx} 0)` }, duration: 1.4, ease: 'power3.out', delay: 0.3 });
    gsap.from('.ck-mark', { opacity: 0, y: 8, duration: 0.5, stagger: 0.12, delay: 0.2, ease: 'back.out(2)' });
  }, { scope: root });
  return (
    <svg ref={root} className="clock-svg" viewBox="0 0 1000 130" role="img" aria-label="Línea de tiempo de 24 horas con las tareas del agente">
      <rect x="40" y="54" width="920" height="12" rx="6" fill="rgba(255,255,255,.08)" />
      <rect x={X(6)} y="54" width={X(18) - X(6)} height="12" fill="rgba(240,167,126,.22)" />
      {[0, 12, 18, 24].map((h) => <text key={h} x={X(h)} y="84" textAnchor="middle" fill="#6E9893" fontSize="11">{h}:00</text>)}
      {tareas.map((j, i) => {
        const up = i % 2 === 0, x = X(j.hora);
        return (
          <g className="ck-mark" key={j.id}>
            <line x1={x} y1={up ? 34 : 60} x2={x} y2={up ? 60 : 86} stroke="#F0A77E" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx={x} cy="60" r="9" fill="#F0A77E" stroke="#133A38" strokeWidth="3" />
            <text x={x} y={up ? 26 : 104} textAnchor="middle" fill="#FFFDF8" fontSize="13" fontWeight="800">{j.time}</text>
            <text x={x} y={up ? 10 : 120} textAnchor="middle" fill="#B9D3CE" fontSize="12">{j.name}</text>
          </g>
        );
      })}
      <g className="ck-now" transform={`translate(${nx} 0)`}>
        <line x1="0" y1="40" x2="0" y2="80" stroke="#FFFDF8" strokeWidth="2" /><circle cx="0" cy="60" r="5" fill="#FFFDF8" />
        <text x="0" y="46" textAnchor="middle" fill="#FFFDF8" fontSize="11" fontWeight="800">Ahora</text>
      </g>
    </svg>
  );
}

/** Modal bloqueado con los pasos animados; ejecuta la tarea en el servidor al terminar los pasos. */
function RunJobModal({ job, close }: { job: Tarea; close: () => void }) {
  const refresh = useRefresh();
  const [cur, setCur] = useState(-1);
  const [times, setTimes] = useState<string[]>([]);
  const [result, setResult] = useState<{ ok: boolean; detail: string; lines: string[] } | null>(null);
  const started = useRef(false);
  const stepsEl = useRef<HTMLDivElement>(null);
  const resultEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced() ? 60 : ms));
    (async () => {
      for (let i = 0; i < job.steps.length; i++) {
        setCur(i);
        await wait(520 + i * 60);
        setTimes((t) => [...t, nowHM()]);
        const st = stepsEl.current?.querySelectorAll('.step')[i]?.querySelector('.st');
        if (st) gsap.fromTo(st, { scale: 0.5 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
      }
      setCur(job.steps.length);
      try {
        const r = await api.post<ResultadoTarea>(`/agente/tareas/${job.id}/ejecutar`);
        setResult({ ok: r.ok, detail: r.detail, lines: r.lines });
      } catch (e) {
        setResult({ ok: false, detail: e instanceof Error ? e.message : 'La tarea no se pudo ejecutar.', lines: [] });
      }
      refresh();
      requestAnimationFrame(() => { if (resultEl.current) gsap.from(resultEl.current, { y: 10, opacity: 0, duration: 0.4, ease: 'power2.out' }); });
    })();
  }, [job, refresh]);

  const done = result !== null;
  return (
    <Modal title={job.name} subtitle={`Programada a las ${job.time} · ejecución manual`} icon={job.icon} size="md" locked={!done}
      footer={done
        ? <button className="btn btn-primary" onClick={() => close()}><i className="ph-bold ph-check" />Listo</button>
        : <button className="btn btn-primary" disabled><i className="ph-bold ph-hourglass-medium" />Ejecutando…</button>}>
      <div className="steps" ref={stepsEl}>
        {job.steps.map((s, i) => {
          const state = i < times.length ? 'done' : i === cur ? 'run' : '';
          return (
            <div className={`step ${state}`} key={s}>
              <span className="st"><i className={`ph-bold ${state === 'done' ? 'ph-check' : state === 'run' ? 'ph-spinner-gap' : 'ph-circle'}`} /></span>
              <span>{s}</span><small>{times[i] ?? ''}</small>
            </div>
          );
        })}
      </div>
      <div className={`result-box${result && !result.ok ? ' warn' : ''}`} ref={resultEl} style={done ? { display: 'flex' } : undefined}>
        {result && (
          <>
            <i className={`ph-duotone ${result.ok ? 'ph-check-circle' : 'ph-warning'}`} />
            <div><b>{result.detail}</b>
              <ul style={{ margin: '8px 0 0 16px', display: 'flex', flexDirection: 'column', gap: 3 }}>{result.lines.map((l, i) => <li key={i}>{l}</li>)}</ul></div>
          </>
        )}
      </div>
    </Modal>
  );
}

const estadoBadge = (e: string) => e === 'Enviado'
  ? <span className="badge b-ok"><i className="ph-bold ph-check" />Enviado</span>
  : e === 'Sin contacto'
    ? <span className="badge b-warn"><i className="ph-bold ph-user-minus" />Sin contacto</span>
    : <span className="badge b-err"><i className="ph-bold ph-arrow-clockwise" />Reintento pendiente</span>;

const tipoBadge = (t: string) => t === 'cita'
  ? <span className="badge b-info"><i className="ph-bold ph-calendar-check" />Cita</span>
  : t === 'vacuna'
    ? <span className="badge b-warn"><i className="ph-bold ph-syringe" />Vacuna</span>
    : <span className="badge b-coral"><i className="ph-bold ph-package" />Inventario</span>;

export default function AgentePage() {
  const { open, toast } = useOverlay();
  const tareas = useApi<Tarea[]>('/agente/tareas');
  const ajustes = useApi<{ commFailure: boolean }>('/agente/ajustes');
  const recs = useApi<Recordatorio[]>('/recordatorios');
  const logs = useApi<AgenteLog[]>('/agente/bitacora');
  const [tab, setTab] = useState<'recordatorios' | 'bitacora'>('recordatorios');

  const err = tareas.error || ajustes.error || recs.error || logs.error;
  if (err) return <LoadError error={err} retry={() => { tareas.mutate(); ajustes.mutate(); recs.mutate(); logs.mutate(); }} />;
  if (!tareas.data || !ajustes.data || !recs.data || !logs.data) return <Loading />;

  const jobs = tareas.data, fail = ajustes.data.commFailure;
  const setFail = async (v: boolean) => {
    try {
      await api.put('/agente/ajustes', { commFailure: v });
      await ajustes.mutate({ commFailure: v }, false);
      toast(v ? 'Servicio de comunicación caído (simulado): los envíos quedarán por reintentar' : 'Servicio de comunicación restablecido', v ? 'warn' : 'ok');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo cambiar el ajuste.', 'err');
    }
  };

  return (
    <View ready>
      <PageHead title="Recordatorios y agente" subtitle={<>El actor <b>Reloj del sistema</b> ejecuta tareas a una hora programada, sin que nadie las inicie</>} />
      <section className="card agent-hero anim">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div><h2>Un día en la vida del agente</h2><p>Mientras la clínica duerme, el agente recuerda, revisa y ordena. Aquí puedes ejecutar cada tarea manualmente para ver su flujo.</p></div>
          <label className="toggle" style={{ color: 'var(--on-dark)' }}>
            <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} />Simular falla del servicio de comunicación
          </label>
        </div>
        <Clock tareas={jobs} />
      </section>
      <section className="grid g4">
        {jobs.map((j) => (
          <article className="card job hv anim" key={j.id}>
            <div className="top"><span className="ico-sq hv-ico t-teal"><i className={`ph-duotone ${j.icon}`} /></span><span className="when"><i className={`ph-bold ${j.tod}`} />{j.time}</span></div>
            <h3>{j.name}</h3><p>{j.desc}</p>
            <div className="foot">
              <span>Última: {j.ultimaEjecucion ? `${relDay(j.ultimaEjecucion.slice(0, 10))} ${j.ultimaEjecucion.slice(11)}` : '—'}</span>
              <button className="btn btn-dark btn-sm" onClick={() => open((close) => <RunJobModal job={j} close={close} />)}><i className="ph-bold ph-play" />Ejecutar ahora</button>
            </div>
          </article>
        ))}
      </section>
      <div className="toolbar anim">
        <div className="tabs">
          <button className={`tab ${tab === 'recordatorios' ? 'on' : ''}`} onClick={() => setTab('recordatorios')}><i className="ph-duotone ph-chat-circle-text" />Recordatorios <span className="badge b-muted">{recs.data.length}</span></button>
          <button className={`tab ${tab === 'bitacora' ? 'on' : ''}`} onClick={() => setTab('bitacora')}><i className="ph-duotone ph-list-bullets" />Bitácora <span className="badge b-muted">{logs.data.length}</span></button>
        </div>
      </div>
      <div className="card anim">
        {tab === 'recordatorios' ? (
          recs.data.length ? (
            <div className="table-wrap" style={{ margin: -20 }}><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Destinatario</th><th>Canal</th><th>Mensaje</th><th>Estado</th></tr></thead><tbody>
              {recs.data.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}><b>{relDay(r.fecha.slice(0, 10))}</b> {r.fecha.slice(11)}</td><td>{tipoBadge(r.tipo)}</td><td>{r.destino}</td><td>{r.canal}</td>
                  <td style={{ maxWidth: 420 }}>{r.mensaje}</td><td>{estadoBadge(r.estado)}</td>
                </tr>
              ))}
            </tbody></table></div>
          ) : <Empty title="Sin recordatorios" text="Ejecuta una tarea para generar recordatorios." />
        ) : (
          logs.data.length ? (
            <div className="list">
              {logs.data.map((l) => {
                const j = jobs.find((x) => x.id === l.job);
                return (
                  <div className="li" key={l.id}>
                    <span className="time-pill">{l.fecha.slice(11)}</span>
                    <span className={`ico-sq ${l.ok ? 't-teal' : 't-warn'}`}><i className={`ph-duotone ${j?.icon ?? 'ph-robot'}`} /></span>
                    <div className="grow"><b>{j?.name ?? l.job}</b><small>{relDay(l.fecha.slice(0, 10))} · {l.detalle}</small></div>
                    {l.origen === 'manual'
                      ? <span className="badge b-muted"><i className="ph-bold ph-hand-pointing" />Manual</span>
                      : <span className="badge b-info"><i className="ph-bold ph-clock" />Programado</span>}
                    {l.ok ? <span className="badge b-ok">OK</span> : <span className="badge b-warn">Con novedades</span>}
                  </div>
                );
              })}
            </div>
          ) : <Empty title="Sin registros" text="Aún no se ha ejecutado ninguna tarea." />
        )}
      </div>
    </View>
  );
}
