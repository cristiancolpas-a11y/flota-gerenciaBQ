import { redis } from '../lib/store.js';

// Registro de milimetrajes compartido.
// 1) Si existe REGISTROS_SHEET_URL (Apps Script del Google Sheet), se guarda en el Sheet.
// 2) Si no, en Upstash Redis (hash KEY).
// 3) Si no hay ninguno, responde 503 y la página guarda en el navegador.
const KEY = 'llantas:registros';
const SHEET = process.env.REGISTROS_SHEET_URL || '';
export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

async function sheetGet() {
  const r = await fetch(SHEET + (SHEET.includes('?') ? '&' : '?') + 'accion=listar', { redirect: 'follow' });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'sheet');
  return j.registros || {};
}
async function sheetPost(body) {
  const r = await fetch(SHEET, { method: 'POST', redirect: 'follow', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'sheet');
}
async function redisAll() {
  const flat = (await redis.cmd(['HGETALL', KEY])) || [];
  const out = {};
  for (let i = 0; i < flat.length; i += 2) { try { out[flat[i]] = JSON.parse(flat[i + 1]); } catch { /* omitir */ } }
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!SHEET && !redis) return res.status(503).json({ ok: false, error: 'Sin base de datos' });
  try {
    if (req.method === 'GET') {
      if (req.query.ping) return res.status(200).json({ ok: true, destino: SHEET ? 'sheet' : 'redis' });
      if (!SHEET) return res.status(200).json({ ok: true, registros: await redisAll() });
      let registros = await sheetGet();
      // Pasar al Sheet lo que se haya guardado antes en Redis (una sola vez).
      if (redis) {
        const viejos = await redisAll().catch(() => ({}));
        const lista = Object.entries(viejos).filter(([id]) => !registros[id]).map(([id, doc]) => ({ id, doc }));
        if (lista.length) {
          await sheetPost({ accion: 'guardarVarios', lista });
          for (const { id, doc } of lista) registros[id] = doc;
        }
        const ids = Object.keys(viejos);
        if (ids.length) await redis.cmd(['HDEL', KEY, ...ids]).catch(() => {});
      }
      return res.status(200).json({ ok: true, registros });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const id = String(body.id || '');
      if (!/^[A-Za-z0-9_-]{3,80}$/.test(id) || !body.doc || typeof body.doc !== 'object') {
        return res.status(400).json({ ok: false, error: 'Registro inválido' });
      }
      if (SHEET) await sheetPost({ accion: 'guardar', id, doc: body.doc });
      else await redis.cmd(['HSET', KEY, id, JSON.stringify(body.doc)]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      const id = String(req.query.id || '');
      if (!id) return res.status(400).json({ ok: false, error: 'Falta el id' });
      if (SHEET) await sheetPost({ accion: 'borrar', id });
      else await redis.cmd(['HDEL', KEY, id]);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ ok: false, error: 'Método no permitido' });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'La base de datos no respondió' });
  }
}
