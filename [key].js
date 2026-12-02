/* ============================================================
   functions/media/[key].js — تقديم الصور المرفوعة من R2 (ربط MEDIA)
   المفاتيح التي ينشئها الرفع: <uuid>.jpg فقط
   ============================================================ */
const KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

async function serve(ctx, withBody) {
  const { env, params, request } = ctx;
  const key = String(Array.isArray(params.key) ? params.key[0] : params.key || '');
  if (!env.MEDIA || !KEY_RE.test(key)) return new Response('Not found', { status: 404 });
  /* onlyIf: يدعم If-None-Match / If-Modified-Since فيعود 304 دون جسم */
  const obj = await env.MEDIA.get(key, { onlyIf: request.headers });
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers({
    'content-type': 'image/jpeg',
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
    'content-disposition': 'inline'
  });
  if (obj.httpEtag) h.set('etag', obj.httpEtag);
  if (!('body' in obj) || obj.body == null) return new Response(null, { status: 304, headers: h });
  if (obj.size != null) h.set('content-length', String(obj.size));
  return new Response(withBody ? obj.body : null, { status: 200, headers: h });
}
export const onRequestGet = ctx => serve(ctx, true);
export const onRequestHead = ctx => serve(ctx, false);
