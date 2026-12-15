// HERO — architecture & roadmap deck (pptxgenjs). Usage: node deck.js <repoRoot> <out.pptx>
const pptxgen = require('pptxgenjs');
const path = require('path');
const [ROOT, OUT] = process.argv.slice(2);

const C = { ink: '18181B', sub: '52525B', mute: 'A1A1AA', line: 'E4E4E7', bg: 'FAFAFA', card: 'FFFFFF',
  cyan: '06B6D4', indigo: '6366F1', pink: 'EC4899', green: '10B981', amber: 'F59E0B', rose: 'F43F5E', soft: 'ECFEFF', softI: 'EEF2FF' };
const F = 'Segoe UI', FB = 'Segoe UI Semibold', FM = 'Consolas';

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
pptx.author = 'Hendro Pratama Saragih';
pptx.title = 'HERO — Architecture, Features, Technology & Roadmap';

let page = 0;
function base(kicker, title, subtitle) {
  const s = pptx.addSlide();
  page++;
  s.background = { color: C.bg };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.08, fill: { color: C.cyan } });
  s.addShape(pptx.ShapeType.rect, { x: 6.67, y: 0, w: 6.66, h: 0.08, fill: { color: C.indigo } });
  if (kicker) s.addText(kicker.toUpperCase(), { x: 0.6, y: 0.35, w: 9, h: 0.3, fontFace: FM, fontSize: 10, color: C.cyan, charSpacing: 3 });
  if (title) s.addText(title, { x: 0.6, y: 0.62, w: 12.1, h: 0.6, fontFace: FB, fontSize: 26, color: C.ink, bold: true });
  if (subtitle) s.addText(subtitle, { x: 0.6, y: 1.2, w: 12.1, h: 0.4, fontFace: F, fontSize: 13, color: C.sub });
  s.addText('HERO · hendrosaragih.github.io/hero', { x: 0.6, y: 7.05, w: 6, h: 0.3, fontFace: FM, fontSize: 9, color: C.mute });
  s.addText(String(page), { x: 12.2, y: 7.05, w: 0.5, h: 0.3, fontFace: FM, fontSize: 9, color: C.mute, align: 'right' });
  return s;
}
function card(s, x, y, w, h, opt = {}) {
  s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: opt.fill || C.card }, line: { color: opt.line || C.line, width: 1 } });
  if (opt.accent) s.addShape(pptx.ShapeType.rect, { x, y: y + 0.12, w: 0.06, h: h - 0.24, fill: { color: opt.accent }, line: { color: opt.accent } });
}
function bullets(s, items, x, y, w, h, size = 12, color = C.sub) {
  s.addText(items.map(t => ({ text: t, options: { bullet: { code: '25CF' }, paraSpaceAfter: 4 } })),
    { x, y, w, h, fontFace: F, fontSize: size, color, valign: 'top', margin: 2, lineSpacingMultiple: 1.05 });
}
function box(s, x, y, w, h, title, sub, color, opt = {}) {
  s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: opt.fill || C.card }, line: { color, width: 1.5, dashType: opt.dash ? 'dash' : 'solid' } });
  s.addText([{ text: title, options: { fontFace: FB, bold: true, fontSize: opt.ts || 12, color: C.ink, breakLine: true } },
    ...(sub ? [{ text: sub, options: { fontFace: F, fontSize: opt.ss || 9.5, color: C.sub } }] : [])],
  { x, y, w, h, align: 'center', valign: 'middle', margin: 4 });
}
function arrow(s, x1, y1, x2, y2, label, color = C.mute) {
  const o = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    line: { color, width: 1.5, endArrowType: 'triangle' }, flipH: x2 < x1, flipV: y2 < y1 };
  s.addShape(pptx.ShapeType.line, o);
  if (label) s.addText(label, { x: (x1 + x2) / 2 - 1, y: (y1 + y2) / 2 - 0.28, w: 2, h: 0.25, fontFace: FM, fontSize: 8, color: C.sub, align: 'center' });
}
function table(s, rows, x, y, w, colW, opt = {}) {
  const head = rows[0].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: C.ink }, fontFace: FB } }));
  const body = rows.slice(1).map((r, i) => r.map(t => ({ text: t, options: { fill: { color: i % 2 ? 'F4F4F5' : 'FFFFFF' } } })));
  s.addTable([head, ...body], { x, y, w, colW, fontFace: F, fontSize: opt.size || 10.5, color: C.ink, border: { type: 'solid', color: C.line, pt: 0.75 }, valign: 'middle', margin: 0.06, rowH: opt.rowH });
}
function pill(s, x, y, text, color) {
  s.addShape(pptx.ShapeType.roundRect, { x, y, w: 1.15, h: 0.28, rectRadius: 0.14, fill: { color: 'FFFFFF' }, line: { color, width: 1 } });
  s.addText(text, { x, y, w: 1.15, h: 0.28, fontFace: FM, fontSize: 8.5, color, align: 'center', valign: 'middle' });
}

