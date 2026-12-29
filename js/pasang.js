/* =====================================================================
 * PASANG APLIKASI DI HP (PWA) — tombol yang selalu ada + panduan sesuai HP
 * Dulu tombol hanya muncul bila Chrome lebih dulu menawarkan pemasangan (beforeinstallprompt). Banyak HP tidak
 * pernah mendapat tawaran itu: tautan dibuka di dalam WhatsApp/Facebook, peramban selain Chrome, iPhone, dan
 * HP yang pernah menolak. Sekarang tombol selalu tampil di HP; bila tawaran Chrome tidak ada, tampil panduannya.
 * ===================================================================== */
var Pasang = {
  K: 'simonika_pasang', AMAN: 'simonika_ikon_bawaan',
  tawaran: function () { return window.PASANG_E || null; },           // ditangkap skrip kecil di index.html
  ua: function () { return navigator.userAgent || ''; },
  data: function () { try { return JSON.parse(localStorage.getItem(this.K) || 'null') || {}; } catch (e) { return {}; } },
  catat: function (o) { try { localStorage.setItem(this.K, JSON.stringify(Object.assign(this.data(), o))); } catch (e) { } },
  terpasang: function () {                                             // sedang dibuka dari ikon di layar utama
    var mm = window.matchMedia; if (navigator.standalone === true) return true;
    return !!mm && ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return mm('(display-mode: ' + m + ')').matches; });
  },
  /* Dibuka dari tautan di aplikasi lain (WhatsApp, dll.): Chrome menandainya "android-app://…". BUKAN tanda sudah terpasang.
     Biasanya tampil di jendela kecil Chrome yang menunya tidak punya "Tambahkan ke layar utama". */
  dariTautan: function () { return /^android-app:/.test(document.referrer || ''); },
  ios: function () { return /iPhone|iPad|iPod/i.test(this.ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  hp: function () { return this.ios() || /Android/i.test(this.ua()); },
  bisa: function () { return !this.terpasang() && (this.hp() || !!this.tawaran()); },
  jenis: function () {
    var u = this.ua(), dalam = /FBAN|FBAV|FB_IAB|Instagram|\bLine\/|MicroMessenger|musical_ly|Bytedance|TikTok|Twitter|Snapchat|Pinterest|WhatsApp|Telegram|; wv\)/i.test(u);
    if (this.ios()) return dalam || !/Safari\//.test(u) ? 'ios-dalam' : /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(u) ? 'ios-lain' : 'ios';
    if (!/Android/i.test(u)) return 'laptop';
    if (dalam) return 'dalam';
    if (/SamsungBrowser/.test(u)) return 'samsung';
    if (/Firefox/.test(u)) return 'firefox';
    var chrome = /Chrome\/\d/.test(u) && !/EdgA|OPR|Opera|MiuiBrowser|UCBrowser|UBrowser|HeyTap|VivoBrowser|HuaweiBrowser|YaBrowser|DuckDuckGo|Vivaldi|QQBrowser|PhoenixBrowser|Version\/\d/.test(u);
    return !chrome ? 'lain' : this.dariTautan() ? 'tautan' : 'chrome';
  },
  alamat: function () { return location.origin + location.pathname; },
  tautanChrome: function () {
    return 'intent://' + location.host + location.pathname + '#Intent;scheme=' + location.protocol.replace(':', '') + ';package=com.android.chrome;S.browser_fallback_url=' +
      encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome') + ';end';
  },

  /* tombol "Pasang" ditekan */
  mulai: function (langsung) {
    var self = this, e = this.tawaran(), d = this.data();
    if (!document.querySelector('link[rel=manifest]') && (langsung || !/^(dalam|samsung|firefox|lain|ios-dalam)$/.test(this.jenis()))) return this.siapkan(langsung);   // logo sekolah belum siap (peramban lain toh diarahkan ke Chrome)
    if (window.PASANG_USANG) { UI.toast('Memakai logo terbaru. Ketuk Pasang sekali lagi.', 'info'); setTimeout(function () { location.reload(); }, 1300); return; }
    if (!e || (this.jenis() === 'samsung' && !langsung)) return this.panduan();      // Samsung Internet sering gagal diam-diam: arahkan ke Chrome dulu
    window.PASANG_E = null;                                            // tawaran Chrome hanya bisa dipakai sekali
    var hasil; try { hasil = Promise.resolve(e.prompt()).then(function () { return e.userChoice; }); } catch (x) { return this.panduan(); }
    return hasil.then(function (r) {
      if (!r || r.outcome !== 'accepted') return;
      self.catat({ coba: Date.now(), ok: 0, kali: (d.kali || 0) + 1 });
      UI.toast('Sedang dipasang. Tunggu sekitar 1 menit, ikon muncul di layar utama HP.', 'sukses');
      if (self.hp()) setTimeout(function () { if (!self.data().ok && !self.terpasang() && !document.hidden && !$('.lapis') && !(window.CBT && CBT.s)) UI.toast('Ikon belum muncul? Ketuk Pasang lagi untuk melihat cara lain.', 'info'); }, 90000);
    }, function () { self.panduan(); });
  },

  /* Ditekan sebelum logo sekolah selesai diunduh: tunggu dulu, supaya ikon di HP bukan ikon bawaan */
  siapkan: function (langsung) {
    var self = this, m = UI.modal({ judul: 'Menyiapkan ikon', lebar: 'sempit', isi: '<div class="psg-siap" role="status"><span class="putar"></span><span>Logo sekolah sedang disiapkan untuk ikon di HP ini. Biasanya kurang dari 15 detik.</span></div>',
      kaki: '<button type="button" class="btn emas blok" data-psg-lanjut disabled>Tunggu sebentar…</button>' });
    var t = $('[data-psg-lanjut]', m.el), selesai = false, siap = function () {
      if (selesai || !m.el.parentNode) return; selesai = true;
      $('.psg-siap', m.el).innerHTML = ik('check') + '<span>Ikon sudah siap.</span>'; t.disabled = false; t.innerHTML = ik('download', 'k') + ' Pasang sekarang';
    };
    t.onclick = function () { m.tutup(); self.mulai(langsung); };
    var tunggu = function () { if (self.tawaran()) return siap(); window.addEventListener('pasang-siap', siap, { once: true }); setTimeout(siap, 3500); };   // sebagian HP tidak pernah menawarkan: lanjut ke panduan
    if (document.querySelector('link[rel=manifest]')) tunggu(); else window.addEventListener('manifes-siap', tunggu, { once: true });
    return m;
  },

  langkah: function (j) {
    var titik = '<span class="psg-tbl">⋮</span>', bagi = '<span class="psg-tbl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg></span>';
    return {
      chrome: ['Ketuk titik tiga ' + titik + ' di kanan atas Chrome.', 'Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.', 'Ketuk <b>Instal</b>, lalu tunggu sekitar 1 menit sampai ikonnya muncul.'],
      samsung: ['Ketuk tombol di bawah untuk membuka aplikasi ini di <b>Google Chrome</b>.', 'Di Chrome, ketuk titik tiga ' + titik + ' lalu <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.', 'Tidak ada Chrome? Di Samsung Internet ketuk <b>☰</b> → <b>Tambahkan ke</b> → <b>Layar depan</b>.'],
      tautan: ['Halaman ini dibuka dari <b>tautan WhatsApp</b> atau aplikasi lain. Ketuk titik tiga ' + titik + ' di kanan atas, lalu pilih <b>Buka di Chrome</b>.', 'Di Chrome, ketuk titik tiga ' + titik + ' lagi, pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.', 'Tidak ada pilihan itu? Ketuk <b>Salin alamat</b> di bawah, buka aplikasi <b>Chrome</b>, lalu tempel di kolom alamat.'],
      firefox: ['Ketuk titik tiga ' + titik + ' di Firefox.', 'Pilih <b>Instal</b> atau <b>Tambahkan ke Layar utama</b>.', 'Tidak ada pilihannya? Buka lewat Google Chrome dengan tombol di bawah.'],
      lain: ['Peramban ini sering tidak bisa memasang aplikasi. Ketuk tombol di bawah untuk membukanya di <b>Google Chrome</b>.', 'Di Chrome, ketuk titik tiga ' + titik + ' di kanan atas.', 'Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>, lalu <b>Instal</b>.'],
      dalam: ['Halaman ini sedang dibuka <b>di dalam aplikasi lain</b> (WhatsApp, Facebook, Instagram, dll.), jadi belum bisa dipasang.', 'Ketuk <b>Buka di Google Chrome</b> di bawah. Bila tidak pindah: ketuk titik tiga ' + titik + ' → <b>Buka di Chrome</b>, atau salin alamatnya lalu tempel di Chrome.', 'Di Chrome, ketuk <b>Pasang aplikasi di HP</b>.'],
      ios: ['Ketuk tombol <b>Bagikan</b> ' + bagi + ' di Safari.', 'Gulir ke bawah, pilih <b>Tambah ke Layar Utama</b>.', 'Ketuk <b>Tambah</b>. Ikonnya langsung muncul.'],
      'ios-lain': ['Ketuk tombol <b>Bagikan</b> ' + bagi + ' di dekat alamat situs.', 'Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.', 'Tidak ada pilihannya? Salin alamatnya, lalu buka di <b>Safari</b>.'],
      'ios-dalam': ['Halaman ini dibuka di dalam aplikasi lain, jadi belum bisa dipasang.', 'Salin alamatnya, buka <b>Safari</b>, lalu tempel di kolom alamat.', 'Di Safari ketuk <b>Bagikan</b> ' + bagi + ' → <b>Tambah ke Layar Utama</b>.'],
      laptop: ['Buka halaman ini di <b>Google Chrome</b> atau <b>Microsoft Edge</b>.', 'Klik ikon pasang di ujung kanan kolom alamat, atau menu ' + titik + ' → <b>Instal halaman ini sebagai aplikasi</b>.']
    }[j];
  },
  panduan: function () {
    var self = this, j = this.jenis(), d = this.data(), android = /Android/i.test(this.ua()), keChrome = android && j !== 'chrome' && j !== 'tautan';
    var pernah = d.coba && !d.ok && Date.now() - d.coba < 7 * 864e5, ikonSekolah = !!(window.Logo && Logo.ada()) && !this.aman();
    var isi = '<ol class="psg-langkah">' + this.langkah(j).map(function (x) { return '<li><span>' + x + '</span></li>'; }).join('') + '</ol>' +
      '<div class="baris psg-tombol">' + (keChrome ? '<a class="btn emas" href="' + esc(this.tautanChrome()) + '">' + ik('link', 'k') + ' Buka di Google Chrome</a>' : '') +
      '<button type="button" class="btn" data-psg="salin">' + ik('link', 'k') + ' Salin alamat</button>' +
      (j === 'samsung' && this.tawaran() ? '<button type="button" class="btn" data-psg="sini">' + ik('download', 'k') + ' Pasang lewat Samsung Internet</button>' : '') + '</div>' +
      (android ? '<details class="psg-gagal"' + (pernah ? ' open' : '') + '><summary>Sudah dicoba, tetapi ikonnya tidak muncul?</summary><ol>' +
        '<li>Lihat dulu di <b>daftar semua aplikasi</b> (geser layar utama ke atas), cari <b>SIMONIKA</b>. Kalau ada, tekan lama lalu tambahkan ke layar utama.</li>' +
        '<li>Tidak ada? Hapus ikon yang lama dari layar utama, kalau ada, lalu pasang lagi.</li>' +
        '<li>Perbarui <b>Google Chrome</b> dan <b>Layanan Google Play</b> lewat Play Store. Sisakan ruang kosong minimal 300 MB.</li>' +
        (ikonSekolah ? '<li>Masih gagal juga? Pasang memakai ikon bawaan aplikasi. Isi aplikasinya sama, hanya gambar ikon di HP ini yang bukan logo sekolah.<br><button type="button" class="btn kecil" data-psg="aman">' + ik('download', 'k') + ' Pakai ikon bawaan, lalu pasang</button></li>' : '') +
        (this.aman() ? '<li>HP ini memakai ikon bawaan.<br><button type="button" class="btn kecil" data-psg="logo">Kembali ke logo sekolah</button></li>' : '') + '</ol></details>' : '');
    var m = UI.modal({ judul: 'Pasang aplikasi di ' + (this.hp() ? 'HP' : 'laptop'), lebar: 'sempit', isi: isi });
    m.el.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-psg]'); if (!t) return; var a = t.getAttribute('data-psg');
      if (a === 'salin') return salinTeks(self.alamat());
      if (a === 'sini') { m.tutup(); return self.mulai(true); }
      t.disabled = true; t.textContent = 'Menyiapkan…';
      self.aturAman(a === 'aman').then(function () { return jeda(3500); }).then(function () {      // beri waktu Chrome membaca ulang identitas aplikasi
        m.tutup(); if (a === 'logo') return UI.toast('Logo sekolah dipakai lagi untuk pemasangan berikutnya.', 'sukses');
        self.catat({ coba: 0 }); if (self.tawaran()) self.mulai(); else { self.panduan(); UI.toast('Siap. Ikuti langkahnya sekali lagi.', 'sukses'); }
      });
    });
    return m;
  },
  /* cara cadangan: identitas aplikasi memakai berkas manifest & ikon asli di server, tanpa ikon buatan perangkat */
  aman: function () { try { return localStorage.getItem(this.AMAN) === '1'; } catch (e) { return false; } },
  aturAman: function (ya) {
    try { if (ya) localStorage.setItem(this.AMAN, '1'); else localStorage.removeItem(this.AMAN); } catch (e) { }
    return Logo.pasangManifes().catch(function () { });
  },

  /* tombol di halaman masuk */
  masuk: function (el) { if (!el) return; el.hidden = !this.bisa(); el.onclick = function () { Pasang.mulai(); }; },
  /* ajakan ramping di beranda HP; ✕ = sembunyikan 14 hari */
  pita: function () {
    var d = this.data(); if (!this.hp() || !this.bisa() || Date.now() - (d.tutup || 0) < 14 * 864e5) return '';
    return '<div class="psg-pita" id="psg-pita"><button type="button" class="psg-pita-isi" onclick="Pasang.mulai()">' + ik('download') + '<span><b>Pasang aplikasi di HP ini</b><small>Buka lebih cepat langsung dari layar utama</small></span></button>' +
      '<button type="button" class="psg-pita-x" aria-label="Sembunyikan" onclick="Pasang.tutupPita()">' + ik('x', 'k') + '</button></div>';
  },
  tutupPita: function () { this.catat({ tutup: Date.now() }); var p = $('#psg-pita'); if (p) p.remove(); }
};
window.addEventListener('pasang-siap', function () { Pasang.masuk($('#lm-pasang')); });          // tawaran Chrome datang setelah halaman tampil
window.addEventListener('appinstalled', function () { window.PASANG_E = null; Pasang.catat({ ok: Date.now(), coba: 0 }); ['#psg-pita', '#lm-pasang'].forEach(function (s) { var e = $(s); if (e) e.hidden = true; }); UI.toast('Aplikasi terpasang. Buka dari ikon di layar utama HP.', 'sukses'); });

/* ---------- versi baru sudah terunduh saat aplikasi sedang dipakai ---------- */
window.addEventListener('versi-baru', function () {
  if ($('#pita-versi') || (window.CBT && CBT.s)) return;               // jangan mengganggu ujian; berlaku saat aplikasi dibuka lagi
  var e = document.createElement('div'); e.id = 'pita-versi'; e.setAttribute('role', 'status');
  e.innerHTML = '<span>Pembaruan aplikasi sudah siap.</span><button type="button">Perbarui</button><button type="button" aria-label="Nanti">' + ik('x', 'k') + '</button>';
  var b = e.querySelectorAll('button'); b[0].onclick = function () { location.reload(); }; b[1].onclick = function () { e.remove(); };
  document.body.appendChild(e);
});
