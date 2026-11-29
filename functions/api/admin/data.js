import { ensureTablesAndSeed, isAuthenticated, jsonResponse } from '../../_lib/db.js';

function slugify(input) {
  return (input || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

export async function onRequestGet({ request, env }) {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, needsD1: true, error: 'D1 Database (binding: DB) is not connected yet.' }, 503);
  }

  await ensureTablesAndSeed(env.DB);
  const [profileRes, projectsRes, skillsRes, expRes, msgRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM ProfileSettings LIMIT 1').all(),
    env.DB.prepare('SELECT * FROM Projects ORDER BY DisplayOrder ASC, Id DESC').all(),
    env.DB.prepare('SELECT * FROM Skills ORDER BY Category ASC, DisplayOrder ASC').all(),
    env.DB.prepare('SELECT * FROM Experiences ORDER BY DisplayOrder ASC').all(),
    env.DB.prepare('SELECT * FROM ContactMessages ORDER BY Id DESC').all(),
  ]);

  const profile = profileRes.results[0] || {};
  profile.AvailabilityStatus = Boolean(profile.AvailabilityStatus);

  return jsonResponse({
    ok: true,
    profile,
    projects: (projectsRes.results || []).map((p) => ({ ...p, IsFeatured: Boolean(p.IsFeatured) })),
    skills: (skillsRes.results || []).map((s) => ({ ...s, IsVisible: Boolean(s.IsVisible) })),
    experiences: expRes.results || [],
    messages: (msgRes.results || []).map((m) => ({ ...m, IsRead: Boolean(m.IsRead) })),
  });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'D1 Database (binding: DB) is not connected yet.' }, 503);
  }

  const body = await request.json();
  const { type, data } = body;
  await ensureTablesAndSeed(env.DB);

  if (type === 'profile') {
    await env.DB.prepare(
      `UPDATE ProfileSettings SET FullName=?, Headline=?, Bio=?, Location=?, AvailabilityStatus=?, StatusText=?, Email=?, GithubUrl=?, LinkedinUrl=?, SoundCloudUrl=?, UpdatedAt=? WHERE Id=1`
    )
      .bind(
        (data.FullName || '').trim(),
        data.Headline || '',
        data.Bio || '',
        data.Location || '',
        data.AvailabilityStatus ? 1 : 0,
        data.StatusText || '',
        data.Email || '',
        data.GithubUrl || '',
        data.LinkedinUrl || '',
        (data.SoundCloudUrl || '').trim(),
        new Date().toISOString()
      )
      .run();
    return jsonResponse({ ok: true });
  }

  if (type === 'project') {
    const title = (data.Title || '').trim();
    if (!title) return jsonResponse({ ok: false, error: 'Title is required.' }, 400);
    const id = Number(data.Id || 0);
    const slug = slugify(data.Slug || title);
    if (id > 0) {
      await env.DB.prepare(
        `UPDATE Projects SET Title=?, Slug=?, ShortDescription=?, DetailedDescription=?, Highlights=?, TechStack=?, LiveDemoUrl=?, GithubUrl=?, ThumbnailUrl=?, IsFeatured=?, DisplayOrder=? WHERE Id=?`
      )
        .bind(
          title,
          slug,
          data.ShortDescription || '',
          data.DetailedDescription || '',
          data.Highlights || '',
          data.TechStack || '',
          data.LiveDemoUrl || '',
          data.GithubUrl || '',
          (data.ThumbnailUrl || '').trim(),
          data.IsFeatured ? 1 : 0,
          Number(data.DisplayOrder || 0),
          id
        )
        .run();
    } else {
      await env.DB.prepare(
        `INSERT INTO Projects (Title, Slug, ShortDescription, DetailedDescription, Highlights, TechStack, LiveDemoUrl, GithubUrl, ThumbnailUrl, IsFeatured, DisplayOrder, CreatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          title,
          slug,
          data.ShortDescription || '',
          data.DetailedDescription || '',
          data.Highlights || '',
          data.TechStack || '',
          data.LiveDemoUrl || '',
          data.GithubUrl || '',
          (data.ThumbnailUrl || '').trim(),
          data.IsFeatured ? 1 : 0,
          Number(data.DisplayOrder || 0),
          new Date().toISOString()
        )
        .run();
    }
    return jsonResponse({ ok: true });
  }

  if (type === 'skill') {
    const name = (data.Name || '').trim();
    if (!name) return jsonResponse({ ok: false, error: 'Skill name is required.' }, 400);
    const id = Number(data.Id || 0);
    if (id > 0) {
      await env.DB.prepare(`UPDATE Skills SET Name=?, Category=?, DisplayOrder=?, IsVisible=? WHERE Id=?`)
        .bind(name, (data.Category || 'Backend').trim(), Number(data.DisplayOrder || 0), data.IsVisible ? 1 : 0, id)
        .run();
    } else {
      await env.DB.prepare(`INSERT INTO Skills (Name, Category, DisplayOrder, IsVisible) VALUES (?, ?, ?, ?)`)
        .bind(name, (data.Category || 'Backend').trim(), Number(data.DisplayOrder || 0), data.IsVisible !== false ? 1 : 0)
        .run();
    }
    return jsonResponse({ ok: true });
  }

  if (type === 'experience') {
    const role = (data.RoleOrDegree || '').trim();
    if (!role) return jsonResponse({ ok: false, error: 'Role or degree is required.' }, 400);
    const id = Number(data.Id || 0);
    if (id > 0) {
      await env.DB.prepare(`UPDATE Experiences SET Period=?, RoleOrDegree=?, Organization=?, Description=?, DisplayOrder=? WHERE Id=?`)
        .bind(data.Period || '', role, data.Organization || '', data.Description || '', Number(data.DisplayOrder || 0), id)
        .run();
    } else {
      await env.DB.prepare(`INSERT INTO Experiences (Period, RoleOrDegree, Organization, Description, DisplayOrder) VALUES (?, ?, ?, ?, ?)`)
        .bind(data.Period || '', role, data.Organization || '', data.Description || '', Number(data.DisplayOrder || 0))
        .run();
    }
    return jsonResponse({ ok: true });
  }

  if (type === 'message_read') {
    await env.DB.prepare(`UPDATE ContactMessages SET IsRead=? WHERE Id=?`)
      .bind(data.IsRead ? 1 : 0, Number(data.Id))
      .run();
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ ok: false, error: 'Unknown type' }, 400);
}

export async function onRequestDelete({ request, env }) {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'D1 Database not connected.' }, 503);
  }

  const url = new URL(request.url);
  const type = url.searchParams.get('type');
  const id = Number(url.searchParams.get('id') || 0);

  const tableMap = {
    project: 'Projects',
    skill: 'Skills',
    experience: 'Experiences',
    message: 'ContactMessages',
  };
  const table = tableMap[type];
  if (!table || id <= 0) {
    return jsonResponse({ ok: false, error: 'Invalid delete parameters.' }, 400);
  }

  await env.DB.prepare(`DELETE FROM ${table} WHERE Id=?`).bind(id).run();
  return jsonResponse({ ok: true });
}
