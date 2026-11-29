import { clearSessionCookie, jsonResponse } from '../../_lib/db.js';

export async function onRequestPost() {
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': clearSessionCookie() }
  );
}