/* 1 — Cover */
{
  const s = pptx.addSlide(); page++;
  s.background = { color: '0B0B0F' };
  s.addShape(pptx.ShapeType.ellipse, { x: 8.6, y: -1.2, w: 6, h: 6, fill: { color: C.indigo, transparency: 80 }, line: { color: C.indigo, transparency: 100 } });
  s.addShape(pptx.ShapeType.ellipse, { x: 7.2, y: 2.8, w: 5, h: 5, fill: { color: C.cyan, transparency: 85 }, line: { color: C.cyan, transparency: 100 } });
  s.addShape(pptx.ShapeType.ellipse, { x: 9.55, y: 1.55, w: 3.1, h: 3.1, fill: { color: C.cyan }, line: { color: C.indigo, width: 3 } });
  s.addImage({ path: path.join(ROOT, 'apps/web/public/assets/avatar.jpg'), x: 9.65, y: 1.65, w: 2.9, h: 2.9, rounding: true });
  s.addText('PERSONAL AI PLATFORM · DEC 2026', { x: 0.8, y: 1.4, w: 8, h: 0.4, fontFace: FM, fontSize: 12, color: '67E8F9', charSpacing: 3 });
  s.addText('HERO', { x: 0.8, y: 1.85, w: 8, h: 1.5, fontFace: FB, fontSize: 88, bold: true, color: 'FFFFFF' });
  s.addText('Architecture, Features, Technology Stack & Roadmap', { x: 0.8, y: 3.4, w: 8.4, h: 0.6, fontFace: F, fontSize: 24, color: 'E4E4E7' });
  s.addText('One domain, many modules — each module is a microservice behind a single gateway.', { x: 0.8, y: 4.05, w: 8.2, h: 0.5, fontFace: F, fontSize: 14, color: 'A1A1AA' });
  s.addText([{ text: 'Hendro Pratama Saragih', options: { bold: true, color: 'FFFFFF', breakLine: true } }, { text: 'AI & Data Engineer · Jakarta', options: { color: 'A1A1AA' } }],
    { x: 0.8, y: 5.4, w: 6, h: 0.7, fontFace: F, fontSize: 14 });
  s.addText('hendrosaragih.github.io/hero  ·  github.com/hendrosaragih/hero', { x: 0.8, y: 6.6, w: 9, h: 0.3, fontFace: FM, fontSize: 11, color: '67E8F9' });
}

/* 2 — Agenda */
{
  const s = base('Agenda', 'Contents');
  const items = [['01', 'Summary & key numbers'], ['02', 'High-level architecture'], ['03', 'CI/CD & deployment flow'], ['04', 'Stacks, services & ports'],
    ['05', 'Technology stack by layer'], ['06', 'Public site features'], ['07', 'Back office features'], ['08', 'Live modules'],
    ['09', 'Message flow & content sync'], ['10', 'Data model'], ['11', 'Access & credentials'], ['12', 'Module roadmap & value'],
    ['13', 'Foundation roadmap'], ['14', 'Risks & mitigations'], ['15', 'Development backlog'], ['16', 'Where things live & how we work']];
  items.forEach((it, i) => {
    const col = i % 2, row = Math.floor(i / 2), x = 0.6 + col * 6.1, y = 1.6 + row * 0.66;
    card(s, x, y, 5.9, 0.54);
    s.addText(it[0], { x: x + 0.15, y, w: 0.6, h: 0.54, fontFace: FM, fontSize: 13, color: C.cyan, bold: true, valign: 'middle' });
    s.addText(it[1], { x: x + 0.75, y, w: 5, h: 0.54, fontFace: F, fontSize: 14, color: C.ink, valign: 'middle' });
  });
}

/* 3 — At a glance */
{
  const s = base('01 · Summary', 'HERO at a glance', 'Portfolio + modular platform: a fast static site in front, microservices behind.');
  const stats = [['3', 'Live modules', 'Profile, Kaleidoscope, Leave a Message'], ['8', 'Modules on roadmap', '1 release per month'], ['7', 'UI languages', 'en · id · zh · es · de · fr · ja'],
    ['6', 'Postgres tables', 'schema hero'], ['4', 'Docker stacks', 'platform · data · tunnel · jenkins'], ['0', 'Passwords in Git', 'Docker secrets + token']];
  stats.forEach((st, i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.85 + Math.floor(i / 3) * 2.35;
    card(s, x, y, 3.9, 2.1, { accent: i % 2 ? C.indigo : C.cyan });
    s.addText(st[0], { x: x + 0.35, y: y + 0.2, w: 3, h: 0.9, fontFace: FB, fontSize: 48, bold: true, color: i % 2 ? C.indigo : C.cyan });
    s.addText(st[1], { x: x + 0.35, y: y + 1.1, w: 3.4, h: 0.4, fontFace: FB, fontSize: 15, bold: true, color: C.ink });
    s.addText(st[2], { x: x + 0.35, y: y + 1.5, w: 3.4, h: 0.4, fontFace: F, fontSize: 11, color: C.sub });
  });
}

