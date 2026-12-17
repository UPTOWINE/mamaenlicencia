# mamaenlicencia.cl

Calculadora referencial del subsidio maternal (prenatal, postnatal y postnatal parental) para trabajadoras dependientes del sector privado en Chile.

- `index.html`: página e interfaz.
- `calc.js`: motor de cálculo (DFL 44 art. 8, Ley 20.545). Sin dependencias.
- `compartir.png`: imagen con el logo que muestran WhatsApp y las redes al compartir el enlace.
- `pdf.js`: genera en el navegador el PDF de la simulación. Sin dependencias ni envío de datos.
- Conteo anónimo: función `contar` en `index.html`, hacia GoatCounter (mamaenlicencia.goatcounter.com). Envía solo el nombre del evento, nunca montos ni fechas.
- `test.js`: pruebas de aceptación, ejecutar con `node test.js`.

## Actualizar parámetros
- Subsidio mínimo: tabla `MINIMOS` en `calc.js` (agregar fila con año, mes y valor publicado por SUSESO).
- IPC: tabla `IPC` en `calc.js`. Cada mes, agregar al final del año la variación mensual que publica el INE (también en sii.cl, UTM-UTA-IPC). Si falta un mes, la página consulta mindicador.cl y, si tampoco está, la usuaria lo ingresa a mano.

## Publicación
GitHub Pages (rama `main`, carpeta raíz) con dominio propio definido en `CNAME`.
