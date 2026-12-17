// Motor de cálculo del subsidio maternal (trabajadora dependiente, sector privado).
// Sin DOM: lo usan index.html y test.js. Referencias: DFL 44 art. 8, Ley 20.545, Compendio SUSESO.
{
  const VERSION = 'reglas 2026-12 v1.1';

  // Subsidio mínimo diario por vigencia [año, mes(1-12), valor]. Fuente: SUSESO.
  // ponytail: tabla a mano; agregar nueva fila cuando SUSESO publique otro valor.
  const MINIMOS = [[2026, 1, 5791], [2026, 5, 5947]];

  // Variación mensual del IPC (%), enero a diciembre. Fuente: INE, publicada por el SII (sii.cl, UTM-UTA-IPC).
  // ponytail: tabla a mano; agregar un valor al final cada mes, cuando el INE publique el dato.
  const IPC = {
    2024: [0.7, 0.6, 0.4, 0.5, 0.3, -0.1, 0.7, 0.3, 0.1, 1.0, 0.2, -0.2],
    2025: [1.1, 0.4, 0.5, 0.2, 0.2, -0.4, 0.9, 0.0, 0.4, 0.0, 0.3, -0.2],
    2026: [0.4, 0.0, 1.0, 1.3, 0.2, 0.0, 0.1, 0.6, 0.4, 0.5, 0.6],
  };
  const ipcMes = (y, m) => IPC[y]?.[m - 1] ?? null;

  // Tope imponible mensual (UF) por vigencia [año, mes, UF]. Fuente: Superintendencia de Pensiones (DL 3.500, art. 16).
  // ponytail: tabla a mano; agregar fila cada enero/febrero, cuando la SP publique el nuevo tope.
  const TOPES = [[2024, 1, 84.3], [2025, 1, 87.8], [2026, 1, 89.9], [2026, 2, 90.0]];
  // Valor de la UF el último día de cada mes, enero a diciembre. Fuente: SII (sii.cl, valores y fechas, UF).
  // ponytail: tabla a mano; agregar el valor de cada mes cuando el SII lo publique (se conoce hacia el día 10 del mes anterior).
  const UF = {
    2024: [36733.04, 36856.50, 37093.52, 37261.98, 37438.91, 37571.86, 37578.95, 37754.47, 37910.42, 37971.42, 38247.92, 38416.69],
    2025: [38384.41, 38647.94, 38894.11, 39075.41, 39189.45, 39267.07, 39179.01, 39383.07, 39485.65, 39597.67, 39643.59, 39727.96],
    2026: [39706.07, 39790.63, 39841.72, 40120.20, 40610.69, 40820.31, 40844.79, 40873.77, 41057.20, 41247.63, 41439.89, 41678.50],
  };

  // Mes como entero (año*12 + mes0) para restar meses sin pelear con Date.
  const idx = (y, m) => y * 12 + (m - 1);
  const ym = i => ({ y: Math.floor(i / 12), m: (i % 12) + 1 });

  const minimoVigente = (y, m) => {
    let v = null;
    for (const [a, b, val] of MINIMOS) if (idx(a, b) <= idx(y, m)) v = val;
    return v;
  };

  // Tope imponible del mes en pesos: UF del tope × UF del último día del mes. Si la UF de ese mes aún no está
  // en la tabla se usa la última conocida; antes de 2024 no hay datos y no se aplica tope (null).
  const topeMes = (y, m) => {
    let uf = null;
    for (const [a, b, val] of TOPES) if (idx(a, b) <= idx(y, m)) uf = val;
    if (uf === null) return null;
    let v = UF[y]?.[m - 1];
    if (v === undefined) { const ult = Math.max(...Object.keys(UF).map(Number)); v = UF[ult].filter(x => x != null).at(-1); }
    return { uf, pesos: Math.round(uf * v) };
  };

  // Variación acumulada por producto de factores mensuales, nunca sumando %.
  const ipcAcumulado = vars => (vars.reduce((f, v) => f * (1 + v / 100), 1) - 1) * 100;

  // Meses del IPC: los 7 anteriores al mes previo al inicio → M-8 .. M-2.
  const mesesIPC = (y, m) => { const M = idx(y, m); return [8, 7, 6, 5, 4, 3, 2].map(k => ym(M - k)); };

  // d.meses[k] = monto neto + subsidios del mes M-k (k=1..13); null = dato desconocido, 0 = sin ingresos.
  function calcular(d) {
    const errores = [], avisos = [];
    const [y, m] = d.inicio.split('-').map(Number);
    const M = idx(y, m);
    // La remuneración neta sale de la imponible con tope (DFL 44 art. 7; DL 3.500 art. 16): ningún mes puede superar el tope.
    const mes = k => {
      const x = ym(M - k), v = d.meses[k] ?? null, t = topeMes(x.y, x.m);
      return t && v > t.pesos ? { k, ...x, v: t.pesos, ingresado: v, tope: t } : { k, ...x, v };
    };

    // B1: tres meses más próximos (M-1..M-3) / 90.
    const b1Meses = [1, 2, 3].map(mes);
    const b1Falta = b1Meses.filter(x => x.v === null || x.v <= 0);
    let B1 = null;
    if (b1Falta.length) errores.push('Base 1 necesita los tres meses anteriores al prenatal con remuneración o subsidio. Si alguno no tuvo ingresos, tu caso requiere revisión especial (no se imputa automáticamente).');
    else B1 = b1Meses.reduce((s, x) => s + x.v, 0) / 90;

    // B2: hasta 3 meses con ingresos en M-8..M-13, priorizando los más cercanos a M-7.
    const b2Ventana = [8, 9, 10, 11, 12, 13].map(mes);
    const b2Meses = b2Ventana.filter(x => x.v > 0).slice(0, 3);
    const n = b2Meses.length;
    let B2base = null, B2 = null;
    const ipc = d.ipc;
    if (!n) errores.push('Base 2 no tiene meses con ingresos entre el 8.º y 13.º mes anterior. Se aplica una regla especial del Compendio SUSESO que requiere revisión profesional.');
    else {
      B2base = b2Meses.reduce((s, x) => s + x.v, 0) / (30 * n);
      if (n < 3) avisos.push(`Base 2 usa ${n} mes${n > 1 ? 'es' : ''} con ingresos (divide por ${30 * n}).`);
      if (ipc === null || ipc === undefined || Number.isNaN(ipc)) errores.push('Falta la variación del IPC para reajustar la Base 2.');
      else B2 = B2base * (1 + ipc / 100) * 1.10;
    }

    const topados = [...b1Meses, ...b2Meses].filter(x => x.tope);

    if (errores.length) return { ok: false, errores, avisos, b1Meses, b2Ventana, b2Meses, B1, B2base, version: VERSION };

    let diario = Math.min(B1, B2);
    const minimo = minimoVigente(y, m);
    let usaMinimo = false;
    if (minimo && diario < minimo) { diario = minimo; usaMinimo = true; avisos.push('El resultado quedó bajo el subsidio mínimo legal; se usa el mínimo vigente.'); }
    // ponytail: redondeo al peso del valor diario; criterio pendiente de validar con especialista.
    diario = Math.round(diario);

    // Duraciones (art. 195-197 bis CT).
    const prenatal = (d.prenatalDias ?? 42) + (d.prorroga || 0);
    const nacidos = Math.max(1, d.nacidos || 1);
    const prematuro = (d.semanas && d.semanas < 33) || (d.peso && d.peso < 1500);
    const postnatal = Math.max(84, prematuro ? 126 : 84, 84 + 7 * (nacidos - 1)); // mayor extensión, no se suman
    const parcial = d.ppp === 'parcial';
    const pppTotal = parcial ? 126 : 84, factor = parcial ? 0.5 : 1;
    const maxPadre = parcial ? 12 : 6;
    const semPadre = Math.min(Math.max(0, d.semanasPadre || 0), maxPadre);
    const pppMadre = pppTotal - semPadre * 7;

    const periodos = [
      { nombre: 'Prenatal', quien: 'Madre', dias: prenatal, diario, total: prenatal * diario },
      { nombre: 'Postnatal', quien: 'Madre', dias: postnatal, diario, total: postnatal * diario },
      { nombre: `Postnatal parental ${parcial ? 'media jornada' : 'jornada completa'}`, quien: 'Madre', dias: pppMadre, diario: Math.round(diario * factor), total: Math.round(pppMadre * diario * factor) },
    ];
    if (semPadre) periodos.push({ nombre: 'Postnatal parental traspasado', quien: 'Padre', dias: semPadre * 7, diario: null, total: null });
    const totalMadre = periodos.filter(p => p.quien === 'Madre').reduce((s, p) => s + p.total, 0);

    return { ok: true, errores, avisos, version: VERSION, b1Meses, b2Ventana, b2Meses, B1, B2base, B2, ipc, minimo, usaMinimo, diario, equivalente30: diario * 30, prematuro, periodos, totalMadre, topados };
  }

  globalThis.Calc = { calcular, ipcAcumulado, ipcMes, mesesIPC, minimoVigente, topeMes, VERSION };
}