/* 4 — Architecture */
{
  const s = base('02 · Architecture', 'High-level architecture', 'Public site on GitHub Pages; backend on Docker Swarm (laptop/homelab), exposed via Cloudflare Tunnel.');
  // Internet zone
  s.addShape(pptx.ShapeType.roundRect, { x: 0.5, y: 1.75, w: 4.6, h: 5.1, rectRadius: 0.1, fill: { color: 'F0F9FF' }, line: { color: 'BAE6FD', width: 1 } });
  s.addText('INTERNET / SaaS', { x: 0.65, y: 1.8, w: 3, h: 0.3, fontFace: FM, fontSize: 9, color: '0369A1' });
  box(s, 0.75, 2.15, 1.9, 0.75, 'Visitor', 'browser · 7 languages', C.cyan);
  box(s, 2.95, 2.15, 1.9, 0.75, 'Owner', 'admin + token', C.indigo);
  box(s, 0.75, 3.3, 1.9, 0.9, 'GitHub Pages', '/hero  ·  /hero/admin', C.cyan);
  box(s, 2.95, 3.3, 1.9, 0.9, 'GitHub repo', 'hendrosaragih/hero', C.indigo);
  box(s, 0.75, 4.6, 1.9, 0.8, 'FormSubmit', 'form → email', C.amber);
  box(s, 2.95, 4.6, 1.9, 0.8, 'GHCR', 'platform-web image', C.indigo);
  box(s, 0.75, 5.8, 1.9, 0.8, 'Gmail inbox', 'message alerts', C.rose);
  box(s, 2.95, 5.8, 1.9, 0.8, 'Cloudflare', 'Tunnel · api.domain', C.amber, { dash: true });
  arrow(s, 1.7, 2.9, 1.7, 3.3); arrow(s, 3.9, 2.9, 3.9, 3.3, '');
  arrow(s, 2.95, 3.75, 2.65, 3.75, ''); arrow(s, 3.9, 4.2, 3.9, 4.6);
  arrow(s, 1.7, 4.2, 1.7, 4.6); arrow(s, 1.7, 5.4, 1.7, 5.8);
  // Local zone
  s.addShape(pptx.ShapeType.roundRect, { x: 5.4, y: 1.75, w: 7.45, h: 5.1, rectRadius: 0.1, fill: { color: 'F5F3FF' }, line: { color: 'C7D2FE', width: 1 } });
  s.addText('DOCKER DESKTOP · SWARM (docker-desktop + worker-1) · network hero_backend', { x: 5.55, y: 1.8, w: 7.2, h: 0.3, fontFace: FM, fontSize: 9, color: '4338CA' });
  box(s, 5.65, 2.15, 2.1, 0.8, 'Jenkins :8085', 'pull repo → build → GHCR', C.ink);
  box(s, 8.05, 2.15, 2.1, 0.8, 'cloudflared', '⇠ Cloudflare edge (ready)', C.amber, { dash: true });
  box(s, 10.45, 2.15, 2.2, 0.8, 'DBeaver', 'localhost:5433', C.sub);
  box(s, 8.05, 3.35, 2.1, 0.8, 'gateway nginx', ':8080 · /api/messages', C.cyan);
  box(s, 5.65, 4.6, 2.1, 0.85, 'web ×2', 'static nginx', C.cyan);
  box(s, 8.05, 4.6, 2.1, 0.85, 'message-api', 'FastAPI · sync · SMTP', C.indigo);
  box(s, 10.45, 3.35, 2.2, 0.8, 'pg-proxy', 'socat 127.0.0.1', C.sub);
  box(s, 10.45, 4.6, 2.2, 0.85, 'PostgreSQL 17', 'schema hero', C.green);
  box(s, 8.05, 5.85, 4.6, 0.75, 'Content sync (every 120 s)', 'raw.githubusercontent → content_files · modules · gallery_items', C.green, { fill: 'ECFDF5' });
  arrow(s, 9.1, 2.95, 9.1, 3.35); arrow(s, 8.05, 3.75, 7.25, 4.6); arrow(s, 9.1, 4.15, 9.1, 4.6);
  arrow(s, 10.15, 5.02, 10.45, 5.02); arrow(s, 11.55, 2.95, 11.55, 3.35); arrow(s, 11.55, 4.15, 11.55, 4.6);
  arrow(s, 6.2, 2.95, 6.2, 4.6); s.addText('stack deploy', { x: 6.25, y: 3.6, w: 1.4, h: 0.25, fontFace: FM, fontSize: 8, color: C.sub });

}

/* 5 — CI/CD */
{
  const s = base('03 · CI/CD', 'From change to live', 'Two lanes: content (no code) and code. Git is the single source of truth.');
  const lane = (y, label, color, steps) => {
    s.addText(label, { x: 0.6, y, w: 2.2, h: 1.1, fontFace: FB, fontSize: 14, bold: true, color, valign: 'middle' });
    steps.forEach((st, i) => {
      const x = 2.9 + i * 2.1;
      box(s, x, y, 1.85, 1.1, st[0], st[1], color, { ts: 11, ss: 9 });
      if (i < steps.length - 1) arrow(s, x + 1.85, y + 0.55, x + 2.1, y + 0.55);
    });
  };
  lane(1.8, 'Content\n(admin)', C.indigo, [['Edit in /admin', 'Links · Profile · Gallery · Modules'], ['Save & publish', '1 atomic commit (Git Data API)'], ['GitHub Actions', 'JSON validation'], ['GitHub Pages', 'live in ~1 min'], ['Content sync', 'in Postgres in ~2–7 min']]);
  lane(3.35, 'Code\n(git push)', C.cyan, [['git push main', 'Claude / developer'], ['Jenkins pollSCM', 'every 2 min'], ['Build & tag', '<build>-<sha7> + latest'], ['Push GHCR', 'ghcr.io/hendrosaragih'], ['stack deploy', 'rolling start-first']]);
  card(s, 0.6, 4.85, 12.1, 1.9, { accent: C.amber });
  s.addText('Safeguards', { x: 0.85, y: 4.95, w: 4, h: 0.35, fontFace: FB, fontSize: 13, bold: true, color: C.ink });
  bullets(s, ['Admin: per-file conflict check before commit, confirmation before overwriting, auto-retry if the branch moved.',
    'Jenkins: disableConcurrentBuilds; gateway config versioned by hash (GATEWAY_CONF_VER) → safe rollout.',
    'Pages: deploys only when apps/web/public/** changes; JSON validated before upload.'], 0.85, 5.3, 11.7, 1.4, 11.5);
}

