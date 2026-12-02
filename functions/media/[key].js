/* ============================================================
   functions/media/[key].js — تقديم الصور المرفوعة
   إن وُجد ربط MEDIA (R2) يُقرأ منه، وإلا تُقرأ من جدول media في D1 (مجاني بلا بطاقة).
   المفاتيح التي ينشئها الرفع: <uuid>.jpg فقط
   ============================================================ */
const KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
const HDR = { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-disposition': 'inline' };

async function serve(ctx, withBody) {
  const { env, params, request } = ctx;
  const key = String(Array.isArray(params.key) ? params.key[0] : params.key || '');
  if (!KEY_RE.test(key)) return new Response('Not found', { status: 404 });
  if (env.MEDIA) {
    const obj = await env.MEDIA.get(key, { onlyIf: request.headers });
    if (!obj) return new Response('Not found', { status: 404 });
    const h = new Headers(HDR);
    if (obj.httpEtag) h.set('etag', obj.httpEtag);
    if (!('body' in obj) || obj.body == null) return new Response(null, { status: 304, headers: h });
    if (obj.size != null) h.set('content-length', String(obj.size));
    return new Response(withBody ? obj.body : null, { status: 200, headers: h });
  }
  if (!env.DB) return new Response('Not found', { status: 404 });
  const etag = '"' + key + '"', h = new Headers(HDR); h.set('etag', etag);
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
  let row; try { row = await env.DB.prepare('SELECT data FROM media WHERE k = ?').bind(key).first(); } catch (e) { row = null; }
  if (!row) return new Response('Not found', { status: 404 });
  const bin = atob(row.data), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  h.set('content-length', String(bytes.length));
  return new Response(withBody ? bytes : null, { status: 200, headers: h });
}
export const onRequestGet = ctx => serve(ctx, true);
export const onRequestHead = ctx => serve(ctx, false);
