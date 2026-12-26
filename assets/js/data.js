/* Yogu's Vault — demo data + storage layer.
   Everything lives in localStorage so a FastAPI backend can replace the `V` methods later
   (V.items(), V.save(), V.patch() ... are the only functions pages talk to). */
(function () {
  'use strict';
  var KEY = 'vaultan:data:v1';
  var DAY = 864e5;
  var listeners = [];

  function rng(seed) {
    var s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }

  var PICS = [10, 11, 13, 14, 15, 16, 17, 18, 19, 22, 24, 27, 28, 29, 36, 37, 42, 43, 48, 49, 50, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 69, 70, 71, 74, 76, 77, 78, 79, 82, 83, 84, 85, 87, 88, 89, 90, 91, 92, 93, 94, 95];
  var TITLES = ['Golden Hour', 'Quiet Lake', 'Morning Fog', 'City Lights', 'Hidden Trail', 'Sunday Market', 'Coffee Break', 'Ocean Breeze', 'Pine Forest', 'Rooftop View', 'Autumn Walk', 'Blue Hour', 'Wild Meadow', 'Harbour Dawn', 'Stone Bridge', 'Desert Road', 'Misty Valley', 'Neon Streets', 'Sandy Cove', 'Winter Light', 'Old Town', 'Lantern Night', 'Riverside', 'Mountain Pass', 'Sunset Pier', 'Garden Path', 'Skyline', 'Rainy Window', 'Open Field', 'Cliff Edge', 'Tea House', 'Night Train', 'Paper Boats', 'Cloud Break', 'Lavender Rows', 'Salt Flats', 'Island Hop', 'Snowy Ridge', 'Campfire', 'Last Light', 'First Snow', 'Window Seat', 'Wild Coast', 'Bike Ride', 'Green Canopy', 'Silver Dunes', 'Soft Rain', 'Warm Glow', 'Lakeside', 'Terrace', 'Blossoms', 'Fresh Powder', 'Quiet Street', 'Harvest', 'Bay View', 'Twilight'];
  var VTITLES = ['Beach Walk', 'Birthday Evening', 'Road Trip Timelapse', 'Concert Night', 'Waterfall Hike', 'Street Food Tour', 'Sunrise Drone Flight', 'Cooking Session', 'Garden in Bloom', 'City Timelapse', 'Lake Kayak', 'Winter Cabin'];
  var VPICS = [20, 25, 26, 33, 35, 38, 39, 40, 41, 44, 45, 47];
  var CLIPS = ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 'https://www.w3schools.com/html/mov_bbb.mp4'];
  var RATIOS = [[4, 3], [3, 4], [1, 1], [3, 2], [16, 9], [4, 5], [4, 3], [3, 2]];
  var ALBUMS = [
    ['Weekend Escapes', 'Short trips and slow mornings'],
    ['Golden Hours', 'Light worth waiting for'],
    ['City Lights', 'Streets, skylines and night walks'],
    ['Nature Walks', 'Trails, lakes and forests'],
    ['Good Food', 'Markets, cafés and kitchen moments'],
    ['Summer Archive', 'Long days, warm evenings']
  ];

  function yearsAgo(n, h) { var d = new Date(); d.setFullYear(d.getFullYear() - n); d.setHours(h, 10 + n * 7, 0, 0); return d.getTime(); }

  function seed() {
    var r = rng(42), now = Date.now(), items = [], i, j;
    for (i = 0; i < 56; i++) {
      var rt = RATIOS[Math.floor(r() * RATIOS.length)], mx = Math.max(rt[0], rt[1]);
      var date;
      if (i < 5) date = now - i * 0.45 * DAY - 3600e3;
      else if (i >= 50) date = i < 54 ? yearsAgo(1, 9 + (i - 50) * 2) : yearsAgo(2, 11 + (i - 54) * 3);
      else date = now - (2 + Math.pow(r(), 1.5) * 380) * DAY;
      var it = {
        id: 'p' + (i + 1), type: 'photo', name: TITLES[i % TITLES.length], seed: PICS[i % PICS.length],
        w: Math.round(rt[0] / mx * 4000), h: Math.round(rt[1] / mx * 4000),
        size: Math.round((1.4 + r() * 5.2) * 1048576), date: date, uploadedAt: date + 6e5,
        albums: [], fav: i % 5 === 1 || i === 50, vault: false, trashedAt: null, viewedAt: null, views: 0, m: Math.floor(20 + r() * 60)
      };
      if (i < 36) it.albums.push('a' + (1 + i % 6));
      if (i % 4 === 0 && i < 40) it.albums.push('a' + (1 + (i + 2) % 6));
      items.push(it);
    }
    for (j = 0; j < 12; j++) {
      var vd = j === 0 ? now - 0.7 * DAY : j === 11 ? yearsAgo(1, 15) : now - (3 + r() * 300) * DAY;
      items.push({
        id: 'v' + (j + 1), type: 'video', name: VTITLES[j], seed: VPICS[j], w: 1920, h: 1080, clip: j % 2,
        duration: Math.round(18 + r() * 380), size: Math.round((90 + r() * 1700) * 1048576), date: vd, uploadedAt: vd + 9e5,
        albums: j % 3 === 0 ? ['a' + (1 + j % 6)] : [], fav: j % 4 === 2, vault: false, trashedAt: null, viewedAt: null, views: 0, m: Math.floor(20 + r() * 60)
      });
    }
    // recently viewed
    [[3, .2], [7, .5], [12, 1.1], [15, 2], [20, 3.2]].forEach(function (p) { var x = items[p[0]]; x.viewedAt = now - p[1] * DAY; x.views = 2 + p[0] % 5; });
    [[56 + 2, .1], [56 + 5, .4], [56 + 7, 1.5], [56 + 9, 2.4]].forEach(function (p) { var x = items[p[0]]; x.viewedAt = now - p[1] * DAY; x.views = 1 + p[0] % 4; });
    // private vault
    [6, 18, 25, 32, 40, 56 + 3].forEach(function (k) { items[k].vault = true; items[k].fav = false; });
    // trash
    [[2, 1], [9, 2], [14, 4], [56 + 8, 6]].forEach(function (p) { items[p[0]].trashedAt = now - p[1] * DAY; });
    // duplicate copies
    [4, 11, 21].forEach(function (k, n) {
      var s = items[k], c = JSON.parse(JSON.stringify(s));
      c.id = 'p' + (101 + n); c.name = s.name + ' (copy)'; c.date = s.date + DAY * 2; c.uploadedAt = c.date; c.fav = false; c.albums = []; c.vault = false; c.trashedAt = null; c.views = 0; c.viewedAt = null;
      items.push(c);
    });
    var albums = ALBUMS.map(function (a, n) { return { id: 'a' + (n + 1), name: a[0], desc: a[1], cover: null, created: now - (200 - n * 20) * DAY }; });
    var activity = [
      { t: now - 3600e3, icon: 'fa-cloud-arrow-up', text: 'Added <b>5 photos</b> to the vault' },
      { t: now - 5 * 3600e3, icon: 'fa-heart', text: 'Favorited <b>Golden Hour</b>' },
      { t: now - 1.2 * DAY, icon: 'fa-layer-group', text: 'Created album <b>Summer Archive</b>' },
      { t: now - 1.9 * DAY, icon: 'fa-film', text: 'Watched <b>Beach Walk</b>' },
      { t: now - 3 * DAY, icon: 'fa-trash-can', text: 'Moved <b>Morning Fog</b> to trash' },
      { t: now - 5 * DAY, icon: 'fa-lock', text: 'Moved 3 items to the <b>Private Vault</b>' }
    ];
    var notifications = [
      { id: 'n1', t: now - 2 * 3600e3, icon: 'fa-wand-magic-sparkles', text: 'A new memory is ready: <b>On this day</b>', read: false, href: 'memories.html' },
      { id: 'n2', t: now - 1 * DAY, icon: 'fa-copy', text: 'We found <b>duplicate photos</b> you can clean up', read: false, href: 'storage.html' },
      { id: 'n3', t: now - 3 * DAY, icon: 'fa-trash-can', text: 'Items in trash are removed after 30 days', read: true, href: 'trash.html' }
    ];
    return {
      version: 1, items: items, albums: albums, activity: activity, notifications: notifications,
      user: { name: 'Yogu', email: 'yogu@vaultan.app', password: 'vault123', avatar: { kind: 'grad', v: 1, img: null } },
      prefs: { autoBackup: true, wifiOnly: true, includeVideos: true, frequency: 'daily', quality: 'original', pin: '1234', autoLock: 60, capacityGB: 20 }
    };
  }

  var V = { state: null, DAY: DAY, CLIPS: CLIPS, error: null };

  V.load = function () {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.items && s.albums) { V.state = s; return; } }
    } catch (e) { V.error = 'Saved data could not be read, so demo data was restored.'; }
    V.state = seed(); V.save(true);
  };
  V.save = function (silent) {
    try { localStorage.setItem(KEY, JSON.stringify(V.state)); }
    catch (e) { document.dispatchEvent(new CustomEvent('vquota')); return false; }
    if (!silent) listeners.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    return true;
  };
  V.on = function (f) { listeners.push(f); };
  V.reset = function () { V.state = seed(); V.save(); };

  /* ---------- items ---------- */
  V.all = function () { return V.state.items; };
  V.item = function (id) { return V.state.items.filter(function (x) { return x.id === id; })[0]; };
  V.active = function () { return V.state.items.filter(function (x) { return !x.trashedAt && !x.vault; }); };
  V.photos = function () { return V.active().filter(function (x) { return x.type === 'photo'; }); };
  V.videos = function () { return V.active().filter(function (x) { return x.type === 'video'; }); };
  V.vaultItems = function () { return V.state.items.filter(function (x) { return x.vault && !x.trashedAt; }); };
  V.trashItems = function () { return V.state.items.filter(function (x) { return x.trashedAt; }); };
  V.favorites = function () { return V.active().filter(function (x) { return x.fav; }); };
  V.byDate = function (list, key, asc) { key = key || 'date'; return list.slice().sort(function (a, b) { return asc ? a[key] - b[key] : b[key] - a[key]; }); };
  V.patch = function (ids, obj) {
    ids = [].concat(ids);
    ids.forEach(function (id) { var it = V.item(id); if (it) Object.keys(obj).forEach(function (k) { it[k] = obj[k]; }); });
    return V.save();
  };
  V.toggleFav = function (ids) {
    ids = [].concat(ids);
    var items = ids.map(V.item).filter(Boolean);
    var on = !items.every(function (x) { return x.fav; });
    items.forEach(function (x) { x.fav = on; });
    V.save(); return on;
  };
  V.trash = function (ids) { var t = Date.now(); V.patch(ids, { trashedAt: t }); V.log('Moved ' + [].concat(ids).length + ' item(s) to trash', 'fa-trash-can'); };
  V.restore = function (ids) { V.patch(ids, { trashedAt: null }); };
  V.purge = function (ids) {
    ids = [].concat(ids);
    V.state.items = V.state.items.filter(function (x) { return ids.indexOf(x.id) < 0; });
    V.state.albums.forEach(function (a) { if (ids.indexOf(a.cover) >= 0) a.cover = null; });
    V.save();
  };
  V.add = function (it) { V.state.items.push(it); return V.save(); };
  V.view = function (id) { var it = V.item(id); if (it) { it.viewedAt = Date.now(); it.views = (it.views || 0) + 1; V.save(true); } };

  /* ---------- albums ---------- */
  V.album = function (id) { return V.state.albums.filter(function (a) { return a.id === id; })[0]; };
  V.albumItems = function (id) { return V.active().filter(function (x) { return x.albums.indexOf(id) >= 0; }); };
  V.albumCover = function (a) {
    var its = V.albumItems(a.id), c = a.cover && V.item(a.cover);
    if (c && !c.trashedAt && !c.vault && c.albums.indexOf(a.id) >= 0) return c;
    return V.byDate(its)[0] || null;
  };
  V.addAlbum = function (name, desc) {
    var a = { id: 'a' + Date.now().toString(36), name: name, desc: desc || '', cover: null, created: Date.now() };
    V.state.albums.push(a); V.log('Created album <b>' + V.esc(name) + '</b>', 'fa-layer-group'); V.save(); return a;
  };
  V.renameAlbum = function (id, name) { var a = V.album(id); if (a) { a.name = name; V.save(); } };
  V.deleteAlbum = function (id) {
    V.state.albums = V.state.albums.filter(function (a) { return a.id !== id; });
    V.state.items.forEach(function (x) { x.albums = x.albums.filter(function (k) { return k !== id; }); });
    V.save();
  };
  V.addToAlbum = function (ids, aid) { [].concat(ids).forEach(function (id) { var it = V.item(id); if (it && it.albums.indexOf(aid) < 0) it.albums.push(aid); }); V.save(); };
  V.removeFromAlbum = function (ids, aid) { [].concat(ids).forEach(function (id) { var it = V.item(id); if (it) it.albums = it.albums.filter(function (k) { return k !== aid; }); }); V.save(); };

  /* ---------- activity & notifications ---------- */
  V.log = function (text, icon) { V.state.activity.unshift({ t: Date.now(), icon: icon || 'fa-circle', text: text }); V.state.activity = V.state.activity.slice(0, 30); V.save(true); };
  V.notify = function (text, icon, href) { V.state.notifications.unshift({ id: 'n' + Date.now(), t: Date.now(), icon: icon || 'fa-bell', text: text, read: false, href: href || '#' }); V.state.notifications = V.state.notifications.slice(0, 20); V.save(true); };

  /* ---------- stats ---------- */
  V.stats = function () {
    var all = V.state.items, s = { photos: 0, videos: 0, photoBytes: 0, videoBytes: 0, used: 0 };
    all.forEach(function (x) { if (x.type === 'photo') { s.photoBytes += x.size; s.photos++; } else { s.videoBytes += x.size; s.videos++; } });
    s.used = s.photoBytes + s.videoBytes;
    s.cap = V.state.prefs.capacityGB * 1073741824;
    s.free = Math.max(0, s.cap - s.used);
    s.pct = Math.min(100, s.used / s.cap * 100);
    s.activePhotos = V.photos().length; s.activeVideos = V.videos().length;
    return s;
  };
  V.dupKey = function (x) { return x.type + '|' + x.name.replace(/ \(copy\)$/, '') + '|' + x.size; };
  V.duplicates = function () {
    var m = {};
    V.state.items.filter(function (x) { return !x.trashedAt; }).forEach(function (x) { (m[V.dupKey(x)] = m[V.dupKey(x)] || []).push(x); });
    return Object.keys(m).map(function (k) { return m[k]; }).filter(function (g) { return g.length > 1; });
  };

  /* ---------- urls ---------- */
  V.thumb = function (x) {
    if (x.thumb) return x.thumb;
    if (x.local || !x.seed) return '';
    var W = x.type === 'video' ? 560 : (x.w >= x.h ? 560 : 420);
    return 'https://picsum.photos/id/' + x.seed + '/' + W + '/' + Math.round(W * x.h / x.w);
  };
  V.full = function (x) {
    if (x.thumb) return x.thumb;
    if (x.local || !x.seed) return '';
    var W = x.w >= x.h ? 1600 : 1100;
    return 'https://picsum.photos/id/' + x.seed + '/' + W + '/' + Math.round(W * x.h / x.w);
  };
  V.clip = function (x) { return CLIPS[x.clip || 0]; };
  V.img = function (x, big) {
    var u = big ? V.full(x) : V.thumb(x);
    if (!u) return '<i class="fa-solid ' + (x.type === 'video' ? 'fa-film' : 'fa-image') + ' ph-ico" aria-hidden="true"></i>';
    return '<img src="' + u + '" alt="' + V.esc(x.name) + (x.type === 'video' ? ' (video thumbnail)' : '') + '" loading="lazy" decoding="async">';
  };

  /* ---------- formatting ---------- */
  V.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  V.size = function (b) {
    if (b >= 1073741824) return (b / 1073741824).toFixed(b >= 10737418240 ? 1 : 2).replace(/\.?0+$/, '') + ' GB';
    if (b >= 1048576) return (b / 1048576).toFixed(b >= 104857600 ? 0 : 1) + ' MB';
    return Math.max(1, Math.round(b / 1024)) + ' KB';
  };
  V.fmtDate = function (t, long) { return new Date(t).toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }); };
  V.fmtTime = function (t) { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  V.dayKey = function (t) { var d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
  V.dayLabel = function (t) {
    var k = V.dayKey(t), n = Date.now();
    if (k === V.dayKey(n)) return 'Today';
    if (k === V.dayKey(n - DAY)) return 'Yesterday';
    return V.fmtDate(t);
  };
  V.dur = function (s) { s = Math.round(s || 0); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; };
  V.ago = function (t) {
    var d = Date.now() - t, m = Math.floor(d / 60000);
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.floor(m / 60); if (h < 24) return h + ' h ago';
    var dd = Math.floor(h / 24); if (dd < 7) return dd + ' d ago';
    return V.fmtDate(t);
  };
  V.daysLeft = function (t) { return Math.max(0, 30 - Math.floor((Date.now() - t) / DAY)); };
  V.group = function (list, key) {
    var out = [], map = {};
    V.byDate(list, key).forEach(function (x) {
      var k = V.dayKey(x[key]);
      if (!map[k]) { map[k] = { label: V.dayLabel(x[key]), ts: x[key], items: [] }; out.push(map[k]); }
      map[k].items.push(x);
    });
    return out;
  };
  V.params = function () { return new URLSearchParams(location.search); };
  V.greeting = function () { var h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

  /* ---------- session (demo auth) ---------- */
  V.session = {
    get: function () { try { return localStorage.getItem('vaultan:session') || sessionStorage.getItem('vaultan:session'); } catch (e) { return null; } },
    set: function (remember) { try { (remember ? localStorage : sessionStorage).setItem('vaultan:session', V.state.user.email); } catch (e) {} },
    clear: function () { try { localStorage.removeItem('vaultan:session'); sessionStorage.removeItem('vaultan:session'); } catch (e) {} }
  };

  V.load();
  window.V = V;
})();