/* 6 — Inventory */
{
  const s = base('04 · Inventory', 'Stacks, services & ports');
  table(s, [['Stack / file', 'Service', 'Image', 'Port', 'Notes'],
    ['platform · infra/stack-web.yml', 'web ×2', 'ghcr.io/hendrosaragih/platform-web', '—', 'Static site (nginx)'],
    ['', 'gateway', 'nginx:1.27-alpine', '8080', '/ → web · /api/messages → API · /healthz'],
    ['data · infra/stack-data.yml', 'postgres', 'postgres:17-alpine', '— (proxy 5433)', 'Volume data_pgdata, init + migrations'],
    ['', 'message-api', 'hero/message-api:local', '8000 internal', 'Messages, rate limit, scheduling, SMTP, content sync'],
    ['tunnel · infra/stack-tunnel.yml', 'cloudflared', 'cloudflare/cloudflared:2026.12.0', '—', 'Waiting for domain + token'],
    ['compose jenkins', 'jenkins', 'platform-jenkins:local', '8085', 'LTS JDK21 + docker CLI, docker.sock'],
    ['compose dbeaver-proxy', 'pg-proxy', 'alpine/socat', '127.0.0.1:5433', 'Local DBeaver access'],
    ['compose platform-local', 'gateway/web/portal', '—', '8090', 'Local test environment'],
    ['GitHub Actions', 'pages.yml', '—', '—', 'Deploy apps/web/public → Pages']],
  0.6, 1.5, 12.1, [2.6, 1.5, 3.1, 1.5, 3.4], { size: 10, rowH: 0.45 });
  s.addText('Port 5432 is taken by the local Windows PostgreSQL 18 → HERO uses 5433. Swarm-published ports do not reach Windows on Docker Desktop → local access goes through compose.', { x: 0.6, y: 6.35, w: 12.1, h: 0.5, fontFace: F, fontSize: 10.5, color: C.sub, italic: true });
}

