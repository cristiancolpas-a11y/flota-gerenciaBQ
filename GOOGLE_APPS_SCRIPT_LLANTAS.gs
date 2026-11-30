/**
 * Registro Milimetrajes Baq — conexión entre la web unificada (Llantas) y este Google Sheet.
 * Pegar en: Extensiones → Apps Script. Implementar como Aplicación web
 * (Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario).
 * No compartas la URL /exec: solo debe ir en Vercel (variable REGISTROS_SHEET_URL).
 */
const HOJA = 'Registros';
const COLS = ['ID', 'Placa', 'CD', 'Contratista', 'Fecha medición', 'Inspector', 'Km', 'Observaciones',
  'Guardado', 'Llantas medidas', 'Revisión del mes', 'Labrado mínimo (mm)', 'Detalle por llanta (E/C/I mm)', 'Datos (no editar)'];

function hoja_() {
  const ss = SpreadsheetApp.getActive();
  const h = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
  if (h.getLastRow() === 0) { h.appendRow(COLS); h.setFrozenRows(1); }
  return h;
}

function fila_(id, d) {
  const pos = d.pos || {}, ks = Object.keys(pos);
  const mins = ks.map(k => pos[k].min).filter(x => typeof x === 'number');
  const revs = ks.map(k => pos[k].rev || 1);
  const det = ks.map(k => '#' + k + (pos[k].id ? ' [' + pos[k].id + ']' : '') +
    ' E' + pos[k].e + ' C' + pos[k].c + ' I' + pos[k].i + (pos[k].cambio ? ' (cambio)' : '')).join(' · ');
  return [id, d.placa || '', d.cd || '', d.contr || '', d.fecha || '', d.insp || '', d.km == null ? '' : d.km,
    d.obs || '', d.creado || '', ks.map(k => '#' + k).join(' '), revs.length ? Math.max.apply(null, revs) : '',
    mins.length ? Math.min.apply(null, mins) : '', det, JSON.stringify(d)];
}

function ids_(h) {
  const n = h.getLastRow();
  return n > 1 ? h.getRange(2, 1, n - 1, 1).getDisplayValues().map(r => String(r[0])) : [];
}

function listar_() {
  const h = hoja_(), n = h.getLastRow(), out = {};
  if (n < 2) return out;
  h.getRange(2, 1, n - 1, COLS.length).getDisplayValues().forEach(r => {
    if (!r[0]) return;
    try { out[r[0]] = JSON.parse(r[13]); } catch (e) { /* fila editada a mano sin datos: se omite */ }
  });
  return out;
}

function conBloqueo_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function guardar_(lista) {
  conBloqueo_(() => {
    const h = hoja_(), ids = ids_(h);
    lista.forEach(x => {
      if (!x || !x.id || !x.doc) return;
      const f = fila_(String(x.id), x.doc), i = ids.indexOf(String(x.id));
      if (i >= 0) h.getRange(i + 2, 1, 1, f.length).setValues([f]);
      else { h.appendRow(f); ids.push(String(x.id)); }
    });
  });
}

function borrar_(id) {
  conBloqueo_(() => {
    const h = hoja_(), i = ids_(h).indexOf(String(id));
    if (i >= 0) h.deleteRow(i + 2);
  });
}

function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    if ((e && e.parameter && e.parameter.accion) === 'ping') return salida_({ ok: true });
    return salida_({ ok: true, registros: listar_() });
  } catch (err) { return salida_({ ok: false, error: String(err) }); }
}

function doPost(e) {
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.accion === 'guardar') guardar_([{ id: b.id, doc: b.doc }]);
    else if (b.accion === 'guardarVarios') guardar_(b.lista || []);
    else if (b.accion === 'borrar') borrar_(b.id);
    else return salida_({ ok: false, error: 'accion desconocida' });
    return salida_({ ok: true });
  } catch (err) { return salida_({ ok: false, error: String(err) }); }
}
