# Apuntes — Métricas y gráficos del Dashboard

> Documento personal de estudio (continuación de `APUNTES-evidencias-seguridad.md`).
> Explica **qué** se cambió, en **qué archivo** y **por qué**. Se puede borrar del proyecto.

---

## 0. Resumen

Se ampliaron las métricas del dashboard y se limpió el topbar:

1. **% de cumplimiento de SLA** y **Tiempo promedio de resolución (MTTR)** — dos KPIs.
2. **Tickets por categoría** y **Tickets por ubicación** — dos listas tipo ranking.
3. **Gráfico "Tickets por fecha"** — línea suave (spline) agrupada por mes.
4. Se quitó la **campana de notificaciones** del topbar.

**Patrón clave (repetido en todos los hooks):** todos reutilizan la misma query de React
Query `queryKey: ['tickets']` con la opción `select`. Así el dashboard hace **una sola llamada**
a `GET /api/tickets` (compartida con la página de tickets vía caché) y cada métrica transforma
ese array a su manera. Como el endpoint ya filtra por rol, **las métricas respetan el rol solas**.

---

## 1. KPIs: Cumplimiento de SLA y MTTR

### `frontend/src/hooks/useSlaMetrics.ts` *(archivo nuevo)*

Dos hooks que calculan sobre los tickets finalizados.

**`useSlaCumplimiento`** — de los finalizados (con `fecha_cierre` y `fecha_vencimiento_sla`),
qué % cerró **en plazo** (`fecha_cierre <= fecha_vencimiento_sla`):
```ts
const enPlazo = finalizados.filter(
  (t) => new Date(t.fecha_cierre) <= new Date(t.fecha_vencimiento_sla),
).length;
return Math.round((enPlazo / finalizados.length) * 100);
```
**Por qué importa:** el SLA es la promesa de servicio del mantenimiento. Un solo número que
resume la calidad operativa (cumplo o no mis compromisos de tiempo).

**`useTiempoPromedioResolucion`** (MTTR) — promedio de `fecha_cierre - fecha_creacion` (en ms):
```ts
const totalMs = finalizados.reduce(
  (acc, t) => acc + (new Date(t.fecha_cierre).getTime() - new Date(t.fecha_creacion).getTime()),
  0,
);
return totalMs / finalizados.length;
```
**Por qué importa:** MTTR (Mean Time To Repair) es el KPI clásico de mantenimiento: mide
eficiencia real, no solo cantidad.

Ambos devuelven `null` si no hay finalizados (el dashboard muestra "—").

### En `DashboardPage.tsx`
- Helper `formatDuracion(ms)`: convierte ms → texto corto (`min` / `X.Y h` / `Xd Yh`).
- Dos `StatCard` nuevas: "Cumplimiento de SLA" (`${valor}%`) y "Tiempo prom. de resolución".

---

## 2. Listas: Tickets por categoría y por ubicación

### `frontend/src/hooks/useTicketsAgrupados.ts` *(archivo nuevo)*

**`useTicketsPorCategoria`** — cuenta por categoría. Ojo: un ticket cuenta para **cada una** de
sus categorías (relación N:M), así que la suma puede superar el total de tickets:
```ts
for (const t of tickets)
  for (const ct of t.categorias_ticket)
    conteo.set(ct.categoria.nombre_categoria, (conteo.get(...) ?? 0) + 1);
```
**Por qué importa:** revela **qué tipo de fallas domina** (eléctrica, hidráulica…), lo que guía
mantenimiento preventivo y asignación de técnicos por especialidad.

**`useTicketsPorUbicacion`** — cuenta por `ubicacion.nombre` (los tickets viejos sin relación
usan `ubicacion_texto` o "Sin ubicación").
**Por qué importa:** identifica **dónde** se concentran los problemas (un edificio/equipo problemático).

Ambos devuelven `{ nombre, count }[]` ordenado de mayor a menor.

### `frontend/src/components/ConteoList.tsx` *(archivo nuevo)*

Componente reutilizable: lista de `nombre + cantidad` con una **barra emerald proporcional al
máximo** (mini-ranking). Maneja loading / error / vacío. Se usa para ambas listas.

---

## 3. Gráfico "Tickets por fecha" (línea suave, por mes)

### `frontend/src/hooks/useTicketsPorFecha.ts` *(archivo nuevo)*

Cuenta tickets creados **por mes** en una ventana de los últimos `meses` (default 6), rellenando
con 0 los meses sin actividad para que la línea sea continua:
```ts
const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1); // maneja el cambio de año
```
Devuelve `{ fecha: 'YYYY-MM', label: 'Jul', count }[]`.
**Por qué importa:** muestra la **tendencia** (¿crece el volumen de tickets mes a mes?).

### `frontend/src/components/TicketsPorFechaChart.tsx` *(archivo nuevo)*

Gráfico de **línea suave con puntos**, hand-rolled con SVG (sin librería), al estilo del ejemplo:
- **Curva suave:** spline de **Catmull-Rom** convertido a béziers cúbicos (función `pathSuave`).
  Los puntos de control se derivan de los vecinos:
  `cp1 = P1 + (P2 - P0)/6`, `cp2 = P2 - (P3 - P1)/6`.
- **Eje Y con grilla:** `generarTicks(max)` produce valores "lindos" (0, paso, 2·paso…) y se dibujan
  líneas de referencia + etiquetas.
- **Puntos** sólidos emerald con borde blanco; **eje X** con los meses.
- **Alto fijo + ancho responsivo (clave del último ajuste):** en vez de un `viewBox` que escala con
  `w-full` (que en pantalla ancha crecía de alto), se usa un **`ResizeObserver`** para medir el ancho
  real del contenedor y renderizar el SVG a ese ancho con **alto fijo (`H = 170`)**. Así queda ancho
  pero bajo, y sin distorsión (se renderiza 1:1, los puntos quedan redondos y el texto nítido).

**Por qué `ResizeObserver` y no `viewBox` + `w-full`:** con `viewBox` escalado, la altura = ancho /
aspecto, así que en fullscreen el gráfico se hacía enorme. Con `preserveAspectRatio="none"` se
arreglaba el alto pero se **distorsionaban** los círculos (elipses) y el texto. Medir el ancho y usar
coordenadas en px reales es la forma correcta (lo que hacen las librerías de charts).

---

## 4. Topbar — quitar la campana

### `frontend/src/components/layout/Topbar.tsx` *(modificado)*
Se eliminó el botón de la campana de notificaciones (`Icon name="bell"`); quedó solo el ícono de
usuario que enlaza a configuración.

---

## 5. Conceptos clave para estudiar

- **React Query `select` + caché compartida:** una query (`['tickets']`), muchas vistas derivadas.
  Menos llamadas al backend, y el filtrado por rol se hereda gratis.
- **KPIs de mantenimiento:** SLA (cumplimiento de plazos) y MTTR (tiempo medio de reparación).
- **Gráficos hand-rolled con SVG:** dona (`strokeDasharray`) y línea (spline Catmull-Rom). Sin
  dependencias, control total del estilo.
- **`ResizeObserver`** para gráficos responsivos de alto fijo sin distorsión.
- **Fechas por mes:** agrupar por `YYYY-MM` y construir la ventana con `new Date(año, mes - i, 1)`
  (maneja el cruce de año correctamente).