/* 7 — Tech stack */
{
  const s = base('05 · Technology stack', 'Technology by layer');
  const layers = [['Frontend', C.cyan, 'HTML + vanilla JS · Tailwind 3.4 (CDN) · Lucide · Simple Icons · Plus Jakarta Sans · i18n in 7 languages · Intl dates'],
    ['Content', C.cyan, 'profile.json · modules.json · gallery.json · gallery/*.webp (WebP ≤1920 px + thumbnail 640 px)'],
    ['Back office', C.indigo, 'GitHub REST: Contents + Git Data API · fine-grained PAT · in-browser image compression (canvas → WebP)'],
    ['Backend', C.indigo, 'Python 3.12 · FastAPI · Uvicorn · psycopg 3 + pool · smtplib (HTML email) · urllib sync worker'],
    ['Data', C.green, 'PostgreSQL 17 · schema hero · JSONB · BYTEA images · separate roles (owner / app / read-only)'],
    ['Orchestration', C.green, 'Docker Swarm · attachable overlay hero_backend · Docker secrets & configs · compose for tooling'],
    ['CI/CD', C.amber, 'Jenkins Pipeline (Jenkinsfile) · GHCR · GitHub Actions (Pages) · pollSCM'],
    ['Edge & services', C.amber, 'GitHub Pages · Cloudflare DNS/TLS/Tunnel (next) · FormSubmit (interim form email) · Gmail SMTP']];
  layers.forEach((l, i) => {
    const y = 1.5 + i * 0.66;
    card(s, 0.6, y, 12.1, 0.56);
    s.addShape(pptx.ShapeType.rect, { x: 0.6, y, w: 2.2, h: 0.56, fill: { color: l[1] }, line: { color: l[1] } });
    s.addText(l[0], { x: 0.6, y, w: 2.2, h: 0.56, fontFace: FB, fontSize: 12.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
    s.addText(l[2], { x: 3, y, w: 9.6, h: 0.56, fontFace: F, fontSize: 11.5, color: C.ink, valign: 'middle' });
  });
}

/* 8 — Public site functions */
{
  const s = base('06 · Features', 'Public site features', 'hendrosaragih.github.io/hero — 100% driven by JSON data, no build step.');
  const f = [['Dynamic profile & CV', 'Hero, summary, competencies, stats computed from data.'], ['Career timeline', 'LinkedIn style: company → sub-roles, bright dots, dense bullets.'],
    ['7 languages', 'Language picker + ?lang=xx; per-language content with English fallback.'], ['Light / dark theme', 'Light by default; choice saved in the browser.'],
    ['Export JSON & Print/PDF', 'Print-ready CV, always light theme when printing.'], ['Tech stack & projects', '6 skill categories + 6 verified GitHub projects.'],
    ['Writing on Medium', '10 articles with dates & links.'], ['Module ecosystem', 'Status cards + release month, preview modal per module.'],
    ['Kaleidoscope', 'Photo gallery + lightbox (keyboard ← →), captions & dates.'], ['Leave a Message', 'Validated form, scheduled delivery, consent, anti-bot honeypot.'],
    ['Social links', 'Footer icons: LinkedIn, GitHub, Email, Medium, X, Instagram, Threads, SoundCloud.'], ['Animated avatar', 'Spinning gradient ring, glow, float; round photo favicon.']];
  f.forEach((it, i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.75 + Math.floor(i / 3) * 1.27;
    card(s, x, y, 3.9, 1.12, { accent: [C.cyan, C.indigo, C.green][i % 3] });
    s.addText(it[0], { x: x + 0.25, y: y + 0.1, w: 3.55, h: 0.35, fontFace: FB, fontSize: 12.5, bold: true, color: C.ink });
    s.addText(it[1], { x: x + 0.25, y: y + 0.45, w: 3.55, h: 0.6, fontFace: F, fontSize: 10.5, color: C.sub, valign: 'top' });
  });
}

/* 9 — Back office */
{
  const s = base('07 · Back office', 'Admin features  /hero/admin', 'No server, no password in Git: sign-in = GitHub fine-grained token (repo hero, Contents: Read and write).');
  const tabs = [['Links', 'Add / reorder / hide links; Simple Icons, Lucide or custom icon; show on top (top+footer) or footer only.'],
    ['Profile', 'Name, location, headline & summary per language, competencies.'],
    ['Gallery', 'Upload / drag-drop photos, WebP compression in browser, caption, date, order, delete.'],
    ['Modules', 'Status (Live/Soon/Planned/Idea), release month, message form settings (FormSubmit / Own API).'],
    ['Raw JSON', 'Full control of profile.json, modules.json, gallery.json with validation.']];
  tabs.forEach((t, i) => {
    const y = 1.85 + i * 0.85;
    card(s, 0.6, y, 7.6, 0.72);
    s.addText(t[0], { x: 0.8, y, w: 1.4, h: 0.72, fontFace: FB, fontSize: 13, bold: true, color: C.indigo, valign: 'middle' });
    s.addText(t[1], { x: 2.2, y, w: 5.9, h: 0.72, fontFace: F, fontSize: 11, color: C.ink, valign: 'middle' });
  });
  card(s, 8.5, 1.85, 4.2, 4.1, { fill: C.softI, line: 'C7D2FE' });
  s.addText('Save & publish', { x: 8.75, y: 1.95, w: 3.8, h: 0.4, fontFace: FB, fontSize: 14, bold: true, color: C.ink });
  bullets(s, ['All changes (JSON + photos) → 1 atomic commit', 'Fetch latest HEAD, per-file conflict check', 'Confirm before overwriting other changes', 'Auto-retry if the branch moved',
    'GitHub errors shown verbatim + token fix steps', 'Old HERO-Platform sessions migrated automatically'], 8.75, 2.4, 3.8, 2.3, 11);
  s.addText('Sign-in', { x: 8.75, y: 4.7, w: 3.8, h: 0.35, fontFace: FB, fontSize: 14, bold: true, color: C.ink });
  bullets(s, ['Fine-grained token · repo hendrosaragih/hero', 'Contents: Read and write · branch main', '"Remember" = stored in this browser only'], 8.75, 5.05, 3.8, 0.9, 11);
}

/* 10 — Live modules */
{
  const s = base('08 · Live modules', 'Three modules live (Dec 2026)');
  const m = [['Profile / Resume', C.cyan, ['Living CV in 7 languages', 'Export JSON + Print/PDF', 'Edited via admin, no coding'], 'Next: Profile API + Postgres, ATS-friendly PDF, JSON Resume, version history'],
    ['Kaleidoscope', C.indigo, ['6 career-journey photos', 'Lightbox + captions + dates', 'Photos mirrored to Postgres (BYTEA)'], 'Next: albums/tags, monthly stories, original photo dates'],
    ['Leave a Message', C.green, ['Validated form + scheduled delivery', 'Email to owner inbox (FormSubmit, box template)', 'Message API + DB ready (rate limit, HTML email)'], 'Next: Tunnel → store in DB, moderation in admin, Telegram/WA']];
  card(s, 0.6, 5.7, 12.1, 0.95, { fill: C.soft, line: 'A5F3FC' });
  s.addText([{ text: 'Every live module is managed from one admin ', options: { bold: true, color: C.ink } }, { text: '— content lives in Git (free versioning & rollback), served on Pages, mirrored automatically to Postgres.', options: { color: C.sub } }],
    { x: 0.85, y: 5.7, w: 11.7, h: 0.95, fontFace: F, fontSize: 13, valign: 'middle' });
  m.forEach((it, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.6, 3.9, 3.9, { accent: it[1] });
    pill(s, x + 2.55, 1.8, 'LIVE', C.green);
    s.addText(it[0], { x: x + 0.3, y: 1.8, w: 2.3, h: 0.45, fontFace: FB, fontSize: 16, bold: true, color: C.ink });
    bullets(s, it[2], x + 0.3, 2.45, 3.45, 1.35, 12);
    s.addShape(pptx.ShapeType.line, { x: x + 0.3, y: 3.85, w: 3.3, h: 0, line: { color: C.line, width: 1 } });
    s.addText(it[3], { x: x + 0.3, y: 3.95, w: 3.45, h: 1.4, fontFace: F, fontSize: 11, color: C.sub, italic: true, valign: 'top' });
  });
}

/* 11 — Flows */
{
  const s = base('09 · Data flows', 'Messages & content sync');
  s.addText('Leave a Message', { x: 0.6, y: 1.45, w: 6, h: 0.4, fontFace: FB, fontSize: 15, bold: true, color: C.green });
  const a = [['Site form', 'validation + consent'], ['FormSubmit', 'today'], ['Gmail inbox', 'box template']];
  a.forEach((st, i) => { box(s, 0.6 + i * 2.15, 1.95, 1.9, 0.95, st[0], st[1], C.green); if (i < 2) arrow(s, 2.5 + i * 2.15, 2.42, 2.75 + i * 2.15, 2.42); });
  const b = [['Site form', 'Own API'], ['Cloudflare Tunnel', 'api.domain'], ['message-api', 'rate limit · hash IP'], ['hero.messages', 'pending → sent'], ['SMTP Gmail', 'HERO HTML email']];
  s.addText('Target (after domain):', { x: 0.6, y: 3.05, w: 4, h: 0.3, fontFace: F, fontSize: 10.5, color: C.sub, italic: true });
  b.forEach((st, i) => { box(s, 0.6 + i * 2.45, 3.4, 2.2, 0.95, st[0], st[1], C.green, { dash: i === 1 }); if (i < 4) arrow(s, 2.8 + i * 2.45, 3.87, 3.05 + i * 2.45, 3.87); });
  s.addText('Content sync (Git → Postgres)', { x: 0.6, y: 4.65, w: 6, h: 0.4, fontFace: FB, fontSize: 15, bold: true, color: C.indigo });
  const c = [['Admin', 'Save & publish'], ['GitHub repo', 'commit'], ['raw.githubusercontent', 'every 120 s'], ['sync worker', 'hash changed?'], ['Postgres', 'upsert + delete']];
  c.forEach((st, i) => { box(s, 0.6 + i * 2.45, 5.15, 2.2, 0.95, st[0], st[1], C.indigo); if (i < 4) arrow(s, 2.8 + i * 2.45, 5.62, 3.05 + i * 2.45, 5.62); });
  s.addText('Result: content_files · modules · gallery_items (including image files) · sync_runs (change/error log).', { x: 0.6, y: 6.3, w: 12, h: 0.4, fontFace: F, fontSize: 11, color: C.sub });
}

/* 12 — Data model */
{
  const s = base('10 · Data model', 'PostgreSQL 17 · schema hero');
  table(s, [['Table', 'Key columns', 'Purpose'],
    ['messages', 'name, email, body, lang, deliver_at, status, attempts, last_error, ip_hash, created_at, sent_at', 'Visitor messages + scheduled delivery queue'],
    ['users', 'email (unique), name, role (owner/admin/viewer), password_hash, is_active, last_login_at', 'User management (SSO phase)'],
    ['content_files', 'name, data JSONB, sha256, synced_at', 'Copy of profile/modules/gallery.json'],
    ['modules', 'id, name, status, release, sort_order, data JSONB', 'Module cards'],
    ['gallery_items', 'src, thumb, caption, taken_on, width, height, image BYTEA, thumb_image BYTEA', 'Kaleidoscope photos + image files'],
    ['sync_runs', 'started_at, finished_at, changed[], error', 'Sync log']],
  0.6, 1.5, 12.1, [2, 6.6, 3.5], { size: 11, rowH: 0.62 });
  s.addText('Privacy: only a salted IP hash is stored. Indexes: messages_due_idx (pending by deliver_at), messages_ip_idx (rate limit). Migrations: infra/postgres/migrations/.', { x: 0.6, y: 6.1, w: 12.1, h: 0.6, fontFace: F, fontSize: 11, color: C.sub });
}

/* 13 — Access */
{
  const s = base('11 · Access', 'Access & credentials', 'Usernames and secret locations only — passwords/tokens are never written to Git or this deck.');
  table(s, [['System', 'Address', 'User', 'Secret location', 'Rights'],
    ['Back office', '/hero/admin', 'owner GitHub account', 'Fine-grained PAT (repo hero, Contents R/W)', 'Commit content'],
    ['Jenkins', 'localhost:8085', 'admin', 'Set by owner — change the default!', 'Admin CI'],
    ['GHCR (Jenkins)', 'credential ghcr-cred', 'hendrosaragih', 'Jenkins Credentials (PAT write:packages)', 'Push image'],
    ['Postgres — DBeaver', 'localhost:5433 / hero', 'hendro', 'secret pg_dbeaver_password', 'Read-only'],
    ['Postgres — app', 'data_postgres:5432', 'message_app', 'secret pg_app_password', 'Write messages & mirror'],
    ['Postgres — owner', 'data_postgres:5432', 'hero_owner', 'secret pg_password', 'Superuser DB'],
    ['SMTP', 'smtp.gmail.com:465', 'Gmail owner', 'secret smtp_password (not set yet)', 'Send email'],
    ['Cloudflare Tunnel', 'Zero Trust', 'Cloudflare account', 'secret cf_tunnel_token (not yet)', 'Expose api.domain']],
  0.6, 1.75, 12.1, [2.1, 2.2, 1.9, 4, 1.9], { size: 10.5, rowH: 0.44 });
  s.addText('Local copy of DB secrets: %USERPROFILE%\\.hero-secrets\\hero-db.env (outside the repo). Rotation: infra/README-data.md.', { x: 0.6, y: 6.15, w: 12.1, h: 0.4, fontFace: FM, fontSize: 10, color: C.sub });
}

/* 14 — Module roadmap */
{
  const s = base('12 · Module roadmap', 'One module release every month');
  const r = [['Dec 2026', 'Kaleidoscope', 'live'], ['Dec 2026', 'Profile / Resume', 'live'], ['Dec 2026', 'Leave a Message', 'live'], ['Jan 2027', 'Ask My Resume', 'planned'],
    ['Feb 2027', 'IDX Stock Journal', 'planned'], ['Mar 2027', 'AI Financial Planner', 'planned'], ['Apr 2027', 'AI Travel Planner', 'planned'], ['May 2027', 'AI Eval & Guardrails Lab', 'idea']];
  s.addShape(pptx.ShapeType.line, { x: 0.9, y: 3.6, w: 11.6, h: 0, line: { color: C.line, width: 3 } });
  r.forEach((it, i) => {
    const x = 0.6 + i * 1.5, live = it[2] === 'live', col = live ? C.green : it[2] === 'idea' ? C.mute : C.indigo;
    s.addShape(pptx.ShapeType.ellipse, { x: x + 0.5, y: 3.45, w: 0.3, h: 0.3, fill: { color: col }, line: { color: 'FFFFFF', width: 2 } });
    s.addText(it[0], { x, y: i % 2 ? 3.95 : 2.75, w: 1.4, h: 0.3, fontFace: FM, fontSize: 10, color: col, align: 'center', bold: true });
    card(s, x, i % 2 ? 4.3 : 1.65, 1.4, 1.0, { line: col });
    s.addText([{ text: it[1], options: { bold: true, color: C.ink, fontFace: FB, breakLine: true } }, { text: it[2].toUpperCase(), options: { color: col, fontFace: FM, fontSize: 8 } }],
      { x, y: i % 2 ? 4.3 : 1.65, w: 1.4, h: 1.0, fontSize: 10.5, align: 'center', valign: 'middle', margin: 3 });
  });
  s.addText('Every module reuses the same foundation (gateway, Postgres, n8n/LLM, observability) → each release adds value and strengthens the platform.', { x: 0.6, y: 5.9, w: 12.1, h: 0.6, fontFace: F, fontSize: 12, color: C.sub, italic: true });
}

/* 15–16 — Module value */
const VALUE = [
  ['Ask My Resume', 'Jan 2027', C.indigo, 'Recruiters skim; the context behind the experience gets lost.', 'An AI assistant answers career questions with citations from the CV, Medium & GitHub — a live RAG/agentic showcase.', 'n8n · embeddings + pgvector · LLM API · PII guardrails', '≥ 95% cited answers · latency < 5 s'],
  ['IDX Stock Journal', 'Feb 2027', C.cyan, 'Trading without a journal = emotional decisions.', 'Entry/exit journal, P/L, rationale; price/volume alerts; weekly AI summary.', 'Scheduled price worker · Postgres time-series · Telegram', '100% of trades logged · alerts < 1 min'],
  ['AI Financial Planner', 'Mar 2027', C.green, 'Income and spending numbers are hard to turn into a plan.', 'Monthly plan: budget, emergency fund, investment allocation + what-if simulations explained by an AI agent.', 'Agentic n8n workflow · deterministic calculator + LLM', 'Plan in < 10 s · assumptions always shown'],
  ['AI Travel Planner', 'Apr 2027', C.amber, 'Planning a trip takes hours.', 'Day-by-day itinerary from one prompt: route, weather, budget; export to PDF/calendar.', 'Maps & weather tool-calling · LLM · ICS/PDF', '≥ 80% itineraries usable without edits'],
  ['AI Eval & Guardrails Lab', 'May 2027', C.rose, 'AI quality and safety are often just assumed.', 'Side-by-side prompt/model benchmarks, PII/jailbreak/hallucination tests, per-release scorecard, audit log.', 'Eval datasets · LLM-as-judge · structured logs', 'Every AI release has a scorecard'],
  ['Platform Core', 'Q2 2027', C.sub, 'Admin still depends on a GitHub token; no monitoring yet.', 'SSO on the users table, observability (Prometheus/Grafana/Loki), status page.', 'OIDC · Prometheus · Grafana · Loki', 'Admin sign-in without PAT · alerts < 5 min']];
[[0, 3], [3, 6]].forEach(([a, b], k) => {
  const s = base('12 · Module value', k ? 'Module value (2/2)' : 'Module value (1/2)', 'Problem → value → technology → success metric.');
  VALUE.slice(a, b).forEach((v, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.75, 3.9, 5.05, { accent: v[2] });
    s.addText(v[0], { x: x + 0.3, y: 1.9, w: 3.5, h: 0.4, fontFace: FB, fontSize: 15, bold: true, color: C.ink });
    s.addText(v[1], { x: x + 0.3, y: 2.3, w: 3.5, h: 0.3, fontFace: FM, fontSize: 10, color: v[2] });
    const sec = [['Problem', v[3]], ['Value', v[4]], ['Technology', v[5]], ['Success metric', v[6]]];
    let y = 2.7;
    sec.forEach(([h, t]) => {
      s.addText(h.toUpperCase(), { x: x + 0.3, y, w: 3.5, h: 0.25, fontFace: FM, fontSize: 8.5, color: C.mute, charSpacing: 2 });
      const hh = h === 'Value' ? 1.25 : 0.7;
      s.addText(t, { x: x + 0.3, y: y + 0.25, w: 3.5, h: hh, fontFace: F, fontSize: 10.5, color: C.ink, valign: 'top' });
      y += hh + 0.32;
    });
  });
});

