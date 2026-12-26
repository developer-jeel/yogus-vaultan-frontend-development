/* Yogu's Vault — gallery rendering + gallery-style pages
   (photos, videos, albums, album, favorites, recent, memories, vault, search, trash) */
(function () {
  'use strict';
  var V = window.V, UI = window.UI, I = window.Inter, Toast = UI.Toast, esc = V.esc, Pages = window.Pages = window.Pages || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var G = window.G = {};

  /* ---------- shared renderers ---------- */
  G.groups = function (list, key) {
    var out = [], last = null;
    list.forEach(function (x) {
      var k = V.dayKey(x[key]);
      if (!last || last.k !== k) { last = { k: k, label: V.dayLabel(x[key]), items: [] }; out.push(last); }
      last.items.push(x);
    });
    return out;
  };
  function favBtn(it) { return '<button class="fav-btn' + (it.fav ? ' on' : '') + '" data-act="fav" aria-pressed="' + !!it.fav + '" aria-label="' + (it.fav ? 'Remove ' : 'Add ') + esc(it.name) + (it.fav ? ' from' : ' to') + ' favorites"><i class="fa-' + (it.fav ? 'solid' : 'regular') + ' fa-heart"></i></button>'; }
  function chkBtn(it, on) { return '<button class="chk" data-act="sel" aria-pressed="' + on + '" aria-label="Select ' + esc(it.name) + '"><i class="fa-solid fa-check"></i></button>'; }
  G.card = function (it, sel) {
    var on = sel && sel.has(it.id), vid = it.type === 'video';
    return '<div class="mcard' + (on ? ' selected' : '') + '" data-id="' + it.id + '" tabindex="0" role="button" aria-label="Open ' + esc(it.name) + '"><div class="ph" style="--ar:' + (vid ? '16/9' : it.w + '/' + it.h) + ';--m:' + it.m + '">' + V.img(it) +
      (vid ? '<span class="vplay"><i class="fa-solid fa-play"></i></span><span class="vbadge"><i class="fa-solid fa-video"></i> ' + V.dur(it.duration) + '</span>' : '') + '</div>' + chkBtn(it, on) + favBtn(it) +
      '<div class="mcap"><b>' + esc(it.name) + '</b><span>' + V.fmtDate(it.date) + ' · ' + V.size(it.size) + '</span></div></div>';
  };
  G.vcard = function (it, sel) {
    var on = sel && sel.has(it.id);
    return '<article class="vcard glass' + (on ? ' selected' : '') + '" data-id="' + it.id + '" tabindex="0" role="button" aria-label="Play ' + esc(it.name) + '"><div class="ph" style="--ar:16/9;--m:' + it.m + '">' + V.img(it) + '<span class="vplay"><i class="fa-solid fa-play"></i></span><span class="dur">' + V.dur(it.duration) + '</span></div>' + chkBtn(it, on) + favBtn(it) +
      '<div class="vinfo"><div class="tt"><b class="truncate">' + esc(it.name) + '</b><small>' + V.size(it.size) + ' · ' + V.fmtDate(it.date) + '</small></div></div></article>';
  };
  G.row = function (it, sel) {
    var on = sel && sel.has(it.id);
    return '<div class="lrow' + (on ? ' selected' : '') + '" data-id="' + it.id + '" tabindex="0" role="button" aria-label="Open ' + esc(it.name) + '"><button class="lchk" data-act="sel" aria-pressed="' + on + '" aria-label="Select ' + esc(it.name) + '"><i class="fa-solid fa-check"></i></button><div class="ph" style="--m:' + it.m + '">' + V.img(it) + '</div><div class="nm truncate">' + esc(it.name) + '<small>' + (it.type === 'video' ? V.dur(it.duration) + ' video' : it.w + ' × ' + it.h) + '</small></div><span class="meta hide-md">' + V.fmtDate(it.date) + '</span><span class="meta hide-md">' + V.size(it.size) + '</span><span class="meta">' + (it.type === 'video' ? 'Video' : 'Photo') + '</span><button class="lfav' + (it.fav ? ' on' : '') + '" data-act="fav" aria-label="Toggle favorite for ' + esc(it.name) + '" aria-pressed="' + !!it.fav + '"><i class="fa-' + (it.fav ? 'solid' : 'regular') + ' fa-heart"></i></button></div>';
  };
  G.render = function (el, list, o) {
    o = o || {}; var sel = o.sel, vid = o.layout === 'video';
    el.setAttribute('data-gr', '');
    if (!list.length) { el._groups = null; el.innerHTML = o.empty || ''; return; }
    var inner = function (items) {
      if (vid) return '<div class="vgrid">' + items.map(function (x) { return G.vcard(x, sel); }).join('') + '</div>';
      if (o.view === 'list') return '<div class="lgrid">' + items.map(function (x) { return G.row(x, sel); }).join('') + '</div>';
      return '<div class="mgrid">' + items.map(function (x) { return G.card(x, sel); }).join('') + '</div>';
    };
    if (o.group) {
      var gs = G.groups(list, o.key || 'date'); el._groups = gs;
      el.innerHTML = gs.map(function (g, i) {
        return '<section class="grp"><div class="grp-head"><h4>' + g.label + '</h4><span>' + g.items.length + ' item' + (g.items.length > 1 ? 's' : '') + '</span>' + (sel ? '<button class="chip gsel" data-gsel="' + i + '">Select all</button>' : '') + '</div>' + inner(g.items) + '</section>';
      }).join('');
    } else { el._groups = null; el.innerHTML = inner(list); }
  };
  G.sync = function (sel) {
    document.querySelectorAll('[data-gr]').forEach(function (el) {
      el.querySelectorAll('[data-id]').forEach(function (c) {
        var on = sel.has(c.dataset.id); c.classList.toggle('selected', on);
        var b = c.querySelector('[data-act=sel]'); if (b) b.setAttribute('aria-pressed', on);
      });
      (el._groups || []).forEach(function (g, i) {
        var b = el.querySelector('[data-gsel="' + i + '"]'); if (b) b.textContent = g.items.every(function (x) { return sel.has(x.id); }) ? 'Deselect' : 'Select all';
      });
    });
  };
  G.bind = function (el, ctx) {
    el.setAttribute('data-gr', '');
    el.addEventListener('click', function (e) {
      var gs = e.target.closest('[data-gsel]');
      if (gs && ctx.sel) { var g = el._groups[+gs.dataset.gsel], ids = g.items.map(function (x) { return x.id; }); ctx.sel.addMany(ids, !ids.every(function (i) { return ctx.sel.has(i); })); return; }
      var c = e.target.closest('[data-id]'); if (!c || !el.contains(c)) return;
      var id = c.dataset.id, act = (e.target.closest('[data-act]') || {}).dataset;
      if (act && act.act === 'fav') { e.stopPropagation(); V.toggleFav([id]); return; }
      if (act && act.act === 'sel' && ctx.sel) { ctx.sel.toggle(id); return; }
      if (ctx.sel && (ctx.sel.size || document.body.classList.contains('select-mode'))) { ctx.sel.toggle(id); return; }
      var list = ctx.list(), i = list.map(function (x) { return x.id; }).indexOf(id);
      if (i >= 0) I.open(list, i, { player: ctx.player });
    });
    el.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-id]')) { e.preventDefault(); e.target.click(); }
    });
  };
  G.chips = function (el, opts, val, cb) {
    var draw = function () { el.innerHTML = opts.map(function (o) { return '<button class="chip' + (o[0] === val ? ' active' : '') + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === val) + '">' + (o[2] ? '<i class="fa-solid ' + o[2] + '"></i>' : '') + o[1] + '</button>'; }).join(''); };
    draw(); el.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; val = b.dataset.v; draw(); cb(val); });
    return { set: function (v) { val = v; draw(); } };
  };
  G.selectBtn = function (btn, sel) {
    btn.addEventListener('click', function () {
      var on = !document.body.classList.contains('select-mode'); sel.mode(on);
      btn.innerHTML = on ? '<i class="fa-solid fa-check"></i>Done' : '<i class="fa-regular fa-square-check"></i>Select'; btn.setAttribute('aria-pressed', on);
    });
  };
  G.trash = function (ids) {
    ids = [].concat(ids); V.trash(ids);
    Toast.show('Moved <b>' + ids.length + '</b> item' + (ids.length > 1 ? 's' : '') + ' to trash', { icon: 'fa-trash-can', action: { label: 'Undo', fn: function () { V.restore(ids); Toast.show('Restored', { type: 'success' }); } } });
  };
  var A = G.A = {
    fav: function () { return { k: 'fav', icon: 'fa-heart', label: 'Favorite', fn: function (ids, s) { var on = V.toggleFav(ids); Toast.show(on ? 'Added to favorites' : 'Removed from favorites', { icon: 'fa-heart' }); s.clear(); } }; },
    unfav: function () { return { k: 'unfav', icon: 'fa-heart-crack', label: 'Remove', fn: function (ids, s) { V.patch(ids, { fav: false }); Toast.show('Removed from favorites', { action: { label: 'Undo', fn: function () { V.patch(ids, { fav: true }); } } }); s.clear(); } }; },
    album: function () { return { k: 'album', icon: 'fa-layer-group', label: 'Add to album', fn: function (ids, s) { UI.pickAlbum().then(function (a) { if (a) { V.addToAlbum(ids, a); Toast.show('Added to <b>' + esc(V.album(a).name) + '</b>', { type: 'success' }); s.clear(); } }); } }; },
    vault: function () { return { k: 'vault', icon: 'fa-lock', label: 'Move to vault', fn: function (ids, s) { V.patch(ids, { vault: true }); Toast.show('Moved to your private vault', { icon: 'fa-lock', action: { label: 'Undo', fn: function () { V.patch(ids, { vault: false }); } } }); s.clear(); } }; },
    unvault: function () { return { k: 'unvault', icon: 'fa-lock-open', label: 'Remove from vault', fn: function (ids, s) { V.patch(ids, { vault: false }); Toast.show('Moved back to your library', { action: { label: 'Undo', fn: function () { V.patch(ids, { vault: true }); } } }); s.clear(); } }; },
    trash: function () { return { k: 'trash', icon: 'fa-trash-can', label: 'Trash', danger: true, fn: function (ids, s) { G.trash(ids); s.clear(); } }; }
  };
  G.std = function () { return [A.fav(), A.album(), A.vault(), A.trash()]; };
  G.sel = function (actions) { var s = new I.Sel({ actions: actions, onSync: function () { G.sync(s); } }); return s; };

  G.onThisDay = function () {
    var n = new Date(), y = n.getFullYear(), t = new Date(y, n.getMonth(), n.getDate()).getTime();
    return V.active().filter(function (x) {
      var d = new Date(x.date); if (d.getFullYear() >= y) return false;
      return Math.abs(new Date(y, d.getMonth(), d.getDate()).getTime() - t) <= 3 * V.DAY;
    }).sort(function (a, b) { return b.date - a.date; });
  };
  G.albumCard = function (a, menu) {
    var its = V.byDate(V.albumItems(a.id)), cover = V.albumCover(a), rest = its.filter(function (x) { return !cover || x.id !== cover.id; });
    var layers = [cover, rest[0], rest[1]].map(function (x, i) {
      return '<div class="layer l' + (i + 1) + '"><div class="ph" style="--m:' + (x ? x.m : 30 + i * 15) + '">' + (x ? V.img(x) : '<i class="fa-solid fa-image ph-ico"></i>') + '</div></div>';
    }).reverse().join('');
    return '<article class="acard glass" data-id="' + a.id + '" tabindex="0" role="link" aria-label="Open album ' + esc(a.name) + '">' +
      (menu ? '<div class="amenu dd"><button class="icon-btn sm" data-dd-toggle aria-label="Options for ' + esc(a.name) + '" aria-haspopup="true" aria-expanded="false"><i class="fa-solid fa-ellipsis"></i></button><div class="dd-menu glass-strong"><button class="dd-item" data-a="open"><i class="fa-solid fa-folder-open"></i>Open</button><button class="dd-item" data-a="rename"><i class="fa-solid fa-pen"></i>Rename</button><button class="dd-item" data-a="delete" style="color:var(--danger)"><i class="fa-solid fa-trash-can"></i>Delete</button></div></div>' : '') +
      '<div class="stack">' + layers + '</div><h4 class="truncate">' + esc(a.name) + '</h4><div class="ameta">' + its.length + ' item' + (its.length === 1 ? '' : 's') + (a.desc ? ' · ' + esc(a.desc) : '') + '</div></article>';
  };
  function sortList(list, s) {
    var f = { new: function (a, b) { return b.date - a.date; }, old: function (a, b) { return a.date - b.date; }, big: function (a, b) { return b.size - a.size; }, name: function (a, b) { return a.name.localeCompare(b.name); }, long: function (a, b) { return (b.duration || 0) - (a.duration || 0); } }[s] || function () { return 0; };
    return list.slice().sort(f);
  }

  /* ---------- PHOTOS ---------- */
  Pages.photos = function () {
    var st = { q: '', f: 'all', sort: 'new', album: '', view: localStorage.getItem('vaultan:view') || 'grid' };
    var grid = $('#grid'), sel = G.sel(G.std());
    $('#album-f').innerHTML = '<option value="">All albums</option>' + V.state.albums.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('');
    function list() {
      var l = V.photos(), now = Date.now();
      if (st.q) l = l.filter(function (x) { return x.name.toLowerCase().indexOf(st.q) >= 0; });
      if (st.f === 'fav') l = l.filter(function (x) { return x.fav; });
      if (st.f === 'land') l = l.filter(function (x) { return x.w > x.h; });
      if (st.f === 'port') l = l.filter(function (x) { return x.h > x.w; });
      if (st.f === '30') l = l.filter(function (x) { return now - x.date < 30 * V.DAY; });
      if (st.album) l = l.filter(function (x) { return x.albums.indexOf(st.album) >= 0; });
      return sortList(l, st.sort);
    }
    function render() {
      var all = V.photos(), l = list(); sel.prune(l.map(function (x) { return x.id; }));
      $('#count').innerHTML = '<b>' + l.length + '</b> of ' + all.length + ' photos';
      var empty = !all.length ? UI.empty('fa-image', 'No photos yet', 'Add your first photos and they will appear here, grouped by date.', '<a class="btn-v btn-grad mt-2" href="uploads.html"><i class="fa-solid fa-arrow-up-from-bracket"></i>Upload photos</a>')
        : UI.empty('fa-magnifying-glass', 'No photos match', 'Try a different search or clear the filters.', '<button class="btn-v btn-glass mt-2" data-reset><i class="fa-solid fa-rotate-left"></i>Clear filters</button>');
      G.render(grid, l, { view: st.view, group: st.sort === 'new' || st.sort === 'old', sel: sel, empty: empty }); G.sync(sel);
      document.querySelectorAll('#view button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === st.view); b.setAttribute('aria-pressed', b.dataset.v === st.view); });
    }
    G.bind(grid, { list: list, sel: sel });
    grid.addEventListener('click', function (e) { if (e.target.closest('[data-reset]')) { st.q = ''; st.f = 'all'; st.album = ''; $('#q').value = ''; $('#album-f').value = ''; chips.set('all'); render(); } });
    var chips = G.chips($('#chips'), [['all', 'All'], ['fav', 'Favorites', 'fa-heart'], ['30', 'Last 30 days'], ['land', 'Landscape'], ['port', 'Portrait']], 'all', function (v) { st.f = v; render(); });
    $('#q').addEventListener('input', function () { st.q = this.value.trim().toLowerCase(); render(); });
    $('#sort').addEventListener('change', function () { st.sort = this.value; render(); });
    $('#album-f').addEventListener('change', function () { st.album = this.value; render(); });
    $('#view').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; st.view = b.dataset.v; localStorage.setItem('vaultan:view', st.view); render(); });
    G.selectBtn($('#sel-mode'), sel);
    $('#slideshow').addEventListener('click', function () { var l = list(); if (!l.length) return Toast.show('No photos to play', { type: 'error' }); I.Viewer.open(l, 0); I.Viewer.toggleSlide(); });
    render(); V.on(render);
  };

  /* ---------- VIDEOS ---------- */
  Pages.videos = function () {
    var st = { q: '', f: 'all', sort: 'new' }, grid = $('#vgrid'), sel = G.sel(G.std());
    function list() {
      var l = V.videos();
      if (st.q) l = l.filter(function (x) { return x.name.toLowerCase().indexOf(st.q) >= 0; });
      if (st.f === 'fav') l = l.filter(function (x) { return x.fav; });
      if (st.f === 'short') l = l.filter(function (x) { return x.duration < 120; });
      if (st.f === 'mid') l = l.filter(function (x) { return x.duration >= 120 && x.duration <= 300; });
      if (st.f === 'long') l = l.filter(function (x) { return x.duration > 300; });
      return sortList(l, st.sort);
    }
    function recent() { return V.videos().filter(function (x) { return x.viewedAt; }).sort(function (a, b) { return b.viewedAt - a.viewedAt; }).slice(0, 8); }
    function featured() { var l = V.byDate(V.videos()); return l[0]; }
    function render() {
      var all = V.videos(), f = featured(), l = list(); sel.prune(l.map(function (x) { return x.id; }));
      $('#feat').innerHTML = f ? '<div class="feature" data-id="' + f.id + '" tabindex="0" role="button" aria-label="Play featured video ' + esc(f.name) + '"><div class="ph" style="--m:' + f.m + '">' + V.img(f, true) + '</div><span class="big-play"><i class="fa-solid fa-play"></i></span><div class="fc"><span class="badge-v"><i class="fa-solid fa-star"></i>Featured · latest video</span><h3>' + esc(f.name) + '</h3><p style="opacity:.85">' + V.dur(f.duration) + ' · ' + V.size(f.size) + ' · ' + V.fmtDate(f.date) + '</p><button class="btn-v btn-glass mt-2" tabindex="-1"><i class="fa-solid fa-play"></i>Play now</button></div></div>' : '';
      var r = recent(); $('#recent-wrap').hidden = !r.length;
      G.render($('#recent'), r, { layout: 'video', sel: null }); $('#recent').innerHTML = r.length ? '<div class="hscroll">' + r.map(function (x) { return G.vcard(x, sel); }).join('') + '</div>' : '';
      $('#count').innerHTML = '<b>' + l.length + '</b> of ' + all.length + ' videos';
      var empty = !all.length ? UI.empty('fa-film', 'No videos yet', 'Add a video and it will show up here with its duration and size.', '<a class="btn-v btn-grad mt-2" href="uploads.html">Upload videos</a>') : UI.empty('fa-magnifying-glass', 'No videos match', 'Try another filter or search term.');
      G.render(grid, l, { layout: 'video', sel: sel, empty: empty }); G.sync(sel);
    }
    $('#feat').addEventListener('click', function (e) { var f = featured(); if (e.target.closest('.feature') && f) I.Player.open(V.byDate(V.videos()), 0); });
    $('#feat').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.feature')) { e.preventDefault(); e.target.click(); } });
    G.bind($('#recent'), { list: recent, sel: sel, player: true }); G.bind(grid, { list: list, sel: sel, player: true });
    G.chips($('#chips'), [['all', 'All'], ['short', 'Under 2 min'], ['mid', '2–5 min'], ['long', 'Over 5 min'], ['fav', 'Favorites', 'fa-heart']], 'all', function (v) { st.f = v; render(); });
    $('#q').addEventListener('input', function () { st.q = this.value.trim().toLowerCase(); render(); });
    $('#sort').addEventListener('change', function () { st.sort = this.value; render(); });
    G.selectBtn($('#sel-mode'), sel);
    render(); V.on(render);
  };

  /* ---------- ALBUMS ---------- */
  Pages.albums = function () {
    var grid = $('#agrid');
    function render() {
      var al = V.state.albums;
      $('#count').textContent = al.length + ' album' + (al.length === 1 ? '' : 's');
      grid.innerHTML = al.map(function (a) { return G.albumCard(a, true); }).join('') +
        '<button class="acard new" id="new-album" aria-label="Create a new album"><span class="plus"><i class="fa-solid fa-plus"></i></span><b>New album</b><span class="muted t-sm">Group photos and videos your way</span></button>';
    }
    function create() { UI.Modal.prompt({ title: 'Create album', label: 'Album name', placeholder: 'e.g. Autumn in the hills', confirmLabel: 'Create album' }).then(function (n) { if (n) { V.addAlbum(n); Toast.show('Album <b>' + esc(n) + '</b> created', { type: 'success' }); } }); }
    $('#create').addEventListener('click', create);
    grid.addEventListener('click', function (e) {
      if (e.target.closest('#new-album')) return create();
      var c = e.target.closest('.acard[data-id]'); if (!c) return; var id = c.dataset.id, a = V.album(id), act = e.target.closest('[data-a]');
      if (e.target.closest('.amenu') && !act) return;
      if (!act || act.dataset.a === 'open') { location.href = 'album.html?id=' + id; return; }
      if (act.dataset.a === 'rename') UI.Modal.prompt({ title: 'Rename album', label: 'Album name', value: a.name, confirmLabel: 'Save' }).then(function (n) { if (n) { V.renameAlbum(id, n); Toast.show('Album renamed', { type: 'success' }); } });
      if (act.dataset.a === 'delete') UI.Modal.confirm({ title: 'Delete album?', message: 'The album <b>' + esc(a.name) + '</b> will be removed. Your photos and videos stay in your library.', confirmLabel: 'Delete album', danger: true }).then(function (ok) { if (ok) { V.deleteAlbum(id); Toast.show('Album deleted', { icon: 'fa-trash-can' }); } });
    });
    grid.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.acard[data-id]')) location.href = 'album.html?id=' + e.target.dataset.id; });
    render(); V.on(render);
  };

  /* ---------- SINGLE ALBUM ---------- */
  Pages.album = function () {
    var id = V.params().get('id'), root = $('#album-root');
    if (!V.album(id)) { root.innerHTML = UI.empty('fa-folder-open', 'Album not found', 'This album may have been deleted or the link is incorrect.', '<a class="btn-v btn-grad mt-2" href="albums.html">Back to albums</a>', true); return; }
    var st = { f: 'all' };
    root.innerHTML = '<div class="album-hero glass" id="ahero"></div><div class="chips mb-4" id="chips" role="group" aria-label="Filter by type"></div><div id="grid"></div>';
    var grid = $('#grid'), actions = [A.fav(),
      { k: 'cover', icon: 'fa-image', label: 'Set as cover', fn: function (ids, s) { if (ids.length !== 1) return Toast.show('Select exactly one item to use as cover', { type: 'error' }); V.album(id).cover = ids[0]; V.save(); Toast.show('Cover updated', { type: 'success' }); s.clear(); } },
      { k: 'rm', icon: 'fa-minus', label: 'Remove from album', fn: function (ids, s) { V.removeFromAlbum(ids, id); Toast.show('Removed from album', { action: { label: 'Undo', fn: function () { V.addToAlbum(ids, id); } } }); s.clear(); } }, A.trash()];
    var sel = G.sel(actions);
    function list() { var l = V.byDate(V.albumItems(id)); if (st.f !== 'all') l = l.filter(function (x) { return x.type === st.f; }); return l; }
    function render() {
      var a = V.album(id); if (!a) return; var all = V.albumItems(id), c = V.albumCover(a), p = all.filter(function (x) { return x.type === 'photo'; }).length;
      document.title = a.name + ' · Yogu\'s Vault';
      $('#ahero').innerHTML = '<div class="acover"><div class="ph" style="--m:' + (c ? c.m : 40) + '">' + (c ? V.img(c, true) : '<i class="fa-solid fa-image ph-ico"></i>') + '</div></div><div style="flex:1;min-width:220px"><a href="albums.html" class="muted t-sm"><i class="fa-solid fa-arrow-left me-1"></i>All albums</a><h2 class="t-display mt-1" style="font-size:clamp(1.7rem,3.4vw,2.6rem)">' + esc(a.name) + '</h2><p class="muted">' + (esc(a.desc) || 'No description yet') + '</p><p class="t-sm mt-1"><b>' + p + '</b> photos · <b>' + (all.length - p) + '</b> videos</p>' +
        '<div class="d-flex flex-wrap gap-2 mt-3"><button class="btn-v btn-grad sm" id="add-items"><i class="fa-solid fa-plus"></i>Add items</button><button class="btn-v btn-glass sm" id="ren"><i class="fa-solid fa-pen"></i>Rename</button><button class="btn-v btn-danger-soft sm" id="del"><i class="fa-solid fa-trash-can"></i>Delete album</button></div><p class="muted t-xs mt-2">Tip: select one item and choose “Set as cover”.</p></div>';
      var l = list(); sel.prune(l.map(function (x) { return x.id; }));
      G.render(grid, l, { sel: sel, empty: UI.empty('fa-images', all.length ? 'Nothing of this type' : 'This album is empty', all.length ? 'Try another filter.' : 'Add photos and videos from your library to fill it up.', all.length ? '' : '<button class="btn-v btn-grad mt-2" data-add><i class="fa-solid fa-plus"></i>Add items</button>') }); G.sync(sel);
    }
    G.bind(grid, { list: list, sel: sel });
    G.chips($('#chips'), [['all', 'All'], ['photo', 'Photos'], ['video', 'Videos']], 'all', function (v) { st.f = v; render(); });
    function addItems() {
      var cand = V.byDate(V.active().filter(function (x) { return x.albums.indexOf(id) < 0; })), pick = new Set();
      if (!cand.length) return Toast.show('Everything in your library is already in this album', { icon: 'fa-circle-check' });
      var m = UI.Modal.open({
        title: 'Add to ' + V.album(id).name, cls: 'lg',
        html: '<p class="mb-3">Choose photos and videos to add.</p><div class="add-grid">' + cand.map(function (x) { return '<button class="add-cell" data-i="' + x.id + '" aria-pressed="false" aria-label="' + esc(x.name) + '"><div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div><span class="tk"><i class="fa-solid fa-check"></i></span></button>'; }).join('') + '</div>',
        actions: [{ label: 'Cancel', cls: 'btn-glass', value: null }, { label: 'Add selected', cls: 'btn-grad', onClick: function () { if (!pick.size) { Toast.show('Select at least one item', { type: 'error' }); return false; } }, value: function () { return Array.from(pick); } }],
        onOpen: function (mm) { mm.el.addEventListener('click', function (e) { var c = e.target.closest('.add-cell'); if (!c) return; var k = c.dataset.i; pick.has(k) ? pick.delete(k) : pick.add(k); c.classList.toggle('on', pick.has(k)); c.setAttribute('aria-pressed', pick.has(k)); }); }
      });
      m.result.then(function (ids) { if (ids && ids.length) { V.addToAlbum(ids, id); Toast.show(ids.length + ' item' + (ids.length > 1 ? 's' : '') + ' added', { type: 'success' }); } });
    }
    root.addEventListener('click', function (e) {
      if (e.target.closest('#add-items') || e.target.closest('[data-add]')) addItems();
      if (e.target.closest('#ren')) UI.Modal.prompt({ title: 'Rename album', label: 'Album name', value: V.album(id).name, confirmLabel: 'Save' }).then(function (n) { if (n) { V.renameAlbum(id, n); Toast.show('Album renamed', { type: 'success' }); } });
      if (e.target.closest('#del')) UI.Modal.confirm({ title: 'Delete this album?', message: 'Your photos and videos stay in the library — only the album is removed.', confirmLabel: 'Delete album', danger: true }).then(function (ok) { if (ok) { V.deleteAlbum(id); Toast.show('Album deleted'); setTimeout(function () { location.href = 'albums.html'; }, 600); } });
    });
    var rendering = function () { if (V.album(id)) render(); }; render(); V.on(rendering);
  };

  /* ---------- FAVORITES ---------- */
  Pages.favorites = function () {
    var st = { f: 'all' }, grid = $('#grid'), sel = G.sel([A.unfav(), A.album(), A.vault(), A.trash()]);
    function list() { var l = V.byDate(V.favorites()); return st.f === 'all' ? l : l.filter(function (x) { return x.type === st.f; }); }
    function render() {
      var l = list(), all = V.favorites(); sel.prune(l.map(function (x) { return x.id; }));
      $('#count').innerHTML = '<b>' + l.length + '</b> favorite' + (l.length === 1 ? '' : 's');
      G.render(grid, l, { sel: sel, empty: UI.empty('fa-heart', all.length ? 'No ' + st.f + 's here' : 'No favorites yet', all.length ? 'Try another type.' : 'Tap the heart on any photo or video to keep it close.', '<a class="btn-v btn-grad mt-2" href="photos.html">Browse photos</a>') }); G.sync(sel);
    }
    G.bind(grid, { list: list, sel: sel });
    G.chips($('#chips'), [['all', 'All'], ['photo', 'Photos', 'fa-image'], ['video', 'Videos', 'fa-film']], 'all', function (v) { st.f = v; render(); });
    G.selectBtn($('#sel-mode'), sel);
    render(); V.on(render);
  };

  /* ---------- RECENT ---------- */
  Pages.recent = function () {
    var st = { tab: 'uploadedAt' }, grid = $('#grid'), sel = G.sel(G.std());
    function list() { var l = V.active(); if (st.tab === 'viewedAt') l = l.filter(function (x) { return x.viewedAt; }); return V.byDate(l, st.tab).slice(0, 60); }
    function render() {
      var l = list(); sel.prune(l.map(function (x) { return x.id; }));
      G.render(grid, l, { group: true, key: st.tab, sel: sel, empty: UI.empty('fa-clock-rotate-left', 'Nothing viewed yet', 'Open a photo or video and it will appear here.') }); G.sync(sel);
    }
    G.bind(grid, { list: list, sel: sel });
    $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; st.tab = b.dataset.v; document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.toggle('active', x === b); }); render(); });
    render(); V.on(render);
  };

  /* ---------- MEMORIES ---------- */
  Pages.memories = function () {
    var yr = new Date().getFullYear();
    function render() {
      var otd = G.onThisDay(), s = $('#otd');
      s.innerHTML = otd.length ? '<div class="d-flex flex-wrap align-items-center gap-3 mb-3"><div><span class="badge-v mb-2"><i class="fa-solid fa-calendar-day"></i>On this day</span><h3 class="mt-1">' + new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) + ' through the years</h3></div><button class="btn-v btn-grad ms-auto" id="play-otd"><i class="fa-solid fa-play"></i>Play story</button></div><div class="otd-row">' +
        otd.map(function (x, i) { var n = yr - new Date(x.date).getFullYear(); return '<div class="otd-card" data-i="' + i + '" tabindex="0" role="button" aria-label="Open ' + esc(x.name) + '"><span>' + n + ' year' + (n > 1 ? 's' : '') + ' ago</span><div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div></div>'; }).join('') + '</div>'
        : UI.empty('fa-calendar-day', 'No memories for today yet', 'When you have photos from this time in earlier years, they will appear here.');
      var reels = [], fav = V.byDate(V.favorites()), rec = V.byDate(V.photos()).slice(0, 10);
      if (fav.length >= 2) reels.push(['Your favorites', 'The moments you loved most', fav.slice(0, 14)]);
      if (rec.length >= 2) reels.push(['Latest moments', 'Fresh from the last weeks', rec]);
      V.state.albums.forEach(function (a) { var it = V.byDate(V.albumItems(a.id)); if (reels.length < 5 && it.length >= 3) reels.push([a.name, a.desc || 'From your album', it.slice(0, 12)]); });
      $('#reels').innerHTML = reels.length ? reels.map(function (r, i) {
        return '<div class="col-6 col-lg-4"><div class="mem-card glass lift" data-reel="' + i + '" tabindex="0" role="button" aria-label="Play story: ' + esc(r[0]) + '"><div class="ph" style="--m:' + r[2][0].m + '">' + V.img(r[2][0], true) + '</div><div class="mc"><small>' + r[2].length + ' moments</small><h4>' + esc(r[0]) + '</h4><span class="btn-v btn-glass sm"><i class="fa-solid fa-play"></i>Play story</span></div></div></div>';
      }).join('') : '<div class="col-12">' + UI.empty('fa-film', 'No stories yet', 'Add more photos to unlock story slideshows.') + '</div>';
      s._otd = otd; $('#reels')._reels = reels;
      var years = {}; V.active().forEach(function (x) { var y = new Date(x.date).getFullYear(); (years[y] = years[y] || []).push(x); });
      var ys = Object.keys(years).sort(function (a, b) { return b - a; });
      $('#years').innerHTML = ys.map(function (y) {
        var its = years[y], top = its.slice().sort(function (a, b) { return (b.fav - a.fav) || (b.date - a.date); }), ph = its.filter(function (x) { return x.type === 'photo'; }).length;
        return '<div class="col-md-6 col-xl-4"><div class="year-card glass lift"><div class="d-flex align-items-end justify-content-between"><span class="yr">' + y + '</span><span class="muted t-sm">' + ph + ' photos · ' + (its.length - ph) + ' videos</span></div><div class="ymos">' + top.slice(0, 4).map(function (x) { return '<div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div>'; }).join('') + '</div><button class="btn-v btn-soft sm block" data-year="' + y + '"><i class="fa-solid fa-play"></i>Play ' + y + ' highlights</button></div></div>';
      }).join('');
      $('#years')._years = years;
    }
    document.addEventListener('click', function (e) {
      var s = $('#otd'), r = $('#reels'), y = $('#years');
      if (e.target.closest('#play-otd')) I.Story.open({ title: 'On this day', items: s._otd });
      var c = e.target.closest('.otd-card'); if (c && s.contains(c)) I.Viewer.open(s._otd, +c.dataset.i);
      var m = e.target.closest('[data-reel]'); if (m && r.contains(m)) { var rl = r._reels[+m.dataset.reel]; I.Story.open({ title: rl[0], items: rl[2] }); }
      var b = e.target.closest('[data-year]'); if (b && y.contains(b)) { var its = y._years[b.dataset.year].slice().sort(function (a, c2) { return (c2.fav - a.fav) || (a.date - c2.date); }).slice(0, 12); I.Story.open({ title: b.dataset.year + ' highlights', items: its }); }
    });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Enter') && e.target.matches('[data-reel],.otd-card')) e.target.click(); });
    render(); V.on(render);
  };

  /* ---------- PRIVATE VAULT ---------- */
  Pages.vault = function () {
    var root = $('#vault-root'), pin = '', unlocked = false, last = 0, tick = null, fails = 0, lockUntil = 0, sel = null;
    var len = function () { return String(V.state.prefs.pin || '1234').length; };
    function dots(bad) { var h = ''; for (var i = 0; i < len(); i++) h += '<i class="' + (i < pin.length ? 'on' : '') + '"></i>'; return h; }
    function locked(msg) {
      unlocked = false; clearInterval(tick);
      root.innerHTML = '<div class="pin-wrap glass"><div class="lock-ico"><i class="fa-solid fa-lock"></i></div><h3>Private Vault is locked</h3><p class="muted mt-1">Enter your PIN to see your hidden photos and videos.</p>' +
        '<div class="pin-dots" id="dots" role="img" aria-label="PIN entry">' + dots() + '</div><div class="f-err" id="pin-msg" role="alert">' + (msg || '&nbsp;') + '</div>' +
        '<div class="keypad" role="group" aria-label="PIN keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button class="key" data-k="' + n + '" aria-label="' + n + '">' + n + '</button>'; }).join('') + '<button class="key ghost" data-k="clear">Clear</button><button class="key" data-k="0" aria-label="0">0</button><button class="key ghost" data-k="back" aria-label="Delete last digit"><i class="fa-solid fa-delete-left"></i></button></div>' +
        '<div class="alert-v warn mt-4 text-start"><i class="fa-solid fa-circle-info"></i><span><b>UI demo only.</b> There is no real encryption here — items are simply hidden in this demo. Demo PIN: <b>1234</b></span></div></div>';
    }
    function press(k) {
      if (unlocked) return;
      var msg = $('#pin-msg'), now = Date.now();
      if (now < lockUntil) { msg.textContent = 'Too many attempts. Try again in ' + Math.ceil((lockUntil - now) / 1000) + 's.'; return; }
      if (k === 'clear') pin = ''; else if (k === 'back') pin = pin.slice(0, -1); else if (pin.length < len()) pin += k;
      $('#dots').innerHTML = dots(); msg.innerHTML = '&nbsp;';
      if (pin.length === len()) {
        if (pin === String(V.state.prefs.pin || '1234')) { pin = ''; fails = 0; unlock(); }
        else {
          fails++; var d = $('#dots'); d.classList.add('bad'); pin = '';
          msg.textContent = fails >= 5 ? 'Too many attempts. Locked for 15 seconds.' : 'Incorrect PIN. ' + (5 - fails) + ' attempt' + (5 - fails === 1 ? '' : 's') + ' left.';
          if (fails >= 5) { lockUntil = Date.now() + 15000; fails = 0; }
          setTimeout(function () { d.classList.remove('bad'); d.innerHTML = dots(); }, 500);
        }
      }
    }
    function unlock() {
      unlocked = true; last = Date.now(); Toast.show('Vault unlocked', { icon: 'fa-lock-open', type: 'success' });
      root.innerHTML = '<div class="vault-bar glass"><span class="avatar" style="width:40px;height:40px"><i class="fa-solid fa-shield-halved"></i></span><div><b>Vault unlocked</b><div class="muted t-xs">UI demo — items are hidden, not encrypted</div></div><span class="lock-timer ms-auto" id="timer"></span><button class="btn-v btn-glass sm" id="lock-now"><i class="fa-solid fa-lock"></i>Lock now</button></div><div id="vgrid"></div>';
      sel = G.sel([A.unvault(), A.fav(), A.album(), A.trash()]);
      var grid = $('#vgrid'), list = function () { return V.byDate(V.vaultItems()); };
      var render = function () {
        if (!unlocked) return; var l = list(); sel.prune(l.map(function (x) { return x.id; }));
        G.render(grid, l, { sel: sel, empty: UI.empty('fa-lock', 'Your vault is empty', 'Select photos in your library and choose “Move to vault” to hide them here.', '<a class="btn-v btn-grad mt-2" href="photos.html">Go to photos</a>') }); G.sync(sel);
      };
      G.bind(grid, { list: list, sel: sel }); render(); renderFn = render;
      clearInterval(tick); tick = setInterval(function () {
        var left = V.state.prefs.autoLock - Math.floor((Date.now() - last) / 1000), t = $('#timer');
        if (left <= 0) return lock('Vault locked after inactivity'); if (t) t.textContent = 'Auto-locks in ' + V.dur(left);
      }, 1000);
    }
    var renderFn = null;
    function lock(why) {
      if (!unlocked) return; var v = I.Viewer; if (v.built && v.el.classList.contains('show')) v.close(); if (I.Player.built && I.Player.el.classList.contains('show')) I.Player.close();
      if (sel) { sel.destroy(); sel = null; } renderFn = null; locked(); if (why) Toast.show(why, { icon: 'fa-lock' });
    }
    root.addEventListener('click', function (e) { var k = e.target.closest('[data-k]'); if (k) press(k.dataset.k); if (e.target.closest('#lock-now')) lock('Vault locked'); });
    document.addEventListener('keydown', function (e) {
      if (unlocked || document.querySelector('.vm-back')) return;
      if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Escape') press('clear');
    });
    ['mousemove', 'keydown', 'touchstart', 'click', 'scroll'].forEach(function (ev) { document.addEventListener(ev, function () { last = Date.now(); }, { passive: true }); });
    window.addEventListener('pagehide', function () { if (sel) sel.destroy(); });
    V.on(function () { if (renderFn) renderFn(); });
    locked();
  };

  /* ---------- SEARCH ---------- */
  Pages.search = function () {
    var grid = $('#grid'), sel = G.sel(G.std()), p = V.params();
    $('#f-album').innerHTML = '<option value="">Any album</option><option value="none">Not in an album</option>' + V.state.albums.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('');
    $('#f-q').value = p.get('q') || ''; if (p.get('type')) $('#f-type').value = p.get('type');
    var gs = $('#gsearch'); if (gs) gs.value = $('#f-q').value;
    function vals() { return { q: $('#f-q').value.trim().toLowerCase(), type: $('#f-type').value, album: $('#f-album').value, from: $('#f-from').value, to: $('#f-to').value, size: $('#f-size').value, sort: $('#f-sort').value }; }
    function list() {
      var f = vals(), l = V.active(), MB = 1048576;
      if (f.q) l = l.filter(function (x) { return x.name.toLowerCase().indexOf(f.q) >= 0; });
      if (f.type) l = l.filter(function (x) { return x.type === f.type; });
      if (f.album === 'none') l = l.filter(function (x) { return !x.albums.length; }); else if (f.album) l = l.filter(function (x) { return x.albums.indexOf(f.album) >= 0; });
      if (f.from) { var a = new Date(f.from + 'T00:00:00').getTime(); l = l.filter(function (x) { return x.date >= a; }); }
      if (f.to) { var b = new Date(f.to + 'T23:59:59').getTime(); l = l.filter(function (x) { return x.date <= b; }); }
      if (f.size === 's') l = l.filter(function (x) { return x.size < 5 * MB; }); if (f.size === 'm') l = l.filter(function (x) { return x.size >= 5 * MB && x.size <= 100 * MB; }); if (f.size === 'l') l = l.filter(function (x) { return x.size > 100 * MB; });
      return sortList(l, f.sort);
    }
    function render() {
      var l = list(), f = vals(); sel.prune(l.map(function (x) { return x.id; }));
      var active = []; if (f.q) active.push('“' + esc(f.q) + '”'); if (f.type) active.push(f.type + 's'); if (f.album) active.push(f.album === 'none' ? 'no album' : esc(V.album(f.album).name)); if (f.from || f.to) active.push((f.from || '…') + ' → ' + (f.to || '…')); if (f.size) active.push({ s: 'under 5 MB', m: '5–100 MB', l: 'over 100 MB' }[f.size]);
      $('#count').innerHTML = '<b>' + l.length + '</b> result' + (l.length === 1 ? '' : 's') + (active.length ? ' for ' + active.join(' · ') : '');
      G.render(grid, l, { sel: sel, empty: UI.empty('fa-magnifying-glass', 'Nothing found', 'No photos or videos match these filters. Try widening your search.', '<button class="btn-v btn-glass mt-2" id="reset-f">Reset filters</button>') }); G.sync(sel);
    }
    G.bind(grid, { list: list, sel: sel });
    document.querySelectorAll('#filters input,#filters select').forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
    $('#filters').addEventListener('submit', function (e) { e.preventDefault(); });
    function reset() { $('#filters').reset(); render(); }
    $('#reset').addEventListener('click', reset); grid.addEventListener('click', function (e) { if (e.target.closest('#reset-f')) reset(); });
    render(); V.on(render);
  };

  /* ---------- TRASH ---------- */
  Pages.trash = function () {
    var list = $('#trash-list'), sel = null;
    var T = function () { return V.trashItems().sort(function (a, b) { return b.trashedAt - a.trashedAt; }); };
    sel = G.sel([{ k: 'restore', icon: 'fa-rotate-left', label: 'Restore', fn: function (ids, s) { V.restore(ids); Toast.show(ids.length + ' restored', { type: 'success' }); s.clear(); } },
      { k: 'purge', icon: 'fa-ban', label: 'Delete forever', danger: true, fn: function (ids, s) { purge(ids, s); } }]);
    function purge(ids, s) {
      UI.Modal.confirm({ title: 'Delete forever?', message: 'This permanently removes <b>' + ids.length + '</b> item' + (ids.length > 1 ? 's' : '') + ' from the demo library. This can\'t be undone.', confirmLabel: 'Delete forever', danger: true, icon: 'fa-ban' }).then(function (ok) { if (ok) { V.purge(ids); Toast.show('Permanently deleted', { icon: 'fa-ban' }); s && s.clear(); } });
    }
    function render() {
      var t = T(); sel.prune(t.map(function (x) { return x.id; }));
      $('#empty-btn').disabled = !t.length; $('#restore-all').disabled = !t.length;
      $('#count').innerHTML = '<b>' + t.length + '</b> item' + (t.length === 1 ? '' : 's') + ' in trash';
      list.innerHTML = t.length ? t.map(function (x) {
        var on = sel.has(x.id), left = V.daysLeft(x.trashedAt);
        return '<div class="trow' + (on ? ' selected' : '') + '" data-id="' + x.id + '"><button class="lchk" data-act="sel" aria-pressed="' + on + '" aria-label="Select ' + esc(x.name) + '" style="width:22px;height:22px;border-radius:7px;border:2px solid var(--line);background:' + (on ? 'var(--primary)' : 'var(--field)') + ';color:' + (on ? 'var(--on-primary)' : 'transparent') + ';font-size:.65rem;padding:0"><i class="fa-solid fa-check"></i></button><div class="ph" style="--m:' + x.m + '">' + V.img(x) + '</div><div style="min-width:0"><b class="fw-500 truncate d-block">' + esc(x.name) + '</b><span class="muted t-sm">' + (x.type === 'video' ? 'Video · ' + V.dur(x.duration) : 'Photo') + ' · ' + V.size(x.size) + '</span></div><div class="when"><b>Deleted ' + V.fmtDate(x.trashedAt) + '</b>' + left + ' day' + (left === 1 ? '' : 's') + ' left</div><div class="acts"><button class="btn-v btn-soft sm" data-a="restore"><i class="fa-solid fa-rotate-left"></i>Restore</button><button class="btn-v btn-danger-soft sm" data-a="purge" aria-label="Delete ' + esc(x.name) + ' forever"><i class="fa-solid fa-ban"></i></button></div></div>';
      }).join('') : UI.empty('fa-trash-can', 'Trash is empty', 'Deleted photos and videos wait here for 30 days before they are removed.', '<a class="btn-v btn-grad mt-2" href="photos.html">Back to photos</a>');
    }
    list.setAttribute('data-gr', '');
    list.addEventListener('click', function (e) {
      var r = e.target.closest('.trow'); if (!r) return; var id = r.dataset.id, a = e.target.closest('[data-a]');
      if (e.target.closest('[data-act=sel]')) { sel.toggle(id); return; }
      if (a && a.dataset.a === 'restore') { V.restore([id]); Toast.show('Restored to your library', { type: 'success' }); }
      if (a && a.dataset.a === 'purge') purge([id]);
    });
    $('#empty-btn').addEventListener('click', function () {
      var t = T(); if (!t.length) return;
      UI.Modal.confirm({ title: 'Empty trash?', message: 'All <b>' + t.length + '</b> items will be permanently deleted. This can\'t be undone.', confirmLabel: 'Empty trash', danger: true, icon: 'fa-trash-can' }).then(function (ok) { if (ok) { V.purge(t.map(function (x) { return x.id; })); Toast.show('Trash emptied', { icon: 'fa-trash-can' }); } });
    });
    $('#restore-all').addEventListener('click', function () { var t = T(); V.restore(t.map(function (x) { return x.id; })); Toast.show(t.length + ' items restored', { type: 'success' }); });
    sel.o.onSync = function () { render(); };
    render(); V.on(render);
  };
})();
