import { createSessionCookie, jsonResponse } from '../../_lib/db.js';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid request.' }, 400);
  }

  const username = (body.username || '').trim();
  const password = body.password || '';

  const expectedUser = env.ADMIN_USERNAME || 'admin';
  const expectedPass = env.ADMIN_PASSWORD || 'Admin@123';

  if (username !== expectedUser || password !== expectedPass) {
    return jsonResponse({ ok: false, error: 'Invalid credentials.' }, 401);
  }

  const cookie = await createSessionCookie(env, username);
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': cookie }
  );
}