/* 17 — Foundation roadmap */
{
  const s = base('13 · Foundation roadmap', 'A stronger platform every quarter');
  const q = [['Q1 2027', 'Domain + Cloudflare Tunnel, Message API in Jenkins, encrypted pg_dump backups', 'Secure public API, automated backend deploys'],
    ['Q2 2027', 'Platform Core: SSO (users table), Prometheus/Grafana/Loki, status page', 'Sign-in without tokens, monitoring & alerts'],
    ['Q3 2027', 'pgvector + production n8n, event bus (NATS)', 'Foundation for every AI module'],
    ['Q4 2027', 'Multi-node Swarm via VPN (Oracle ARM, multi-arch images), 3 managers', 'Resilience & scale'],
    ['2028', 'Kubernetes evaluation, multi-tenant, DR drill', 'Product-ready']];
  q.forEach((it, i) => {
    const y = 1.55 + i * 1.03;
    card(s, 0.6, y, 12.1, 0.88, { accent: [C.cyan, C.indigo, C.green, C.amber, C.rose][i] });
    s.addText(it[0], { x: 0.85, y, w: 1.4, h: 0.88, fontFace: FB, fontSize: 15, bold: true, color: C.ink, valign: 'middle' });
    s.addText(it[1], { x: 2.3, y, w: 6.4, h: 0.88, fontFace: F, fontSize: 11.5, color: C.ink, valign: 'middle' });
    s.addText('→ ' + it[2], { x: 8.8, y, w: 3.8, h: 0.88, fontFace: F, fontSize: 11.5, color: C.sub, valign: 'middle', italic: true });
  });
}

