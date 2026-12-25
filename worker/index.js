// Uloženie zašifrovanej hry: PUT/GET /g/<id>. Kľúč ani kód hry sem nikdy nejdú.
const MAX = 20 * 1024 * 1024, TTL = 30 * 24 * 3600;
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin'), ok = origin === env.ORIGIN;
    const h = { 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (ok) h['Access-Control-Allow-Origin'] = origin;
    const reply = (status, body = null, extra = {}) => new Response(body, { status, headers: { ...h, ...extra } });
    if (!ok) return reply(403);
    if (req.method === 'OPTIONS') return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
    const m = new URL(req.url).pathname.match(/^\/g\/([0-9a-f]{32})$/);
    if (!m) return reply(404);
    if (req.method === 'GET') {
      const v = await env.GAMES.get(m[1], 'stream');
      return v ? reply(200, v, { 'Content-Type': 'application/octet-stream' }) : reply(404);
    }
    if (req.method === 'PUT') {
      const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' });
      if (!success) return reply(429);
      const len = Number(req.headers.get('Content-Length'));
      if (!len) return reply(411);
      if (len > MAX) return reply(413);
      const body = await req.arrayBuffer();
      if (body.byteLength > MAX) return reply(413);
      await env.GAMES.put(m[1], body, { expirationTtl: TTL });
      return reply(201);
    }
    return reply(405);
  },
};
