import { ensureTablesAndSeed, jsonResponse } from '../_lib/db.js';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, errors: ['Invalid JSON payload.'] }, 400);
  }

  const name = (body.SenderName || '').trim();
  const email = (body.SenderEmail || '').trim();
  const subject = (body.Subject || '').trim() || 'Portfolio enquiry';
  const message = (body.Message || '').trim();

  const errors = [];
  if (!name) errors.push('Name is required.');
  if (!email || !email.includes('@')) errors.push('A valid email is required.');
  if (message.length < 10) errors.push('Message must be at least 10 characters.');

  if (errors.length > 0) {
    return jsonResponse({ ok: false, errors }, 400);
  }

  if (!env.DB) {
    return jsonResponse({ ok: true, message: 'Message received (static preview mode — connect D1 to persist messages).' });
  }

  try {
    await ensureTablesAndSeed(env.DB);
    await env.DB.prepare(
      'INSERT INTO ContactMessages (SenderName, SenderEmail, Subject, Message, IsRead, CreatedAt) VALUES (?, ?, ?, ?, 0, ?)'
    )
      .bind(name, email, subject, message, new Date().toISOString())
      .run();

    return jsonResponse({ ok: true, message: "Message received — I'll get back to you shortly." });
  } catch (err) {
    return jsonResponse({ ok: false, errors: [err.message] }, 500);
  }
}