/* 18 — Risks */
{
  const s = base('14 · Risks', 'Risks & mitigations');
  table(s, [['Risk', 'Impact', 'Mitigation'],
    ['Single Swarm manager (no HA)', 'Backend down when the laptop is off', 'Scheduled volume backups; 3 managers in Q4 2027'],
    ['Swarm ports unreachable from Windows', 'Hard local access', 'Compose proxy (5433); public via Cloudflare Tunnel'],
    ['Unstable network to GitHub/Docker Hub', 'Failed Jenkins builds / Pages deploys', 'Retry checkout, re-run workflow; mirror images'],
    ['Leaked admin token', 'Content changed by others', 'Single-repo PAT, short expiry, revocable'],
    ['Third-party FormSubmit', 'Dependency & limited email format', 'Move to Message API + SMTP after Tunnel'],
    ['Data only on the laptop', 'Data loss', 'Encrypted pg_dump to separate storage (Q1 2027)'],
    ['Default Jenkins password', 'Insecure CI access', 'Change now; restrict to localhost']],
  0.6, 1.5, 12.1, [3.9, 3.4, 4.8], { size: 11, rowH: 0.6 });
}

/* 19 — Backlog */
{
  const s = base('15 · Backlog', 'What to build next', 'Sorted by priority — just pick from the top.');
  const cols = [['P0 · Now', C.rose, ['Buy/set up domain + Cloudflare Tunnel', 'Message form → Own API (stored in DB)', 'Gmail App Password → HERO HTML email', 'Change Jenkins password', 'Fill in Spotify URL in admin']],
    ['P1 · This month', C.amber, ['Message API in Jenkinsfile (build + deploy)', 'Scheduled encrypted pg_dump backups', 'Message moderation in admin (spam/archive)', 'Original Kaleidoscope photo dates', 'Rotate DB passwords that were shared']],
    ['P2 · Next', C.indigo, ['Ask My Resume (RAG) — Jan 2027', 'SSO + users table for admin', 'Observability + status page', 'Tailwind build (no CDN) for performance', 'Translate new module texts to 5 more languages']]];
  card(s, 0.6, 5.6, 12.1, 1.05, { fill: C.softI, line: 'C7D2FE' });
  s.addText([{ text: 'How to use: ', options: { bold: true, color: C.ink } }, { text: 'take a P0 item from the top → start a new session with docs/PROJECT_CONTEXT.md + docs/ARCHITECTURE.md → build it → log it in the Changelog.', options: { color: C.sub } }],
    { x: 0.85, y: 5.6, w: 11.7, h: 1.05, fontFace: F, fontSize: 12.5, valign: 'middle' });
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.75, 3.9, 3.6, { accent: c[1] });
    s.addText(c[0], { x: x + 0.3, y: 1.9, w: 3.5, h: 0.45, fontFace: FB, fontSize: 15, bold: true, color: c[1] });
    bullets(s, c[2], x + 0.3, 2.45, 3.45, 2.8, 12, C.ink);
  });
}

