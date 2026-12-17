# mamaenlicencia.cl — contexto para continuar en sesión local

## Qué es
Sitio de asistencia a madres trabajadoras en Chile. Herramienta principal: **calculadora de subsidio maternal** (prenatal, postnatal y postnatal parental) para trabajadoras **dependientes del sector privado**. Estimación referencial, sin guardar datos (todo corre en el navegador).

## Estado actual
- **Repositorio:** https://github.com/UPTOWINE/mamaenlicencia (privado), rama `main`.
- **Vista previa privada en claude.ai:** https://claude.ai/artifact/WTayemhGiPVcB5DSRN6kVM
- **Pruebas:** `node test.js` → todas pasan.
- **GitHub Pages:** NO activado aún (la sesión en la nube no tenía permiso para esa API).
- **Dominio mamaenlicencia.cl:** NO comprado aún.

## Archivos
| Archivo | Contenido |
|---|---|
| `index.html` | Página completa: cabecera, calculadora, "¿Cómo se hace el cálculo?", normativa, pie con aviso legal. CSS y JS de interfaz en línea. Fuentes Baloo 2 + Nunito Sans. Colores rosado (#e2448f) y celeste. |
| `calc.js` | Motor de cálculo sin DOM (`globalThis.Calc`): `calcular`, `ipcAcumulado`, `mesesIPC`, `minimoVigente`, `VERSION`. |
| `test.js` | Pruebas de aceptación con `assert` (node). |
| `CNAME` | `mamaenlicencia.cl` para GitHub Pages. |
| `README.md` | Descripción y cómo actualizar parámetros. |

## Reglas implementadas (según documento de requerimientos v1.0)
- **M** = mes de inicio del prenatal.
- **Base 1 (B1):** suma neta + subsidios de M-1, M-2, M-3 ÷ 90. Si algún mes falta o es 0 → error "caso especial", no se imputa.
- **Base 2 (B2):** hasta 3 meses con ingresos en M-8…M-13, priorizando el más cercano a M-7. `B2 = suma / (30 × n) × (1 + IPC) × 1,10`. Si n = 0 → error (regla especial Compendio SUSESO).
- **IPC:** variaciones mensuales de M-8 a M-2 (7 meses), acumuladas por **producto** de factores. Ej.: prenatal dic-2026 → abr a oct 2026.
- **Diario:** `min(B1, B2)`, con piso en el subsidio mínimo (tabla `MINIMOS` en `calc.js`: $5.791 desde ene-2026, $5.947 desde may-2026). Se redondea al peso (`ponytail:` criterio pendiente de validar).
- **Días:** prenatal 42 + prórroga; postnatal 84, o 126 si < semana 33 o < 1.500 g; múltiple 84 + 7 × (n-1); se toma la mayor, no se suman.
- **PPP:** jornada completa 84 días al 100%; media jornada 126 días al 50%. Traspaso al padre hasta 6 / 12 semanas al final; para el padre solo se muestran días (su monto depende de sus ingresos).
- **Entidad pagadora:** Fonasa con CCAF → Caja; Fonasa sin CCAF → COMPIN (**supuesto a confirmar**); Isapre → Isapre.
- **Prueba sintética del documento:** B1 $30.000, B2 $22.880 (IPC 4%), prenatal $960.960, PPP parcial $1.441.440 ✔.

## Interfaz
- Ejemplo precargado y marcado (prenatal 01-12-2026), botón "Borrar ejemplo".
- IPC se intenta cargar desde `https://mindicador.cl/api/ipc/{año}`; si falla, campos manuales. Etiqueta de origen: ejemplo / cargado automáticamente / ingresado por ti / faltan meses.
- Resultado: diario, equivalente 30 días, barras B1 vs B2, línea de tiempo con fechas, total madre, avisos, detalle de meses, campo "¿Cuánto te pagaron?" con diferencia, botones Copiar resumen e Imprimir/PDF.
- Responsive (probado a 390 px y 1280 px sin scroll lateral).

## Pendientes
1. **Activar GitHub Pages:** Settings → (si cuenta gratuita) cambiar repo a **Public** → Settings → Pages → Deploy from a branch → `main` / root → Save.
2. **Comprar dominio** mamaenlicencia.cl en nic.cl (lo hace la dueña: RUT y pago).
3. **DNS** (p. ej. Cloudflare gratis; en NIC se ponen sus nameservers):
   - `A @` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
   - `CNAME www` → `uptowine.github.io`
   - En Pages: custom domain `mamaenlicencia.cl` y "Enforce HTTPS".
   - Si se quiere ver antes del dominio en `uptowine.github.io/mamaenlicencia/`, quitar temporalmente `CNAME`.
4. **Probar en el sitio real** que la carga automática del IPC desde mindicador.cl funciona (en la vista previa está bloqueada).
5. **Validar con especialista previsional:** topes (el doc. de anexos cita 79,3 UF / 73,2 UF; el de requerimientos dice que no son tope del subsidio maternal → no se aplicó tope), redondeo, entidad pagadora Fonasa sin CCAF, parto anticipado (días de prenatal no usados).
6. **Fuera de la v1 (a futuro):** modo detallado desde liquidación, cálculo del monto del padre, independientes / funcionarias públicas / varios empleadores, licencia común, SANNA.

## Prompt sugerido para la sesión local (con Claude in Chrome conectado)
> Lee `CONTEXTO.md` del repo UPTOWINE/mamaenlicencia. Usando Chrome, activa GitHub Pages en ese repositorio (rama main, carpeta raíz; si hace falta, cámbialo a público y pídeme confirmar). Luego verifica que la página cargue, que el IPC automático funcione y avísame qué falta para conectar el dominio mamaenlicencia.cl.
