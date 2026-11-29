import { ensureTablesAndSeed, jsonResponse } from '../_lib/db.js';

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return jsonResponse({ fallback: true });
  }

  try {
    await ensureTablesAndSeed(env.DB);
    const [profileRes, projectsRes, skillsRes, expRes] = await Promise.all([
      env.DB.prepare('SELECT * FROM ProfileSettings LIMIT 1').all(),
      env.DB.prepare('SELECT * FROM Projects ORDER BY DisplayOrder ASC, Id DESC').all(),
      env.DB.prepare('SELECT * FROM Skills WHERE IsVisible = 1 ORDER BY DisplayOrder ASC').all(),
      env.DB.prepare('SELECT * FROM Experiences ORDER BY DisplayOrder ASC').all(),
    ]);

    const profile = profileRes.results[0] || {};
    profile.AvailabilityStatus = Boolean(profile.AvailabilityStatus);

    return jsonResponse({
      fallback: false,
      profile,
      projects: (projectsRes.results || []).map((p) => ({ ...p, IsFeatured: Boolean(p.IsFeatured) })),
      skills: (skillsRes.results || []).map((s) => ({ ...s, IsVisible: Boolean(s.IsVisible) })),
      experiences: expRes.results || [],
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message }, 500);
  }
}