/* 20 — Where things are */
{
  const s = base('16 · Locations', 'Where things live & how we work');
  table(s, [['What', 'Where'],
    ['Public site', 'https://hendrosaragih.github.io/hero/'],
    ['Back office', 'https://hendrosaragih.github.io/hero/admin/'],
    ['Repo', 'https://github.com/hendrosaragih/hero (branch main)'],
    ['This deck', 'docs/HERO-Architecture.pptx'],
    ['Architecture docs', 'docs/ARCHITECTURE.md'],
    ['Context & changelog', 'docs/PROJECT_CONTEXT.md'],
    ['Data stack (Postgres, API, Tunnel)', 'infra/README-data.md · infra/stack-data.yml · infra/stack-tunnel.yml'],
    ['Message API + sync', 'services/message-api/app/ (main.py, sync.py, email_template.py)'],
    ['Site content', 'apps/web/public/ (index.html, profile.json, modules.json, gallery.json, gallery/)'],
    ['CI/CD', 'Jenkinsfile · .github/workflows/pages.yml · Jenkins http://localhost:8085']],
  0.6, 1.4, 12.1, [3.6, 8.5], { size: 11.5, rowH: 0.43 });
  s.addText('Working rules: read code first · plan before touching infra/Jenkinsfile · no passwords in Git · push/stack deploy only with approval · log in the Changelog.', { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontFace: F, fontSize: 11, color: C.sub, italic: true });
}

pptx.writeFile({ fileName: OUT }).then(f => console.log('written', f));
