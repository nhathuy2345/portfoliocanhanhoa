const COOKIE_NAME = 'pf_admin_session';

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

// ── Auth Helpers (HMAC-SHA256 via Web Crypto) ───────────────────────────────
async function signValue(secret, value) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(value));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${value}.${hex}`;
}

async function verifyValue(secret, token) {
  if (!token || !token.includes('.')) return null;
  const idx = token.lastIndexOf('.');
  const value = token.slice(0, idx);
  const expected = await signValue(secret, value);
  if (token.length !== expected.length) return null;
  // Constant-time comparison
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0 ? value : null;
}

export function getAuthSecret(env) {
  return env.SESSION_SECRET || env.ADMIN_PASSWORD || 'change-this-secret-in-cloudflare-env';
}

export async function createSessionCookie(env, username) {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12h
  const payload = `${username}:${exp}`;
  const signed = await signValue(getAuthSecret(env), payload);
  return `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function isAuthenticated(request, env) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;
  const token = decodeURIComponent(match[1]);
  const payload = await verifyValue(getAuthSecret(env), token);
  if (!payload) return false;
  const [, expStr] = payload.split(':');
  return Number(expStr) > Date.now();
}

// ── D1 Auto-Init & Seed ─────────────────────────────────────────────────────
export async function ensureTablesAndSeed(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ProfileSettings (
      Id INTEGER PRIMARY KEY DEFAULT 1,
      FullName TEXT NOT NULL,
      Headline TEXT,
      Bio TEXT,
      Location TEXT,
      AvailabilityStatus INTEGER DEFAULT 1,
      StatusText TEXT,
      Email TEXT,
      GithubUrl TEXT,
      LinkedinUrl TEXT,
      SoundCloudUrl TEXT,
      UpdatedAt TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS Projects (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Title TEXT NOT NULL,
      Slug TEXT NOT NULL,
      ShortDescription TEXT,
      DetailedDescription TEXT,
      Highlights TEXT,
      TechStack TEXT,
      LiveDemoUrl TEXT,
      GithubUrl TEXT,
      ThumbnailUrl TEXT,
      IsFeatured INTEGER DEFAULT 0,
      DisplayOrder INTEGER DEFAULT 0,
      CreatedAt TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS Skills (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NOT NULL,
      Category TEXT NOT NULL,
      DisplayOrder INTEGER DEFAULT 0,
      IsVisible INTEGER DEFAULT 1
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS Experiences (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      Period TEXT NOT NULL,
      RoleOrDegree TEXT NOT NULL,
      Organization TEXT,
      Description TEXT,
      DisplayOrder INTEGER DEFAULT 0
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ContactMessages (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      SenderName TEXT NOT NULL,
      SenderEmail TEXT NOT NULL,
      Subject TEXT,
      Message TEXT NOT NULL,
      IsRead INTEGER DEFAULT 0,
      CreatedAt TEXT
    )`),
  ]);

  // Safe migration for existing D1 tables created before DetailedDescription/Highlights existed
  const cols = await db.prepare('PRAGMA table_info(Projects)').all();
  const colNames = new Set((cols.results || []).map((c) => c.name));
  if (!colNames.has('DetailedDescription')) {
    await db.prepare('ALTER TABLE Projects ADD COLUMN DetailedDescription TEXT').run();
  }
  if (!colNames.has('Highlights')) {
    await db.prepare('ALTER TABLE Projects ADD COLUMN Highlights TEXT').run();
  }

  const existing = await db.prepare('SELECT COUNT(*) AS cnt FROM ProfileSettings').first();
  if (existing && existing.cnt > 0) return;

  const now = new Date().toISOString();
  await db.batch([
    db.prepare(
      `INSERT INTO ProfileSettings (Id, FullName, Headline, Bio, Location, AvailabilityStatus, StatusText, Email, GithubUrl, LinkedinUrl, SoundCloudUrl, UpdatedAt)
       VALUES (1, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
    ).bind(
      'Nguyễn Đình Nhật Huy',
      'Full-Stack .NET & Software Developer',
      'I build production-grade web systems with ASP.NET MVC, Entity Framework and SQL Server — obsessing over clean data models and interfaces that feel effortless. Currently focused on scalable .NET architectures and pragmatic, dark-mode-first UI.',
      'Ho Chi Minh City, Vietnam',
      'Open to full-time & contract roles',
      'nhatthuy.dev@gmail.com',
      'https://github.com/nhatthuy-dev',
      'https://linkedin.com/in/nhatthuy-dev',
      'https://soundcloud.com/forss/flickermood',
      now
    ),
    db.prepare(
      `INSERT INTO Projects (Title, Slug, ShortDescription, DetailedDescription, Highlights, TechStack, LiveDemoUrl, GithubUrl, IsFeatured, DisplayOrder, CreatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`
    ).bind(
      'SpringFlower — ASP.NET MVC 5 E-Commerce Platform',
      'springflower-ecommerce',
      'Full-stack flower commerce platform with catalog, cart, checkout, order tracking and an admin back-office. Built on a normalized SQL Server schema with EF6 Code First.',
      'SpringFlower is an end-to-end e-commerce web application built for boutique flower shops. It covers product browsing with category & price filtering, persistent shopping cart, multi-step checkout, real-time order status tracking, and a full-featured admin portal for inventory and order management.\n\nDesigned with a clean 3-layer architecture (Domain, Data Access via EF6 Code First, and MVC Presentation) to keep business rules isolated and maintainable.',
      'Normalized SQL Server schema with indexed product & order queries\nRole-based admin dashboard for catalog, orders, and revenue tracking\nResponsive dark/light storefront UI with AJAX cart updates\nTransactional checkout flow preventing overselling on concurrent orders',
      'C#, ASP.NET MVC 5, Entity Framework 6, SQL Server, Tailwind CSS, JavaScript',
      'https://springflower.demo.nhatthuy.dev',
      'https://github.com/nhatthuy-dev/springflower',
      now
    ),
    db.prepare(
      `INSERT INTO Projects (Title, Slug, ShortDescription, DetailedDescription, Highlights, TechStack, LiveDemoUrl, GithubUrl, IsFeatured, DisplayOrder, CreatedAt)
       VALUES (?, ?, ?, ?, ?, ?, '', ?, 0, 2, ?)`
    ).bind(
      'InventorySync — Warehouse API',
      'inventory-sync-api',
      'RESTful inventory service with role-based access, optimistic concurrency and scheduled reconciliation jobs.',
      'InventorySync provides a reliable REST API backbone for multi-warehouse stock operations. It handles inbound shipments, stock transfers, low-stock alerts, and audit logging with strict concurrency control.\n\nBuilt to eliminate stock drift between point-of-sale terminals and central warehouse ledgers.',
      'Optimistic concurrency using SQL Server RowVersion tokens\nRole-based JWT/claims authorization for staff and managers\nStructured request & error logging with Serilog\nScheduled background reconciliation jobs for ledger consistency',
      'C#, Web API 2, EF6, SQL Server, Serilog',
      'https://github.com/nhatthuy-dev/inventorysync',
      now
    ),
    db.prepare(
      `INSERT INTO Projects (Title, Slug, ShortDescription, DetailedDescription, Highlights, TechStack, LiveDemoUrl, GithubUrl, IsFeatured, DisplayOrder, CreatedAt)
       VALUES (?, ?, ?, ?, ?, ?, '', ?, 0, 3, ?)`
    ).bind(
      'DevMetrics — Engineering Dashboard',
      'devmetrics',
      'Lightweight analytics dashboard that aggregates GitHub + CI signals into a single monochrome ops view.',
      'DevMetrics consolidates pull request velocity, build pass rates, and deployment frequency into a fast, distraction-free engineering dashboard.\n\nDesigned for small engineering teams who want instant visibility into delivery health without heavy enterprise BI tooling.',
      'Aggregates GitHub webhooks and CI pipeline metrics into SQL Server\nInteractive trend charts built with Chart.js\nFast server-rendered views with clean monochrome Tailwind UI\nConfigurable team & repository filters with zero clutter',
      'C#, ASP.NET MVC 5, SQL Server, Tailwind CSS, Chart.js',
      'https://github.com/nhatthuy-dev/devmetrics',
      now
    ),
  ]);

  const skills = [
    ['C#', 'Backend', 0],
    ['ASP.NET MVC 5', 'Backend', 1],
    ['Entity Framework 6', 'Backend', 2],
    ['Web API', 'Backend', 3],
    ['SQL Server', 'Database', 4],
    ['T-SQL / SSMS', 'Database', 5],
    ['HTML5', 'Frontend', 6],
    ['CSS3', 'Frontend', 7],
    ['Tailwind CSS', 'Frontend', 8],
    ['JavaScript (ES6+)', 'Frontend', 9],
    ['Git & GitHub', 'Tools', 10],
    ['Visual Studio', 'Tools', 11],
  ];
  await db.batch(
    skills.map(([name, cat, ord]) =>
      db.prepare('INSERT INTO Skills (Name, Category, DisplayOrder, IsVisible) VALUES (?, ?, ?, 1)').bind(name, cat, ord)
    )
  );

  await db.batch([
    db.prepare('INSERT INTO Experiences (Period, RoleOrDegree, Organization, Description, DisplayOrder) VALUES (?, ?, ?, ?, 1)')
      .bind('2025 — Present', 'Full-Stack .NET Developer', 'Freelance / Contract', 'Designing and shipping ASP.NET MVC and EF6 systems for SMB clients — from schema design in SSMS to Tailwind-based admin dashboards.'),
    db.prepare('INSERT INTO Experiences (Period, RoleOrDegree, Organization, Description, DisplayOrder) VALUES (?, ?, ?, ?, 2)')
      .bind('2023 — 2025', 'Software Engineering Intern → Junior Developer', 'Ho Chi Minh City', 'Maintained legacy .NET Framework applications, optimized T-SQL stored procedures and migrated ad-hoc reports into a unified dashboard.'),
    db.prepare('INSERT INTO Experiences (Period, RoleOrDegree, Organization, Description, DisplayOrder) VALUES (?, ?, ?, ?, 3)')
      .bind('2019 — 2023', 'B.Eng. in Software Engineering', 'University of Information Technology', 'Focused on database systems, software architecture and web application development.'),
  ]);
}
