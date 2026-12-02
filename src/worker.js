/* ============================================================
   src/worker.js — نقطة دخول Cloudflare Worker الواحدة
   /api        → الواجهة (src/api.js)
   /media/<id> → الصور المرفوعة (src/media.js)
   أي مسار آخر → ملفات الموقع من مجلد public (ربط ASSETS)
   scheduled   → النشر التلقائي على فيسبوك كل 10 دقائق (من wrangler.toml)
   ============================================================ */
import * as api from './api.js';
import * as media from './media.js';

export default {
  async fetch(request, env, ctx) {
    const p = new URL(request.url).pathname;
    if (p === '/api' || p === '/api/') return api.onRequest({ request, env, params: {}, waitUntil: ctx.waitUntil.bind(ctx) });
    const m = /^\/media\/([^/]+)$/.exec(p);
    if (m) {
      const c = { request, env, params: { key: m[1] } };
      if (request.method === 'GET') return media.onRequestGet(c);
      if (request.method === 'HEAD') return media.onRequestHead(c);
      return new Response('Method not allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(api.fbAuto_(env, env.SITE_URL || '').catch(e => console.error('fbAuto', e && (e.stack || e))));
  }
};
