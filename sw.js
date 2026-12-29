/* Service worker SIMONIKA — aset statis saja. Panggilan API Apps Script TIDAK PERNAH di-cache.
 * Aplikasi dibuka LANGSUNG dari HP (0 berkas ditunggu dari internet). Versi baru dipasang di latar,
 * lalu halaman diberi tahu. VERSI diganti otomatis oleh tools/build.js. */
var VERSI = 'ab79194276';
var CACHE = 'simonika-' + VERSI, INDEKS = './index.html', CEK = './__cek';
function alamat(b) { return new URL(b, self.registration.scope).href; }
function diam() { }
function bersih(r) { return r.redirected ? r.blob().then(function (b) { return new Response(b, { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }); }) : Promise.resolve(r); }
/* no-cache = tanyakan ke server dulu (hemat: 304 bila sama), supaya tidak menyimpan berkas lama dari cache peramban / CDN */
function ambil(u) { return fetch(u + '?v=' + VERSI, { cache: 'no-cache' }); }
function simpan(c, u) { return ambil(u).then(function (r) { return r.status === 200 ? bersih(r).then(function (x) { return c.put(u, x); }) : null; }); }
function kabari(d) { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (a) { a.forEach(function (c) { c.postMessage(d); }); }); }

self.addEventListener('install', function (e) {
  e.waitUntil(ambil(alamat('./aset.json')).then(function (r) { return r.json(); }).then(function (a) {
    return caches.open(CACHE).then(function (c) {
      var daftar = a.aset.filter(function (b) { return b !== './'; }).concat(['./js/config.js']);
      return Promise.all(daftar.map(function (b) { return simpan(c, alamat(b)).catch(diam); }))
        .then(function () { return c.put(alamat(CEK), new Response(String(Date.now()))); });
    });
  }).catch(diam).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('simonika-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Sehari sekali (diminta halaman saat senggang): cocokkan semua berkas dengan server, untuk berkas yang diganti tanpa menaikkan versi */
self.addEventListener('message', function (e) {
  if (!e.data || e.data.t !== 'periksa') return;
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.match(alamat(CEK)).then(function (r) { return r ? r.text() : '0'; }).then(function (t) {
      if (Date.now() - Number(t) < 20 * 3600e3) return;
      return c.put(alamat(CEK), new Response(String(Date.now()))).then(function () { return c.keys(); }).then(function (ks) {
        return ks.reduce(function (p, k) { return p.then(function () { return k.url.indexOf('?') >= 0 || k.url === alamat(CEK) ? null : simpan(c, k.url).catch(diam); }); }, Promise.resolve());
      });
    });
  }).catch(diam));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method === 'GET' && /^https:\/\/(equran\.id\/api\/v2\/|cdn\.jsdelivr\.net\/gh\/spa5k\/tafsir_api@)/.test(req.url)) {
    e.respondWith(caches.open('mushaf-v1').then(function (c) {              // teks/terjemah/tafsir mushaf (JSON, bukan audio): simpan sekali,
      return c.match(req).then(function (hit) {                              // surah yang pernah dibuka tetap terbaca saat sinyal lemah
        return hit || fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; });
      });
    }));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // script.google.com, Drive, YouTube: langsung ke jaringan
  var polos = url.origin + url.pathname;
  if (/\/manifest\.json$/.test(url.pathname)) {                              // manifest mengikuti logo sekolah; ?asli=1 = berkas bawaan
    e.respondWith(url.search ? fetch(req) : caches.match(polos, { cacheName: 'ikon-kustom' }).then(function (hit) {
      return hit || fetch(req).catch(function () { return caches.match(polos); });
    }));
    return;
  }
  if (/\/img\/ikon-(192|512|maskable-512)\.png$/.test(url.pathname)) {     // logo sekolah dari Super Admin menggantikan ikon bawaan
    e.respondWith(caches.match(polos, { cacheName: 'ikon-kustom' }).then(function (hit) {
      return hit || caches.match(polos).then(function (h2) { return h2 || fetch(req); });
    }));
    return;
  }
  if (/\/js\/(config|merek)\.js$/.test(url.pathname)) {                       // diisi sendiri oleh sekolah: pakai yang tersimpan (tanpa menunggu),
    var buka = caches.open(CACHE), lama = buka.then(function (c) { return c.match(polos); }).then(function (r) { return { r: r, teks: r ? r.clone().text() : null }; });
    var baru = Promise.all([buka, lama, fetch(polos, { cache: 'no-cache' })]).then(function (h) {    // cocokkan di latar; bila isinya berubah → halaman diberi tahu
      var r = h[2]; if (r.status !== 200) return r;
      return Promise.all([h[1].teks, r.clone().text()]).then(function (t) {
        return h[0].put(polos, r.clone()).then(function () { if (t[0] !== null && t[0] !== t[1]) kabari({ t: 'setelan' }); return r; });
      });
    });
    e.respondWith(lama.then(function (l) { return l.r || baru; }));
    e.waitUntil(baru.catch(diam));
    return;
  }
  if (req.mode === 'navigate') {                                                // halaman aplikasi: langsung dari HP. Versi baru dicek peramban lewat sw.js
    if (polos !== alamat('./') && polos !== alamat(INDEKS)) return;
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(alamat(INDEKS)).then(function (hit) {
        return hit || fetch(req).then(function (r) { if (r.status === 200) { var k = r.clone(); bersih(k).then(function (x) { return c.put(alamat(INDEKS), x); }).catch(diam); } return r; }).catch(function (er) { return caches.match(alamat(INDEKS)).then(function (l) { if (l) return l; throw er; }); });
      });
    }));
    return;
  }
  var v = url.searchParams.get('v'), kunci = !v || v === VERSI ? polos : url.href;   // berkas versi lain (index.html berbeda versi) disimpan terpisah, tidak tertukar
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(kunci).then(function (hit) {
      return hit || fetch(req).then(function (r) { if (r.status === 200) c.put(kunci, r.clone()).catch(diam); return r; }, function (er) { return c.match(polos).then(function (l) { if (l) return l; throw er; }); });
    });
  }));
});
