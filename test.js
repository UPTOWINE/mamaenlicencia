// node test.js — pruebas mínimas de aceptación del documento de requerimientos.
require('./calc.js');
const { calcular, ipcAcumulado, ipcMes, mesesIPC, topeMes } = globalThis.Calc;
const assert = require('assert');

const meses = (b1, b2) => ({ 1: b1, 2: b1, 3: b1, 8: b2, 9: b2, 10: b2, 11: b2, 12: b2, 13: b2 });

// Ejemplo sintético: B1 = 30.000, B2 = 20.000 × 1,04 × 1,10 = 22.880.
let r = calcular({ inicio: '2026-12', meses: meses(900000, 600000), ipc: 4, ppp: 'parcial' });
assert.ok(r.ok);
assert.strictEqual(r.B1, 30000);
assert.strictEqual(Math.round(r.B2), 22880);
assert.strictEqual(r.diario, 22880);
assert.strictEqual(r.periodos[0].total, 960960);          // prenatal 42 días
assert.strictEqual(r.periodos[2].dias, 126);
assert.strictEqual(r.periodos[2].total, 1441440);         // PPP parcial 126 días al 50%

// Selección de meses con cambio de año (prenatal dic-2026).
assert.deepStrictEqual(r.b2Meses.map(x => `${x.y}-${x.m}`), ['2026-4', '2026-3', '2026-2']);
assert.deepStrictEqual(r.b1Meses.map(x => x.m), [11, 10, 9]);
assert.deepStrictEqual(mesesIPC(2026, 12).map(x => x.m), [4, 5, 6, 7, 8, 9, 10]);
assert.deepStrictEqual(mesesIPC(2027, 1)[0], { y: 2026, m: 5 });

// B1 menor que B2.
r = calcular({ inicio: '2026-12', meses: meses(300000, 600000), ipc: 0 });
assert.strictEqual(r.diario, 10000);

// B2 con un solo mes válido (M-12): divide por 30.
r = calcular({ inicio: '2026-12', meses: { 1: 9e5, 2: 9e5, 3: 9e5, 8: 0, 9: 0, 10: null, 11: 0, 12: 450000, 13: 0 }, ipc: 0 });
assert.strictEqual(r.b2Meses.length, 1);
assert.strictEqual(Math.round(r.B2), 16500);

// Sin meses en B2 / B1 incompleto / sin IPC → error, nunca divide por cero.
assert.ok(!calcular({ inicio: '2026-12', meses: { 1: 1, 2: 1, 3: 1 }, ipc: 0 }).ok);
assert.ok(!calcular({ inicio: '2026-12', meses: meses(null, 600000), ipc: 0 }).ok);
assert.ok(!calcular({ inicio: '2026-12', meses: meses(9e5, 6e5), ipc: null }).ok);

// IPC negativo y acumulado por producto.
assert.strictEqual(Math.round(ipcAcumulado([1, 1]) * 1e4) / 1e4, 2.01);
r = calcular({ inicio: '2026-12', meses: meses(900000, 600000), ipc: -1 });
assert.strictEqual(Math.round(r.B2), Math.round(20000 * 0.99 * 1.1));

// Mínimo legal.
r = calcular({ inicio: '2026-06', meses: meses(90000, 90000), ipc: 0 });
assert.ok(r.usaMinimo); assert.strictEqual(r.diario, 5947);

// Gemelos + prematuro: mayor extensión (126), no suma.
r = calcular({ inicio: '2026-12', meses: meses(9e5, 6e5), ipc: 0, nacidos: 2, semanas: 31 });
assert.strictEqual(r.periodos[1].dias, 126);
r = calcular({ inicio: '2026-12', meses: meses(9e5, 6e5), ipc: 0, nacidos: 7 });
assert.strictEqual(r.periodos[1].dias, 126);
r = calcular({ inicio: '2026-12', meses: meses(9e5, 6e5), ipc: 0, nacidos: 8 });
assert.strictEqual(r.periodos[1].dias, 133);

// Traspaso al padre: tope 6 semanas jornada completa.
r = calcular({ inicio: '2026-12', meses: meses(9e5, 6e5), ipc: 0, ppp: 'completa', semanasPadre: 9 });
assert.strictEqual(r.periodos[2].dias, 84 - 42);
assert.strictEqual(r.periodos[3].dias, 42);

// Tabla oficial del IPC: prenatal dic-2026 usa abr a oct 2026; un mes sin publicar devuelve null, y 0 no es "falta".
const tabla = mesesIPC(2026, 12).map(x => ipcMes(x.y, x.m));
assert.deepStrictEqual(tabla, [1.3, 0.2, 0, 0.1, 0.6, 0.4, 0.5]);
assert.strictEqual(Math.round(ipcAcumulado(tabla) * 100) / 100, 3.14);
assert.strictEqual(ipcMes(2025, 12), -0.2);
assert.strictEqual(ipcMes(2023, 12), null);
assert.strictEqual(ipcMes(2099, 1), null);

// Tope imponible: 89,9 UF en enero de 2026 y 90 UF desde febrero, por la UF del último día del mes.
assert.deepStrictEqual(topeMes(2026, 11), { uf: 90, pesos: 3729590 });
assert.strictEqual(topeMes(2026, 1).uf, 89.9);
assert.strictEqual(topeMes(2025, 6).uf, 87.8);
assert.strictEqual(topeMes(2023, 12), null);
assert.strictEqual(topeMes(2027, 3).pesos, Math.round(90 * 41678.5)); // UF aún no publicada: usa la última conocida

// Sueldo sobre el tope: cada mes se limita al tope de ese mes. B1 = (3.695.148 + 3.712.287 + 3.729.590) / 90.
r = calcular({ inicio: '2026-12', meses: meses(5e6, 5e6), ipc: 0 });
assert.strictEqual(r.topados.length, 6);
assert.strictEqual(r.diario, Math.round((3695148 + 3712287 + 3729590) / 90));
assert.strictEqual(Math.round(r.B2base), Math.round((3610818 + 3585755 + 3581157) / 90));
assert.strictEqual(r.b1Meses[0].ingresado, 5e6);
// Bajo el tope no cambia nada.
assert.strictEqual(calcular({ inicio: '2026-12', meses: meses(900000, 600000), ipc: 0 }).topados.length, 0);

console.log('OK: todas las pruebas pasan');
