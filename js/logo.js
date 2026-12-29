/* =====================================================================
 * LOGO & IKON APLIKASI (sisi peramban)
 * Logo diunggah Super Admin, lalu SETIAP perangkat membuat sendiri ikon-ikonnya:
 *   • localStorage 'simonika_logo'  : versi + ikon kecil (menu, layar masuk, favicon, apple-touch-icon)
 *   • Cache Storage 'ikon-kustom'   : img/ikon-192.png, ikon-512.png, ikon-maskable-512.png
 *     → service worker menyajikannya menggantikan berkas bawaan, sehingga ikon pintasan
 *       (Tambahkan ke layar utama / Instal aplikasi) memakai logo sekolah.
 * Versi logo ikut di auth.boot (sekolah.logo_v); data diambil hanya bila versinya berubah.
 * ===================================================================== */
var Logo = {
  K: 'simonika_logo', CACHE: 'ikon-kustom', LATAR: '#0F3D2E',
  BERKAS: { i192: './img/ikon-192.png', i512: './img/ikon-512.png', m512: './img/ikon-maskable-512.png' },
  data: null, _jalan: null,
  GEN: 2,   // versi cara membuat ikon; naik = perangkat membuat ulang ikonnya sekali
  GEN_M: 2, MAKS_IKON: 24000,   // versi cara menulis manifest; batas panjang ikon yang ditanam (huruf)
  basi: function () { return this.ada() && this.data.g !== this.GEN; },
  muat: function () { try { this.data = JSON.parse(localStorage.getItem(this.K) || 'null'); } catch (e) { this.data = null; } return this.data; },
  ada: function () { return !!(this.data && this.data.i192); },
  /* HTML lambang untuk menu/kop: logo kustom atau ikon masjid bawaan */
  html: function (cadangan) { return this.ada() ? '<img src="' + this.data.i192 + '" alt="Logo">' : (cadangan || ik('masjid')); },
  url: function (rel) { return new URL(rel, location.href).href; },

  /* Terapkan ke elemen yang sudah ada di layar */
  terapkan: function () {
    var d = this.ada() ? this.data : null;
    var pasangLink = function (rel, href, sizes) {
      var l = document.querySelector('link[rel="' + rel + '"]'); if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); }
      if (!l.dataset.asli) l.dataset.asli = l.getAttribute('href') || './img/ikon-192.png';
      l.setAttribute('href', href || l.dataset.asli); if (sizes) l.setAttribute('sizes', sizes);
    };
    pasangLink('icon', d ? d.fav : null); pasangLink('apple-touch-icon', d ? d.apple : null);
    $$('.lambang[data-logo], #awal .logo').forEach(function (el) { el.innerHTML = Logo.html(el.id === 'awal' ? null : undefined); el.classList.toggle('kustom', !!d); if (el.getAttribute('data-logo') === 'besar') Logo.perbesar(el); });
  },

  /* Dipanggil setelah boot: ambil logo baru hanya bila versinya berbeda */
  sinkron: function (sk) {
    sk = sk || {};
    if (sk.identitas) Identitas.terima(sk.identitas);
    var vServer = sk.logo_v || '', vLokal = (this.data || {}).v || '', fotoSama = (sk.foto_v || '') === FotoMasuk.v();
    var basi = !!sk.logo && this.basi();
    if (vServer === vLokal && fotoSama && !basi) return Promise.resolve(false);
    if (!sk.logo && fotoSama) return this.reset(vServer).then(function () { return true; });
    return this.ambil(basi ? '' : vLokal);
  },
  /* Perangkat baru (belum login): cek sekali per sesi tab agar layar masuk ikut memakai logo */
  cekAwal: function () {
    try { if (sessionStorage.getItem('logo_cek')) return; sessionStorage.setItem('logo_cek', '1'); } catch (e) { }
    this.ambil(this.basi() ? '' : (this.data || {}).v || '').catch(function () { });
  },
  ambil: function (vLokal) {
    if (this._jalan) return this._jalan;
    var self = this;
    this._jalan = API.panggil('logo.ambil', { v: vLokal || '', fv: FotoMasuk.v() }, { diam: true }).then(function (r) {
      self._jalan = null;
      if (r && r.foto) FotoMasuk.terima(r.foto);
      if (r && r.identitas) Identitas.terima(r.identitas);
      if (!r || r.sama) return false;
      if (!r.ada || !r.data) return self.reset(r.v).then(function () { return true; });
      return self.pasang({ v: r.v, latar: r.latar, penuh: r.penuh, data: r.data }).then(function () { return true; });
    }, function (er) { self._jalan = null; throw er; });
    return this._jalan;
  },

  /* ---------- pembuatan ikon di kanvas ---------- */
  gambar: function (src) {
    return new Promise(function (ok, gagal) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { gagal(new Error('Gambar logo tidak dapat dibaca.')); }; im.src = src; });
  },
  kanvas: function (im, uk, latar, skala, sudut) {
    var c = document.createElement('canvas'); c.width = c.height = uk; var g = c.getContext('2d');
    if (latar) {
      g.fillStyle = latar;
      if (sudut) { var r = uk * sudut; g.beginPath(); g.moveTo(r, 0); g.arcTo(uk, 0, uk, uk, r); g.arcTo(uk, uk, 0, uk, r); g.arcTo(0, uk, 0, 0, r); g.arcTo(0, 0, uk, 0, r); g.closePath(); g.fill(); }
      else g.fillRect(0, 0, uk, uk);
    }
    var s = uk * skala, k = Math.min(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(im, (uk - w) / 2, (uk - h) / 2, w, h);
    return c;
  },
  /* Logo berbentuk petak (persegi/rounded) sering punya tepi putih di sekelilingnya. Ambil petaknya saja dan warna
     latar dalamnya, agar ikon HP tampil penuh tanpa bingkai putih. Bentuk lain (emblem, lingkaran) → null. */
  petak: function (im) {
    var W = Math.min(1024, im.width), H = Math.max(1, Math.round(im.height * W / im.width)), N = W * H;
    var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
    var img = g.getImageData(0, 0, W, H), d = img.data, tanda = new Int32Array(N), antre = new Int32Array(N);
    var polos = function (p) { var i = p * 4; if (d[i + 3] < 24) return true; var mn = Math.min(d[i], d[i + 1], d[i + 2]); return mn >= 225 && Math.max(d[i], d[i + 1], d[i + 2]) - mn <= 14; };
    var sebar = function (awal, no, cocok) {
      var a = 0, b = 0, kotak = [W, H, 0, 0];
      var masuk = function (p) { if (!tanda[p] && cocok(p)) { tanda[p] = no; antre[b++] = p; } };
      awal.forEach(masuk);
      while (a < b) {
        var p = antre[a++], x = p % W, y = (p - x) / W;
        if (x < kotak[0]) kotak[0] = x; if (y < kotak[1]) kotak[1] = y; if (x > kotak[2]) kotak[2] = x; if (y > kotak[3]) kotak[3] = y;
        if (x > 0) masuk(p - 1); if (x < W - 1) masuk(p + 1); if (y > 0) masuk(p - W); if (y < H - 1) masuk(p + W);
      }
      return { luas: b, kotak: kotak };
    };
    var tepi = [], x, y, p;
    for (x = 0; x < W; x++) tepi.push(x, N - W + x);
    for (y = 0; y < H; y++) tepi.push(y * W, y * W + W - 1);
    sebar(tepi, 1, polos);                                             // 1 = latar polos di sekeliling
    var besar = null, no = 2;
    for (p = 0; p < N; p++) if (!tanda[p]) { var r = sebar([p], no, function () { return true; }); r.no = no++; if (!besar || r.luas > besar.luas) besar = r; }
    if (!besar) return null;
    var k = besar.kotak, lb = k[2] - k[0] + 1, tg = k[3] - k[1] + 1;
    if (lb * tg < N * 0.5 || besar.luas < lb * tg * 0.88 || Math.abs(lb - tg) > Math.max(lb, tg) * 0.08) return null;
    for (p = 0; p < N; p++) if (tanda[p] !== besar.no) d[p * 4 + 3] = 0;   // hanya petaknya (bintik di tepi ikut hilang)
    g.putImageData(img, 0, 0);
    var warna = [[], [], []];
    [0.09, 0.91].forEach(function (fx) {
      for (var fy = 0.3; fy <= 0.7; fy += 0.02) { var i = (Math.round(k[1] + tg * fy) * W + Math.round(k[0] + lb * fx)) * 4; for (var j = 0; j < 3; j++) warna[j].push(d[i + j]); }
    });
    var latar = '#' + warna.map(function (a) { a.sort(function (m, n) { return m - n; }); return ('0' + a[a.length >> 1].toString(16)).slice(-2); }).join('');
    var h = document.createElement('canvas'); h.width = lb; h.height = tg; h.getContext('2d').drawImage(c, -k[0], -k[1]);
    return { kanvas: h, latar: latar };
  },
  /* Manifest mengikuti logo sekolah. Chrome Android mengunduh ikon layar utama langsung dari jaringan (melewati service
     worker), jadi gambarnya ditanam di dalam manifest sebagai data URL. Alamat ikon ikut ditulis ke dalam aplikasi yang dibuat
     Android, sehingga HARUS pendek: satu gambar JPEG < 24 ribu huruf (dulu ±200 ribu, sebagian HP gagal memasang). */
  kecilkan: function (src) {
    var self = this;
    return this.gambar(src).then(function (im) {
      var hasil = null;
      [[256, 0.9], [256, 0.82], [256, 0.74], [224, 0.78], [192, 0.8], [192, 0.7], [192, 0.58], [160, 0.6], [144, 0.5]].some(function (x) {
        var c = document.createElement('canvas'); c.width = c.height = x[0]; var g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, x[0], x[0]);
        hasil = { u: c.toDataURL('image/jpeg', x[1]), uk: x[0] }; return hasil.u.length <= self.MAKS_IKON;
      });
      return hasil;
    });
  },
  manifes: function (m512) {
    var self = this;
    return Promise.all([this.kecilkan(m512), fetch('./manifest.json?asli=1', { cache: 'no-cache' }).then(function (r) { return r.json(); })]).then(function (h) {
      var a = h[1];
      a.icons = [{ src: h[0].u, sizes: h[0].uk + 'x' + h[0].uk, type: 'image/jpeg', purpose: 'any maskable' }];
      (a.shortcuts || []).forEach(function (s) { delete s.icons; });
      return caches.open(self.CACHE).then(function (c) {
        return c.put(self.url('./manifest.json'), new Response(JSON.stringify(a), { headers: { 'Content-Type': 'application/manifest+json' } }));
      });
    }).then(function () { self.data.gm = self.GEN_M; try { localStorage.setItem(self.K, JSON.stringify(self.data)); } catch (e) { } self.pancing(); });
  },
  /* Tulis ulang manifest di HP ini dari ikon yang sudah ada (tanpa panggilan server). Pilihan "pakai ikon bawaan" = manifest asli. */
  pasangManifes: function () {
    var self = this; if (!window.caches) return Promise.resolve();
    return caches.open(this.CACHE).then(function (c) {
      if (Pasang.aman() || !self.ada()) return c.delete(self.url('./manifest.json')).then(self.pancing);
      return c.match(self.url(self.BERKAS.m512)).then(function (r) { return r ? r.blob() : null; }).then(function (b) {
        if (!b) return; var u = URL.createObjectURL(b);
        return self.manifes(u).then(function () { URL.revokeObjectURL(u); });
      });
    });
  },
  /* HP yang sudah menyimpan manifest cara lama (terlalu besar) → diperkecil sekali */
  perbaiki: function () { if (this.ada() && !this.basi() && this.data.gm !== this.GEN_M && !Pasang.aman()) this.pasangManifes().catch(function () { }); },
  /* Chrome menyimpan manifest yang sudah dibacanya; pasang ulang tautannya agar dibaca lagi */
  pancing: function () {
    var pasang = function () { var l = document.querySelector('link[rel=manifest]'); if (!l) return; var b = l.cloneNode(); l.parentNode.removeChild(l); document.head.appendChild(b); };
    var sw = navigator.serviceWorker; if (!sw) return;
    if (sw.controller) pasang(); else sw.addEventListener('controllerchange', pasang, { once: true });
  },
  /* o = { data (data URL logo), latar '#RRGGBB', penuh 'Y'|'N' } → { i192, i512, m512, apple, fav, dalam } (data URL PNG)
     i192/i512/m512/apple = ikon di HP; dalam/fav = lambang di dalam aplikasi dan tab peramban. */
  buat: function (o) {
    var self = this, latar = o.latar || this.LATAR, penuh = o.penuh !== 'N';
    return this.gambar(o.data).then(function (im) {
      var png = function (c) { return c.toDataURL('image/png'); };
      var x = {
        i192: png(self.kanvas(im, 192, penuh ? latar : '', penuh ? 0.78 : 1, penuh ? 0.22 : 0)),
        i512: png(self.kanvas(im, 512, penuh ? latar : '', penuh ? 0.78 : 1, penuh ? 0.22 : 0)),
        m512: png(self.kanvas(im, 512, latar, 0.56, 0)),            // zona aman ikon adaptif Android (lingkaran 80%)
        apple: png(self.kanvas(im, 180, latar, 0.78, 0)),           // iPhone tidak mendukung transparansi
        fav: png(self.kanvas(im, 64, penuh ? latar : '', penuh ? 0.84 : 1, penuh ? 0.22 : 0))
      };
      x.dalam = x.i192;
      var t = penuh ? null : self.petak(im);
      if (t) {
        x.i192 = png(self.kanvas(t.kanvas, 192, '', 1, 0));
        x.i512 = png(self.kanvas(t.kanvas, 512, '', 1, 0));
        x.m512 = png(self.kanvas(t.kanvas, 512, t.latar, 0.8, 0));      // mengisi bentuk ikon Android
        x.apple = png(self.kanvas(t.kanvas, 180, t.latar, 0.92, 0));
      }
      return x;
    });
  },
  /* Normalisasi berkas unggahan admin → PNG persegi 512 px (transparan dipertahankan) */
  normalisasi: function (file) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (PNG, JPG, WebP, atau SVG).'));
      if (file.size > 10 * 1024 * 1024) return gagal(new Error('Gambar terlalu besar (maks. 10 MB).'));
      var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); }; fr.readAsDataURL(file);
    }).then(function (url) { return self.gambar(url); }).then(function (im) {
      var kecil = Math.max(im.width, im.height) < 192;
      return { data: self.kanvas(im, 512, '', 1, 0).toDataURL('image/png'), kecil: kecil, lebar: im.width, tinggi: im.height };
    });
  },
  /* Logo berbentuk ikon penuh (persegi/rounded, latar sendiri)? → tidak perlu diberi latar warna lagi.
     Lingkaran / emblem transparan menutup < 88% bidang → tetap diberi latar. */
  penuhSendiri: function (src) {
    return this.gambar(src).then(function (im) {
      var n = 48, c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, n, n);
      var d = g.getImageData(0, 0, n, n).data, isi = 0; for (var i = 3; i < d.length; i += 4) if (d[i] > 200) isi++;
      return isi / (n * n) >= 0.88;
    }).catch(function () { return false; });
  },
  /* Versi 512 px dari Cache Storage untuk lambang besar (halaman masuk); i192 dipakai dulu sebagai cadangan */
  perbesar: function (el) {
    if (!el || !this.ada() || !window.caches) return;
    var self = this, v = (this.data || {}).v;
    caches.open(this.CACHE).then(function (c) { return c.match(self.url(self.BERKAS.i512)); }).then(function (r) { return r ? r.blob() : null; }).then(function (b) {
      var img = el.querySelector('img'); if (!b || !img || (self.data || {}).v !== v) return;
      if (self._u512) URL.revokeObjectURL(self._u512); self._u512 = URL.createObjectURL(b); img.src = self._u512;
    }).catch(function () { });
  },
  dataKeBlob: function (u) { var p = u.split(','), b = atob(p[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/png' }); },

  /* Simpan ikon hasil olahan di perangkat ini */
  pasang: function (o) {
    var self = this;
    return this.buat(o).then(function (ik_) {
      self.data = { v: o.v, g: self.GEN, latar: o.latar, penuh: o.penuh, i192: ik_.dalam, apple: ik_.apple, fav: ik_.fav };
      try { localStorage.setItem(self.K, JSON.stringify(self.data)); } catch (e) { }
      self.terapkan();
      if (!window.caches) return;
      return caches.open(self.CACHE).then(function (c) {
        return Promise.all(Object.keys(self.BERKAS).map(function (k) {
          return c.put(self.url(self.BERKAS[k]), new Response(self.dataKeBlob(ik_[k]), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' } }));
        }));
      }).then(function () { return self.pasangManifes(); }).catch(function () { });
    });
  },
  reset: function (v) {
    this.data = { v: v || '' };
    try { localStorage.setItem(this.K, JSON.stringify(this.data)); } catch (e) { }
    this.terapkan();
    return window.caches ? caches.delete(this.CACHE).then(this.pancing).catch(function () { }) : Promise.resolve();
  },
  /* Unduh ikon yang sedang berlaku (kustom bila ada, bawaan bila tidak) */
  unduh: function (k, nama) {
    var url = this.url(this.BERKAS[k]);
    return (window.caches ? caches.open(this.CACHE).then(function (c) { return c.match(url); }) : Promise.resolve(null))
      .then(function (r) { return r || fetch(url); }).then(function (r) { return r.blob(); }).then(function (b) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      });
  }
};
Logo.muat();

/* =====================================================================
 * FOTO HALAMAN MASUK: pengganti gambar gedung bawaan, diunggah Super Admin di Profil Lembaga.
 *   • localStorage 'simonika_foto' : versi + ada/tidak
 *   • Cache Storage 'foto-kustom'  : gambarnya, sehingga tampil sebelum masuk tanpa mengunduh ulang
 * Selama foto sendiri terpasang, awan & siluet lewat (dibuat khusus untuk gambar bawaan) disembunyikan.
 * ===================================================================== */
var FotoMasuk = {
  K: 'simonika_foto', CACHE: 'foto-kustom', BERKAS: './foto-masuk-kustom', ASAL: './img/masuk-sekolah.jpg', W: 1600, H: 854,
  KOSONG: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  url: '',
  info: function () { try { return JSON.parse(localStorage.getItem(this.K) || 'null') || {}; } catch (e) { return {}; } },
  v: function () { return this.info().v || ''; },
  ada: function () { return !!this.info().ada; },
  src: function () { return this.url || (this.ada() ? this.KOSONG : this.ASAL); },
  catat: function (o) { try { localStorage.setItem(this.K, JSON.stringify(o)); } catch (e) { } },
  alamat: function () { return new URL(this.BERKAS, location.href).href; },
  muat: function () {
    var self = this; if (!this.ada()) return;
    this.terapkan();
    var hilang = function () { self.catat({}); try { sessionStorage.removeItem('logo_cek'); } catch (e) { } self.terapkan(); };
    if (!window.caches) return hilang();
    caches.open(this.CACHE).then(function (c) { return c.match(self.alamat()); }).then(function (r) { return r ? r.blob() : null; })
      .then(function (b) { if (!b) return hilang(); self.url = URL.createObjectURL(b); self.terapkan(); }, hilang);
  },
  terapkan: function () {
    var h = document.documentElement, pakai = this.ada();
    h.classList.toggle('foto-kustom', pakai);
    if (this.url) h.style.setProperty('--foto-masuk', 'url("' + this.url + '")'); else h.style.removeProperty('--foto-masuk');
    var img = document.querySelector('.lm-foto'); if (img && img.getAttribute('src') !== this.src()) img.src = this.src();
    if (window.LatarMasuk && LatarMasuk.akar && LatarMasuk.hidup()) LatarMasuk.tata();
  },
  /* balasan server: {v, ada, sama?, data?} */
  terima: function (f) {
    if (f.sama) return;
    if (f.ada && f.data) return this.pasang(f.v, f.data);
    if (this.ada() || this.v() !== (f.v || '')) this.reset(f.v);
  },
  pasang: function (v, data) {
    var self = this, p = data.split(','), b = atob(p[1]), a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    var jenis = (p[0].match(/data:([^;]+)/) || [])[1] || 'image/jpeg', blob = new Blob([a], { type: jenis });
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(blob); this.catat({ v: v, ada: true }); this.terapkan();
    if (!window.caches) return Promise.resolve();
    return caches.open(this.CACHE).then(function (c) { return c.put(self.alamat(), new Response(blob, { headers: { 'Content-Type': jenis } })); }).catch(function () { });
  },
  reset: function (v) {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = ''; this.catat({ v: v || '', ada: false }); this.terapkan();
    return window.caches ? caches.delete(this.CACHE).catch(function () { }) : Promise.resolve();
  },
  /* Berkas unggahan admin → JPG 1600×854 (dipotong di tengah), cukup tajam dan ringan untuk HP */
  normalisasi: function (file) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (JPG, PNG, atau WebP).'));
      if (file.size > 20 * 1024 * 1024) return gagal(new Error('Foto terlalu besar (maks. 20 MB).'));
      var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); }; fr.readAsDataURL(file);
    }).then(function (u) { return Logo.gambar(u); }).then(function (im) {
      var c = document.createElement('canvas'); c.width = self.W; c.height = self.H; var g = c.getContext('2d');
      var k = Math.max(self.W / im.width, self.H / im.height), w = im.width * k, h = im.height * k;
      g.fillStyle = '#fff'; g.fillRect(0, 0, self.W, self.H); g.imageSmoothingQuality = 'high'; g.drawImage(im, (self.W - w) / 2, (self.H - h) / 2, w, h);
      return { data: c.toDataURL('image/jpeg', 0.82), kecil: im.width < 1100, tegak: im.height > im.width };
    });
  }
};
FotoMasuk.muat();

