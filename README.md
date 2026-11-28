# Gestión Veterinaria · Web

Frontend del sistema de información para clínica veterinaria (Ingeniería de Software, Pontificia Universidad Javeriana Cali, 2026-2).

- **API:** [gestion-veterinaria-api](https://github.com/soydanino/gestion-veterinaria-api)
- **Producción:** https://web-production-98dcc118.up.railway.app

**Stack:** Next.js 16 (App Router, React 19) · SWR · GSAP · Phosphor Icons · Docker · Railway

## Qué incluye

- Inicio de sesión con JWT y navegación según el rol: Administrador, Recepcionista, Veterinario, Peluquero y Ventas.
- **Inicio:** KPIs y alertas por rol.
- **Propietarios y mascotas:** registro de ambos e historia clínica.
- **Citas:** agenda con disponibilidad por profesional.
- **Clínica:** vacunación, hospitalización y cirugía, y laboratorio.
- **Servicios:** peluquería, punto de venta e inventario por sede.
- **Administración:** sedes, servicios, personal y usuarios, más el panel del agente de recordatorios.
- Modales y avisos en lugar de `alert()`, con errores de validación por campo que vienen de la API.
- Diseño responsive para mobile: barra de navegación inferior, menú lateral deslizable y modales tipo hoja inferior.
- Animaciones de entrada y hover con GSAP.

## Desarrollo local

Necesitas la [API](https://github.com/soydanino/gestion-veterinaria-api) corriendo en `http://localhost:4000`.

```bash
pnpm install
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local
pnpm dev    # http://localhost:3000
```

## Estructura

```
src/
  app/(app)/<módulo>/page.tsx   vistas autenticadas (inicio, mascotas, citas, vacunacion, clinica, …)
  app/login/page.tsx            ingreso
  components/forms/             modales de cada caso de uso (cita, atención, propietario, producto…)
  components/ui/                kit: modales/toasts, formularios, animaciones GSAP, SVG
  lib/                          cliente API, sesión y permisos, catálogos (SWR), formato de fechas
```

## Despliegue

`Dockerfile` (salida `standalone`) + `railway.json`. La variable `NEXT_PUBLIC_API_URL` se incrusta en el build: si cambia, hay que redesplegar.

## Equipo

Isabella Arango · Isabella Ramírez · David Niño
