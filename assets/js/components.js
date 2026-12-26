/* Yogu's Vault — shared UI: sidebar, top bar, bottom nav, modals, toasts, dropdowns, tooltips. Built once, used by every page. */
(function () {
  'use strict';
  var V = window.V, esc = V.esc;
  var UI = {};

  var NAV = [
    ['index.html', 'Dashboard', 'fa-house', 'dashboard'],
    ['photos.html', 'Photos', 'fa-image', 'photos'],
    ['videos.html', 'Videos', 'fa-circle-play', 'videos'],
    ['albums.html', 'Albums', 'fa-layer-group', 'albums'],
    ['favorites.html', 'Favorites', 'fa-heart', 'favorites'],
    ['recent.html', 'Recent', 'fa-clock-rotate-left', 'recent'],
    ['memories.html', 'Memories', 'fa-wand-magic-sparkles', 'memories'],
    ['vault.html', 'Private Vault', 'fa-lock', 'vault'],
    ['uploads.html', 'Uploads', 'fa-cloud-arrow-up', 'uploads'],
    ['trash.html', 'Trash', 'fa-trash-can', 'trash'],
    ['storage.html', 'Storage', 'fa-database', 'storage'],
    ['settings.html', 'Settings', 'fa-gear', 'settings']
  ];
  UI.NAV = NAV;

  UI.logo = function (size) {
    size = size || 44;
    return '<svg class="logo" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" role="img" aria-label="Yogu\'s Vault logo">' +
      '<path d="M19 50a13 13 0 0 1-1.6-25.9A17 17 0 0 1 50 22.4 13.2 13.2 0 0 1 47 50z" fill="url(#gP)"/>' +
      '<path d="M19 50a13 13 0 0 1-1.6-25.9A17 17 0 0 1 50 22.4" fill="none" stroke="var(--hl)" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M27.5 33v-3.2a4.5 4.5 0 0 1 9 0V33" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="24" y="32" width="16" height="13" rx="4" fill="#fff"/><circle cx="32" cy="38" r="2.2" style="fill:var(--primary)"/></svg>';
  };

  UI.defs = function () {
    return '<svg class="defs-svg" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="gP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset=".55" style="stop-color:var(--primary)"/><stop offset="1" style="stop-color:var(--deep)"/></linearGradient>' +
      '<linearGradient id="gS" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:var(--soft-ui)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient>' +
      '</defs></svg>';
  };

  UI.bgArt = function () {
    return UI.defs() + '<div class="bg-art" aria-hidden="true"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i>' +
      '<i class="sphere s1"></i><i class="sphere glassy s2"></i><i class="sphere s3"></i>' +
      '<svg class="shape h1" viewBox="0 0 100 110"><polygon points="50,2 96,28 96,82 50,108 4,82 4,28" fill="url(#gP)"/><polygon points="50,2 96,28 50,54 4,28" fill="var(--hl)" opacity=".55"/><polygon points="50,54 96,28 96,82 50,108" fill="var(--deep)" opacity=".4"/></svg>' +
      '<svg class="shape r1" viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="url(#gP)" stroke-width="16"/><circle cx="50" cy="50" r="46" fill="none" stroke="var(--hl)" stroke-width="1.5" opacity=".6"/></svg></div>';
  };

  /* ---------- avatar ---------- */
  UI.avatar = function (big) {
    var u = V.state.user, a = u.avatar || {};
    if (a.kind === 'img' && a.img) return '<img src="' + a.img + '" alt="Profile photo of ' + esc(u.name) + '">';
    return esc((u.name || 'Y').trim().charAt(0).toUpperCase());
  };
  UI.refreshUser = function () {
    var u = V.state.user, a = u.avatar || {};
    document.querySelectorAll('[data-avatar]').forEach(function (el) {
      el.innerHTML = UI.avatar();
      el.className = el.className.replace(/\bav-g\d\b/g, '').trim();
      if (a.kind !== 'img') el.classList.add('av-g' + (a.v || 1));
    });
    document.querySelectorAll('[data-user-name]').forEach(function (el) { el.textContent = u.name; });
    document.querySelectorAll('[data-user-email]').forEach(function (el) { el.textContent = u.email; });
    document.querySelectorAll('[data-greet]').forEach(function (el) { el.textContent = V.greeting() + ', ' + u.name; });
  };

  /* ---------- theme menu ---------- */
  UI.themeMenu = function () {
    var h = '<div class="dd-head">Theme</div>';
    Object.keys(VTheme.themes).forEach(function (k) {
      h += '<button class="dd-item" data-theme-pick="' + k + '"><span class="swatch" data-t="' + k + '"></span>' + VTheme.themes[k] + '<i class="fa-solid fa-check tick"></i></button>';
    });
    return h + '<div class="dd-sep"></div><div class="dd-head">Mode</div><div class="p-2"><div class="seg w-100 d-flex" role="group" aria-label="Color mode">' +
      '<button class="flex-fill" data-mode-pick="light"><i class="fa-solid fa-sun me-1"></i>Light</button><button class="flex-fill" data-mode-pick="dark"><i class="fa-solid fa-moon me-1"></i>Dark</button></div></div>';
  };
  UI.syncTheme = function () {
    var t = VTheme.get();
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) { var on = b.dataset.themePick === t.theme; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('[data-mode-pick]').forEach(function (b) { b.classList.toggle('active', b.dataset.modePick === t.mode); });
    document.querySelectorAll('[data-mode-icon]').forEach(function (i) { i.className = 'fa-solid ' + (t.mode === 'dark' ? 'fa-sun' : 'fa-moon'); });
    document.querySelectorAll('[data-mode-toggle]').forEach(function (b) { b.setAttribute('aria-label', 'Switch to ' + (t.mode === 'dark' ? 'light' : 'dark') + ' mode'); });
  };

  /* ---------- shell ---------- */
  UI.shell = function () {
    var b = document.body, page = document.getElementById('page'), active = b.dataset.nav || b.dataset.page;
    var u = V.state.user, st = V.stats();
    var collapsed = localStorage.getItem('vaultan:collapsed') === '1';
    var trashCount = V.trashItems().length;
    var nav = '';
    NAV.forEach(function (n, i) {
      if (i === 8) nav += '<div class="nav-sep"></div>';
      var cnt = n[3] === 'trash' && trashCount ? '<span class="cnt hide-c">' + trashCount + '</span>' : '';
      nav += '<a class="nav-link-v' + (n[3] === active ? ' active' : '') + '" href="' + n[0] + '" title="' + n[1] + '"' + (n[3] === active ? ' aria-current="page"' : '') + '><i class="fa-solid ' + n[2] + '"></i><span class="hide-c">' + n[1] + '</span>' + cnt + '</a>';
    });
    var html = UI.bgArt() +
      '<div class="app' + (collapsed ? ' collapsed' : '') + '" id="app">' +
      '<aside class="sidebar glass" id="sidebar" aria-label="Main navigation">' +
        '<div class="brand"><a href="index.html" aria-label="Yogu\'s Vault home">' + UI.logo(44) + '</a><div class="hide-c"><b>Yogu\'s Vault</b><small>Yogu\'s private vault</small></div>' +
        '<button class="icon-btn sm collapse-btn" id="collapse-btn" aria-label="Toggle sidebar width"><i class="fa-solid ' + (collapsed ? 'fa-angles-right' : 'fa-angles-left') + '"></i></button></div>' +
        '<nav class="nav-list">' + nav + '</nav>' +
        '<div class="side-store hide-c"><div class="d-flex justify-content-between"><b class="fw-500">Storage</b><span class="muted" id="side-pct">' + Math.round(st.pct) + '%</span></div><div class="pbar"><span style="width:' + st.pct + '%"></span></div><span class="muted">' + V.size(st.used) + ' of ' + V.size(st.cap) + '</span></div>' +
        '<div class="side-foot"><span class="avatar" data-avatar aria-hidden="true"></span><div class="who hide-c" style="flex:1;min-width:0"><b class="truncate" data-user-name></b><small class="truncate" data-user-email></small></div>' +
        '<button class="icon-btn sm hide-c" data-signout aria-label="Sign out" title="Sign out"><i class="fa-solid fa-right-from-bracket"></i></button></div>' +
      '</aside><div class="side-backdrop" id="side-backdrop"></div>' +
      '<div class="app-body"><header class="topbar glass">' +
        '<button class="icon-btn menu-btn" id="menu-btn" aria-label="Open menu"><i class="fa-solid fa-bars-staggered"></i></button>' +
        '<div class="tb-title"><small data-greet></small><h1>' + esc(b.dataset.title || '') + '</h1></div>' +
        '<form class="tb-search" role="search" action="search.html" method="get"><i class="fa-solid fa-magnifying-glass"></i><input type="search" name="q" id="gsearch" placeholder="Search photos &amp; videos" aria-label="Search your vault" autocomplete="off"><kbd>/</kbd></form>' +
        '<div class="tb-actions">' +
          '<a class="btn-v btn-grad" href="uploads.html"><i class="fa-solid fa-arrow-up-from-bracket"></i><span>Upload</span></a>' +
          '<div class="dd hide-sm" id="dd-theme"><button class="icon-btn" data-dd-toggle aria-label="Choose theme" aria-haspopup="true" aria-expanded="false"><i class="fa-solid fa-palette"></i></button><div class="dd-menu glass-strong" role="menu">' + UI.themeMenu() + '</div></div>' +
          '<button class="icon-btn hide-sm" data-mode-toggle><i data-mode-icon></i></button>' +
          '<div class="dd" id="dd-notif"><button class="icon-btn" data-dd-toggle aria-label="Notifications" aria-haspopup="true" aria-expanded="false"><i class="fa-regular fa-bell"></i><span class="dot" id="notif-dot" hidden></span></button><div class="dd-menu wide glass-strong"><div class="d-flex align-items-center justify-content-between px-2"><b>Notifications</b><button class="link-v t-sm" id="notif-read">Mark all read</button></div><div class="dd-sep"></div><div id="notif-list"></div></div></div>' +
          '<div class="dd" id="dd-user"><button class="avatar" data-dd-toggle data-avatar aria-label="Account menu" aria-haspopup="true" aria-expanded="false" style="border:0;cursor:pointer"></button><div class="dd-menu glass-strong" role="menu">' +
            '<div class="px-2 pb-1"><b data-user-name></b><div class="muted t-sm truncate" data-user-email></div></div><div class="dd-sep"></div>' +
            '<a class="dd-item" href="settings.html"><i class="fa-solid fa-user-gear"></i>Profile &amp; settings</a><a class="dd-item" href="vault.html"><i class="fa-solid fa-lock"></i>Private vault</a>' +
            '<div class="d-md-none"><div class="dd-sep"></div>' + '<button class="dd-item" data-mode-toggle><i data-mode-icon></i>Light / dark</button>' + '</div>' +
            '<div class="dd-sep"></div><button class="dd-item" data-signout><i class="fa-solid fa-right-from-bracket"></i>Sign out</button></div></div>' +
        '</div></header></div></div>' +
      '<nav class="bottom-nav glass" aria-label="Quick navigation">' +
        bn('index.html', 'fa-house', 'Home', 'dashboard') + bn('photos.html', 'fa-image', 'Photos', 'photos') +
        '<a class="fab" href="uploads.html" aria-label="Upload"><i class="fa-solid fa-plus"></i></a>' +
        bn('albums.html', 'fa-layer-group', 'Albums', 'albums') + '<button id="bn-more" aria-label="Open full menu"><i class="fa-solid fa-bars"></i>More</button></nav>' +
      '<div id="modal-root"></div><div class="toast-stack" id="toast-root" aria-live="polite" role="status"></div><div class="chart-tip" id="chart-tip" role="tooltip"></div>';
    function bn(h, i, l, k) { return '<a href="' + h + '" class="' + (k === active ? 'on' : '') + '"' + (k === active ? ' aria-current="page"' : '') + '><i class="fa-solid ' + i + '"></i>' + l + '</a>'; }

    var holder = document.createElement('div');
    holder.innerHTML = html;
    var frag = document.createDocumentFragment();
    while (holder.firstChild) frag.appendChild(holder.firstChild);
    var body = frag.querySelector('.app-body');
    document.body.insertBefore(frag, page);
    body.appendChild(page);
    UI.commonRoots();
    UI.bindShell();
    UI.refreshUser(); UI.syncTheme(); UI.renderNotifs();
  };

  UI.commonRoots = function () {
    if (!document.getElementById('modal-root')) { var m = document.createElement('div'); m.id = 'modal-root'; document.body.appendChild(m); }
    if (!document.getElementById('toast-root')) { var t = document.createElement('div'); t.id = 'toast-root'; t.className = 'toast-stack'; t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    if (!document.getElementById('chart-tip')) { var c = document.createElement('div'); c.id = 'chart-tip'; c.className = 'chart-tip'; document.body.appendChild(c); }
  };

  UI.renderNotifs = function () {
    var list = document.getElementById('notif-list'); if (!list) return;
    var ns = V.state.notifications, unread = ns.filter(function (n) { return !n.read; }).length;
    var dot = document.getElementById('notif-dot'); dot.hidden = !unread; dot.textContent = unread;
    list.innerHTML = ns.length ? ns.map(function (n) {
      return '<a class="notif' + (n.read ? '' : ' unread') + '" href="' + esc(n.href || '#') + '" data-nid="' + n.id + '"><span class="ni"><i class="fa-solid ' + n.icon + '"></i></span><span>' + n.text + '<small>' + V.ago(n.t) + '</small></span></a>';
    }).join('') : '<div class="empty" style="padding:24px"><i class="fa-regular fa-bell-slash fa-2x muted"></i><p>You\'re all caught up.</p></div>';
  };

  UI.bindShell = function () {
    var app = document.getElementById('app');
    document.getElementById('collapse-btn').addEventListener('click', function () {
      var c = app.classList.toggle('collapsed');
      localStorage.setItem('vaultan:collapsed', c ? '1' : '0');
      this.querySelector('i').className = 'fa-solid ' + (c ? 'fa-angles-right' : 'fa-angles-left');
    });
    var open = function (v) { app.classList.toggle('menu-open', v); document.body.classList.toggle('no-scroll', v); };
    document.getElementById('menu-btn').addEventListener('click', function () { open(true); });
    document.getElementById('bn-more').addEventListener('click', function () { open(true); });
    document.getElementById('side-backdrop').addEventListener('click', function () { open(false); });
    document.getElementById('notif-read').addEventListener('click', function (e) {
      e.stopPropagation(); V.state.notifications.forEach(function (n) { n.read = true; }); V.save(true); UI.renderNotifs();
    });
    document.getElementById('notif-list').addEventListener('click', function (e) {
      var a = e.target.closest('[data-nid]'); if (!a) return;
      var n = V.state.notifications.filter(function (x) { return x.id === a.dataset.nid; })[0]; if (n) { n.read = true; V.save(true); }
      if (a.getAttribute('href') === '#') { e.preventDefault(); UI.renderNotifs(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') open(false);
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { var s = document.getElementById('gsearch'); if (s && s.offsetParent) { e.preventDefault(); s.focus(); } }
    });
    V.on(function () { UI.refreshUser(); UI.renderNotifs(); });
  };

  /* ---------- global delegated behaviours (all pages) ---------- */
  UI.globals = function () {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var tg = t.closest('[data-dd-toggle]');
      document.querySelectorAll('.dd.open').forEach(function (d) { if (!tg || d !== tg.closest('.dd')) { d.classList.remove('open'); var b = d.querySelector('[data-dd-toggle]'); b && b.setAttribute('aria-expanded', 'false'); } });
      if (tg) { var dd = tg.closest('.dd'), o = dd.classList.toggle('open'); tg.setAttribute('aria-expanded', o); }
      var tp = t.closest('[data-theme-pick]'); if (tp) VTheme.set({ theme: tp.dataset.themePick });
      var mp = t.closest('[data-mode-pick]'); if (mp) VTheme.set({ mode: mp.dataset.modePick });
      if (t.closest('[data-mode-toggle]')) VTheme.toggleMode();
      if (t.closest('[data-signout]')) { V.session.clear(); UI.Toast.show('Signed out. See you soon!', { icon: 'fa-right-from-bracket' }); setTimeout(function () { location.href = 'login.html'; }, 500); }
      // page transitions
      var a = t.closest('a[href]');
      if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !a.target && a.origin === location.origin && !a.hasAttribute('download') && /\.html/.test(a.getAttribute('href')) && a.getAttribute('href').charAt(0) !== '#') {
        e.preventDefault(); document.body.classList.add('leaving'); var h = a.href; setTimeout(function () { location.href = h; }, 150);
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.dd.open').forEach(function (d) { d.classList.remove('open'); }); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('leaving'); });
    document.addEventListener('vtheme', UI.syncTheme);
    // image fallback → gradient placeholder (always sits behind each <img>)
    document.addEventListener('error', function (e) { var el = e.target; if (el && el.tagName === 'IMG') { var p = el.closest('.ph'); if (p) p.classList.add('fail'); else el.style.visibility = 'hidden'; } }, true);
    // tooltips for charts and anything with data-tip
    var tip;
    function show(el) { tip = tip || document.getElementById('chart-tip'); if (!tip) return; var r = el.getBoundingClientRect(); tip.innerHTML = el.getAttribute('data-tip'); tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = (r.top - 4) + 'px'; tip.classList.add('show'); }
    function hide() { tip && tip.classList.remove('show'); }
    document.addEventListener('mouseover', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
    document.addEventListener('mouseout', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) hide(); });
    document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
    document.addEventListener('focusout', hide);
    document.addEventListener('vquota', function () { UI.Toast.show('Browser storage is full. Remove some items to add more.', { type: 'error', icon: 'fa-triangle-exclamation' }); });
  };

  /* ---------- toasts ---------- */
  UI.Toast = {
    show: function (msg, o) {
      o = o || {};
      var root = document.getElementById('toast-root'); if (!root) return;
      var el = document.createElement('div'); el.className = 'toast-v glass-strong ' + (o.type || '');
      el.innerHTML = '<i class="fa-solid ' + (o.icon || (o.type === 'error' ? 'fa-circle-exclamation' : o.type === 'success' ? 'fa-circle-check' : 'fa-circle-info')) + '" aria-hidden="true"></i><span>' + msg + '</span>' +
        (o.action ? '<button class="t-act">' + esc(o.action.label) + '</button>' : '') + '<button class="t-x" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button>';
      var gone = function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); };
      el.querySelector('.t-x').onclick = gone;
      if (o.action) el.querySelector('.t-act').onclick = function () { o.action.fn(); gone(); };
      root.appendChild(el);
      while (root.children.length > 4) root.firstChild.remove();
      setTimeout(gone, o.duration || (o.action ? 7000 : 3800));
    }
  };

  /* ---------- modals ---------- */
  var stack = [];
  UI.Modal = {
    open: function (o) {
      var root = document.getElementById('modal-root'), prev = document.activeElement;
      var wrap = document.createElement('div'); wrap.className = 'vm-back';
      var foot = (o.actions || []).map(function (a, i) { return '<button class="btn-v ' + (a.cls || 'btn-glass') + '" data-act="' + i + '">' + (a.icon ? '<i class="fa-solid ' + a.icon + '"></i>' : '') + esc(a.label) + '</button>'; }).join('');
      wrap.innerHTML = '<div class="vm glass-strong ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><div class="vm-head"><h3>' + esc(o.title) + '</h3><button class="icon-btn sm" data-close aria-label="Close dialog"><i class="fa-solid fa-xmark"></i></button></div><div class="vm-body">' + (o.html || '') + '</div>' + (foot ? '<div class="vm-foot">' + foot + '</div>' : '') + '</div>';
      var m = { el: wrap.firstChild, closed: false };
      m.result = new Promise(function (res) {
        m.close = function (v) {
          if (m.closed) return; m.closed = true; stack.splice(stack.indexOf(m), 1);
          wrap.classList.remove('show'); setTimeout(function () { wrap.remove(); }, 220);
          if (!stack.length && !document.querySelector('.vw.show,.pl.show,.story.show')) document.body.classList.remove('no-scroll');
          try { prev && prev.focus && prev.focus(); } catch (e) {}
          res(v);
        };
      });
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap && o.dismissible !== false) m.close(undefined); });
      wrap.addEventListener('click', function (e) {
        if (e.target.closest('[data-close]')) return m.close(undefined);
        var b = e.target.closest('[data-act]'); if (!b) return;
        var a = o.actions[+b.dataset.act];
        if (a.onClick && a.onClick(m) === false) return;
        m.close(typeof a.value === 'function' ? a.value(m) : a.value);
      });
      root.appendChild(wrap); stack.push(m);
      document.body.classList.add('no-scroll');
      requestAnimationFrame(function () { wrap.classList.add('show'); });
      setTimeout(function () { var f = wrap.querySelector('input,select,textarea,.btn-grad,.btn-danger,[data-act]'); (f || wrap.querySelector('[data-close]')).focus(); }, 60);
      if (o.onOpen) o.onOpen(m);
      return m;
    },
    confirm: function (o) {
      var m = UI.Modal.open({
        title: o.title, html: '<div class="ico-lg ' + (o.danger ? 'danger' : '') + '"><i class="fa-solid ' + (o.icon || (o.danger ? 'fa-triangle-exclamation' : 'fa-circle-question')) + '"></i></div><p>' + o.message + '</p>',
        actions: [{ label: o.cancelLabel || 'Cancel', cls: 'btn-glass', value: false }, { label: o.confirmLabel || 'Confirm', cls: o.danger ? 'btn-danger' : 'btn-grad', value: true }]
      });
      return m.result.then(function (v) { return !!v; });
    },
    prompt: function (o) {
      var m = UI.Modal.open({
        title: o.title, html: '<div class="field mb-0"><label for="pm-in">' + esc(o.label || '') + '</label><input class="inp" id="pm-in" maxlength="' + (o.max || 40) + '" value="' + esc(o.value || '') + '" placeholder="' + esc(o.placeholder || '') + '" autocomplete="off"><div class="f-err" id="pm-err"></div></div>',
        actions: [{ label: 'Cancel', cls: 'btn-glass', value: null }, {
          label: o.confirmLabel || 'Save', cls: 'btn-grad',
          onClick: function (mm) { var v = mm.el.querySelector('#pm-in').value.trim(); if (!v) { mm.el.querySelector('#pm-err').textContent = 'Please enter a name.'; mm.el.querySelector('#pm-in').classList.add('invalid'); return false; } },
          value: function (mm) { return mm.el.querySelector('#pm-in').value.trim(); }
        }],
        onOpen: function (mm) { var i = mm.el.querySelector('#pm-in'); i.select(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') mm.el.querySelector('.btn-grad').click(); }); }
      });
      return m.result;
    }
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stack.length) { e.stopPropagation(); stack[stack.length - 1].close(undefined); } }, true);

  UI.pickAlbum = function (excludeId) {
    var albums = V.state.albums.filter(function (a) { return a.id !== excludeId; });
    var rows = albums.map(function (a) {
      var c = V.albumCover(a);
      return '<button class="pick-row" data-a="' + a.id + '"><span class="pth ph" style="--m:' + (c ? c.m : 40) + '">' + (c ? V.img(c) : '') + '</span><span><b class="fw-500">' + esc(a.name) + '</b><small>' + V.albumItems(a.id).length + ' items</small></span></button>';
    }).join('');
    var m = UI.Modal.open({
      title: 'Add to album',
      html: '<div style="max-height:46vh;overflow:auto">' + (rows || '<p class="muted">No albums yet — create one below.</p>') + '</div><div class="dd-sep"></div><button class="pick-row" data-new><span class="pth ph d-grid" style="place-items:center;color:var(--on-primary)"><i class="fa-solid fa-plus"></i></span><span><b class="fw-500">New album…</b><small>Create and add</small></span></button>',
      onOpen: function (mm) {
        mm.el.addEventListener('click', function (e) {
          var r = e.target.closest('.pick-row'); if (!r) return;
          if (r.dataset.a) return mm.close(r.dataset.a);
          UI.Modal.prompt({ title: 'New album', label: 'Album name', placeholder: 'e.g. Autumn trip', confirmLabel: 'Create' }).then(function (n) { if (n) mm.close(V.addAlbum(n).id); });
        });
      }
    });
    return m.result;
  };

  UI.empty = function (icon, title, text, btn, err) {
    return '<div class="empty' + (err ? ' err' : '') + '"><div class="eico"><i class="fa-solid ' + icon + '"></i></div><h4>' + title + '</h4><p>' + text + '</p>' + (btn || '') + '</div>';
  };

  UI.chartTip = function () {};
  window.UI = UI;
})();
