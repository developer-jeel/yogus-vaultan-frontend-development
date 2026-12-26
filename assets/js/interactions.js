/* Yogu's Vault — interactions: selection bar, photo/video viewer, video player, story, swipe, uploader. */
(function () {
  'use strict';
  var V = window.V, UI = window.UI, esc = V.esc, Toast = UI.Toast;
  var Pages = window.Pages = window.Pages || {};
  var I = window.Inter = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function modalOpen() { return !!document.querySelector('.vm-back'); }
  function unlockScroll() { if (!document.querySelector('.vm-back,.vw.show,.pl.show,.story.show')) document.body.classList.remove('no-scroll'); }
  function vbtn(id, icon, label, cls) { return '<button class="vbtn ' + (cls || '') + '" id="' + id + '" aria-label="' + label + '" title="' + label + '"><i class="fa-solid ' + icon + '"></i></button>'; }

  /* ---------- swipe ---------- */
  I.swipe = function (el, o) {
    var x0, y0, t0;
    el.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) (dx < 0 ? o.left : o.right) && (dx < 0 ? o.left : o.right)();
      else if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 1.6 && o.down) o.down();
    }, { passive: true });
  };

  /* ---------- selection + action bar ---------- */
  function Sel(o) { this.set = new Set(); this.o = o; this.build(); }
  Sel.prototype.build = function () {
    var self = this, bar = document.createElement('div');
    bar.className = 'selbar glass-strong'; bar.style.visibility = 'hidden';
    bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Actions for selected items');
    bar.innerHTML = '<span class="sel-count" aria-live="polite"></span><div class="sel-actions">' + this.o.actions.map(function (a) {
      return '<button class="sb-btn' + (a.danger ? ' danger' : '') + '" data-k="' + a.k + '" aria-label="' + a.label + '" title="' + a.label + '"><i class="fa-solid ' + a.icon + '"></i><span>' + a.label + '</span></button>';
    }).join('') + '</div><button class="icon-btn sm" data-clear aria-label="Clear selection"><i class="fa-solid fa-xmark"></i></button>';
    bar.addEventListener('click', function (e) {
      if (e.target.closest('[data-clear]')) return self.clear();
      var b = e.target.closest('[data-k]'); if (!b) return;
      var a = self.o.actions.filter(function (x) { return x.k === b.dataset.k; })[0];
      a.fn(self.ids(), self);
    });
    document.body.appendChild(bar); this.bar = bar;
  };
  Sel.prototype.has = function (id) { return this.set.has(id); };
  Object.defineProperty(Sel.prototype, 'size', { get: function () { return this.set.size; } });
  Sel.prototype.ids = function () { return Array.from(this.set); };
  Sel.prototype.toggle = function (id) { this.set.has(id) ? this.set.delete(id) : this.set.add(id); this.render(); };
  Sel.prototype.addMany = function (ids, on) { var s = this.set; ids.forEach(function (i) { on ? s.add(i) : s.delete(i); }); this.render(); };
  Sel.prototype.clear = function () { this.set.clear(); this.render(); };
  Sel.prototype.prune = function (valid) { var s = this.set, ch = false; Array.from(s).forEach(function (i) { if (valid.indexOf(i) < 0) { s.delete(i); ch = true; } }); if (ch) this.render(true); };
  Sel.prototype.mode = function (on) { document.body.classList.toggle('select-mode', on); if (!on) this.clear(); };
  Sel.prototype.render = function (quiet) {
    var n = this.set.size, bar = this.bar, self = this;
    document.body.classList.toggle('selecting', n > 0);
    bar.querySelector('.sel-count').textContent = n + ' selected';
    if (n) bar.style.visibility = 'visible'; else setTimeout(function () { if (!self.set.size) bar.style.visibility = 'hidden'; }, 500);
    if (this.o.onSync) this.o.onSync(this);
  };
  Sel.prototype.destroy = function () { this.bar.remove(); document.body.classList.remove('selecting', 'select-mode'); };
  I.Sel = Sel;

  /* ---------- viewer (lightbox) ---------- */
  var Viewer = I.Viewer = { built: false, ids: [], i: 0, slide: false, timer: null, opener: null };
  Viewer.build = function () {
    var el = document.createElement('div'); el.className = 'vw'; el.id = 'viewer';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Media viewer');
    el.innerHTML = '<div class="vw-main"><div class="vw-top"><div class="vw-title"><b id="vw-name"></b><small id="vw-sub"></small></div>' +
      vbtn('vw-slide', 'fa-play', 'Start slideshow') + vbtn('vw-fav', 'fa-heart', 'Favorite') + vbtn('vw-trash', 'fa-trash-can', 'Move to trash') + vbtn('vw-info', 'fa-circle-info', 'Show details', 'hide-xs-no') + vbtn('vw-close', 'fa-xmark', 'Close viewer (Esc)') + '</div>' +
      '<div class="vw-stage" id="vw-stage"><button class="vw-nav prev" id="vw-prev" aria-label="Previous"><i class="fa-solid fa-chevron-left"></i></button><div class="vw-media" id="vw-media"></div><button class="vw-nav next" id="vw-next" aria-label="Next"><i class="fa-solid fa-chevron-right"></i></button></div>' +
      '<div class="vw-foot" id="vw-foot"></div><div class="vw-prog" id="vw-prog"><span></span></div></div><aside class="vw-info" aria-label="Details"><div class="inner" id="vw-details"></div></aside>';
    document.body.appendChild(el); this.el = el; this.built = true;
    var self = this;
    el.addEventListener('click', function (e) {
      var t = e.target, id = (t.closest('.vbtn,.vw-nav') || {}).id, d = t.closest('[data-v]');
      if (id === 'vw-close') self.close();
      else if (id === 'vw-prev') self.go(-1);
      else if (id === 'vw-next') self.go(1);
      else if (id === 'vw-slide') self.toggleSlide();
      else if (id === 'vw-info') { el.classList.toggle('info'); self.details(); }
      else if (id === 'vw-fav') { V.toggleFav([self.cur().id]); self.tools(); }
      else if (id === 'vw-trash') self.trash();
      else if (d && d.dataset.v === 'album') self.album();
      else if (d && d.dataset.v === 'vault') self.vault();
      else if (t.tagName === 'IMG' && t.closest('.vw-media')) { t.classList.toggle('zoomed'); if (t.classList.contains('zoomed')) { var r = t.getBoundingClientRect(); t.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; } }
      else if (t.id === 'vw-stage' || t.id === 'vw-media') self.close();
    });
    I.swipe($('#vw-stage'), { left: function () { self.go(1); }, right: function () { self.go(-1); }, down: function () { self.close(); } });
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('show') || modalOpen()) return;
      if (e.key === 'Escape') self.close();
      else if (e.key === 'ArrowRight') self.go(1);
      else if (e.key === 'ArrowLeft') self.go(-1);
      else if (e.key === 'i' || e.key === 'I') { el.classList.toggle('info'); self.details(); }
      else if (e.key === 'f' || e.key === 'F') { V.toggleFav([self.cur().id]); self.tools(); }
      else if (e.key === ' ' && !/BUTTON|VIDEO/.test(document.activeElement.tagName)) { e.preventDefault(); self.toggleSlide(); }
      else if (e.key === 'Tab') { var f = el.querySelectorAll('button:not([disabled])'); if (f.length) { var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } }
    });
  };
  Viewer.cur = function () { return V.item(this.ids[this.i]); };
  Viewer.open = function (list, i) {
    if (!this.built) this.build();
    this.ids = list.map(function (x) { return x.id; }); this.i = Math.max(0, i || 0);
    this.opener = document.activeElement;
    document.body.classList.add('no-scroll');
    this.el.classList.add('show'); this.render();
    $('#vw-close').focus();
  };
  Viewer.close = function () {
    this.slide = false; clearTimeout(this.timer);
    $('#vw-media').innerHTML = ''; this.el.classList.remove('show', 'info');
    unlockScroll(); try { this.opener && this.opener.focus(); } catch (e) {}
  };
  Viewer.go = function (d, wrap) {
    var n = this.ids.length, j = this.i + d;
    if (j < 0 || j >= n) { if (wrap) j = (j + n) % n; else return; }
    this.i = j; this.render();
  };
  Viewer.render = function () {
    var it = this.cur(); if (!it) return this.close();
    var self = this, media = $('#vw-media'), n = this.ids.length;
    media.innerHTML = '';
    if (it.type === 'video') {
      media.innerHTML = '<video controls playsinline autoplay poster="' + esc(V.thumb(it)) + '" src="' + V.clip(it) + '" aria-label="' + esc(it.name) + '"></video>';
      var v = media.firstChild;
      v.addEventListener('error', function () { media.innerHTML = '<div class="empty err" style="color:#fff"><div class="eico"><i class="fa-solid fa-film"></i></div><h4 style="color:#fff">Preview clip unavailable</h4><p style="color:#ccc">Could not load the demo clip. Check your connection.</p></div>'; });
      v.addEventListener('ended', function () { if (self.slide) self.go(1, true); });
    } else {
      var img = new Image(); img.alt = it.name; img.className = 'vw-img'; img.draggable = false;
      img.addEventListener('error', function () { media.innerHTML = '<div class="empty err" style="color:#fff"><div class="eico"><i class="fa-solid fa-image"></i></div><h4 style="color:#fff">Couldn\'t load this photo</h4><p style="color:#ccc">Check your connection and try again.</p></div>'; });
      img.src = V.full(it); media.appendChild(img);
    }
    $('#vw-name').textContent = it.name;
    $('#vw-sub').textContent = V.fmtDate(it.date) + ' · ' + V.size(it.size);
    $('#vw-foot').textContent = (this.i + 1) + ' / ' + n + (it.type === 'video' ? ' · Demo preview clip' : '');
    $('#vw-prev').disabled = this.i === 0 && !this.slide; $('#vw-next').disabled = this.i === n - 1 && !this.slide;
    this.tools(); this.details(); V.view(it.id);
    [-1, 1].forEach(function (d) { var o = V.item(self.ids[self.i + d]); if (o && o.type === 'photo') new Image().src = V.full(o); });
    this.schedule();
  };
  Viewer.tools = function () {
    var it = this.cur(); if (!it) return; var f = $('#vw-fav');
    f.classList.toggle('on', !!it.fav); f.setAttribute('aria-pressed', !!it.fav);
    f.firstChild.className = 'fa-' + (it.fav ? 'solid' : 'regular') + ' fa-heart';
    var s = $('#vw-slide'); s.classList.toggle('on', this.slide);
    s.firstChild.className = 'fa-solid ' + (this.slide ? 'fa-pause' : 'fa-play'); s.setAttribute('aria-label', this.slide ? 'Pause slideshow' : 'Start slideshow');
    $('#vw-info').classList.toggle('on', this.el.classList.contains('info'));
  };
  Viewer.details = function () {
    var it = this.cur(); if (!it || !this.el.classList.contains('info')) return;
    var al = it.albums.map(function (a) { return (V.album(a) || {}).name; }).filter(Boolean).join(', ') || '—';
    $('#vw-details').innerHTML = '<h5>' + esc(it.name) + '</h5><dl><dt>Type</dt><dd>' + (it.type === 'video' ? 'Video' : 'Photo') + '</dd><dt>Date</dt><dd>' + V.fmtDate(it.date, true) + '</dd><dt>Time</dt><dd>' + V.fmtTime(it.date) + '</dd><dt>Size</dt><dd>' + V.size(it.size) + '</dd><dt>Dimensions</dt><dd>' + it.w + ' × ' + it.h + '</dd>' +
      (it.type === 'video' ? '<dt>Duration</dt><dd>' + V.dur(it.duration) + '</dd>' : '') + '<dt>Albums</dt><dd>' + esc(al) + '</dd><dt>Views</dt><dd>' + (it.views || 0) + '</dd><dt>Added</dt><dd>' + V.ago(it.uploadedAt) + '</dd></dl>' +
      '<div class="d-grid gap-2 mt-4"><button class="btn-v btn-glass sm" data-v="album"><i class="fa-solid fa-layer-group"></i>Add to album</button><button class="btn-v btn-glass sm" data-v="vault"><i class="fa-solid fa-lock"></i>' + (it.vault ? 'Remove from vault' : 'Move to vault') + '</button></div>';
  };
  Viewer.removeCurrent = function () {
    this.ids.splice(this.i, 1);
    if (!this.ids.length) return this.close();
    this.i = Math.min(this.i, this.ids.length - 1); this.render();
  };
  Viewer.trash = function () {
    var it = this.cur(), id = it.id; V.trash([id]);
    Toast.show('Moved <b>' + esc(it.name) + '</b> to trash', { icon: 'fa-trash-can', action: { label: 'Undo', fn: function () { V.restore([id]); } } });
    this.removeCurrent();
  };
  Viewer.vault = function () {
    var it = this.cur(), id = it.id, on = !it.vault; V.patch([id], { vault: on });
    Toast.show(on ? 'Moved to your private vault' : 'Removed from the vault', { icon: 'fa-lock', action: { label: 'Undo', fn: function () { V.patch([id], { vault: !on }); } } });
    this.removeCurrent();
  };
  Viewer.album = function () {
    var id = this.cur().id;
    UI.pickAlbum().then(function (a) { if (a) { V.addToAlbum([id], a); Toast.show('Added to <b>' + esc(V.album(a).name) + '</b>', { type: 'success' }); Viewer.details(); } });
  };
  Viewer.toggleSlide = function () {
    this.slide = !this.slide; this.tools(); this.schedule();
    Toast.show(this.slide ? 'Slideshow started' : 'Slideshow paused', { icon: this.slide ? 'fa-play' : 'fa-pause', duration: 1500 });
  };
  Viewer.schedule = function () {
    var p = $('#vw-prog'), self = this, it = this.cur();
    clearTimeout(this.timer); p.classList.remove('run');
    $('#vw-prev').disabled = this.i === 0 && !this.slide; $('#vw-next').disabled = this.i === this.ids.length - 1 && !this.slide;
    if (!this.slide || !it || it.type === 'video') return;
    void p.offsetWidth; p.classList.add('run');
    this.timer = setTimeout(function () { self.go(1, true); }, 3500);
  };

  /* ---------- video player ---------- */
  var Player = I.Player = { built: false, list: [], i: 0 };
  Player.build = function () {
    var el = document.createElement('div'); el.className = 'pl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Video player');
    el.innerHTML = '<div class="pl-card glass-strong"><div class="pl-head"><h3 id="pl-title"></h3><button class="icon-btn sm" id="pl-fav" aria-label="Favorite"><i class="fa-regular fa-heart"></i></button><button class="icon-btn sm" id="pl-close" aria-label="Close player"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="pl-screen" id="pl-screen"><video id="pl-video" playsinline preload="metadata"></video><button class="pl-big" id="pl-big" aria-label="Play video"><i class="fa-solid fa-play"></i></button>' +
      '<div class="pl-err" id="pl-err" hidden><i class="fa-solid fa-triangle-exclamation fa-2x"></i><b>This video couldn\'t be played</b><span>The demo clip failed to load. Check your connection.</span><button class="btn-v btn-grad sm" id="pl-retry">Try again</button></div></div>' +
      '<div class="pl-ctrl"><input type="range" class="rng" id="pl-seek" min="0" max="1000" value="0" aria-label="Seek"><div class="pl-row">' +
      '<button class="icon-btn sm" id="pl-play" aria-label="Play"><i class="fa-solid fa-play"></i></button><button class="icon-btn sm" id="pl-back" aria-label="Back 10 seconds"><i class="fa-solid fa-rotate-left"></i></button><button class="icon-btn sm" id="pl-fwd" aria-label="Forward 10 seconds"><i class="fa-solid fa-rotate-right"></i></button><span class="time" id="pl-time">0:00 / 0:00</span><span class="sp"></span>' +
      '<button class="icon-btn sm" id="pl-mute" aria-label="Mute"><i class="fa-solid fa-volume-high"></i></button><input type="range" class="rng vol" id="pl-vol" min="0" max="100" value="80" aria-label="Volume"><button class="btn-v btn-glass sm" id="pl-speed" aria-label="Playback speed">1×</button><button class="icon-btn sm" id="pl-full" aria-label="Fullscreen"><i class="fa-solid fa-expand"></i></button></div></div>' +
      '<div class="pl-meta"><span class="grow" id="pl-meta"></span><button class="btn-v btn-glass sm" id="pl-prev"><i class="fa-solid fa-backward-step"></i>Prev</button><button class="btn-v btn-glass sm" id="pl-next">Next<i class="fa-solid fa-forward-step"></i></button></div></div>';
    document.body.appendChild(el); this.el = el; this.built = true;
    var self = this, v = $('#pl-video');
    var set = function (sel, fn) { $(sel).addEventListener('click', fn); };
    set('#pl-close', function () { self.close(); }); set('#pl-big', function () { self.toggle(); }); set('#pl-play', function () { self.toggle(); });
    v.addEventListener('click', function () { self.toggle(); });
    set('#pl-back', function () { v.currentTime = Math.max(0, v.currentTime - 10); }); set('#pl-fwd', function () { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); });
    set('#pl-mute', function () { v.muted = !v.muted; self.vol(); });
    set('#pl-speed', function () { var s = [1, 1.25, 1.5, 2, .5], k = s.indexOf(v.playbackRate); v.playbackRate = s[(k + 1) % s.length]; this.textContent = v.playbackRate + '×'; });
    set('#pl-full', function () { var s = $('#pl-screen'); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen().catch(function () { Toast.show('Fullscreen is not available here', { type: 'error' }); }); else Toast.show('Fullscreen is not supported on this device', { type: 'error' }); });
    set('#pl-fav', function () { V.toggleFav([self.cur().id]); self.meta(); });
    set('#pl-prev', function () { self.step(-1); }); set('#pl-next', function () { self.step(1); }); set('#pl-retry', function () { self.load(); });
    $('#pl-seek').addEventListener('input', function () { if (v.duration) v.currentTime = this.value / 1000 * v.duration; this.style.setProperty('--p', this.value / 10 + '%'); });
    $('#pl-vol').addEventListener('input', function () { v.volume = this.value / 100; v.muted = false; self.vol(); });
    v.addEventListener('timeupdate', function () { self.time(); });
    v.addEventListener('loadedmetadata', function () { self.time(); });
    v.addEventListener('play', function () { el.classList.add('playing'); $('#pl-play').firstChild.className = 'fa-solid fa-pause'; $('#pl-play').setAttribute('aria-label', 'Pause'); });
    v.addEventListener('pause', function () { el.classList.remove('playing'); $('#pl-play').firstChild.className = 'fa-solid fa-play'; $('#pl-play').setAttribute('aria-label', 'Play'); });
    v.addEventListener('ended', function () { if (self.i < self.list.length - 1) self.step(1); });
    v.addEventListener('error', function () { if (v.getAttribute('src')) $('#pl-err').hidden = false; });
    el.addEventListener('mousedown', function (e) { if (e.target === el) self.close(); });
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('show') || modalOpen()) return;
      var tag = document.activeElement.tagName;
      if (e.key === 'Escape') { if (!document.fullscreenElement) self.close(); }
      else if (e.key === 'k' || (e.key === ' ' && !/BUTTON|INPUT/.test(tag))) { e.preventDefault(); self.toggle(); }
      else if (e.key === 'ArrowRight' && tag !== 'INPUT') v.currentTime += 5;
      else if (e.key === 'ArrowLeft' && tag !== 'INPUT') v.currentTime -= 5;
      else if (e.key === 'm' || e.key === 'M') { v.muted = !v.muted; self.vol(); }
      else if (e.key === 'f' || e.key === 'F') $('#pl-full').click();
      else if (e.key === 'Tab') { var f = Array.from(el.querySelectorAll('button:not([hidden]),input')).filter(function (x) { return x.offsetParent; }); var a = f[0], b = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } }
    });
  };
  Player.cur = function () { return V.item(this.list[this.i]); };
  Player.open = function (list, i) {
    if (!this.built) this.build();
    this.list = list.map(function (x) { return x.id; }); this.i = i || 0; this.opener = document.activeElement;
    document.body.classList.add('no-scroll'); this.el.classList.add('show'); this.load(); $('#pl-close').focus();
  };
  Player.load = function () {
    var it = this.cur(), v = $('#pl-video'); if (!it) return this.close();
    $('#pl-err').hidden = true; $('#pl-title').textContent = it.name;
    v.poster = V.thumb(it) || ''; v.src = V.clip(it); v.playbackRate = 1; $('#pl-speed').textContent = '1×';
    $('#pl-seek').value = 0; $('#pl-seek').style.setProperty('--p', '0%');
    this.meta(); this.vol(); V.view(it.id);
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { /* autoplay blocked: user presses play */ });
  };
  Player.meta = function () {
    var it = this.cur(); if (!it) return;
    $('#pl-meta').innerHTML = '<b class="fw-500" style="color:var(--text)">' + esc(it.name) + '</b> · ' + V.size(it.size) + ' · ' + V.fmtDate(it.date) + '<br><small>Demo preview clip — this UI demo doesn\'t store your video files.</small>';
    var f = $('#pl-fav'); f.firstChild.className = 'fa-' + (it.fav ? 'solid' : 'regular') + ' fa-heart'; f.style.color = it.fav ? 'var(--danger)' : ''; f.setAttribute('aria-pressed', !!it.fav);
    $('#pl-prev').disabled = this.i === 0; $('#pl-next').disabled = this.i === this.list.length - 1;
  };
  Player.toggle = function () { var v = $('#pl-video'); if (v.paused) { var p = v.play(); p && p.catch && p.catch(function () {}); } else v.pause(); };
  Player.time = function () {
    var v = $('#pl-video'), d = v.duration || 0;
    $('#pl-time').textContent = V.dur(v.currentTime) + ' / ' + V.dur(d);
    var pct = d ? v.currentTime / d * 1000 : 0; $('#pl-seek').value = pct; $('#pl-seek').style.setProperty('--p', pct / 10 + '%');
  };
  Player.vol = function () {
    var v = $('#pl-video'); $('#pl-mute').firstChild.className = 'fa-solid ' + (v.muted || v.volume === 0 ? 'fa-volume-xmark' : 'fa-volume-high');
    $('#pl-vol').value = v.muted ? 0 : v.volume * 100; $('#pl-vol').style.setProperty('--p', $('#pl-vol').value + '%');
  };
  Player.step = function (d) { var j = this.i + d; if (j < 0 || j >= this.list.length) return; this.i = j; this.load(); };
  Player.close = function () {
    var v = $('#pl-video'); v.pause(); v.removeAttribute('src'); v.load();
    if (document.fullscreenElement) document.exitFullscreen();
    this.el.classList.remove('show', 'playing'); unlockScroll(); try { this.opener && this.opener.focus(); } catch (e) {}
  };

  I.open = function (list, i, o) {
    var it = list[i]; if (!it) return;
    if (o && o.player && it.type === 'video') { var vids = list.filter(function (x) { return x.type === 'video'; }); Player.open(vids, vids.indexOf(it)); }
    else Viewer.open(list, i);
  };

  /* ---------- story (memories) ---------- */
  var Story = I.Story = { built: false, ids: [], i: 0, timer: null, paused: false };
  Story.build = function () {
    var el = document.createElement('div'); el.className = 'story'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Memory story');
    el.innerHTML = '<div class="story-card"><div class="sbg" id="st-bg"></div><div class="story-bars" id="st-bars"></div><div class="story-head"><div class="grow"><b id="st-title"></b><br><small id="st-sub"></small></div><button class="vbtn" id="st-pause" aria-label="Pause story"><i class="fa-solid fa-pause"></i></button><button class="vbtn" id="st-close" aria-label="Close story"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<button class="story-tap l" id="st-prev" aria-label="Previous memory"></button><button class="story-tap r" id="st-next" aria-label="Next memory"></button><div class="story-cap"><h4 id="st-cap"></h4><p id="st-date"></p></div></div>';
    document.body.appendChild(el); this.el = el; this.built = true; var self = this;
    $('#st-close').onclick = function () { self.close(); }; $('#st-prev').onclick = function () { self.go(-1); }; $('#st-next').onclick = function () { self.go(1); };
    $('#st-pause').onclick = function () { self.pause(!self.paused); };
    I.swipe(el, { left: function () { self.go(1); }, right: function () { self.go(-1); }, down: function () { self.close(); } });
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('show')) return;
      if (e.key === 'Escape') self.close(); else if (e.key === 'ArrowRight') self.go(1); else if (e.key === 'ArrowLeft') self.go(-1); else if (e.key === ' ') { e.preventDefault(); self.pause(!self.paused); }
    });
  };
  Story.open = function (o) {
    if (!this.built) this.build();
    this.ids = o.items.map(function (x) { return x.id; }); this.title = o.title; this.i = 0; this.paused = false; this.opener = document.activeElement;
    $('#st-title').textContent = o.title; $('#st-sub').textContent = this.ids.length + ' memories';
    $('#st-bars').innerHTML = this.ids.map(function () { return '<i><b></b></i>'; }).join('');
    document.body.classList.add('no-scroll'); this.el.classList.add('show'); this.el.classList.remove('paused'); this.show(); $('#st-close').focus();
  };
  Story.show = function () {
    var it = V.item(this.ids[this.i]), self = this; if (!it) return this.close();
    $('#st-bg').innerHTML = '<div class="ph" style="--m:' + it.m + '">' + V.img(it, true) + '</div>';
    $('#st-cap').textContent = it.name; $('#st-date').textContent = V.fmtDate(it.date, true);
    Array.from($('#st-bars').children).forEach(function (b, k) { b.className = k < self.i ? 'done' : k === self.i ? 'run' : ''; b.style.setProperty('--dur', '4.5s'); var s = b.firstChild; s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; });
    clearTimeout(this.timer); this.left = 4500; this.started = Date.now();
    if (!this.paused) this.timer = setTimeout(function () { self.go(1); }, this.left);
  };
  Story.pause = function (p) {
    this.paused = p; this.el.classList.toggle('paused', p); var self = this;
    $('#st-pause').firstChild.className = 'fa-solid ' + (p ? 'fa-play' : 'fa-pause'); $('#st-pause').setAttribute('aria-label', p ? 'Resume story' : 'Pause story');
    clearTimeout(this.timer);
    if (p) this.left = Math.max(300, this.left - (Date.now() - this.started));
    else { this.started = Date.now(); this.timer = setTimeout(function () { self.go(1); }, this.left); }
  };
  Story.go = function (d) {
    var j = this.i + d;
    if (j >= this.ids.length) { this.close(); Toast.show('That was your story ✨', { icon: 'fa-wand-magic-sparkles' }); return; }
    if (j < 0) j = 0; this.i = j; this.show();
  };
  Story.close = function () { clearTimeout(this.timer); this.el.classList.remove('show'); unlockScroll(); try { this.opener && this.opener.focus(); } catch (e) {} };

  /* ---------- uploader (simulated: nothing leaves the browser) ---------- */
  function baseName(n) { return n.replace(/\.[^.]+$/, ''); }
  function readImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var s = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res({ thumb: c.toDataURL('image/jpeg', .72), w: img.naturalWidth, h: img.naturalHeight });
        } catch (e) { rej(e); } URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('unreadable')); };
      img.src = url;
    });
  }
  function readVideo(file) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), v = document.createElement('video'), done = false;
      var fin = function (o) { if (done) return; done = true; URL.revokeObjectURL(url); res(o); };
      v.muted = true; v.preload = 'metadata'; v.playsInline = true;
      v.onloadedmetadata = function () { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
      v.onseeked = function () {
        try { var s = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fin({ thumb: c.toDataURL('image/jpeg', .7), w: v.videoWidth, h: v.videoHeight, duration: v.duration }); }
        catch (e) { fin({ w: v.videoWidth || 1920, h: v.videoHeight || 1080, duration: v.duration || 0 }); }
      };
      v.onerror = function () { fin({ w: 1920, h: 1080, duration: 0 }); };
      setTimeout(function () { fin({ w: v.videoWidth || 1920, h: v.videoHeight || 1080, duration: v.duration || 0 }); }, 5000);
      v.src = url;
    });
  }

  function Uploader(o) {
    this.o = o; this.rows = []; var self = this, drop = o.drop, input = o.input;
    drop.addEventListener('click', function (e) { if (e.target === input || e.target.closest('a')) return; input.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { self.add(e.dataTransfer.files); });
    input.addEventListener('change', function () { self.add(input.files); input.value = ''; });
    o.list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-u]'); if (!b) return;
      var row = self.rows.filter(function (r) { return r.id === b.closest('.up-row').dataset.id; })[0]; if (!row) return;
      var a = b.dataset.u;
      if (a === 'cancel') { clearInterval(row.timer); row.status = 'cancelled'; row.msg = 'Cancelled'; self.paint(row); }
      else if (a === 'skip') { row.status = 'cancelled'; row.msg = 'Skipped duplicate'; self.paint(row); }
      else if (a === 'keep') self.start(row);
      else if (a === 'dismiss') self.remove(row);
    });
  }
  Uploader.prototype.add = function (files) {
    var self = this, arr = Array.from(files || []); if (!arr.length) return;
    var bad = 0;
    arr.forEach(function (f) {
      if (!/^(image|video)\//.test(f.type)) { bad++; self.reject(f, 'Not a photo or video — only photos and videos are accepted'); return; }
      self.enqueue(f);
    });
    if (bad) Toast.show(bad + ' file' + (bad > 1 ? 's were' : ' was') + ' skipped. Only photos and videos are supported.', { type: 'error' });
    this.changed();
  };
  Uploader.prototype.reject = function (f, msg) {
    var row = { id: 'r' + Math.random().toString(36).slice(2), file: f, name: f.name, size: f.size, type: 'x', status: 'error', msg: msg, pct: 0 };
    this.rows.unshift(row); this.build(row);
  };
  Uploader.prototype.enqueue = function (f) {
    var type = f.type.indexOf('video') === 0 ? 'video' : 'photo', key = type + '|' + baseName(f.name) + '|' + f.size;
    var row = { id: 'r' + Math.random().toString(36).slice(2), file: f, name: f.name, size: f.size, type: type, status: 'queued', pct: 0, key: key };
    var dup = V.all().some(function (x) { return x.type + '|' + x.name + '|' + x.size === key; }) || this.rows.some(function (r) { return r.key === key && (r.status === 'uploading' || r.status === 'done' || r.status === 'dup'); });
    this.rows.unshift(row); this.build(row);
    if (dup) { row.status = 'dup'; row.msg = 'Possible duplicate — an item with the same name and size already exists'; this.paint(row); }
    else this.start(row);
  };
  Uploader.prototype.build = function (row) {
    var el = document.createElement('div'); el.className = 'up-row'; el.dataset.id = row.id; row.el = el;
    var th = row.type === 'photo' ? '<img alt="Preview of ' + esc(row.name) + '" src="' + (row.url = URL.createObjectURL(row.file)) + '">' : row.type === 'video' ? '<video muted preload="metadata" aria-hidden="true" src="' + (row.url = URL.createObjectURL(row.file)) + '#t=0.5"></video>' : '<i class="fa-solid fa-file-circle-xmark"></i>';
    el.innerHTML = '<div class="upth">' + th + '</div><div style="min-width:0"><div class="nm truncate">' + esc(row.name) + ' <span class="muted fw-normal t-xs">· ' + V.size(row.size) + '</span></div><div class="st"></div><div class="pbar" role="progressbar" aria-label="Progress for ' + esc(row.name) + '" aria-valuemin="0" aria-valuemax="100"><span></span></div></div><div class="ua"></div>';
    this.o.list.prepend(el); this.paint(row);
  };
  Uploader.prototype.paint = function (row) {
    var el = row.el, st = row.status, bar = el.querySelector('.pbar');
    el.className = 'up-row ' + (st === 'dup' ? 'dup' : st === 'done' ? 'done' : st === 'error' ? 'error' : '');
    var txt = { queued: 'Waiting…', uploading: 'Processing locally… ' + Math.round(row.pct) + '%', saving: 'Creating preview…', done: row.msg || 'Added to your demo library', error: row.msg || 'Something went wrong', cancelled: row.msg || 'Cancelled', dup: row.msg }[st];
    var ico = { done: 'fa-circle-check', error: 'fa-circle-exclamation', dup: 'fa-triangle-exclamation', cancelled: 'fa-ban' }[st];
    el.querySelector('.st').innerHTML = (ico ? '<i class="fa-solid ' + ico + '"></i>' : '') + '<span>' + esc(txt) + '</span>';
    bar.hidden = !(st === 'uploading' || st === 'saving'); bar.firstChild.style.width = row.pct + '%'; bar.setAttribute('aria-valuenow', Math.round(row.pct));
    el.querySelector('.ua').innerHTML = st === 'uploading' ? '<button class="icon-btn sm" data-u="cancel" aria-label="Cancel ' + esc(row.name) + '"><i class="fa-solid fa-xmark"></i></button>' :
      st === 'dup' ? '<button class="btn-v btn-glass sm" data-u="skip">Skip</button><button class="btn-v btn-soft sm" data-u="keep">Keep both</button>' :
      (st === 'done' || st === 'error' || st === 'cancelled') ? '<button class="icon-btn sm" data-u="dismiss" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button>' : '';
  };
  Uploader.prototype.start = function (row) {
    var self = this; row.status = 'uploading'; row.pct = 0; this.paint(row); this.changed();
    row.timer = setInterval(function () {
      row.pct = Math.min(100, row.pct + 4 + Math.random() * 11);
      if (row.pct >= 100) { clearInterval(row.timer); row.status = 'saving'; self.paint(row); self.finish(row); } else self.paint(row);
    }, 150);
  };
  Uploader.prototype.finish = function (row) {
    var self = this, f = row.file;
    var p = row.type === 'photo' ? readImage(f) : readVideo(f);
    p.then(function (r) {
      var it = { id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), type: row.type, name: baseName(f.name), size: f.size, date: f.lastModified || Date.now(), uploadedAt: Date.now(), albums: [], fav: false, vault: false, trashedAt: null, viewedAt: null, views: 0, local: true, m: Math.floor(20 + Math.random() * 60), w: r.w || 1600, h: r.h || 1200, thumb: r.thumb || null, duration: r.duration || 0, clip: Math.round(Math.random()) };
      if (!V.add(it)) { V.state.items = V.state.items.filter(function (x) { return x.id !== it.id; }); row.status = 'error'; row.msg = 'Browser storage is full — remove items to make space'; }
      else { row.status = 'done'; row.pct = 100; V.log('Added <b>' + esc(it.name) + '</b> to the demo library', 'fa-cloud-arrow-up'); if (self.o.onDone) self.o.onDone(it); }
    }).catch(function () { row.status = 'error'; row.msg = 'This file couldn\'t be read — it may be corrupted'; })
      .then(function () { self.paint(row); self.changed(); self.batch(); });
  };
  Uploader.prototype.batch = function () {
    var pending = this.rows.filter(function (r) { return r.status === 'uploading' || r.status === 'saving' || r.status === 'queued'; }).length;
    if (pending) return;
    var n = this.rows.filter(function (r) { return r.status === 'done' && !r.counted; });
    if (n.length) { n.forEach(function (r) { r.counted = true; }); V.notify('<b>' + n.length + ' item' + (n.length > 1 ? 's were' : ' was') + '</b> added to your demo library', 'fa-cloud-arrow-up', 'photos.html'); UI.renderNotifs && UI.renderNotifs(); Toast.show(n.length + ' item' + (n.length > 1 ? 's' : '') + ' added to your demo library', { type: 'success' }); }
  };
  Uploader.prototype.remove = function (row) { clearInterval(row.timer); if (row.url) URL.revokeObjectURL(row.url); row.el.remove(); this.rows = this.rows.filter(function (r) { return r !== row; }); this.changed(); };
  Uploader.prototype.clearFinished = function () { var self = this; this.rows.slice().forEach(function (r) { if (/done|error|cancelled/.test(r.status)) self.remove(r); }); };
  Uploader.prototype.changed = function () {
    var c = { active: 0, done: 0, failed: 0, total: this.rows.length };
    this.rows.forEach(function (r) { if (/uploading|saving|queued|dup/.test(r.status)) c.active++; else if (r.status === 'done') c.done++; else c.failed++; });
    if (this.o.onChange) this.o.onChange(c);
  };
  I.Uploader = Uploader;

  Pages.uploads = function () {
    var up = new Uploader({
      drop: $('#drop'), input: $('#file'), list: $('#up-list'),
      onChange: function (c) {
        $('#up-empty').hidden = c.total > 0; $('#up-tools').hidden = c.total === 0;
        $('#up-summary').textContent = c.active + ' in progress · ' + c.done + ' added · ' + c.failed + ' skipped or failed';
      }, onDone: function () { hist(); }
    });
    $('#up-clear').onclick = function () { up.clearFinished(); };
    function hist() {
      var list = V.all().filter(function (x) { return x.local; }).sort(function (a, b) { return b.uploadedAt - a.uploadedAt; }).slice(0, 8);
      $('#up-hist').innerHTML = list.length ? list.map(function (x) {
        return '<a class="thumb" href="' + (x.type === 'video' ? 'videos.html' : 'photos.html') + '" aria-label="' + esc(x.name) + '"><div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div></a>';
      }).join('') : UI.empty('fa-image', 'Nothing added yet', 'Photos and videos you add from this device will show up here.');
      if (!list.length) $('#up-hist').style.display = 'block'; else $('#up-hist').style.display = '';
    }
    hist(); V.on(hist);
    $('#browse').addEventListener('click', function (e) { e.stopPropagation(); $('#file').click(); });
  };
})();
