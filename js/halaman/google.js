/* =====================================================================
 * v1.10 — Daftar isian formulir Data Siswa & Data Guru/Tendik (satu sumber untuk input Admin
 * dan pendaftaran mandiri), tombol "Masuk dengan Google", formulir daftar, dan persetujuannya.
 * ===================================================================== */
var FORMULIR = {
  siswa: function (r, kelas) {
    return [{ k: 'NIS', label: 'NIS', wajib: true, baca: !!r.id, bantu: r.id ? 'NIS tidak dapat diubah' : '' }, { k: 'NISN', label: 'NISN' }, { k: 'nama', label: 'Nama lengkap', wajib: true, penuh: true },
      { k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilih', kosong: false, opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']] }, { k: 'kelas', label: 'Kelas', tipe: 'pilih', wajib: true, opsi: opsiDari(kelas, 'id', 'nama') },
      { k: 'program', label: 'Program / peminatan', daftar: ['IPA', 'IPS', 'Bahasa', 'Keagamaan'], ph: 'Kosong = ikuti jurusan kelas' }, { k: 'cita_cita', label: 'Cita-cita', daftar: ['Dokter', 'Guru', 'Polisi', 'TNI', 'Perawat', 'Insinyur', 'Pengusaha', 'Ustadz/Ustadzah', 'Programmer', 'Bidan'] },
      { k: 'tempat_lahir', label: 'Tempat lahir' }, { k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal' }, { k: 'tahun_masuk', label: 'Tahun masuk', tipe: 'angka' }, { k: 'no_wa', label: 'No. WA siswa', tipe: 'hp', ph: '08xxxxxxxxxx' },
      { k: 'nama_ortu', label: 'Nama orang tua / wali' }, { k: 'no_wa_ortu', label: 'No. WA orang tua', tipe: 'hp', ph: '08xxxxxxxxxx', bantu: 'Dipakai untuk notifikasi presensi, SP & infak' }, { k: 'email_ortu', label: 'Email orang tua', tipe: 'email' },
      { k: 'alamat', label: 'Alamat', tipe: 'area', baris: 2 }, { k: 'keterangan', label: 'Keterangan', penuh: true }];
  },
  pegawai: function (r) {
    return [{ k: 'NIP', label: 'NIP / NIY', wajib: true, baca: !!r.id, bantu: r.id ? 'NIP tidak dapat diubah' : 'Juga dipakai sebagai username akun' }, { k: 'NUPTK', label: 'NUPTK' }, { k: 'nama', label: 'Nama lengkap & gelar', wajib: true, penuh: true },
      { k: 'jabatan', label: 'Jabatan', penuh: true, daftar: ['Kepala Sekolah', 'Wakasek Kurikulum', 'Wakasek Kesiswaan', 'Wakasek Sarpras', 'Wakasek Humas', 'Wakasek Keagamaan', 'Pengawas Sekolah', 'Ketua Yayasan', 'Guru Matematika', 'Guru PAI', 'Guru BK', 'Guru Kesiswaan', 'Kepala TU', 'Staf TU', 'Bendahara'],
        bantu: 'Peran akun mengikuti jabatan: <b>Kepala Sekolah</b> → Kepala Sekolah · <b>Wakasek …</b> → Wakil Kepala Sekolah + bidangnya · <b>Pengawas</b> → Pengawas · <b>Ketua/Pengurus Yayasan</b> → Yayasan. Pimpinan yang juga mengajar tetap mendapat peran Guru (isi jabatan mis. <i>Wakasek Kesiswaan / Guru PJOK</i> atau isi Penugasan Mengajar).' },
      { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: ['Guru', 'BK', 'TU', 'Pimpinan'] }, { k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilih', kosong: false, opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']] },
      { k: 'tempat_lahir', label: 'Tempat lahir', ph: 'mis. Ciamis' }, { k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal', bantu: 'Untuk kalender ulang tahun' }, { k: 'tmt', label: 'TMT (mulai mengabdi)', tipe: 'tanggal', bantu: 'Untuk menghitung lama pengabdian' }, { k: 'status_kepegawaian', label: 'Status kepegawaian', daftar: ['PNS DPK', 'PPPK', 'GTY', 'PTY', 'GTT', 'PTT', 'Honorer'] }, { k: 'no_wa', label: 'No. WhatsApp', tipe: 'hp', ph: '08xxxxxxxxxx' }, { k: 'email', label: 'Email', tipe: 'email' },
      { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif / pindah']] }];
  }
};