/* =====================================================================
 * TULISAN HALAMAN MASUK (nama sekolah, judul, keterangan, sapaan, baris bawah),
 * diatur di Profil Lembaga. Disimpan di perangkat agar tampil sebelum masuk.
 * ===================================================================== */
var Identitas = {
  K: 'simonika_identitas',
  bawaan: function () {
    return { judul: MEREK.aplikasi, sekolah: MEREK.sekolah,
      keterangan: 'Sistem Monitoring Kinerja, Akademik, Administrasi & Kesiswaan Islami',
      sapaan: 'Assalamu\'alaikum! Masuk dengan akun yang diberikan sekolah.',
      kaki: '© ' + new Date().getFullYear() + ' SIMONIKA Terpadu' };
  },
  data: function () { try { return JSON.parse(localStorage.getItem(this.K) || 'null') || {}; } catch (e) { return {}; } },
  isi: function () {
    var d = this.data(), b = this.bawaan();
    return { judul: d.judul || b.judul, sekolah: d.nama || b.sekolah, keterangan: d.keterangan || b.keterangan, sapaan: d.sapaan || b.sapaan, kaki: d.kaki || b.kaki };
  },
  terima: function (o) {
    if (!o) return;
    try { localStorage.setItem(this.K, JSON.stringify(o)); } catch (e) { }
    this.terapkan();
  },
  terapkan: function () {
    var x = this.isi(), tulis = function (sel, t) { $$(sel).forEach(function (el) { if (el.textContent !== t) el.textContent = t; }); };
    tulis('.lm-nama, .vf-merek b', x.judul); tulis('.lm-sekolah, .vf-merek small', x.sekolah);
    tulis('.lm-tagline', x.keterangan); tulis('.lm-sub', x.sapaan); tulis('.lm-hak, .lm-kaki, .vf-hak', x.kaki);
  }
};
