/* Yogu's Vault — boot, auth pages, charts, dashboard, storage, settings, 404. Loaded last. */
(function () {
  'use strict';
  var V = window.V, UI = window.UI, G = window.G, I = window.Inter, Toast = UI.Toast, esc = V.esc, Pages = window.Pages = window.Pages || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function countUp(el, to, fmt, dur) {
    fmt = fmt || function (v) { return Math.round(v); };
    if (reduced) { el.textContent = fmt(to); return; }
    var t0 = performance.now(); dur = dur || 1100;
    (function f(t) { var p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function lastMonths(n) {
    var out = [], d = new Date(); d.setDate(1);
    for (var i = n - 1; i >= 0; i--) { var m = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ y: m.getFullYear(), m: m.getMonth(), label: MONTHS[m.getMonth()], start: m.getTime(), end: new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime() }); }
    return out;
  }

  /* ---------- charts (inline SVG, colours come from theme variables) ---------- */
  var Charts = window.Charts = {
    bars: function (el, o) {
      var W = 600, H = 230, pl = 34, pb = 28, pt = 10, n = o.labels.length, tot = o.labels.map(function (_, i) { return o.series.reduce(function (a, s) { return a + s.data[i]; }, 0); });
      var max = Math.max.apply(null, tot.concat([1])), nice = Math.max(4, Math.ceil(max / 4) * 4), ch = H - pb - pt, step = (W - pl) / n, bw = Math.min(38, step * .56), s = '';
      for (var g = 0; g <= 4; g++) { var y = pt + ch - ch * g / 4; s += '<line class="gl" x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(nice * g / 4) + '</text>'; }
      o.labels.forEach(function (l, i) {
        var x = pl + step * i + (step - bw) / 2, y0 = pt + ch;
        o.series.forEach(function (se, k) {
          var h = se.data[i] / nice * ch; if (h <= 0) return; y0 -= h;
          s += '<rect class="anim ' + (k ? 'b2' : 'b1') + '" style="animation-delay:' + (i * 70 + k * 120) + 'ms" x="' + x + '" y="' + y0 + '" width="' + bw + '" height="' + h + '" rx="7" tabindex="0" data-tip="<b>' + l + '</b><br>' + se.name + ': ' + se.data[i] + '" aria-label="' + l + ', ' + se.name + ' ' + se.data[i] + '"/>';
        });
        s += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + l + '</text>';
      });
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Bar chart') + '">' + s + '</svg>';
    },
    line: function (el, o) {
      var W = 600, H = 230, pl = 40, pb = 28, pt = 14, n = o.labels.length, max = Math.max.apply(null, o.data.concat([1])) * 1.15, ch = H - pb - pt, step = (W - pl - 14) / (n - 1 || 1), s = '', pts = [];
      for (var g = 0; g <= 4; g++) { var y = pt + ch - ch * g / 4; s += '<line class="gl" x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + (max * g / 4).toFixed(1) + '</text>'; }
      o.data.forEach(function (v, i) { pts.push([pl + step * i, pt + ch - v / max * ch]); });
      var d = 'M' + pts[0][0] + ',' + pts[0][1];
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], cx = (a[0] + b[0]) / 2; d += ' C' + cx + ',' + a[1] + ' ' + cx + ',' + b[1] + ' ' + b[0] + ',' + b[1]; }
      s += '<path d="' + d + ' L' + pts[pts.length - 1][0] + ',' + (pt + ch) + ' L' + pts[0][0] + ',' + (pt + ch) + 'Z" fill="url(#gP)" opacity=".22"/><path d="' + d + '" fill="none" stroke="url(#gP)" stroke-width="3.5" stroke-linecap="round"/>';
      pts.forEach(function (p, i) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" style="fill:var(--bg);stroke:var(--primary);stroke-width:3" tabindex="0" data-tip="<b>' + o.labels[i] + '</b><br>' + o.data[i].toFixed(2) + ' GB used" aria-label="' + o.labels[i] + ', ' + o.data[i].toFixed(2) + ' gigabytes"/><text x="' + p[0] + '" y="' + (H - 8) + '" text-anchor="middle">' + o.labels[i] + '</text>'; });
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Line chart') + '">' + s + '</svg>';
    },
    donut: function (el, parts, center) {
      var r = 72, C = 2 * Math.PI * r, tot = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1, off = 0, s = '<circle cx="100" cy="100" r="' + r + '" fill="none" style="stroke:var(--line)" stroke-width="24"/>';
      parts.forEach(function (p, i) {
        var len = p.v / tot * C; if (len < 1) return;
        s += '<circle class="dseg ' + p.cls + '" cx="100" cy="100" r="' + r + '" fill="none" stroke-width="24" stroke-linecap="butt" stroke-dasharray="' + Math.max(0, len - 3) + ' ' + C + '" stroke-dashoffset="' + (-off) + '" tabindex="0" data-tip="<b>' + p.label + '</b><br>' + V.size(p.v) + ' · ' + Math.round(p.v / tot * 100) + '%" aria-label="' + p.label + ' ' + V.size(p.v) + '" style="--l:' + len + '"/>';
        off += len;
      });
      el.innerHTML = '<div class="ring" style="width:210px;height:210px"><svg viewBox="0 0 200 200" style="filter:none">' + s + '</svg><div class="center">' + center + '</div></div>';
    }
  };

  /* ---------- DASHBOARD ---------- */
  Pages.dashboard = function () {
    var first = true;
    function render() {
      var st = V.stats(), name = V.state.user.name, week = V.photos().concat(V.videos()).filter(function (x) { return Date.now() - x.uploadedAt < 7 * V.DAY; }).length;
      $('#hero-t').textContent = V.greeting() + ', ' + name + '.';
      $('#hero-p').textContent = 'Your vault holds ' + st.activePhotos + ' photos and ' + st.activeVideos + ' videos' + (week ? ' — ' + week + ' added this week.' : '.') + ' Everything here is yours alone.';
      // ring
      var C = 2 * Math.PI * 82;
      if (!$('#ring-bar')) {
        $('#ring').innerHTML = '<div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="82" stroke-width="16"/><circle class="bar" id="ring-bar" cx="100" cy="100" r="82" stroke-width="16" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg><div class="center"><b id="ring-pct">0%</b><small>of storage used</small></div></div>';
      }
      var bar = $('#ring-bar'); setTimeout(function () { bar.style.strokeDashoffset = C * (1 - Math.max(.01, st.pct / 100)); }, 120);
      if (first) countUp($('#ring-pct'), st.pct, function (v) { return Math.round(v) + '%'; }); else $('#ring-pct').textContent = Math.round(st.pct) + '%';
      $('#ring-text').innerHTML = '<b>' + V.size(st.used) + '</b> used · <span class="muted">' + V.size(st.free) + ' free of ' + V.size(st.cap) + '</span>';
      $('#ring-legend').innerHTML = '<span><i class="lg-1"></i>Photos ' + V.size(st.photoBytes) + '</span><span><i class="lg-2"></i>Videos ' + V.size(st.videoBytes) + '</span>';
      // kpis
      var k = [['fa-image', st.activePhotos, 'Photos'], ['fa-film', st.activeVideos, 'Videos'], ['fa-layer-group', V.state.albums.length, 'Albums'], ['fa-heart', V.favorites().length, 'Favorites']];
      $('#kpis').innerHTML = k.map(function (x, i) { return '<div class="col-6"><div class="kpi glass lift" data-aos="fade-up" data-aos-delay="' + i * 60 + '"><span class="kico"><i class="fa-solid ' + x[0] + '"></i></span><div><b data-n="' + x[1] + '">' + x[1] + '</b><small>' + x[2] + '</small></div></div></div>'; }).join('');
      if (first) document.querySelectorAll('#kpis [data-n]').forEach(function (b) { countUp(b, +b.dataset.n); });
      // recent uploads
      var ru = V.byDate(V.active(), 'uploadedAt').slice(0, 6); $('#recent-up')._l = ru;
      $('#recent-up').innerHTML = ru.length ? ru.map(function (x, i) { return '<button class="thumb border-0 p-0" data-i="' + i + '" aria-label="Open ' + esc(x.name) + '"><div class="ph" style="--m:' + x.m + '">' + V.img(x) + (x.type === 'video' ? '<span class="vbadge"><i class="fa-solid fa-play"></i> ' + V.dur(x.duration) + '</span>' : '') + '</div></button>'; }).join('') : '<div style="grid-column:1/-1">' + UI.empty('fa-cloud-arrow-up', 'No uploads yet', 'Add something to see it here.') + '</div>';
      // albums
      var al = V.state.albums.slice().sort(function (a, b) { return b.created - a.created; }).slice(0, 3);
      $('#recent-albums').innerHTML = al.length ? al.map(function (a) { return '<div class="col-sm-4">' + G.albumCard(a, false) + '</div>'; }).join('') : '<div class="col-12">' + UI.empty('fa-layer-group', 'No albums yet', 'Create your first album.', '<a class="btn-v btn-grad mt-2" href="albums.html">Create album</a>') + '</div>';
      // memory
      var mem = G.onThisDay()[0] || V.byDate(V.photos()).filter(function (x) { return Date.now() - x.date > 300 * V.DAY; })[0];
      $('#memory').innerHTML = mem ? '<div class="mem-card" tabindex="0" role="button" aria-label="Open memory ' + esc(mem.name) + '"><div class="ph" style="--m:' + mem.m + '">' + V.img(mem, true) + '</div><div class="mc"><small><i class="fa-solid fa-wand-magic-sparkles"></i> A memory from last year</small><h4>' + esc(mem.name) + '</h4><div class="mb-3" style="opacity:.85">' + V.fmtDate(mem.date, true) + '</div><span class="btn-v btn-glass sm">View memory</span></div></div>' : UI.empty('fa-wand-magic-sparkles', 'Memories are on their way', 'Photos from past years will appear here.');
      $('#memory')._m = mem;
      // chart
      var ms = lastMonths(6), all = V.all();
      Charts.bars($('#usage'), { label: 'Items added per month', labels: ms.map(function (m) { return m.label; }), series: [{ name: 'Photos', data: ms.map(function (m) { return all.filter(function (x) { return x.type === 'photo' && x.uploadedAt >= m.start && x.uploadedAt < m.end; }).length; }) }, { name: 'Videos', data: ms.map(function (m) { return all.filter(function (x) { return x.type === 'video' && x.uploadedAt >= m.start && x.uploadedAt < m.end; }).length; }) }] });
      $('#timeline').innerHTML = V.state.activity.slice(0, 6).map(function (a) { return '<li><span class="tdot"><i class="fa-solid ' + a.icon + '"></i></span>' + a.text + '<small>' + V.ago(a.t) + '</small></li>'; }).join('');
      first = false;
    }
    $('#recent-up').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) I.open(this._l, +b.dataset.i, { player: false }); });
    $('#recent-albums').addEventListener('click', function (e) { var c = e.target.closest('.acard'); if (c) location.href = 'album.html?id=' + c.dataset.id; });
    $('#recent-albums').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.acard')) location.href = 'album.html?id=' + e.target.dataset.id; });
    $('#memory').addEventListener('click', function (e) { if (e.target.closest('.mem-card') && this._m) I.Viewer.open([this._m], 0); });
    $('#memory').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.mem-card')) e.target.click(); });
    new I.Uploader({ drop: $('#drop'), input: $('#file'), list: $('#up-list') });
    render(); V.on(render);
  };

  /* ---------- STORAGE ---------- */
  Pages.storage = function () {
    function render() {
      var st = V.stats(), C = 2 * Math.PI * 82;
      $('#st-kpis').innerHTML = [['fa-database', V.size(st.used), 'Used'], ['fa-cloud', V.size(st.free), 'Free'], ['fa-image', V.size(st.photoBytes), st.photos + ' photos'], ['fa-film', V.size(st.videoBytes), st.videos + ' videos']].map(function (x, i) { return '<div class="col-6 col-xl-3"><div class="kpi glass lift" data-aos="fade-up" data-aos-delay="' + i * 60 + '"><span class="kico"><i class="fa-solid ' + x[0] + '"></i></span><div><b>' + x[1] + '</b><small>' + x[2] + '</small></div></div></div>'; }).join('');
      Charts.donut($('#st-donut'), [{ label: 'Photos', v: st.photoBytes, cls: 'seg1' }, { label: 'Videos', v: st.videoBytes, cls: 'seg2' }, { label: 'Free space', v: st.free, cls: 'seg3' }], '<b>' + Math.round(st.pct) + '%</b><small>used of ' + V.size(st.cap) + '</small>');
      $('#st-legend').innerHTML = '<span><i class="lg-1"></i>Photos · ' + V.size(st.photoBytes) + '</span><span><i class="lg-2"></i>Videos · ' + V.size(st.videoBytes) + '</span><span><i class="lg-3"></i>Free · ' + V.size(st.free) + '</span>';
      var ms = lastMonths(8), all = V.all();
      Charts.line($('#st-growth'), { label: 'Storage growth over eight months', labels: ms.map(function (m) { return m.label; }), data: ms.map(function (m) { return all.filter(function (x) { return x.date < m.end; }).reduce(function (a, x) { return a + x.size; }, 0) / 1073741824; }) });
      var pm = lastMonths(6);
      Charts.bars($('#st-bars'), { label: 'Photos and videos added per month', labels: pm.map(function (m) { return m.label; }), series: [{ name: 'Photos', data: pm.map(function (m) { return all.filter(function (x) { return x.type === 'photo' && x.date >= m.start && x.date < m.end; }).length; }) }, { name: 'Videos', data: pm.map(function (m) { return all.filter(function (x) { return x.type === 'video' && x.date >= m.start && x.date < m.end; }).length; }) }] });
      var big = all.filter(function (x) { return x.type === 'video' && !x.trashedAt; }).sort(function (a, b) { return b.size - a.size; }).slice(0, 5), mx = big.length ? big[0].size : 1;
      $('#st-top').innerHTML = big.length ? big.map(function (x) { return '<div class="rank-row"><div class="rth ph" style="--m:' + x.m + '">' + V.img(x) + '</div><div class="grow"><b class="fw-500 d-block truncate">' + esc(x.name) + '</b><div class="pbar mt-1" style="height:6px"><span style="width:' + x.size / mx * 100 + '%"></span></div></div><b class="t-sm">' + V.size(x.size) + '</b><button class="btn-v btn-danger-soft sm" data-trash="' + x.id + '" aria-label="Move ' + esc(x.name) + ' to trash"><i class="fa-solid fa-trash-can"></i></button></div>'; }).join('') : UI.empty('fa-film', 'No videos', 'Nothing big is taking up space.');
      var dups = V.duplicates(); var saved = 0;
      $('#st-dups').innerHTML = dups.length ? dups.map(function (g, i) {
        var s = V.byDate(g, 'date', true), extra = s.slice(1); saved += extra.reduce(function (a, x) { return a + x.size; }, 0);
        return '<div class="dup-group"><b class="fw-500">' + esc(s[0].name.replace(/ \(copy\)$/, '')) + '</b> <span class="badge-v">' + g.length + ' copies</span><div class="dths">' + s.map(function (x) { return '<div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div>'; }).join('') + '</div><div class="d-flex align-items-center gap-2 flex-wrap"><span class="muted t-sm">Keep the oldest, save ' + V.size(extra.reduce(function (a, x) { return a + x.size; }, 0)) + '</span><button class="btn-v btn-soft sm ms-auto" data-dup="' + i + '">Trash ' + extra.length + ' cop' + (extra.length > 1 ? 'ies' : 'y') + '</button></div></div>';
      }).join('') : UI.empty('fa-circle-check', 'No duplicates found', 'Your library is tidy — nothing to clean up.');
      $('#clean-all').hidden = !dups.length; $('#dup-save').textContent = dups.length ? 'Up to ' + V.size(saved) + ' can be freed' : '';
      $('#st-dups')._g = dups;
    }
    function cleanGroups(gs) { var ids = []; gs.forEach(function (g) { V.byDate(g, 'date', true).slice(1).forEach(function (x) { ids.push(x.id); }); }); G.trash(ids); }
    $('#st-top').addEventListener('click', function (e) { var b = e.target.closest('[data-trash]'); if (b) G.trash([b.dataset.trash]); });
    $('#st-dups').addEventListener('click', function (e) { var b = e.target.closest('[data-dup]'); if (b) cleanGroups([this._g[+b.dataset.dup]]); });
    $('#clean-all').addEventListener('click', function () { var g = $('#st-dups')._g; UI.Modal.confirm({ title: 'Clean all duplicates?', message: 'The oldest copy of each item is kept. <b>' + g.reduce(function (a, x) { return a + x.length - 1; }, 0) + '</b> extra copies will move to the trash — you can restore them for 30 days.', confirmLabel: 'Move to trash', danger: true, icon: 'fa-broom' }).then(function (ok) { if (ok) cleanGroups(g); }); });
    render(); V.on(render);
  };

  /* ---------- SETTINGS ---------- */
  Pages.settings = function () {
    var u = V.state.user, p = V.state.prefs;
    function fillProfile() { $('#s-name').value = V.state.user.name; $('#s-email').value = V.state.user.email; }
    fillProfile();
    var gp = [1, 2, 3, 4].map(function (n) { return '<button type="button" data-av="' + n + '" aria-label="Avatar style ' + n + '"><span class="avatar av-g' + n + '" style="width:48px;height:48px">' + esc(u.name.charAt(0).toUpperCase()) + '</span></button>'; }).join('');
    $('#av-pick').innerHTML = gp;
    function markAv() { var a = V.state.user.avatar || {}; document.querySelectorAll('#av-pick button').forEach(function (b) { b.classList.toggle('active', a.kind !== 'img' && +b.dataset.av === (a.v || 1)); }); }
    markAv(); V.on(markAv);
    $('#av-pick').addEventListener('click', function (e) { var b = e.target.closest('[data-av]'); if (!b) return; V.state.user.avatar = { kind: 'grad', v: +b.dataset.av, img: null }; V.save(); Toast.show('Avatar updated', { type: 'success' }); });
    $('#av-upload').addEventListener('click', function () { $('#av-file').click(); });
    $('#av-file').addEventListener('change', function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      if (!/^image\//.test(f.type)) return Toast.show('Please choose an image file', { type: 'error' });
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () { var c = document.createElement('canvas'), s = Math.min(img.width, img.height); c.width = c.height = 160; c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160); URL.revokeObjectURL(url); V.state.user.avatar = { kind: 'img', img: c.toDataURL('image/jpeg', .8), v: 1 }; if (V.save()) Toast.show('Profile photo updated', { type: 'success' }); };
      img.onerror = function () { URL.revokeObjectURL(url); Toast.show('That image couldn\'t be read', { type: 'error' }); };
      img.src = url;
    });
    $('#av-remove').addEventListener('click', function () { V.state.user.avatar = { kind: 'grad', v: 1, img: null }; V.save(); Toast.show('Profile photo removed'); });
    $('#profile-form').addEventListener('submit', function (e) {
      e.preventDefault(); var n = $('#s-name').value.trim(), m = $('#s-email').value.trim(), ok = true;
      $('#e-name').textContent = n ? '' : 'Please enter your name.'; if (!n) ok = false;
      var ev = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m); $('#e-email').textContent = ev ? '' : 'Enter a valid email address.'; if (!ev) ok = false;
      if (!ok) return; V.state.user.name = n; V.state.user.email = m; V.save(); Toast.show('Profile saved', { type: 'success' });
    });
    function strength(v) { var s = 0; if (v.length >= 8) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++; return s; }
    $('#pw-new').addEventListener('input', function () { var s = strength(this.value), b = $('#pw-str span'); b.style.width = s * 25 + '%'; b.style.background = s < 2 ? 'var(--danger)' : s < 4 ? 'var(--warning)' : 'var(--success)'; $('#pw-hint').textContent = this.value ? ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'][s] : ''; });
    $('#pw-form').addEventListener('submit', function (e) {
      e.preventDefault(); var c = $('#pw-cur').value, n = $('#pw-new').value, r = $('#pw-rep').value, ok = true;
      $('#e-cur').textContent = c === V.state.user.password ? '' : 'Current password is incorrect.'; if (c !== V.state.user.password) ok = false;
      $('#e-new').textContent = n.length >= 8 ? '' : 'Use at least 8 characters.'; if (n.length < 8) ok = false;
      $('#e-rep').textContent = n === r ? '' : 'Passwords don\'t match.'; if (n !== r) ok = false;
      if (!ok) return; V.state.user.password = n; V.save(); this.reset(); $('#pw-str span').style.width = '0'; $('#pw-hint').textContent = ''; Toast.show('Password changed (demo)', { type: 'success' });
    });
    document.querySelectorAll('[data-pref]').forEach(function (el) {
      var k = el.dataset.pref; if (el.type === 'checkbox') el.checked = !!p[k]; else el.value = p[k];
      el.addEventListener('change', function () { p[k] = el.type === 'checkbox' ? el.checked : (el.dataset.num ? +el.value : el.value); V.save(true); Toast.show('Preference saved', { icon: 'fa-sliders', duration: 1600 }); });
    });
    $('#pin-form').addEventListener('submit', function (e) {
      e.preventDefault(); var cur = $('#pin-cur').value, n = $('#pin-new').value;
      if (cur !== String(p.pin)) { $('#e-pin').textContent = 'Current PIN is incorrect.'; return; }
      if (!/^\d{4}$/.test(n)) { $('#e-pin').textContent = 'New PIN must be exactly 4 digits.'; return; }
      $('#e-pin').textContent = ''; p.pin = n; V.save(true); this.reset(); Toast.show('Vault PIN changed (demo — not encrypted)', { type: 'success' });
    });
    $('#reset-demo').addEventListener('click', function () {
      UI.Modal.confirm({ title: 'Reset demo data?', message: 'This restores the original demo photos, albums and settings, and removes anything you added. Your theme stays the same.', confirmLabel: 'Reset everything', danger: true, icon: 'fa-rotate-left' }).then(function (ok) { if (ok) { V.reset(); Toast.show('Demo data restored', { type: 'success' }); setTimeout(function () { location.reload(); }, 800); } });
    });
  };

  /* ---------- LOGIN ---------- */
  function authTop() {
    var t = $('#auth-top'); if (!t) return;
    t.innerHTML = '<div class="dd" id="dd-theme"><button class="icon-btn" data-dd-toggle aria-label="Choose theme" aria-haspopup="true" aria-expanded="false"><i class="fa-solid fa-palette"></i></button><div class="dd-menu glass-strong">' + UI.themeMenu() + '</div></div><button class="icon-btn" data-mode-toggle><i data-mode-icon></i></button>';
    UI.syncTheme();
  }
  Pages.login = function () {
    authTop();
    var form = $('#login-form'), err = $('#login-err');
    $('#toggle-pw').addEventListener('click', function () { var i = $('#pw'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; this.firstChild.className = 'fa-solid ' + (show ? 'fa-eye-slash' : 'fa-eye'); this.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); this.setAttribute('aria-pressed', show); });
    $('#fill-demo').addEventListener('click', function () { $('#email').value = V.state.user.email; $('#pw').value = V.state.user.password; err.hidden = true; });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.hidden = true; var em = $('#email').value.trim(), pw = $('#pw').value, bad = false;
      var okE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em); $('#e-email').textContent = okE ? '' : 'Enter a valid email address.'; $('#email').classList.toggle('invalid', !okE);
      $('#e-pw').textContent = pw ? '' : 'Enter your password.'; $('#pw').classList.toggle('invalid', !pw);
      if (!okE || !pw) return;
      var btn = $('#login-btn'); btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch spin"></i>Signing in…';
      setTimeout(function () {
        if (em.toLowerCase() === V.state.user.email.toLowerCase() && pw === V.state.user.password) {
          V.session.set($('#remember').checked); btn.innerHTML = '<i class="fa-solid fa-check"></i>Welcome back'; setTimeout(function () { location.href = 'index.html'; }, 350);
        } else {
          btn.disabled = false; btn.innerHTML = 'Sign in<i class="fa-solid fa-arrow-right"></i>'; err.hidden = false; err.querySelector('span').textContent = 'That email and password don\'t match this demo account.';
          var c = $('.auth-card'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = 'shake .45s';
        }
      }, 800);
    });
  };
  Pages.forgot = function () {
    authTop();
    var form = $('#forgot-form'), cd = null;
    function cooldown() { var n = 30, b = $('#resend'); b.disabled = true; clearInterval(cd); cd = setInterval(function () { n--; b.textContent = n > 0 ? 'Resend in ' + n + 's' : 'Resend link'; if (n <= 0) { clearInterval(cd); b.disabled = false; } }, 1000); b.textContent = 'Resend in 30s'; }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var em = $('#email').value.trim(), ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em);
      $('#e-email').textContent = ok ? '' : 'Enter a valid email address.'; $('#email').classList.toggle('invalid', !ok); if (!ok) return;
      var b = $('#send-btn'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-circle-notch spin"></i>Sending…';
      setTimeout(function () { $('#step1').hidden = true; $('#step2').hidden = false; $('#sent-to').textContent = em; cooldown(); }, 900);
    });
    $('#resend').addEventListener('click', function () { Toast.show('This is a UI demo — no email is sent', { icon: 'fa-circle-info' }); cooldown(); });
  };
  Pages.notfound = function () {};

  /* ---------- BOOT ---------- */
  function boot() {
    var b = document.body, page = b.dataset.page, shell = b.dataset.shell !== 'none';
    UI.globals();
    if (shell) {
      if (!V.session.get()) { location.replace('login.html'); return; }
      UI.shell();
    } else {
      document.body.insertAdjacentHTML('afterbegin', UI.bgArt()); UI.commonRoots();
      if (/login|forgot/.test(page) && page === 'login' && V.session.get()) { location.replace('index.html'); return; }
    }
    if (V.error) Toast.show(V.error, { type: 'error' });
    if (window.AOS) AOS.init({ duration: 700, easing: 'ease-out-cubic', once: true, offset: 24, disable: reduced });
    try { if (Pages[page]) Pages[page](); } catch (err) {
      console.error(err);
      var m = $('#page'); if (m) m.insertAdjacentHTML('afterbegin', UI.empty('fa-triangle-exclamation', 'Something went wrong', 'This page hit an error while loading. Try refreshing, or reset demo data in Settings.', '<button class="btn-v btn-grad mt-2" onclick="location.reload()">Reload page</button>', true));
    }
    document.addEventListener('vtheme', function () { if (Pages.__redraw) Pages.__redraw(); });
  }
  boot();
})();
