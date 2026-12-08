import { handleApi, securityHeaders } from './api.mjs';

function d1Storage(db) {
  const saved = result => result.meta.changes === 1;
  return {
    async load(code) {
      const row = await db.prepare('SELECT version, room FROM lessons WHERE code = ?').bind(code).first();
      return row && { version: row.version, room: JSON.parse(row.room) };
    },
    async create(code, room) {
      const result = await db.prepare('INSERT OR IGNORE INTO lessons (code, version, room) VALUES (?, 1, ?)')
        .bind(code, JSON.stringify(room)).run();
      return saved(result);
    },
    async save(code, version, room) {
      const result = await db.prepare('UPDATE lessons SET version = version + 1, room = ? WHERE code = ? AND version = ?')
        .bind(JSON.stringify(room), code, version).run();
      return saved(result);
    },
  };
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const origin = request.headers.get('Origin');
    if (origin && origin !== env.PAGES_ORIGIN) {
      return Response.json({ error: 'Недопустимый источник запроса.' }, { status: 403, headers: securityHeaders });
    }
    const cors = {
      Vary: 'Origin',
      ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}),
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
        },
      });
    }
    if (path === '/api/health' && request.method === 'GET') {
      try {
        await env.DB.prepare('SELECT code FROM lessons LIMIT 1').first();
        return Response.json({ ok: true }, { headers: { ...securityHeaders, ...cors, 'Cache-Control': 'no-store' } });
      } catch (error) {
        console.error(error);
        return Response.json({ ok: false }, { status: 503, headers: { ...securityHeaders, ...cors } });
      }
    }
    const response = await handleApi(request, d1Storage(env.DB));
    for (const [name, value] of Object.entries(cors)) response.headers.set(name, value);
    return response;
  },
};