/* ---------- tombol "Masuk dengan Google" di halaman masuk ---------- */
var MasukGoogle = {
  K: 'simonika_google', sedang: false, skrip: null,
  pasang: function (wadah) {
    if (!wadah) return;
    var lama = null; try { lama = JSON.parse(localStorage.getItem(this.K) || 'null'); } catch (e) { }
    if (lama && lama.google) MasukGoogle.gambar(wadah, lama);
    API.panggil('auth.config', {}, { diam: true }).then(function (c) {
      try { localStorage.setItem(MasukGoogle.K, JSON.stringify(c)); } catch (e) { }
      if (!lama || lama.google !== c.google || lama.daftar !== c.daftar) MasukGoogle.gambar(wadah, c);
    }, function () { });                                  // server lama / tanpa internet: halaman masuk tetap seperti biasa
  },
  muatSkrip: function () {
    if (window.google && window.google.accounts) return Promise.resolve();
    if (!this.skrip) this.skrip = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { MasukGoogle.skrip = null; s.remove(); gagal(new Error('gsi')); };
      document.head.appendChild(s);
    });
    return this.skrip;
  },
  gambar: function (wadah, c) {
    if (!document.body.contains(wadah)) return;
    wadah.hidden = !c.google; wadah.innerHTML = '';
    var kartu = wadah.closest('.lm-kartu'); if (kartu) kartu.classList.toggle('ada-google', !!c.google);
    if (!c.google) return;
    wadah.innerHTML = '<div class="lm-atau"><span>atau</span></div><div class="lm-gbtn"></div>' +
      (c.daftar ? '<p class="lm-g-ket">Siswa &amp; guru yang belum punya akun: masuk dengan Google untuk <b>mendaftar</b>.</p>' : '');
    MasukGoogle.muatSkrip().then(function () {
      var el = $('.lm-gbtn', wadah); if (!el || !window.google || !window.google.accounts) return;
      window.google.accounts.id.initialize({ client_id: c.google, callback: function (r) { MasukGoogle.terima(r.credential); } });
      window.google.accounts.id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.max(220, Math.min(400, el.clientWidth || 300)) });
    }, function () { var el = $('.lm-gbtn', wadah); if (el) el.innerHTML = '<p class="lm-g-ket">Tombol Google tidak dapat dimuat. Periksa koneksi internet.</p>'; });
  },
  terima: function (kred) {
    if (this.sedang || !kred) return; this.sedang = true;
    var cek = $('#ingat'); Sesi.aturIngat(cek ? cek.checked : true, Sesi.usernameDiingat());
    UI.toast('Memeriksa akun Google…', 'info');
    Sesi.masukGoogle(kred).then(function (h) {
      MasukGoogle.sedang = false;
      if (h.masuk) { LatarMasuk.henti(); return Aplikasi.masukShell(); }
      if (h.menunggu) return MasukGoogle.menunggu(h);
      if (h.daftar) FormDaftar.buka(h);
    }, function (er) { MasukGoogle.sedang = false; UI.galat(er); });
  },
  menunggu: function (h) {
    UI.modal({ judul: 'Menunggu Persetujuan', lebar: 'sempit',
      isi: '<p style="margin-top:0">Pendaftaran untuk <b>' + esc(h.email) + '</b> sudah diterima dan menunggu persetujuan Admin sekolah.</p><p class="redup kecil" style="margin-bottom:0">Setelah disetujui, tekan tombol Google lagi untuk masuk.</p>',
      kaki: '<button class="btn emas" data-tutup type="button">Mengerti</button>' });
  }
};
Sesi.masukGoogle = function (kred) {
  Data.hapusSemua();
  var def = Halaman[Router.halamanAwal()], muat = def && def.muat ? def.muat({}, true) : [];
  return T('auth.google', { credential: kred }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
    var d = res.data;
    if (!d.token) return d;                                // belum terdaftar / menunggu persetujuan
    Sesi.simpan(d.token, null);
    var boot = res.sesudah && res.sesudah[0];
    if (!boot || !boot.ok) return Sesi.muatBoot().then(function () { return { masuk: true }; });
    Sesi.terapkanBoot(boot.data);
    (res.sesudah || []).slice(1).forEach(function (r, i) { var q = muat[i]; if (r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    return { masuk: true };
  });
};

/* ---------- pendaftaran mandiri: isian sama dengan input manual Admin ---------- */
var FormDaftar = {
  buka: function (h) {
    var m = UI.modal({ judul: 'Daftar dengan Google', lebar: 'sempit', tetap: true,
      isi: '<p style="margin-top:0">Akun <b>' + esc(h.email) + '</b> belum terdaftar.</p>' +
        (h.ditolak ? '<div class="info emas" style="margin-bottom:12px">' + ik('alert') + '<span>Pendaftaran sebelumnya ditolak: ' + esc(h.ditolak) + '</span></div>' : '') +
        '<p class="redup kecil">Daftar sebagai apa?</p><div class="daftar-pilih"><button class="btn emas" type="button" data-jenis="siswa">' + ik('graduation', 'k') + ' Saya Siswa</button>' +
        '<button class="btn" type="button" data-jenis="pegawai">' + ik('idcard', 'k') + ' Saya Guru / Tendik</button></div>' });
    $$('[data-jenis]', m.el).forEach(function (b) { b.onclick = function () { m.tutup(); FormDaftar.isi(h, b.dataset.jenis); }; });
  },
  bidang: function (h, jenis) {
    var b = jenis === 'siswa' ? FORMULIR.siswa({}, h.kelas) : FORMULIR.pegawai({}).filter(function (x) { return x.k !== 'status'; }).map(function (x) {
      if (x.k === 'NIP') return Object.assign({}, x, { bantu: 'Isi NIP / NIY / NBM Anda' });
      if (x.k === 'kategori') return Object.assign({}, x, { opsi: ['Guru', 'BK', 'TU'] });
      if (x.k === 'email') return Object.assign({}, x, { baca: true, bantu: 'Dari akun Google Anda' });
      return Object.assign({}, x, { bantu: '' });
    });
    return b.concat([{ k: '_foto', label: jenis === 'siswa' ? 'Foto siswa (opsional)' : 'Foto (opsional)', tipe: 'berkas', terima: 'image/jpeg,image/png,image/webp', penuh: true }]);
  },
  isi: function (h, jenis) {
    UI.formModal({ judul: jenis === 'siswa' ? 'Daftar sebagai Siswa' : 'Daftar sebagai Guru / Tendik', lebar: 'lebar', tombol: 'Kirim Pendaftaran', tetap: true, sukses: false,
      atas: '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Isi dengan data asli. Admin sekolah memeriksanya sebelum akun aktif.</span></div>',
      bidang: FormDaftar.bidang(h, jenis), nilai: { nama: h.nama, email: h.email, jenis_kelamin: 'L', tahun_masuk: new Date().getFullYear(), kategori: 'Guru' }, berkas: { maksPx: 600 },
      simpan: function (d) { var foto = d._foto || null; delete d._foto; return T('auth.daftar', { tiket: h.tiket, jenis: jenis, data: d, foto: foto }); },
      setelah: function () { MasukGoogle.menunggu({ email: h.email }); } });
  }
};

/* ---------- persetujuan pendaftaran (Manajemen Akun → Pendaftaran) ---------- */
var PanelDaftar = {
  tampil: function (el, ctx, rows) {
    el.innerHTML = '<div id="t-daftar"></div>';
    Tabel.buat($('#t-daftar', el), { judul: 'Pendaftaran Mandiri (Google)', ikon: 'userPlus', data: rows, st: ctx.st.dft = ctx.st.dft || {}, perHalaman: 25, cari: 'Cari nama, email, NIS/NIP…', cariJuga: ['email', 'nomor'],
      kosong: 'Belum ada pendaftaran. Aktifkan lewat Konfigurasi Sistem → Masuk dengan Google.',
      kolom: [{ k: 'nama', label: 'Pendaftar', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v, r.foto_id) + '<div><b>' + esc(v) + '</b><small>' + esc(r.email) + '</small></div></div>'; } },
        { k: 'jenis', label: 'Sebagai', fmt: function (v) { return lencana(v === 'siswa' ? 'Siswa' : 'Guru/Tendik', v === 'siswa' ? 'biru' : 'emas'); } },
        { k: 'nomor', label: 'NIS / NIP' },
        { k: 'kelas', label: 'Kelas / Jabatan', fmt: function (v, r) { return esc(v || r.data.jabatan || r.data.kategori || '–'); } },
        { k: 'dibuat', label: 'Waktu', fmt: function (v) { return F.tglJam(v); } },
        { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v, v === 'Menunggu' ? 'emas' : v === 'Disetujui' ? 'hijau' : 'merah') + ((r.peringatan || []).length ? ' <span title="Periksa dulu" style="color:var(--emas-teks)">' + ik('alert', 'k') + '</span>' : ''); } }],
      filter: [{ k: 'status', label: 'Status' }],
      klik: function (r) { PanelDaftar.detail(ctx, r); } });
  },
  detail: function (ctx, r) {
    var def = r.jenis === 'siswa' ? FORMULIR.siswa({}, []) : FORMULIR.pegawai({}), menunggu = r.status === 'Menunggu';
    var baris = def.filter(function (x) { return x.k !== 'status' && x.k !== 'email'; }).map(function (x) {
      var v = x.k === 'kelas' ? r.kelas : r.data[x.k];
      if (x.k === 'jenis_kelamin') v = v === 'P' ? 'Perempuan' : v === 'L' ? 'Laki-laki' : '';
      else if (x.tipe === 'tanggal' && v) v = F.tgl(v, true);
      return '<tr><td class="redup">' + esc(x.label) + '</td><td>' + esc(v || '–') + '</td></tr>';
    }).join('');
    var m = UI.modal({ judul: 'Periksa Pendaftaran', lebar: 'lebar',
      isi: (r.peringatan || []).map(function (w) { return '<div class="info emas" style="margin-bottom:10px">' + ik('alert') + '<span>' + esc(w) + '</span></div>'; }).join('') +
        (r.foto_id ? '<a href="' + esc(Drive.gambar(r.foto_id, 1200)) + '" target="_blank" rel="noopener"><img class="daftar-foto" src="' + esc(Drive.gambar(r.foto_id, 400)) + '" alt="Foto pendaftar"></a>' : '<p class="redup kecil">Tanpa foto.</p>') +
        '<table class="t"><tbody><tr><td class="redup">Email Google</td><td>' + esc(r.email) + '</td></tr>' + baris + '</tbody></table>' +
        (menunggu ? '' : '<p class="redup kecil">' + esc(r.status) + ' oleh ' + esc(r.oleh) + (r.catatan ? ' — ' + esc(r.catatan) : '') + '</p>'),
      kaki: menunggu ? '<button class="btn merah" type="button" data-tolak style="margin-right:auto">Tolak</button><button class="btn" data-tutup type="button">Nanti</button><button class="btn emas" type="button" data-setuju>' + ik('check', 'k') + ' Setujui</button>' : '<button class="btn emas" data-tutup type="button">Tutup</button>' });
    if (!menunggu) return;
    var segar = function () { m.tutup(); Sesi.muatBoot().then(function () { Shell.gambarMenu(); }, function () { }); Router.muatUlang(); };
    $('[data-setuju]', m.el).onclick = function () {
      UI.sibuk(this, TS('daftar.setujui', { id: r.id }, ctx)).then(function (h) { UI.toast('Disetujui. ' + h.nama + ' sekarang bisa masuk dengan Google.', 'sukses'); segar(); }, UI.galat);
    };
    $('[data-tolak]', m.el).onclick = function () {
      UI.konfirmasi('Tolak pendaftaran <b>' + esc(r.nama) + '</b>?', { bahaya: true, ok: 'Tolak', input: { label: 'Alasan (ditampilkan kepada pendaftar)' } }).then(function (alasan) {
        if (alasan === false) return;
        TS('daftar.tolak', { id: r.id, alasan: typeof alasan === 'string' ? alasan : '' }, ctx).then(function () { UI.toast('Pendaftaran ditolak.', 'sukses'); segar(); }, UI.galat);
      });
    };
  }
};
