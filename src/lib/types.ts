/** Tipos que devuelve la API (NestJS). Las fechas son 'YYYY-MM-DD' y las horas 'HH:mm'. */
export type Rol = 'Administrador' | 'Recepcionista' | 'Veterinario' | 'Peluquero' | 'Ventas';

export interface User { id: number; username: string; nombre: string; rol: Rol; profesionalId: number | null; sedeId: number | null }

export interface Sede { id: number; nombre: string; direccion: string; telefono: string; servicios: number[] }
export interface Servicio { id: number; nombre: string; tipo: 'clinico' | 'peluqueria'; duracion: number; precio: number; icon: string }
export interface Profesional { id: number; nombre: string; rol: 'Veterinario' | 'Peluquero'; sedeId: number; especialidad: string }
export interface Usuario { id: number; username: string; nombre: string; rol: Rol; profesionalId: number | null; activo: boolean; creadoEn: string }

export interface Propietario { id: number; nombre: string; documento: string; telefono: string; correo: string; direccion: string; mascotas?: Mascota[] }
export type Especie = 'Perro' | 'Gato' | 'Otro';
export interface Mascota {
  id: number; nombre: string; especie: Especie; raza: string; sexo: 'Macho' | 'Hembra'; nacimiento: string | null;
  peso: number | null; propietarioId: number; color: string; propietario?: Propietario;
}

export type EstadoCita = 'Programada' | 'Atendida' | 'Cancelada';
export interface Cita { id: number; mascotaId: number; servicioId: number; sedeId: number; profesionalId: number; fecha: string; hora: string; estado: EstadoCita; notas: string }
export interface Slot { hora: string; disponible: boolean; motivo: 'Ocupado' | 'Hora pasada' | null }

export interface Atencion { id: number; mascotaId: number; tipo: 'Consulta' | 'Peluquería'; subtipo: string; fecha: string; profesionalId: number; citaId: number | null; motivo: string; diagnostico: string; tratamiento: string }
export type VacKey = 'vencida' | 'proxima' | 'aldia';
export interface EstadoVacuna { key: VacKey; label: string; dias: number }
export interface Vacuna { id: number; mascotaId: number; vacuna: string; fecha: string; proxima: string; profesionalId: number; lote: string; estadoVacuna: EstadoVacuna }
export interface Seguimiento { id: number; hospitalizacionId: number; fecha: string; nota: string }
export interface Hospitalizacion { id: number; mascotaId: number; sedeId: number; profesionalId: number; ingreso: string; motivo: string; estado: 'Activa' | 'Alta'; alta: string | null; seguimientos: Seguimiento[] }
export interface Cirugia { id: number; mascotaId: number; sedeId: number; profesionalId: number; fecha: string; procedimiento: string; estado: 'Programada' | 'Realizada'; notas: string }
export interface Examen { id: number; mascotaId: number; examen: string; profesionalId: number; fecha: string; estado: 'Solicitado' | 'En proceso' | 'Resultado'; resultado: string; laboratorio: string }

export interface Producto { id: number; nombre: string; categoria: 'Medicamento' | 'Alimento'; precio: number; minimo: number; existencias: Record<string, number>; total?: number }
export interface InventarioRow { productoId: number; sedeId: number; cantidad: number }
export interface BajoMinimo { productoId: number; sedeId: number; cantidad: number; minimo: number; producto: string }
export interface VentaItem { id: number; ventaId: number; productoId: number; cantidad: number; precio: number }
export interface Venta { id: number; fecha: string; hora: string; sedeId: number; propietarioId: number | null; vendedor: string; total: number; items: VentaItem[] }

export interface Recordatorio { id: number; tipo: 'cita' | 'vacuna' | 'inventario'; ref: number | null; destino: string; canal: string; mensaje: string; fecha: string; estado: 'Enviado' | 'Sin contacto' | 'Reintento pendiente' }
export interface AgenteLog { id: number; fecha: string; job: string; detalle: string; ok: boolean; origen: 'manual' | 'programado'; lines: string[] }
export interface Tarea { id: string; hora: number; time: string; icon: string; tod: string; name: string; desc: string; steps: string[]; ultimaEjecucion: string | null }
export interface ResultadoTarea { job: string; ok: boolean; detail: string; lines: string[]; fecha: string }

export interface HistorialEvento {
  tipo: 'atencion' | 'peluqueria' | 'vacuna' | 'cirugia' | 'hospitalizacion' | 'laboratorio';
  fecha: string; id: number; profesionalId: number;
  data: Atencion | Vacuna | Cirugia | Hospitalizacion | Examen;
}
export interface Historial { eventos: HistorialEvento[]; proximasCitas: Cita[] }

export interface Alerta { icon: string; tone: string; title: string; text: string; go: string }
export interface Dashboard {
  fecha: string;
  citasHoy: Cita[];
  alertas: Alerta[];
  bitacora: AgenteLog[];
  kpis: {
    citasHoy: number; citasPendientesHoy: number; citasAtendidasHoy: number; proximos7: number; hospitalizados: number;
    vacunasPendientes: number; vacunasVencidas: number; examenesEnCurso: number; examenesSolicitados: number; bajoMinimo: number;
    ventasHoy: number; numVentasHoy: number; recordatoriosHoy: number; recordatoriosFallidos: number;
  };
}
