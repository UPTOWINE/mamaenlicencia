// Genera en el navegador el PDF de la simulación (hoja carta, Helvetica). Sin dependencias ni envío de datos.
{
  const W = 612, H = 792, MX = 44, AN = W - 2 * MX;
  const TURQ = '48ccb4', TEAL = '0b6b70', LIMA = 'b4e567', TINTA = '12303d', SUAVE = '4c6670', LINEA = 'b9d9d5', MENTA = 'e3f6f2';

  // Anchos de Helvetica (milésimas), caracteres 32 a 126.
  const ANCHOS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const esMonto = s => /^[\d$.\s]+$/.test(s);
  // La negrita es algo más ancha, salvo en cifras, donde mide igual.
  const ancho = (s, t, negrita) => [...s.normalize('NFD').replace(/[̀-ͯ]/g, '')].reduce((a, c) => a + (ANCHOS[c.charCodeAt(0) - 32] ?? 556), 0) * t / 1000 * (negrita && !esMonto(s) ? 1.07 : 1);

  // Texto a WinAnsi, la codificación de las fuentes estándar del PDF.
  const ESP = { '–': 0x96, '—': 0x97, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '−': 0x2d, ' ': 0x20, ' ': 0x20 };
  const ansi = s => [...String(s).normalize('NFC')].map(c => { const n = ESP[c] ?? c.charCodeAt(0); return n > 255 ? '?' : String.fromCharCode(n); }).join('');
  const esc = s => ansi(s).replace(/[\\()]/g, '\\$&');
  const n2 = n => +n.toFixed(2);
  const rgb = c => c.match(/../g).map(x => n2(parseInt(x, 16) / 255)).join(' ');

  const partir = (s, w, t, negrita) => {
    const out = []; let l = '';
    for (const p of String(s).split(/\s+/)) { const q = l ? l + ' ' + p : p; if (l && ancho(q, t, negrita) > w) { out.push(l); l = p; } else l = q; }
    return l ? [...out, l] : out;
  };

  function lienzo() {
    const hojas = []; let h;
    const api = {
      hoja() { h = []; hojas.push(h); },
      texto(x, y, s, { t = 10, b = false, c = TINTA, der = false } = {}) {
        s = String(s); if (der) x -= ancho(s, t, b);
        h.push(`BT /F${b ? 2 : 1} ${t} Tf ${rgb(c)} rg ${n2(x)} ${n2(H - y)} Td (${esc(s)}) Tj ET`);
      },
      caja(x, y, w, a, c, r = 0) {
        const k = r * .448, X = x + w, Y = H - y, Z = Y - a, p = (...v) => v.map(n2).join(' ');
        h.push(r ? `${rgb(c)} rg ${p(x + r, Y)} m ${p(X - r, Y)} l ${p(X - k, Y, X, Y - k, X, Y - r)} c ${p(X, Z + r)} l ${p(X, Z + k, X - k, Z, X - r, Z)} c ${p(x + r, Z)} l ${p(x + k, Z, x, Z + k, x, Z + r)} c ${p(x, Y - r)} l ${p(x, Y - k, x + k, Y, x + r, Y)} c f`
          : `${rgb(c)} rg ${p(x, Z, w, a)} re f`);
      },
      // Trazado SVG de rectas absolutas (M, L, Z), escalado por e.
      trazo(x, y, d, e, c) {
        h.push(`${rgb(c)} rg ${d.replace(/([ML])([\d.]+) ([\d.]+)|Z/g, (_, o, a, b) => o ? `${n2(x + a * e)} ${n2(H - y - b * e)} ${o === 'M' ? 'm' : 'l'} ` : 'h ')}f*`);
      },
      hojas,
      bytes() {
        const obj = ['<</Type/Catalog/Pages 2 0 R>>', '', ...['Helvetica', 'Helvetica-Bold'].map(f => `<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`),
          `<</Title(${esc('Simulación de subsidio maternal')})/Creator(mamaenlicencia.cl)>>`], kids = [];
        for (const o of hojas) {
          const s = o.join('\n');
          obj.push(`<</Length ${s.length}>>\nstream\n${s}\nendstream`);
          obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${obj.length} 0 R>>`);
          kids.push(`${obj.length} 0 R`);
        }
        obj[1] = `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`;
        let d = '%PDF-1.4\n'; const pos = [];
        obj.forEach((o, i) => { pos.push(d.length); d += `${i + 1} 0 obj\n${o}\nendobj\n`; });
        const x = d.length;
        d += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obj.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`;
        return Uint8Array.from(d, c => c.charCodeAt(0));
      },
    };
    return api;
  }

  // d: textos ya formateados por la página.
  function simulacion(d) {
    const p = lienzo(); let y;
    const abrir = () => {
      p.hoja();
      p.caja(0, 0, W, 62, TURQ); p.caja(0, 62, W, 5, TEAL); p.caja(0, 67, W, 4, LIMA);
      p.trazo(MX, 4, d.logo, .178, 'ffffff');
      p.texto(W - MX, 35, 'mamaenlicencia.cl', { t: 11, b: true, der: true });
      y = 94;
    };
    const cabe = a => { if (y + a > H - 66) abrir(); };
    const parrafo = (s, { t = 9.5, b = false, c = TINTA, x = MX, w = AN } = {}) => partir(s, w, t, b).forEach(l => { cabe(t * 1.4); p.texto(x, y, l, { t, b, c }); y += t * 1.4; });
    const titulo = (s, minimo = 60) => { y += 12; cabe(minimo); p.texto(MX, y, s, { t: 13, b: true, c: TEAL }); y += 17; };
    // cols: [x relativo, alineado a la derecha]
    const tabla = (cols, cab, filas) => {
      cabe(40); p.caja(MX, y - 11, AN, 17, MENTA);
      cab.forEach((s, i) => p.texto(MX + cols[i][0], y, s, { t: 8.5, b: true, c: SUAVE, der: cols[i][1] })); y += 18;
      filas.forEach(f => { cabe(16); f.forEach((s, i) => p.texto(MX + cols[i][0], y, s, { t: 9.5, der: cols[i][1], b: i === f.length - 1 && cols.negrita })); p.caja(MX, y + 4.5, AN, .6, LINEA); y += 15.5; });
    };

    abrir();
    p.texto(MX, y, 'Simulación de subsidio maternal', { t: 19, b: true }); y += 16;
    p.texto(MX, y, `Calculada el ${d.hoy} · ${d.version}`, { t: 9.5, c: SUAVE }); y += 14;
    if (d.ejemplo) { p.caja(MX, y, AN, 22, 'fff3cf', 6); p.texto(MX + 10, y + 14.5, 'EJEMPLO: esta simulación usa montos de muestra, no los tuyos.', { t: 9.5, b: true }); y += 30; }

    const m = (AN - 12) / 2;
    p.caja(MX, y, m, 62, TEAL, 10); p.caja(MX + m + 12, y, m, 62, LIMA, 10);
    p.texto(MX + 14, y + 19, 'Subsidio diario', { t: 10, c: 'ffffff' }); p.texto(MX + 14, y + 46, d.diario, { t: 24, b: true, c: 'ffffff' });
    p.texto(MX + m - 14, y + 46, `${d.mensual} por 30 días`, { t: 9, c: 'ffffff', der: true });
    p.texto(MX + m + 26, y + 19, 'Total estimado madre', { t: 10 }); p.texto(MX + m + 26, y + 46, d.total, { t: 24, b: true });
    y += 76;

    titulo('Tus períodos');
    tabla(Object.assign([[8], [212], [372, true], [442, true], [AN - 8, true]], { negrita: true }), ['Período', 'Fechas', 'Días', 'Por día', 'Total'], d.periodos);
    parrafo(d.paga, { t: 8.5, c: SUAVE });

    titulo('Cómo se calculó');
    d.calculo.forEach(s => parrafo(s));

    titulo('Tus ingresos mes a mes', 90);
    tabla([[8], [330, true], [AN - 8, true]], ['Mes', 'Remuneración neta', 'Subsidios'], d.ingresos);

    titulo('Otros datos ingresados');
    d.datos.forEach(s => parrafo(s));

    if (d.avisos.length) { titulo('Ten en cuenta'); d.avisos.forEach(s => parrafo('• ' + s)); }
    if (d.comparacion) { titulo('Comparación con lo que te pagaron'); parrafo(d.comparacion); }

    p.hojas.forEach((h, i) => {
      const nota = partir('Estimación referencial para trabajadoras dependientes del sector privado. No reemplaza la liquidación oficial ni garantiza montos: la cifra final la fija la entidad pagadora.', AN - 60, 8);
      const pie = [`${rgb(LINEA)} rg ${MX} 46 ${AN} .6 re f`];
      nota.forEach((l, j) => pie.push(`BT /F1 8 Tf ${rgb(SUAVE)} rg ${MX} ${34 - j * 10.5} Td (${esc(l)}) Tj ET`));
      const num = `${i + 1} de ${p.hojas.length}`;
      pie.push(`BT /F1 8 Tf ${rgb(SUAVE)} rg ${n2(W - MX - ancho(num, 8))} 34 Td (${num}) Tj ET`);
      h.push(...pie);
    });
    return p.bytes();
  }

  globalThis.PDFSimulacion = { simulacion, ancho, partir };
}
