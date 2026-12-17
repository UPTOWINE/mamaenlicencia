# mamaenlicencia.cl

Calculadora referencial del subsidio maternal (prenatal, postnatal y postnatal parental) para trabajadoras dependientes del sector privado en Chile.

- `index.html`: página e interfaz.
- `calc.js`: motor de cálculo (DFL 44 art. 8, Ley 20.545). Sin dependencias.
- `test.js`: pruebas de aceptación, ejecutar con `node test.js`.

## Actualizar parámetros
- Subsidio mínimo: tabla `MINIMOS` en `calc.js` (agregar fila con año, mes y valor publicado por SUSESO).
- IPC: se carga en el navegador desde mindicador.cl; si falla, la usuaria lo ingresa a mano.

## Publicación
GitHub Pages (rama `main`, carpeta raíz) con dominio propio definido en `CNAME`.
