/* Back office: staff sign-in, permission gating, Users & roles, API docs, Product docs.
 * Loaded by admin/index.html after its main script. Talks only to the Message API (/api/admin/*).
 * The main script reaches it through window.HeroStaff (token / apiBase / clear / open); this file reaches the
 * main script through window.HeroAdmin (toast / esc / drawIcons / enter).
 * Authorization is always enforced by the server; hiding things here is only for convenience. */
(function () {
  'use strict';
  var A = window.HeroAdmin;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = A.esc, toast = A.toast, icons = A.drawIcons;
  var KEY = 'hero_staff_v1';
  var ST = { token: '', user: null, base: '', mode: 'staff' };

  /* ---------- small helpers ---------- */
  var BTN = 'inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium shadow-sm transition hover:border-cyan-500 dark:border-zinc-700 dark:bg-transparent';
  var BTN_PRIMARY = 'inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200';
  var CARD = 'card-soft';
  var LABEL = 'mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400';
  var date = function (iso) { try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso || ''; } };
  var can = function (p) { return !!ST.user && ST.user.permissions.indexOf(p) >= 0; };
  var head = function (title, sub, right) {
    return '<div class="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 class="text-xl font-semibold tracking-tight">' + esc(title) + '</h2>' +
      (sub ? '<p class="text-sm text-zinc-500">' + sub + '</p>' : '') + '</div>' + (right || '') + '</div>';
  };
  var errBox = function (msg) { return '<div class="' + CARD + ' p-6 text-sm"><p class="mb-1 flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-400"><i data-lucide="plug-zap" class="h-4 w-4"></i>Unavailable</p><p class="text-zinc-600 dark:text-zinc-400">' + esc(msg) + '</p></div>'; };
  var friendly = function (e) {
    if (e.status === 403) return e.message || 'Your role does not allow this.';
    if (e.status === 401) return 'Session expired. Sign in again.';
    if (e.status) return e.message;
    return 'Cannot reach the Hero-AI server (PC off, Docker down, or the tunnel URL changed — update it in Modules).';
  };

  function api(path, opt) {
    opt = opt || {};
    if (!ST.base) return Promise.reject(Object.assign(new Error('The chatbot endpoint is empty, so the API address is unknown.'), { status: 0 }));
    var headers = {};
    if (ST.token) headers.Authorization = 'Bearer ' + ST.token;
    if (opt.body !== undefined) headers['Content-Type'] = 'application/json';
    return fetch(ST.base + path, { method: opt.method || 'GET', headers: headers, body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined, cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) {
            var d = j.detail; if (Array.isArray(d)) d = d.map(function (x) { return x.msg; }).join('; ');
            var e = new Error(d || ('HTTP ' + r.status)); e.status = r.status; throw e;
          }
          return j;
        });
      });
  }

  function modal(inner, opt) {
    var wrap = document.createElement('div');
    wrap.className = 'fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4';
    wrap.innerHTML = '<div role="dialog" aria-modal="true" class="' + CARD + ' relative w-full ' + ((opt && opt.wide) ? 'max-w-2xl' : 'max-w-md') + ' bg-white p-5 shadow-2xl dark:bg-zinc-900">' + inner + '</div>';
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); };
    if (!opt || !opt.sticky) wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    $$('[data-close]', wrap).forEach(function (b) { b.addEventListener('click', close); });
    icons();
    var first = $('input,select,textarea', wrap); if (first) first.focus();
    return { el: wrap, close: close };
  }

  /* ---------- permission gating (CSS so that dynamically rendered buttons are covered too) ---------- */
  var ALL_PERMS = ['overview.read', 'chats.read', 'chats.delete', 'messages.read', 'rag.read', 'rag.write', 'rag.ask', 'users.manage', 'audit.read', 'docs.api', 'docs.product', 'docs.write'];
  function applyGating() {
    var old = $('#perm-css'); if (old) old.remove();
    var css = ALL_PERMS.filter(function (p) { return !can(p); }).map(function (p) { return '[data-need="' + p + '"]{display:none!important}'; }).join('\n');
    var st = document.createElement('style'); st.id = 'perm-css'; st.textContent = css; document.head.appendChild(st);
    var staff = ST.user && ST.user.kind === 'staff';
    $$('[data-gh]').forEach(function (el) { el.classList.toggle('hidden', staff); });
    $$('[data-staff-only]').forEach(function (el) { el.classList.toggle('hidden', !staff); });
    $('#btn-save').classList.toggle('hidden', staff);
    $('#dirty').classList.add('hidden');
    $('#lnk-site').classList.toggle('hidden', staff);
    $('#lnk-site').classList.toggle('sm:inline-flex', !staff);
    // hide a nav group label when none of its tabs is visible
    $$('nav [data-group]').forEach(function (g) {
      var next = g.nextElementSibling, any = false;
      while (next && next.tagName === 'BUTTON') { if (getComputedStyle(next).display !== 'none') any = true; next = next.nextElementSibling; }
      g.style.display = any ? '' : 'none';
    });
  }

  function firstTab() {
    var tabs = $$('nav [data-tab]').filter(function (b) { return getComputedStyle(b).display !== 'none'; });
    var pick = tabs.filter(function (b) { return b.getAttribute('data-tab') === 'chats'; })[0] || tabs[0];
    if (pick) pick.click();
  }

  /* ---------- sign-in ---------- */
  function setMode(mode) {
    ST.mode = mode;
    $('#staff-fields').classList.toggle('hidden', mode !== 'staff');
    $('#gh-fields').classList.toggle('hidden', mode === 'staff');
    $$('[data-login-mode]').forEach(function (b) {
      var on = b.getAttribute('data-login-mode') === mode;
      b.className = 'flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ' + (on ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white' : 'text-zinc-500');
    });
    $('#login-sub').textContent = mode === 'staff' ? 'Sign in with your staff account.' : 'Sign in with a GitHub token to manage the site.';
    $('#login-error').classList.add('hidden'); $('#gh-help').classList.toggle('hidden', mode === 'staff');
    $('#in-user').required = mode === 'staff'; $('#in-pass').required = mode === 'staff'; $('#in-token').required = mode !== 'staff'; $('#in-repo').required = mode !== 'staff'; $('#in-branch').required = mode !== 'staff';
  }
  $$('[data-login-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-login-mode')); }); });
  setMode('staff');

  // Public site data tells us where the API lives (modules.json -> chatbot endpoint).
  function discoverBase() {
    if (ST.base) return Promise.resolve();
    return fetch('../modules.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = (j.modules || []).filter(function (x) { return x.id === 'chatbot'; })[0];
      ST.base = new URL(m.api.endpoint).origin + '/api/admin';
    }).catch(function () { throw new Error('Could not find the API address (modules.json has no chatbot endpoint).'); });
  }

  function save(remember) {
    var v = JSON.stringify({ token: ST.token, base: ST.base });
    try { sessionStorage.setItem(KEY, v); if (remember) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {}
  }
  function clearSession() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) {} }

  function enter() {
    var u = ST.user;
    applyGating();
    $('#who').textContent = u.display_name + ' · ' + u.role + (u.kind === 'staff' ? ' · @' + u.username : '');
    A.enter();
    renderRoleBadge();
    if (u.must_change_password) { forcePassword(); return; }
    firstTab();
  }
  function renderRoleBadge() { /* role is shown in #who; nothing else to draw */ }

  $('#login-form').addEventListener('submit', function (e) {
    if (ST.mode !== 'staff') return;
    e.preventDefault(); e.stopImmediatePropagation();
    var btn = $('#btn-login'), box = $('#login-error');
    btn.disabled = true; box.classList.add('hidden');
    discoverBase().then(function () {
      ST.token = '';
      return api('/auth/login', { method: 'POST', body: { username: $('#in-user').value, password: $('#in-pass').value } });
    }).then(function (j) {
      ST.token = j.token; ST.user = j.user; save($('#in-remember').checked);
      $('#in-pass').value = '';
      enter();
    }).catch(function (er) {
      box.textContent = er.status === 429 ? er.message : er.status === 401 ? 'Wrong username or password.' : friendly(er);
      box.classList.remove('hidden');
    }).then(function () { btn.disabled = false; });
  }, true);

  function forcePassword() {
    var m = modal('<h3 class="text-base font-semibold">Set a new password</h3><p class="mt-1 text-sm text-zinc-500">You signed in with a temporary password. Choose your own (at least 10 characters) to continue.</p>' +
      '<form id="pw-form" class="mt-4 space-y-3"><label class="block"><span class="' + LABEL + '">Current (temporary) password</span><input id="pw-cur" type="password" class="inp" required autocomplete="current-password"></label>' +
      '<label class="block"><span class="' + LABEL + '">New password</span><input id="pw-new" type="password" class="inp" required minlength="10" autocomplete="new-password"></label>' +
      '<p id="pw-err" class="hidden text-sm text-rose-600 dark:text-rose-400"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" id="pw-out" class="' + BTN + '">Sign out</button><button class="' + BTN_PRIMARY + '">Save password</button></div></form>', { sticky: true });
    $('#pw-out', m.el).addEventListener('click', function () { logout(); });
    $('#pw-form', m.el).addEventListener('submit', function (e) {
      e.preventDefault();
      api('/auth/change-password', { method: 'POST', body: { current_password: $('#pw-cur', m.el).value, new_password: $('#pw-new', m.el).value } })
        .then(function () { ST.user.must_change_password = false; m.close(); toast('Password changed.', 'ok'); firstTab(); })
        .catch(function (er) { var b = $('#pw-err', m.el); b.textContent = friendly(er); b.classList.remove('hidden'); });
    });
  }
  function changeOwnPassword() {
    var m = modal('<h3 class="text-base font-semibold">Change password</h3><form id="pw-form" class="mt-4 space-y-3">' +
      '<label class="block"><span class="' + LABEL + '">Current password</span><input id="pw-cur" type="password" class="inp" required autocomplete="current-password"></label>' +
      '<label class="block"><span class="' + LABEL + '">New password (min. 10 characters)</span><input id="pw-new" type="password" class="inp" required minlength="10" autocomplete="new-password"></label>' +
      '<p id="pw-err" class="hidden text-sm text-rose-600 dark:text-rose-400"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" data-close class="' + BTN + '">Cancel</button><button class="' + BTN_PRIMARY + '">Save</button></div></form>');
    $('#pw-form', m.el).addEventListener('submit', function (e) {
      e.preventDefault();
      api('/auth/change-password', { method: 'POST', body: { current_password: $('#pw-cur', m.el).value, new_password: $('#pw-new', m.el).value } })
        .then(function () { m.close(); toast('Password changed. Other sessions were signed out.', 'ok'); })
        .catch(function (er) { var b = $('#pw-err', m.el); b.textContent = friendly(er); b.classList.remove('hidden'); });
    });
  }
  $('#btn-pw').addEventListener('click', changeOwnPassword);

  function logout() {
    var done = function () { clearSession(); location.reload(); };
    if (ST.token) api('/auth/logout', { method: 'POST' }).then(done, done); else done();
  }

  // GitHub-owner login: the main script already signed in; ask the server who we are so gating matches the server.
  function adoptGithub(token) {
    ST.token = token;
    return discoverBase().then(function () { return api('/auth/me'); }).then(function (me) { ST.user = me; applyGating(); }).catch(function () {});
  }

  /* ---------- tiny markdown renderer (input is escaped first) ---------- */
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code class="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.85em] dark:bg-zinc-800">$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a class="text-cyan-700 underline dark:text-cyan-400" href="$2" target="_blank" rel="noopener">$1</a>');
    return s;
  }
  function md(src) {
    var lines = String(src || '').replace(/\r/g, '').split('\n'), out = [], i = 0;
    while (i < lines.length) {
      var l = lines[i], m;
      if (/^```/.test(l)) {
        var buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++; out.push('<pre class="scroll-thin my-3 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs leading-5 dark:border-zinc-800 dark:bg-zinc-950">' + esc(buf.join('\n')) + '</pre>'); continue;
      }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) {
        var lv = m[1].length; out.push('<h' + (lv + 1) + ' class="' + (lv === 1 ? 'mb-3 mt-1 bg-gradient-to-r from-cyan-600 to-indigo-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent dark:from-cyan-300 dark:to-indigo-400' : lv === 2 ? 'mb-2 mt-8 border-b border-zinc-200 pb-1.5 text-lg font-semibold dark:border-zinc-800' : 'mb-1 mt-5 text-sm font-semibold text-indigo-600 dark:text-indigo-300') + '">' + inline(m[2]) + '</h' + (lv + 1) + '>'); i++; continue;
      }
      if (/^---+\s*$/.test(l)) { out.push('<hr class="my-6 border-zinc-200 dark:border-zinc-800">'); i++; continue; }
      if (/^>\s?/.test(l)) {
        var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        out.push('<div class="my-4 rounded-xl border border-cyan-500/30 border-l-4 border-l-cyan-500 bg-cyan-500/[.07] px-4 py-3 leading-7">' + inline(q.join(' ')) + '</div>'); continue;
      }
      if (/^\s*[-*]\s+/.test(l)) {
        var li = []; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) li.push('<li>' + inline(lines[i++].replace(/^\s*[-*]\s+/, '')) + '</li>');
        out.push('<ul class="my-2 list-disc space-y-1 pl-5">' + li.join('') + '</ul>'); continue;
      }
      if (/^\s*\d+\.\s+/.test(l)) {
        var ol = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) ol.push('<li>' + inline(lines[i++].replace(/^\s*\d+\.\s+/, '')) + '</li>');
        out.push('<ol class="my-2 list-decimal space-y-1 pl-5">' + ol.join('') + '</ol>'); continue;
      }
      if (/^\|.*\|\s*$/.test(l)) {
        var rows = []; while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
        var cells = function (r) { return r.replace(/^\||\|\s*$/g, '').split('|').map(function (c) { return c.trim(); }); };
        var body = rows.filter(function (r) { return !/^\|[\s:|-]+\|\s*$/.test(r); });
        var th = cells(body[0] || ''), trs = body.slice(1).map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td class="border-t border-zinc-200 px-3 py-2 align-top dark:border-zinc-800">' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('');
        out.push('<div class="scroll-thin my-4 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800"><table class="w-full text-left text-sm"><thead><tr class="bg-zinc-50 dark:bg-zinc-900/60">' + th.map(function (c) { return '<th class="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + trs + '</tbody></table></div>'); continue;
      }
      if (!l.trim()) { i++; continue; }
      var para = []; while (i < lines.length && lines[i].trim() && !/^(```|#{1,3}\s|\s*[-*]\s|\s*\d+\.\s|\||>|---)/.test(lines[i])) para.push(lines[i++]);
      out.push('<p class="my-2 leading-7">' + para.map(inline).join('<br>') + '</p>');
    }
    return out.join('');
  }

  /* ================= Users & roles ================= */
  var U = { users: [], roles: null, audit: [] };
  var ROLE_TONE = { superadmin: 'bg-rose-500/15 text-rose-700 dark:text-rose-300', engineer: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300', visitor: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300' };
  var pill = function (role) { return '<span class="rounded-full px-2 py-0.5 font-mono text-[11px] ' + (ROLE_TONE[role] || ROLE_TONE.visitor) + '">' + esc(role) + '</span>'; };

  function openUsers() {
    var host = $('[data-panel="users"]');
    host.innerHTML = head('Users & roles', 'Staff sign in with a username and password. The repository owner (GitHub token) is always <b>superadmin</b>.',
      '<button id="u-add" class="' + BTN + '"><i data-lucide="user-plus" class="h-4 w-4"></i>Add user</button>') +
      '<div id="u-list" class="space-y-2"><p class="p-4 text-sm text-zinc-500">Loading…</p></div>' +
      '<h3 class="mb-2 mt-8 text-sm font-semibold">What each role can do</h3><div id="u-roles"></div>' +
      '<h3 class="mb-2 mt-8 flex items-center justify-between text-sm font-semibold"><span>Audit log</span><button id="u-audit-r" class="' + BTN + '"><i data-lucide="refresh-cw" class="h-3.5 w-3.5"></i>Refresh</button></h3><div id="u-audit"></div>';
    $('#u-add').addEventListener('click', userForm);
    $('#u-audit-r').addEventListener('click', loadAudit);
    icons();
    Promise.all([api('/users'), api('/roles')]).then(function (r) { U.users = r[0].users; U.roles = r[1]; drawUsers(); drawRoles(); })
      .catch(function (e) { $('#u-list').innerHTML = errBox(friendly(e)); icons(); });
    loadAudit();
  }

  function drawUsers() {
    var roles = U.roles.roles.map(function (r) { return r.code; });
    $('#u-list').innerHTML = U.users.map(function (u) {
      var self = ST.user && ST.user.kind === 'staff' && ST.user.username.toLowerCase() === u.username.toLowerCase();
      return '<div class="' + CARD + ' flex flex-wrap items-center gap-3 p-3.5' + (u.is_active ? '' : ' opacity-60') + '" data-uid="' + u.id + '">' +
        '<div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold">' + esc(u.display_name) + (self ? ' <span class="text-xs font-normal text-zinc-500">(you)</span>' : '') + '</p>' +
        '<p class="truncate font-mono text-[11px] text-zinc-500">@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</p>' +
        '<p class="mt-0.5 text-[11px] text-zinc-500">' + (u.last_login_at ? 'Last sign-in ' + esc(date(u.last_login_at)) : 'Never signed in') +
        (u.must_change_password ? ' · <span class="text-amber-600 dark:text-amber-400">temporary password</span>' : '') + (u.locked ? ' · <span class="text-rose-600 dark:text-rose-400">locked</span>' : '') +
        (u.is_active ? '' : ' · <span class="text-rose-600 dark:text-rose-400">deactivated</span>') + '</p></div>' +
        '<select class="inp !w-auto" data-role aria-label="Role"' + (self ? ' disabled title="You cannot change your own role"' : '') + '>' + roles.map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>' +
        '<button class="' + BTN + '" data-reset title="Issue a new temporary password and sign the user out"><i data-lucide="key-round" class="h-3.5 w-3.5"></i>Reset password</button>' +
        (self ? '' : '<button class="' + BTN + '" data-toggle>' + (u.is_active ? 'Deactivate' : 'Activate') + '</button>') + '</div>';
    }).join('') || '<p class="p-4 text-sm text-zinc-500">No staff users yet. Add one with the button above.</p>';
    icons();
  }

  function drawRoles() {
    var R = U.roles, areas = {};
    R.permissions.forEach(function (p) { (areas[p.area] = areas[p.area] || []).push(p); });
    var cols = R.roles.map(function (r) { return '<th class="px-2.5 py-2 text-center">' + pill(r.code) + '<div class="mt-1 text-[10px] font-normal text-zinc-500">' + r.users + ' user' + (r.users === 1 ? '' : 's') + '</div></th>'; }).join('');
    var rows = Object.keys(areas).map(function (a) {
      return '<tr><td colspan="' + (R.roles.length + 1) + '" class="bg-zinc-50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.2em] text-zinc-500 dark:bg-zinc-900/60">' + esc(a) + '</td></tr>' +
        areas[a].map(function (p) {
          return '<tr><td class="border-t border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800"><span class="font-mono text-xs">' + esc(p.code) + '</span><div class="text-xs text-zinc-500">' + esc(p.description) + '</div></td>' +
            R.roles.map(function (r) { return '<td class="border-t border-zinc-200 px-2.5 py-1.5 text-center dark:border-zinc-800">' + (r.permissions.indexOf(p.code) >= 0 ? '<span class="text-emerald-600 dark:text-emerald-400">●</span>' : '<span class="text-zinc-300 dark:text-zinc-700">–</span>') + '</td>'; }).join('') + '</tr>';
        }).join('');
    }).join('');
    $('#u-roles').innerHTML = '<div class="' + CARD + ' scroll-thin overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr><th class="px-2.5 py-2 text-xs font-medium text-zinc-500">Permission</th>' + cols + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="mt-2 text-xs text-zinc-500">Roles and their permissions live in the database (<code class="font-mono">hero.roles</code>, <code class="font-mono">hero.role_permissions</code>); changing the matrix is a deliberate SQL migration, not a click.</p>';
  }

  function loadAudit() {
    if (!can('audit.read')) return;
    api('/audit?limit=60').then(function (j) {
      $('#u-audit').innerHTML = '<div class="' + CARD + ' scroll-thin overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="text-zinc-500"><th class="px-2.5 py-2 font-medium">When</th><th class="px-2.5 py-2 font-medium">Who</th><th class="px-2.5 py-2 font-medium">Action</th><th class="px-2.5 py-2 font-medium">Target</th><th class="px-2.5 py-2 font-medium">IP</th></tr></thead><tbody>' +
        (j.entries.map(function (e) {
          return '<tr><td class="whitespace-nowrap border-t border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800">' + esc(date(e.at)) + '</td><td class="border-t border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800">' + esc(e.actor) + (e.role ? ' <span class="text-zinc-500">(' + esc(e.role) + ')</span>' : '') + '</td><td class="border-t border-zinc-200 px-2.5 py-1.5 font-mono dark:border-zinc-800">' + esc(e.action) + '</td><td class="border-t border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800">' + esc(e.target || '') + '</td><td class="border-t border-zinc-200 px-2.5 py-1.5 font-mono text-zinc-500 dark:border-zinc-800">' + esc(e.ip || '') + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="p-4 text-zinc-500">Nothing logged yet.</td></tr>') + '</tbody></table></div>';
    }).catch(function (e) { $('#u-audit').innerHTML = errBox(friendly(e)); icons(); });
  }

  function tempPasswordModal(title, pw, who) {
    var m = modal('<h3 class="text-base font-semibold">' + esc(title) + '</h3><p class="mt-1 text-sm text-zinc-500">Give this temporary password to <b>' + esc(who) + '</b>. It is shown <b>only once</b>; they must change it at first sign-in.</p>' +
      '<div class="mt-4 flex items-center gap-2"><input id="tp" class="inp font-mono" readonly value="' + esc(pw) + '"><button id="tp-copy" class="' + BTN + '">Copy</button></div>' +
      '<div class="mt-4 flex justify-end"><button data-close class="' + BTN_PRIMARY + '">Done</button></div>', { sticky: true });
    $('#tp', m.el).select();
    $('#tp-copy', m.el).addEventListener('click', function () { var i = $('#tp', m.el); i.select(); try { navigator.clipboard.writeText(i.value); toast('Copied.', 'ok'); } catch (e) { document.execCommand('copy'); } });
  }

  function userForm() {
    var roles = U.roles.roles;
    var m = modal('<h3 class="text-base font-semibold">Add user</h3><form id="uf" class="mt-4 space-y-3">' +
      '<div class="grid grid-cols-2 gap-3"><label class="block"><span class="' + LABEL + '">Username</span><input name="username" class="inp font-mono" required minlength="3" maxlength="40" pattern="[A-Za-z0-9._-]+" autocomplete="off"></label>' +
      '<label class="block"><span class="' + LABEL + '">Role</span><select name="role" class="inp">' + roles.map(function (r) { return '<option value="' + esc(r.code) + '"' + (r.code === 'visitor' ? ' selected' : '') + '>' + esc(r.code) + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="block"><span class="' + LABEL + '">Display name</span><input name="display_name" class="inp" required maxlength="80"></label>' +
      '<label class="block"><span class="' + LABEL + '">E-mail (optional)</span><input name="email" type="email" class="inp" maxlength="120"></label>' +
      '<p id="role-hint" class="rounded-lg bg-zinc-50 p-2.5 text-xs text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-400"></p>' +
      '<p id="uf-err" class="hidden text-sm text-rose-600 dark:text-rose-400"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" data-close class="' + BTN + '">Cancel</button><button class="' + BTN_PRIMARY + '">Create &amp; show temporary password</button></div></form>');
    var f = $('#uf', m.el), hint = function () { var r = roles.filter(function (x) { return x.code === f.role.value; })[0]; $('#role-hint', m.el).textContent = r ? r.description + ' (' + r.permissions.length + ' permissions)' : ''; };
    f.role.addEventListener('change', hint); hint();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = { username: f.username.value.trim(), display_name: f.display_name.value.trim(), role: f.role.value, email: f.email.value.trim() || null };
      api('/users', { method: 'POST', body: body }).then(function (j) { m.close(); tempPasswordModal('User created', j.temporary_password, body.username); openUsers(); })
        .catch(function (er) { var b = $('#uf-err', m.el); b.textContent = friendly(er); b.classList.remove('hidden'); });
    });
  }

  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('[data-uid] [data-role]'); if (!sel) return;
    var id = sel.closest('[data-uid]').getAttribute('data-uid');
    api('/users/' + id, { method: 'PATCH', body: { role: sel.value } }).then(function () { toast('Role updated.', 'ok'); openUsers(); })
      .catch(function (er) { toast(esc(friendly(er)), 'err'); openUsers(); });
  });
  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('[data-uid]'); if (!card) return;
    var id = card.getAttribute('data-uid'), u = U.users.filter(function (x) { return String(x.id) === id; })[0]; if (!u) return;
    if (e.target.closest('[data-reset]')) {
      if (!confirm('Issue a new temporary password for ' + u.username + '? They will be signed out everywhere.')) return;
      api('/users/' + id + '/reset-password', { method: 'POST' }).then(function (j) { tempPasswordModal('Password reset', j.temporary_password, u.username); openUsers(); })
        .catch(function (er) { toast(esc(friendly(er)), 'err'); });
    } else if (e.target.closest('[data-toggle]')) {
      if (u.is_active && !confirm('Deactivate ' + u.username + '? They will be signed out and cannot sign in again until reactivated.')) return;
      api('/users/' + id, { method: 'PATCH', body: { is_active: !u.is_active } }).then(function () { toast(u.is_active ? 'User deactivated.' : 'User activated.', 'ok'); openUsers(); })
        .catch(function (er) { toast(esc(friendly(er)), 'err'); });
    }
  });

  /* ================= reading layout: full width + hideable page list (docs panels) ================= */
  var UI = { wide: false, list: true, tab: '' };
  try { var u0 = JSON.parse(localStorage.getItem('hero_docs_ui') || '{}'); UI.wide = !!u0.wide; UI.list = u0.list !== false; } catch (e) {}
  (function () {
    var st = document.createElement('style');
    st.textContent = 'body.docs-wide [data-shell]{max-width:none!important;grid-template-columns:minmax(0,1fr)!important}' +
      'body.docs-wide [data-shell]>nav{display:none!important}' +
      '.pd-nolist{grid-template-columns:minmax(0,1fr)!important}.pd-nolist #pd-nav{display:none!important}';
    document.head.appendChild(st);
  })();
  var saveUI = function () { try { localStorage.setItem('hero_docs_ui', JSON.stringify({ wide: UI.wide, list: UI.list })); } catch (e) {} };
  var applyWide = function () { document.body.classList.toggle('docs-wide', UI.wide && (UI.tab === 'apidocs' || UI.tab === 'prodocs')); };
  var wideBtn = function () {
    return '<button type="button" data-docs-ui="wide" class="' + BTN + '" title="' + (UI.wide ? 'Show the menu again (Esc)' : 'Hide the menu and use the full width') + '"><i data-lucide="' + (UI.wide ? 'minimize-2' : 'maximize-2') + '" class="h-4 w-4"></i>' + (UI.wide ? 'Exit full width' : 'Full width') + '</button>';
  };
  var listBtn = function () {
    return '<button type="button" data-docs-ui="list" class="' + BTN + ' hidden lg:inline-flex" title="Show or hide the page list"><i data-lucide="' + (UI.list ? 'panel-left-close' : 'panel-left-open') + '" class="h-4 w-4"></i>' + (UI.list ? 'Hide pages' : 'Show pages') + '</button>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-docs-ui]'); if (!b) return;
    if (b.getAttribute('data-docs-ui') === 'wide') UI.wide = !UI.wide; else UI.list = !UI.list;
    saveUI(); applyWide();
    if (UI.tab === 'apidocs' && DOC.data) drawApiDocs(); else if (UI.tab === 'prodocs') drawProductDocs();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && UI.wide && (UI.tab === 'apidocs' || UI.tab === 'prodocs') && !document.querySelector('[role="dialog"]')) { UI.wide = false; saveUI(); applyWide(); if (UI.tab === 'apidocs' && DOC.data) drawApiDocs(); else drawProductDocs(); }
  });

  /* ================= API docs ================= */
  var METHOD_TONE = { GET: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', POST: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300', PUT: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', PATCH: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', DELETE: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' };
  var DOC = { data: null, q: '' };

  function openApiDocs() {
    var host = $('[data-panel="apidocs"]');
    host.innerHTML = head('API docs', 'Generated from the running Message API, so it always matches what is deployed and enforced.') + '<p class="p-4 text-sm text-zinc-500">Loading…</p>';
    api('/docs/api').then(function (j) { DOC.data = j; drawApiDocs(); }).catch(function (e) { host.innerHTML = head('API docs') + errBox(friendly(e)); icons(); });
  }

  function endpointCard(ep) {
    var perm = ep.permission ? (ep.permission === '(signed in)' ? 'any signed-in user' : ep.permission) : 'public';
    var permTone = ep.permission ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300' : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300';
    var fields = ep.body.length ? '<p class="mt-3 text-xs font-medium text-zinc-500">Request body <span class="font-mono">' + esc(ep.content_type || '') + '</span></p><div class="scroll-thin mt-1 overflow-x-auto"><table class="w-full text-left text-xs"><tbody>' +
      ep.body.map(function (f) { return '<tr><td class="border-t border-zinc-200 py-1.5 pr-3 font-mono dark:border-zinc-800">' + esc(f.name) + (f.required ? '<span class="text-rose-500">*</span>' : '') + '</td><td class="border-t border-zinc-200 py-1.5 pr-3 text-zinc-500 dark:border-zinc-800">' + esc(f.type) + '</td><td class="border-t border-zinc-200 py-1.5 text-zinc-500 dark:border-zinc-800">' + esc(f.description || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : ep.content_type ? '<p class="mt-3 text-xs text-zinc-500">Request body: <span class="font-mono">' + esc(ep.content_type) + '</span></p>' : '';
    var q = ep.query.length ? '<p class="mt-3 text-xs text-zinc-500">Query: ' + ep.query.map(function (x) { return '<span class="font-mono">' + esc(x.name) + (x.required ? '*' : '') + '</span> (' + esc(x.type) + ')'; }).join(', ') + '</p>' : '';
    var curl = 'curl -X ' + ep.method + ' "' + (ST.base ? ST.base.replace(/\/api\/admin$/, '') : '') + (ep.gateway || ep.path) + '"' + (ep.permission ? ' \\\n  -H "Authorization: Bearer <token>"' : '') + (ep.body.length ? ' \\\n  -H "Content-Type: application/json" \\\n  -d \'{...}\'' : '');
    return '<details class="' + CARD + ' group p-0" data-ep="' + esc((ep.method + ' ' + ep.path + ' ' + ep.summary + ' ' + (ep.permission || '')).toLowerCase()) + '">' +
      '<summary class="flex cursor-pointer list-none flex-wrap items-center gap-2 p-3"><span class="w-16 shrink-0 rounded px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold ' + (METHOD_TONE[ep.method] || '') + '">' + ep.method + '</span>' +
      '<span class="min-w-0 break-all font-mono text-[13px]">' + esc(ep.path) + '</span><span class="ml-auto rounded-full px-2 py-0.5 font-mono text-[10px] ' + permTone + '">' + esc(perm) + '</span></summary>' +
      '<div class="border-t border-zinc-200 p-3 text-sm dark:border-zinc-800"><p class="text-zinc-600 dark:text-zinc-300">' + esc(ep.description || 'No description.') + '</p>' +
      (ep.gateway ? '<p class="mt-2 text-xs text-zinc-500">Through the gateway: <span class="font-mono">' + esc(ep.gateway) + '</span></p>' : '') + q + fields +
      '<p class="mt-3 text-xs text-zinc-500">Responses: ' + ep.responses.map(function (c) { return '<span class="font-mono">' + esc(c) + '</span>'; }).join(', ') + '</p>' +
      '<pre class="scroll-thin mt-3 overflow-x-auto rounded-lg bg-zinc-50 p-2.5 font-mono text-[11px] leading-5 dark:bg-zinc-950">' + esc(curl) + '</pre></div></details>';
  }

  function drawApiDocs() {
    var d = DOC.data, host = $('[data-panel="apidocs"]'), groups = [], by = {};
    d.endpoints.forEach(function (e) { if (!by[e.group]) { by[e.group] = []; groups.push(e.group); } by[e.group].push(e); });
    host.innerHTML = head('API docs', esc(d.title) + ' · v' + esc(d.version) + ' · ' + d.endpoints.length + ' endpoints',
      '<div class="flex flex-wrap items-center gap-2"><input id="doc-q" class="inp !w-64" placeholder="Filter: path, method, permission…" aria-label="Filter endpoints">' + wideBtn() + '</div>') +
      '<div class="' + CARD + ' mb-5 p-4"><h3 class="text-sm font-semibold">How requests flow</h3>' +
      '<p class="mt-1 text-sm text-zinc-500">Browser → <b>nginx gateway</b> (rate limits, body limits, CORS) → <b>Message API</b> (auth, permissions, audit) → PostgreSQL and the private n8n webhooks. n8n, RustFS and pgvector are never reachable from a browser.</p>' +
      '<div class="scroll-thin mt-3 overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="text-zinc-500"><th class="py-1.5 pr-3 font-medium">Public path</th><th class="py-1.5 pr-3 font-medium">Goes to</th><th class="py-1.5 pr-3 font-medium">Limits</th><th class="py-1.5 font-medium">Notes</th></tr></thead><tbody>' +
      d.gateway.map(function (g) { return '<tr><td class="border-t border-zinc-200 py-1.5 pr-3 font-mono dark:border-zinc-800">' + esc(g.public) + '</td><td class="border-t border-zinc-200 py-1.5 pr-3 dark:border-zinc-800">' + esc(g.upstream) + '</td><td class="border-t border-zinc-200 py-1.5 pr-3 dark:border-zinc-800">' + esc(g.limit) + ' · body ' + esc(g.body) + '</td><td class="border-t border-zinc-200 py-1.5 text-zinc-500 dark:border-zinc-800">' + esc(g.about) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<ul class="mt-3 list-disc space-y-0.5 pl-5 text-xs text-zinc-500">' + d.not_public.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="' + CARD + ' mb-5 p-4"><h3 class="text-sm font-semibold">Authentication</h3><ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-zinc-500">' + d.auth_help.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul></div>' +
      groups.map(function (g) { return '<section class="doc-group mb-6"><h3 class="mb-2 font-mono text-[11px] uppercase tracking-[.2em] text-zinc-500">' + esc(g) + '</h3><div class="space-y-2">' + by[g].map(endpointCard).join('') + '</div></section>'; }).join('') +
      '<p id="doc-none" class="hidden p-4 text-sm text-zinc-500">No endpoint matches.</p>';
    $('#doc-q').addEventListener('input', function () {
      var q = this.value.trim().toLowerCase(), shown = 0;
      $$('[data-ep]', host).forEach(function (el) { var on = !q || el.getAttribute('data-ep').indexOf(q) >= 0; el.style.display = on ? '' : 'none'; if (on) shown++; });
      $$('.doc-group', host).forEach(function (g) { g.style.display = $$('[data-ep]', g).some(function (x) { return x.style.display !== 'none'; }) ? '' : 'none'; });
      $('#doc-none').classList.toggle('hidden', shown > 0);
    });
    icons();
  }

  /* ================= Product docs ================= */
  var P = { pages: [], slug: null, editing: false };

  function openProductDocs(slug) {
    var host = $('[data-panel="prodocs"]');
    if (!P.pages.length) host.innerHTML = head('Product docs', 'What the platform is, how it is built and how to run it.') + '<p class="p-4 text-sm text-zinc-500">Loading…</p>';
    api('/docs/product').then(function (j) {
      P.pages = j.pages; P.editing = false;
      P.slug = slug || (P.pages.filter(function (p) { return p.slug === P.slug; })[0] ? P.slug : (P.pages[0] && P.pages[0].slug));
      drawProductDocs();
    }).catch(function (e) { host.innerHTML = head('Product docs') + errBox(friendly(e)); icons(); });
  }

  function drawProductDocs() {
    var host = $('[data-panel="prodocs"]');
    host.innerHTML = head('Product docs', 'What the platform is, how it is built and how to run it. Stored in PostgreSQL (<code class="font-mono">hero.product_docs</code>).',
      '<div class="flex flex-wrap items-center gap-2">' + (UI.list ? '' : '<select id="pd-sel" class="inp !w-auto max-w-[16rem]" aria-label="Page">' + P.pages.map(function (p) { return '<option value="' + esc(p.slug) + '"' + (p.slug === P.slug ? ' selected' : '') + '>' + esc(p.title) + '</option>'; }).join('') + '</select>') + listBtn() + wideBtn() +
      (can('docs.write') ? '<button id="pd-new" class="' + BTN + '"><i data-lucide="file-plus" class="h-4 w-4"></i>New page</button>' : '') + '</div>') +
      '<div id="pd-grid" class="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6' + (UI.list ? '' : ' pd-nolist') + '"><div class="scroll-thin mb-4 flex gap-1 overflow-x-auto lg:mb-0 lg:flex-col lg:overflow-visible" id="pd-nav">' +
      P.pages.map(function (p) { return '<button data-slug="' + esc(p.slug) + '" class="shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm lg:whitespace-normal ' + (p.slug === P.slug ? 'bg-zinc-900 font-semibold text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800') + '">' + esc(p.title) + '</button>'; }).join('') +
      '</div><div id="pd-body" class="' + CARD + ' min-w-0 p-5 text-sm"></div></div>';
    $$('#pd-nav [data-slug]').forEach(function (b) { b.addEventListener('click', function () { P.slug = b.getAttribute('data-slug'); drawProductDocs(); }); });
    if ($('#pd-new')) $('#pd-new').addEventListener('click', function () { pageForm(null); });
    if ($('#pd-sel')) $('#pd-sel').addEventListener('change', function () { P.slug = this.value; drawProductDocs(); });
    if (!P.slug) { $('#pd-body').innerHTML = '<p class="text-zinc-500">No pages yet.</p>'; icons(); return; }
    api('/docs/product/' + encodeURIComponent(P.slug)).then(function (d) {
      var meta = '<p class="mb-3 text-xs text-zinc-500">Updated ' + esc(date(d.updated_at)) + (d.updated_by ? ' by ' + esc(d.updated_by) : '') + '</p>';
      var tools = can('docs.write') ? '<div class="mb-3 flex gap-2"><button id="pd-edit" class="' + BTN + '"><i data-lucide="pencil" class="h-3.5 w-3.5"></i>Edit</button><button id="pd-del" class="' + BTN + ' hover:!border-rose-400"><i data-lucide="trash-2" class="h-3.5 w-3.5"></i>Delete</button></div>' : '';
      $('#pd-body').innerHTML = tools + meta + md(d.body_md);
      if ($('#pd-edit')) $('#pd-edit').addEventListener('click', function () { pageForm(d); });
      if ($('#pd-del')) $('#pd-del').addEventListener('click', function () {
        if (!confirm('Delete the page "' + d.title + '"?')) return;
        api('/docs/product/' + encodeURIComponent(d.slug), { method: 'DELETE' }).then(function () { toast('Page deleted.', 'ok'); P.slug = null; openProductDocs(); }).catch(function (e) { toast(esc(friendly(e)), 'err'); });
      });
      icons();
    }).catch(function (e) { $('#pd-body').innerHTML = errBox(friendly(e)); icons(); });
    icons();
  }

  function pageForm(d) {
    var m = modal('<h3 class="text-base font-semibold">' + (d ? 'Edit page' : 'New page') + '</h3><form id="pf" class="mt-4 space-y-3">' +
      '<div class="grid grid-cols-3 gap-3"><label class="col-span-2 block"><span class="' + LABEL + '">Title</span><input name="title" class="inp" required maxlength="120" value="' + esc(d ? d.title : '') + '"></label>' +
      '<label class="block"><span class="' + LABEL + '">Order</span><input name="sort_order" type="number" min="0" max="9999" class="inp" value="' + (d ? d.sort_order : 100) + '"></label></div>' +
      '<label class="block"><span class="' + LABEL + '">Slug (URL id)</span><input name="slug" class="inp font-mono" required pattern="[a-z0-9][a-z0-9-]*" maxlength="60" value="' + esc(d ? d.slug : '') + '"' + (d ? ' readonly' : '') + '></label>' +
      '<label class="block"><span class="' + LABEL + '">Content (Markdown: # headings, **bold**, `code`, lists, tables, ``` blocks)</span><textarea name="body_md" class="inp font-mono" rows="14" maxlength="60000">' + esc(d ? d.body_md : '') + '</textarea></label>' +
      '<p class="text-xs text-amber-700 dark:text-amber-300">Do not write passwords, tokens or phone numbers here.</p>' +
      '<p id="pf-err" class="hidden text-sm text-rose-600 dark:text-rose-400"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" data-close class="' + BTN + '">Cancel</button><button class="' + BTN_PRIMARY + '">Save</button></div></form>', { wide: true, sticky: true });
    var f = $('#pf', m.el);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      api('/docs/product/' + encodeURIComponent(f.slug.value), { method: 'PUT', body: { title: f.title.value.trim(), body_md: f.body_md.value, sort_order: parseInt(f.sort_order.value, 10) || 100 } })
        .then(function () { m.close(); toast('Page saved.', 'ok'); openProductDocs(f.slug.value); })
        .catch(function (er) { var b = $('#pf-err', m.el); b.textContent = friendly(er); b.classList.remove('hidden'); });
    });
  }

  /* ---------- hooks used by the main script ---------- */
  window.HeroStaff = {
    token: function () { return ST.token; },
    isStaff: function () { return !!ST.user && ST.user.kind === 'staff'; },
    apiBase: function () { return ST.base; },
    adoptGithub: adoptGithub,
    clear: clearSession,
    logout: logout,
    open: function (tab) {
      UI.tab = tab; applyWide();
      if (tab === 'users') openUsers();
      else if (tab === 'apidocs') openApiDocs();
      else if (tab === 'prodocs') openProductDocs();
    }
  };

  /* ---------- resume a staff session ---------- */
  (function resume() {
    var v = null; try { v = JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!v || !v.token) return;
    ST.token = v.token; ST.base = v.base || '';
    discoverBase().then(function () { return api('/auth/me'); }).then(function (me) {
      if (me.kind !== 'staff') throw new Error('not staff');
      ST.user = me; enter();
    }).catch(function () { clearSession(); ST.token = ''; ST.user = null; });
  })();
})();
