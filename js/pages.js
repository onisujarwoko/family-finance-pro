/**
 * pages.js — Family Finance Pro
 * Seluruh 9 halaman autentikasi + modal/bottom sheet interaktif + kompresi struk
 * + ekspor Excel/CSV & Cetak PDF, mengikuti desain Stitch Crimson Obsidian.
 */
(function () {
  'use strict';

  var BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var STATE = { hideSaldo: false, bulanAnggaran: '2026-12', filterTrx: { tipe: 'Semua', q: '' }, filterLap: { periode: 'bulanan', tipe: 'Semua', id_kategori: '', id_akun: '', id_user: '' }, anakAktif: '' };

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rp(v, mask) {
    if (mask && STATE.hideSaldo) return 'Rp •••••••';
    var n = Math.round(Number(v) || 0);
    return (n < 0 ? '-Rp ' : 'Rp ') + Math.abs(n).toLocaleString('id-ID');
  }
  function namaBulan(ym) {
    var p = String(ym || '2026-12').split('-');
    return (BULAN_PANJANG[Number(p[1]) - 1] || p[1]) + ' ' + p[0];
  }
  function geserBulan(ym, delta) {
    var p = String(ym || '2026-12').split('-');
    var y = Number(p[0]), m = Number(p[1]) + delta;
    if (m <= 0) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
    return y + '-' + (m < 10 ? '0' + m : m);
  }
  function isAdminOrMgr() {
    var r = window.Sesi && window.Sesi.me && window.Sesi.me.role;
    return r === 'admin_utama' || r === 'pengelola';
  }
  function isAdmin() {
    return window.Sesi && window.Sesi.me && window.Sesi.me.role === 'admin_utama';
  }
  function kompresGambar(file, maxW) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, (maxW || 1200) / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', 0.76));
        };
        img.onerror = function () { reject(new Error('Gambar tidak valid')); };
        img.src = ev.target.result;
      };
      rd.onerror = reject;
      rd.readAsDataURL(file);
    });
  }
  function eksporCSV(rows, namaFile) {
    var head = ['Tanggal', 'Tipe', 'Kategori', 'Deskripsi', 'Dompet', 'Penginput', 'Nominal'];
    var escCsv = function (v) { return '"' + String(v || '').replace(/"/g, '""') + '"'; };
    var csv = '\uFEFF' + [head.join(',')].concat(rows.map(function (r) {
      return [r.tanggal, r.tipe, r.nama_kategori, r.deskripsi, r.nama_akun, r.nama_user, r.nominal].map(escCsv).join(',');
    })).join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile || 'Laporan_Family_Finance_Pro.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function kartuVirtualHtml(d, compact) {
    var warna = ['crimson', 'slate', 'emerald', 'indigo', 'amber'].indexOf(d.warna_kartu) !== -1 ? d.warna_kartu : 'slate';
    return '<div class="wcard ' + warna + '">' +
      '<div class="wcard-top"><span class="wcard-type">' + esc(d.jenis) + '</span>' +
      '<span class="wcard-mask tnum">' + (d.nomor_mask ? '•••• ' + esc(d.nomor_mask) : (d.jenis === 'Cash' ? 'TUNAI' : '')) + '</span></div>' +
      '<div><div class="wcard-nm">' + esc(d.nama_akun) + (compact ? '' : ' • ' + esc(d.pemilik || '')) + '</div>' +
      '<div class="wcard-bal tnum">' + rp(d.saldo_terkini, true) + '</div></div></div>';
  }
  function barisTransaksiHtml(t, editable) {
    var isIn = t.tipe === 'Pemasukan', isOut = t.tipe === 'Pengeluaran';
    var cls = isIn ? 'txt-in' : (isOut ? 'txt-out' : 'txt-info');
    var bg = isIn ? 'var(--success-tint)' : (isOut ? 'var(--danger-tint)' : 'var(--info-tint)');
    var tanda = isIn ? '+' : (isOut ? '-' : '');
    return '<div class="trx-row">' +
      '<div class="trx-ico" style="background:' + bg + ';color:' + (isIn ? 'var(--success)' : (isOut ? 'var(--danger)' : 'var(--info)')) + '">' + window.ikon(t.ikon || (isIn ? 'briefcase' : 'tag'), 18) + '</div>' +
      '<div class="trx-mid"><b>' + esc(t.deskripsi || t.nama_kategori) + (t.url_bukti ? ' <span class="muted" title="Ada bukti">' + window.ikon('clip', 12) + '</span>' : '') + '</b>' +
      '<small>' + esc(t.nama_kategori) + ' • ' + esc(t.nama_akun) + (t.nama_akun_tujuan ? ' → ' + esc(t.nama_akun_tujuan) : '') + ' • Oleh: ' + esc(t.nama_user) + '</small></div>' +
      '<div class="trx-right"><b class="tnum ' + cls + '">' + tanda + rp(t.nominal, true) + '</b>' +
      (editable ? '<div class="trx-actions">' +
        (t.url_bukti ? '<button class="mini-ico" data-bukti="' + esc(t.url_bukti) + '" title="Lihat bukti">' + window.ikon('eye', 14) + '</button>' : '') +
        '<button class="mini-ico" data-edit-trx="' + esc(t.id) + '" title="Ubah">' + window.ikon('edit', 14) + '</button>' +
        '<button class="mini-ico del" data-del-trx="' + esc(t.id) + '" title="Hapus">' + window.ikon('trash', 14) + '</button>' +
      '</div>' : (t.url_bukti ? '<div class="trx-actions"><button class="mini-ico" data-bukti="' + esc(t.url_bukti) + '" title="Lihat bukti">' + window.ikon('eye', 14) + '</button></div>' : '')) +
      '</div></div>';
  }

  /* ==========================================================
   * MODAL / BOTTOM SHEET HELPERS
   * ========================================================== */
  function bukaModalTransaksi(presetTipe, editObj, onDone) {
    var master = (window.Sesi.boot && window.Sesi.boot.master) || { dompet: [], kategori: [] };
    var tipe = (editObj && editObj.tipe) || presetTipe || 'Pengeluaran';
    var buktiData = '';

    var body = '' +
      '<div class="chips" style="margin-bottom:14px">' +
        ['Pengeluaran', 'Pemasukan', 'Transfer'].map(function (tp) {
          return '<button type="button" class="chip' + (tipe === tp ? ' on' : '') + '" data-mtipe="' + tp + '">' + tp + '</button>';
        }).join('') +
      '</div>' +
      '<form id="f-trx">' +
        '<div class="field"><label>Nominal (Rp)</label><input class="inp tnum" id="mt-nom" type="number" min="1" placeholder="Contoh: 150000" value="' + (editObj ? esc(editObj.nominal) : '') + '" required style="font-size:20px;font-weight:700;height:50px"></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Tanggal</label><input class="inp" id="mt-tgl" type="date" value="' + (editObj ? esc(String(editObj.tanggal).slice(0, 10)) : esc(window.Sesi.today())) + '" required></div>' +
          '<div class="field" id="wrap-mt-kat"><label>Kategori</label><select class="inp" id="mt-kat"></select></div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label id="lbl-mt-akun">Dompet / Akun</label><select class="inp" id="mt-akun">' +
            master.dompet.map(function (d) { return '<option value="' + esc(d.id) + '"' + (editObj && editObj.id_akun === d.id ? ' selected' : '') + '>' + esc(d.nama_akun) + ' (' + rp(d.saldo_terkini) + ')</option>'; }).join('') +
          '</select></div>' +
          '<div class="field" id="wrap-mt-tujuan" hidden><label>Dompet Tujuan</label><select class="inp" id="mt-tujuan">' +
            master.dompet.map(function (d) { return '<option value="' + esc(d.id) + '"' + (editObj && editObj.id_akun_tujuan === d.id ? ' selected' : '') + '>' + esc(d.nama_akun) + '</option>'; }).join('') +
          '</select></div>' +
        '</div>' +
        '<div class="field"><label>Keterangan / Deskripsi</label><input class="inp" id="mt-desk" placeholder="Misal: Belanja mingguan Superindo" value="' + (editObj ? esc(editObj.deskripsi) : '') + '"></div>' +
        '<div class="field"><label>Foto Struk / Bukti Transfer (Opsional)</label>' +
          '<label class="dropzone" id="mt-drop">' + window.ikon('upload', 20) + '<span id="mt-drop-txt">Ketuk untuk unggah foto (otomatis dikompresi)</span><input type="file" id="mt-file" accept="image/*" hidden></label>' +
        '</div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn btn-sec" data-close-modal>Batal</button>' +
          '<button type="submit" class="btn btn-pri" id="mt-save">Simpan Transaksi</button>' +
        '</div>' +
      '</form>';

    var el = window.Modal.buka(editObj ? 'Ubah Transaksi' : 'Catat Transaksi', body);
    function syncTipe() {
      el.querySelectorAll('[data-mtipe]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mtipe') === tipe); });
      var isTrf = tipe === 'Transfer';
      el.querySelector('#wrap-mt-kat').hidden = isTrf;
      el.querySelector('#wrap-mt-tujuan').hidden = !isTrf;
      el.querySelector('#lbl-mt-akun').textContent = isTrf ? 'Dompet Sumber' : 'Dompet / Akun';
      var kats = master.kategori.filter(function (k) { return k.tipe === tipe; });
      el.querySelector('#mt-kat').innerHTML = kats.map(function (k) {
        return '<option value="' + esc(k.id) + '"' + (editObj && editObj.id_kategori === k.id ? ' selected' : '') + '>' + esc(k.nama_kategori) + '</option>';
      }).join('');
    }
    syncTipe();
    el.querySelectorAll('[data-mtipe]').forEach(function (b) {
      b.onclick = function () { tipe = b.getAttribute('data-mtipe'); syncTipe(); };
    });
    el.querySelector('#mt-file').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      el.querySelector('#mt-drop-txt').textContent = 'Mengompresi gambar…';
      kompresGambar(f, 1200).then(function (url) {
        buktiData = url;
        el.querySelector('#mt-drop').innerHTML = '<img src="' + url + '" alt="Pratinjau bukti"><span>Foto siap diunggah ✓</span>';
      }).catch(function () { window.Toast('Gagal membaca file gambar.', 'err'); });
    };
    el.querySelector('#f-trx').onsubmit = function (e) {
      e.preventDefault();
      var btn = el.querySelector('#mt-save');
      btn.disabled = true; btn.textContent = 'Menyimpan…';
      var pl = {
        id: editObj ? editObj.id : undefined,
        tipe: tipe,
        nominal: Number(el.querySelector('#mt-nom').value),
        tanggal: el.querySelector('#mt-tgl').value,
        id_kategori: tipe === 'Transfer' ? '' : el.querySelector('#mt-kat').value,
        id_akun: el.querySelector('#mt-akun').value,
        id_akun_tujuan: tipe === 'Transfer' ? el.querySelector('#mt-tujuan').value : '',
        deskripsi: el.querySelector('#mt-desk').value.trim(),
        bukti_data_url: buktiData || undefined
      };
      window.T('transaksi.simpan', pl, { sesudah: [['dash.data', { bulan: window.Sesi.bulanAktif() }]] }).then(function () {
        window.Modal.tutup();
        window.Toast(editObj ? 'Transaksi diperbarui!' : 'Transaksi berhasil dicatat!', 'ok');
        if (onDone) onDone(); else window.Router.muatUlang();
      }, function (err) {
        btn.disabled = false; btn.textContent = 'Simpan Transaksi';
        window.Toast(err.message, 'err');
      });
    };
  }

  function konfirmasiHapus(judul, previewHtml, pesan, onConfirm) {
    var html = '<div class="preview-box">' + previewHtml + '</div>' +
      '<p class="muted" style="margin:0 0 12px;font-size:13px">' + esc(pesan) + '</p>' +
      '<div class="sheet-foot">' +
        '<button type="button" class="btn btn-sec" data-close-modal>Batal</button>' +
        '<button type="button" class="btn btn-pri" id="cf-yes">Ya, Hapus</button>' +
      '</div>';
    var el = window.Modal.buka(judul, html);
    el.querySelector('#cf-yes').onclick = function () {
      this.disabled = true; this.textContent = 'Menghapus…';
      onConfirm();
    };
  }

  function lihatBukti(url) {
    window.Modal.buka('Bukti Transaksi', '<div style="text-align:center"><img src="' + esc(url) + '" alt="Bukti" style="max-width:100%;max-height:68vh;border-radius:12px"></div><div style="margin-top:14px"><button class="btn btn-sec btn-block" data-close-modal>Tutup</button></div>');
  }

  function bukaModalDompet(editObj) {
    var warna = (editObj && editObj.warna_kartu) || 'crimson';
    var body = '' +
      '<div id="dw-prev">' + kartuVirtualHtml({
        nama_akun: (editObj && editObj.nama_akun) || 'Nama Dompet',
        jenis: (editObj && editObj.jenis) || 'Bank',
        nomor_mask: (editObj && editObj.nomor_mask) || '7740',
        warna_kartu: warna,
        saldo_terkini: (editObj && editObj.saldo_terkini) || 0,
        pemilik: (editObj && editObj.pemilik) || 'Bersama'
      }) + '</div>' +
      '<form id="f-dom" style="margin-top:14px">' +
        '<div class="field"><label>Warna Kartu</label><div class="swatch-row">' +
          [['crimson','#E21221'],['slate','#2D323E'],['emerald','#106344'],['indigo','#24407A'],['amber','#B45309']].map(function (c) {
            return '<button type="button" class="swatch' + (warna === c[0] ? ' on' : '') + '" data-wc="' + c[0] + '" style="background:' + c[1] + '"></button>';
          }).join('') +
        '</div></div>' +
        '<div class="field"><label>Nama Dompet / Bank</label><input class="inp" id="dw-nm" required value="' + esc(editObj ? editObj.nama_akun : '') + '" placeholder="Misal: BNI Tabungan Pendidikan"></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Jenis Akun</label><select class="inp" id="dw-jn">' +
            ['Bank', 'E-Wallet', 'Cash', 'Tabungan', 'Dana Darurat'].map(function (j) { return '<option' + (editObj && editObj.jenis === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label>4 Digit Akhir (Opsional)</label><input class="inp tnum" id="dw-mk" maxlength="4" value="' + esc(editObj ? editObj.nomor_mask : '') + '" placeholder="7740"></div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label>Saldo Awal (Rp)</label><input class="inp tnum" id="dw-sl" type="number" value="' + (editObj ? esc(editObj.saldo_awal) : '0') + '"></div>' +
          '<div class="field"><label>Pemilik</label><input class="inp" id="dw-pm" value="' + esc(editObj ? editObj.pemilik : 'Bersama') + '"></div>' +
        '</div>' +
        '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan Dompet</button></div>' +
      '</form>';
    var el = window.Modal.buka(editObj ? 'Ubah Dompet' : 'Tambah Dompet Baru', body);
    function updPrev() {
      el.querySelector('#dw-prev').innerHTML = kartuVirtualHtml({
        nama_akun: el.querySelector('#dw-nm').value || 'Nama Dompet',
        jenis: el.querySelector('#dw-jn').value,
        nomor_mask: el.querySelector('#dw-mk').value,
        warna_kartu: warna,
        saldo_terkini: Number(el.querySelector('#dw-sl').value) || 0,
        pemilik: el.querySelector('#dw-pm').value
      });
    }
    el.querySelectorAll('[data-wc]').forEach(function (b) {
      b.onclick = function () {
        warna = b.getAttribute('data-wc');
        el.querySelectorAll('[data-wc]').forEach(function (x) { x.classList.toggle('on', x === b); });
        updPrev();
      };
    });
    ['#dw-nm', '#dw-jn', '#dw-mk', '#dw-sl', '#dw-pm'].forEach(function (s) { el.querySelector(s).addEventListener('input', updPrev); });
    el.querySelector('#f-dom').onsubmit = function (e) {
      e.preventDefault();
      window.T('dompet.simpan', {
        id: editObj ? editObj.id : undefined,
        nama_akun: el.querySelector('#dw-nm').value.trim(),
        jenis: el.querySelector('#dw-jn').value,
        nomor_mask: el.querySelector('#dw-mk').value.trim(),
        warna_kartu: warna,
        saldo_awal: Number(el.querySelector('#dw-sl').value) || 0,
        pemilik: el.querySelector('#dw-pm').value.trim()
      }, { sesudah: [['auth.boot', {}]] }).then(function (d, i) {
        window.Modal.tutup();
        window.Toast('Dompet berhasil disimpan!', 'ok');
        window.Sesi.muatBootSegar();
        window.Router.muatUlang();
      }, function (err) { window.Toast(err.message, 'err'); });
    };
  }

  /* ==========================================================
   * HALAMAN 1: BERANDA (DASHBOARD)
   * ========================================================== */
  var Pages = {};

  Pages.beranda = {
    judul: 'Beranda',
    muat: function () { return [['dash.data', { bulan: window.Sesi.bulanAktif() }]]; },
    render: function (ctx) {
      return window.Q('dash.data', { bulan: window.Sesi.bulanAktif() }).then(function (d) {
        if (ctx.basi() || !d) return;
        var r = d.ringkasan;
        var surplus = r.bersih >= 0;
        var canWrite = isAdminOrMgr();

        ctx.el.innerHTML = '' +
          '<div class="card card-hi">' +
            '<div class="hero-top">' +
              '<span class="hero-label">Total Saldo Keluarga</span>' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<span class="badge ' + (surplus ? 'b-ok' : 'b-bad') + ' tnum">' + (surplus ? 'Surplus +' : 'Defisit ') + rp(r.bersih, true) + '</span>' +
                '<button class="icon-btn" style="width:32px;height:32px" id="btn-eye" title="Sembunyikan nominal">' + window.ikon(STATE.hideSaldo ? 'eyeOff' : 'eye', 16) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="hero-val tnum">' + rp(d.total_saldo, true) + '</div>' +
            '<div class="hero-sub">Akumulasi ' + d.dompet.length + ' dompet aktif • Periode ' + esc(namaBulan(d.bulan)) + '</div>' +
            '<div class="hero-stats">' +
              '<div class="hs-item"><div class="hs-ico in">' + window.ikon('arrowUp', 16) + '</div><div><small>Pemasukan</small><b class="tnum txt-in">' + rp(r.pemasukan, true) + '</b></div></div>' +
              '<div class="hs-item"><div class="hs-ico out">' + window.ikon('arrowDown', 16) + '</div><div><small>Pengeluaran</small><b class="tnum txt-out">' + rp(r.pengeluaran, true) + '</b></div></div>' +
            '</div>' +
          '</div>' +

          (canWrite ? '<div class="qa-grid">' +
            '<button class="qa-btn" data-qa="Pemasukan"><span class="qa-cir" style="background:var(--success-tint);color:var(--success)">' + window.ikon('plus', 19) + '</span>Pemasukan</button>' +
            '<button class="qa-btn" data-qa="Pengeluaran"><span class="qa-cir" style="background:var(--danger-tint);color:var(--danger)">' + window.ikon('minus', 19) + '</span>Pengeluaran</button>' +
            '<button class="qa-btn" data-qa="Transfer"><span class="qa-cir" style="background:var(--info-tint);color:var(--info)">' + window.ikon('arrows', 19) + '</span>Transfer</button>' +
            '<button class="qa-btn" data-go="cicilan"><span class="qa-cir" style="background:var(--warning-tint);color:var(--warning)">' + window.ikon('target', 19) + '</span>Cicilan</button>' +
          '</div>' : '') +

          '<div><div class="card-hd" style="margin-bottom:10px"><h3>Dompet Keluarga</h3>' +
            (canWrite ? '<a href="#/dompet" class="card-link">Kelola Dompet</a>' : '') + '</div>' +
            '<div class="wallet-row">' + d.dompet.map(function (w) { return kartuVirtualHtml(w, true); }).join('') + '</div>' +
          '</div>' +

          '<div class="grid-2">' +
            '<div class="card"><div class="card-hd"><h3>Arus Kas 6 Bulan</h3><div style="display:flex;gap:10px;font-size:11px"><span class="txt-in">● Masuk</span><span class="txt-out">● Keluar</span></div></div>' +
              window.Charts.arusKasBar(d.arus_kas_6_bulan, 178) +
            '</div>' +
            '<div class="card"><div class="card-hd"><h3>Status Anggaran Bulan Ini</h3><a href="#/anggaran" class="card-link">Lihat Semua</a></div>' +
              '<div class="muted tnum" style="font-size:12px;margin-bottom:12px">' + rp(d.total_anggaran_terpakai, true) + ' / ' + rp(d.total_anggaran_batas, true) + '</div>' +
              (d.anggaran_top.length ? d.anggaran_top.map(function (b) {
                var st = b.persen >= 100 ? 'bad' : (b.persen >= 80 ? 'warn' : 'ok');
                var lbl = b.persen >= 100 ? 'Overbudget' : (b.persen >= 80 ? 'Waspada' : 'Aman');
                return '<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px"><span>' + esc(b.nama_kategori) + '</span><span class="tnum ' + (st === 'ok' ? 'txt-in' : (st === 'warn' ? 'txt-warn' : 'txt-out')) + '">' + b.persen + '% • ' + lbl + '</span></div>' +
                  '<div class="pbar ' + st + '"><i style="width:' + Math.min(100, b.persen) + '%"></i></div></div>';
              }).join('') : '<div class="muted" style="font-size:12.5px">Belum ada anggaran diatur bulan ini.</div>') +
            '</div>' +
          '</div>' +

          '<div class="grid-2">' +
            (d.cicilan_terdekat ? '<div class="card card-warn" style="display:flex;align-items:center;gap:12px">' +
              '<div class="trx-ico" style="background:var(--warning-tint);color:var(--warning);border-radius:50%">' + window.ikon('calendar', 18) + '</div>' +
              '<div style="flex:1;min-width:0"><span class="badge b-warn" style="margin-bottom:4px">Jatuh Tempo ' + (d.cicilan_terdekat.sisa_hari <= 0 ? 'Hari Ini' : 'H-' + d.cicilan_terdekat.sisa_hari) + '</span>' +
              '<b style="display:block;font-size:14px">' + esc(d.cicilan_terdekat.nama_kewajiban) + '</b>' +
              '<small class="muted tnum">' + rp(d.cicilan_terdekat.nominal_cicilan) + ' • Setiap tgl ' + esc(d.cicilan_terdekat.jatuh_tempo_tgl) + '</small></div>' +
              '<a href="#/cicilan" class="btn btn-pri btn-sm">Bayar</a></div>' : '') +
            '<div class="card" style="display:flex;align-items:center;gap:14px">' +
              window.Charts.cincinProgres(d.dana_darurat.persen, 66) +
              '<div style="flex:1;min-width:0"><b style="display:block;font-size:14px">Progres Dana Darurat</b>' +
              '<small class="muted tnum" style="display:block">' + rp(d.dana_darurat.terkumpul, true) + ' / ' + rp(d.dana_darurat.target, true) + '</small>' +
              '<small class="muted">Target ' + d.dana_darurat.pengali + '× pengeluaran bulanan</small></div>' +
              '<a href="#/tabungan" class="btn btn-sec btn-sm">Setor</a>' +
            '</div>' +
          '</div>' +

          '<div class="card"><div class="card-hd"><h3>Transaksi Terbaru</h3><a href="#/transaksi" class="card-link">Lihat Semua</a></div>' +
            (d.transaksi_terbaru.length ? '<div class="list-stack">' + d.transaksi_terbaru.map(function (t) { return barisTransaksiHtml(t, false); }).join('') + '</div>'
              : '<div class="empty"><div class="e-ico">' + window.ikon('wallet', 24) + '</div><b>Belum Ada Transaksi</b><p>Mulai catat pemasukan & pengeluaran keluarga.</p>' + (canWrite ? '<button class="btn btn-pri btn-sm" data-qa="Pengeluaran">+ Catat Pertama</button>' : '') + '</div>') +
          '</div>';

        ctx.el.querySelector('#btn-eye').onclick = function () { STATE.hideSaldo = !STATE.hideSaldo; window.Router.muatUlang(); };
        ctx.el.querySelectorAll('[data-qa]').forEach(function (b) {
          b.onclick = function () { bukaModalTransaksi(b.getAttribute('data-qa')); };
        });
        ctx.el.querySelectorAll('[data-go]').forEach(function (b) {
          b.onclick = function () { location.hash = '#/' + b.getAttribute('data-go'); };
        });
        ctx.el.querySelectorAll('[data-bukti]').forEach(function (b) {
          b.onclick = function () { lihatBukti(b.getAttribute('data-bukti')); };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 2: TRANSAKSI
   * ========================================================== */
  Pages.transaksi = {
    judul: 'Transaksi',
    muat: function () { return [['transaksi.list', STATE.filterTrx]]; },
    render: function (ctx) {
      return window.Q('transaksi.list', STATE.filterTrx).then(function (d) {
        if (ctx.basi() || !d) return;
        var canWrite = isAdminOrMgr();
        var items = d.items || [];

        // Kelompokkan per tanggal
        var groups = {};
        items.forEach(function (t) {
          var k = String(t.tanggal).slice(0, 10);
          if (!groups[k]) groups[k] = [];
          groups[k].push(t);
        });
        var tglKeys = Object.keys(groups).sort().reverse();

        ctx.el.innerHTML = '' +
          '<div style="display:flex;gap:8px;align-items:center">' +
            '<div class="inp-wrap" style="flex:1"><span class="inp-ico">' + window.ikon('search', 16) + '</span>' +
              '<input class="inp" id="tr-search" placeholder="Cari deskripsi, kategori, atau nominal…" value="' + esc(STATE.filterTrx.q) + '"></div>' +
            (canWrite ? '<button class="btn btn-pri no-print" id="btn-add-trx" style="display:none">' + window.ikon('plus', 16) + ' Transaksi</button>' : '') +
          '</div>' +
          '<div class="chips">' +
            ['Semua', 'Pemasukan', 'Pengeluaran', 'Transfer'].map(function (tp) {
              return '<button class="chip' + (STATE.filterTrx.tipe === tp ? ' on' : '') + '" data-tf="' + tp + '">' + tp + '</button>';
            }).join('') +
          '</div>' +
          (tglKeys.length ? tglKeys.map(function (tgl) {
            var arr = groups[tgl];
            var net = arr.reduce(function (s, x) { return s + (x.tipe === 'Pemasukan' ? Number(x.nominal) : (x.tipe === 'Pengeluaran' ? -Number(x.nominal) : 0)); }, 0);
            return '<div class="trx-date-hd"><span>' + esc(tgl === window.Sesi.today() ? 'Hari Ini • ' + tgl : tgl) + '</span>' +
              '<span class="tnum ' + (net >= 0 ? 'txt-in' : 'txt-out') + '">' + (net > 0 ? '+' : '') + rp(net, true) + '</span></div>' +
              '<div class="list-stack">' + arr.map(function (t) { return barisTransaksiHtml(t, canWrite); }).join('') + '</div>';
          }).join('')
          : '<div class="empty"><div class="e-ico">' + window.ikon('search', 24) + '</div><b>Data Tidak Ditemukan</b><p>Tidak ada transaksi yang cocok dengan filter saat ini.</p><button class="btn btn-out btn-sm" id="btn-rst-trx">Reset Filter</button></div>') +
          (canWrite ? '<button class="fab" id="fab-trx">' + window.ikon('plus', 18) + ' Transaksi</button>' : '');

        // Tampilkan tombol desktop header inline di ≥900px
        if (window.innerWidth >= 900 && ctx.el.querySelector('#btn-add-trx')) {
          ctx.el.querySelector('#btn-add-trx').style.display = 'inline-flex';
        }
        var searchEl = ctx.el.querySelector('#tr-search');
        searchEl.addEventListener('input', window.debounce(function () {
          STATE.filterTrx.q = searchEl.value.trim();
          window.Router.muatUlang();
        }, 250));
        ctx.el.querySelectorAll('[data-tf]').forEach(function (b) {
          b.onclick = function () { STATE.filterTrx.tipe = b.getAttribute('data-tf'); window.Router.muatUlang(); };
        });
        var rst = ctx.el.querySelector('#btn-rst-trx');
        if (rst) rst.onclick = function () { STATE.filterTrx = { tipe: 'Semua', q: '' }; window.Router.muatUlang(); };
        var fab = ctx.el.querySelector('#fab-trx'); if (fab) fab.onclick = function () { bukaModalTransaksi('Pengeluaran'); };
        var addB = ctx.el.querySelector('#btn-add-trx'); if (addB) addB.onclick = function () { bukaModalTransaksi('Pengeluaran'); };
        ctx.el.querySelectorAll('[data-bukti]').forEach(function (b) { b.onclick = function () { lihatBukti(b.getAttribute('data-bukti')); }; });
        ctx.el.querySelectorAll('[data-edit-trx]').forEach(function (b) {
          b.onclick = function () {
            var obj = items.find(function (x) { return x.id === b.getAttribute('data-edit-trx'); });
            if (obj) bukaModalTransaksi(obj.tipe, obj);
          };
        });
        ctx.el.querySelectorAll('[data-del-trx]').forEach(function (b) {
          b.onclick = function () {
            var obj = items.find(function (x) { return x.id === b.getAttribute('data-del-trx'); });
            if (!obj) return;
            konfirmasiHapus('Hapus Transaksi?',
              '<b>' + esc(obj.deskripsi || obj.nama_kategori) + '</b><div class="muted tnum" style="font-size:12.5px">' + esc(obj.tanggal) + ' • ' + rp(obj.nominal) + '</div>',
              'Saldo dompet akan otomatis dikembalikan ke posisi sebelum transaksi ini dicatat.',
              function () {
                window.T('transaksi.hapus', { id: obj.id }).then(function () {
                  window.Modal.tutup(); window.Toast('Transaksi dihapus.', 'ok'); window.Router.muatUlang();
                }, function (err) { window.Toast(err.message, 'err'); window.Modal.tutup(); });
              });
          };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 3: DOMPET & KARTU VIRTUAL
   * ========================================================== */
  Pages.dompet = {
    judul: 'Dompet & Kartu',
    muat: function () { return [['dompet.list', {}]]; },
    render: function (ctx) {
      return window.Q('dompet.list', {}).then(function (d) {
        if (ctx.basi() || !d) return;
        ctx.el.innerHTML = '' +
          '<div class="card-hd" style="margin:0"><div><h3 style="margin:0;font-size:16px">Semua Akun Aktif</h3><small class="muted tnum">Total ' + d.items.length + ' dompet • ' + rp(d.total_saldo, true) + '</small></div>' +
          '<button class="btn btn-pri btn-sm" id="btn-add-dom">' + window.ikon('plus', 15) + ' Tambah Dompet</button></div>' +
          '<div class="wcard-grid">' + d.items.map(function (w) {
            return '<div style="position:relative">' + kartuVirtualHtml(w, false) +
              '<button class="mini-ico" data-edit-dom="' + esc(w.id) + '" style="position:absolute;right:12px;bottom:12px;background:rgba(0,0,0,0.35);color:#fff" title="Ubah dompet">' + window.ikon('edit', 14) + '</button></div>';
          }).join('') + '</div>';
        ctx.el.querySelector('#btn-add-dom').onclick = function () { bukaModalDompet(null); };
        ctx.el.querySelectorAll('[data-edit-dom]').forEach(function (b) {
          b.onclick = function () {
            var obj = d.items.find(function (x) { return x.id === b.getAttribute('data-edit-dom'); });
            if (obj) bukaModalDompet(obj);
          };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 4: ANGGARAN BULANAN
   * ========================================================== */
  Pages.anggaran = {
    judul: 'Anggaran',
    muat: function () { return [['anggaran.list', { bulan: STATE.bulanAnggaran }]]; },
    render: function (ctx) {
      return window.Q('anggaran.list', { bulan: STATE.bulanAnggaran }).then(function (d) {
        if (ctx.basi() || !d) return;
        var canWrite = isAdminOrMgr();
        var stTot = d.persen_total >= 100 ? 'bad' : (d.persen_total >= d.ambang_waspada ? 'warn' : 'ok');

        ctx.el.innerHTML = '' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center">' +
            '<div style="display:flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--border);border-radius:99px;padding:4px">' +
              '<button class="icon-btn" style="width:32px;height:32px;border:0" id="ang-prev">' + window.ikon('chevL', 16) + '</button>' +
              '<b style="min-width:122px;text-align:center;font-size:13.5px">' + esc(namaBulan(d.bulan)) + '</b>' +
              '<button class="icon-btn" style="width:32px;height:32px;border:0" id="ang-next">' + window.ikon('chevR', 16) + '</button>' +
            '</div>' +
            (canWrite ? '<div class="row-act"><button class="btn btn-out btn-sm" id="ang-copy">' + window.ikon('copy', 14) + ' Salin Bulan Lalu</button><button class="btn btn-pri btn-sm" id="ang-add">' + window.ikon('plus', 14) + ' Atur Batas</button></div>' : '') +
          '</div>' +
          '<div class="card card-hi">' +
            '<div class="muted" style="font-size:12px">Ringkasan Anggaran Keluarga</div>' +
            '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:4px 0 8px">' +
              '<b class="tnum" style="font-size:22px">Terpakai ' + rp(d.total_terpakai, true) + '</b><span class="muted tnum">/ ' + rp(d.total_batas, true) + '</span></div>' +
            '<span class="badge b-' + stTot + '" style="margin-bottom:10px">' + d.persen_total + '% • ' + (stTot === 'ok' ? 'Aman' : (stTot === 'warn' ? 'Waspada' : 'Overbudget')) + '</span>' +
            '<div class="pbar ' + stTot + '"><i style="width:' + Math.min(100, d.persen_total) + '%"></i></div>' +
            '<div class="muted tnum" style="font-size:12px;margin-top:8px">Sisa anggaran bulan ini: ' + rp(d.total_batas - d.total_terpakai, true) + '</div>' +
          '</div>' +
          (d.items.length ? '<div class="grid-2">' + d.items.map(function (b) {
            var st = b.status === 'overbudget' ? 'bad' : (b.status === 'waspada' ? 'warn' : 'ok');
            var lbl = b.status === 'overbudget' ? 'Overbudget' : (b.status === 'waspada' ? 'Waspada ' + b.persen + '%' : 'Aman');
            return '<div class="card' + (st === 'bad' ? ' card-bad' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
                '<div style="display:flex;align-items:center;gap:10px"><div class="trx-ico" style="background:var(--' + (st === 'ok' ? 'success' : (st === 'warn' ? 'warning' : 'danger')) + '-tint);color:var(--' + (st === 'ok' ? 'success' : (st === 'warn' ? 'warning' : 'danger')) + ')">' + window.ikon(b.ikon || 'tag', 17) + '</div><b>' + esc(b.nama_kategori) + '</b></div>' +
                '<span class="badge b-' + st + '">' + lbl + '</span></div>' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b class="tnum ' + (st === 'bad' ? 'txt-out' : '') + '">' + rp(b.terpakai, true) + '</b><span class="muted tnum">Batas ' + rp(b.batas_nominal, true) + '</span></div>' +
              '<div class="pbar ' + st + '"><i style="width:' + Math.min(100, b.persen) + '%"></i></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px">' +
                '<span class="muted tnum">Sisa ' + rp(b.sisa, true) + '</span>' +
                (canWrite ? '<button class="card-link" data-edit-ang="' + esc(b.id_kategori) + '" data-batas="' + b.batas_nominal + '">Ubah</button>' : '') +
              '</div></div>';
          }).join('') + '</div>'
          : '<div class="empty"><div class="e-ico">' + window.ikon('pie', 24) + '</div><b>Anggaran Bulan Ini Belum Diatur</b><p>Atur batas per kategori atau salin dari bulan sebelumnya.</p></div>');

        ctx.el.querySelector('#ang-prev').onclick = function () { STATE.bulanAnggaran = geserBulan(STATE.bulanAnggaran, -1); window.Router.muatUlang(); };
        ctx.el.querySelector('#ang-next').onclick = function () { STATE.bulanAnggaran = geserBulan(STATE.bulanAnggaran, 1); window.Router.muatUlang(); };
        if (!canWrite) return;
        ctx.el.querySelector('#ang-copy').onclick = function () {
          window.T('anggaran.salinBulanLalu', { bulan: STATE.bulanAnggaran }).then(function (r) {
            window.Toast(r.disalin + ' anggaran disalin dari ' + r.dari + '!', 'ok');
            window.Router.muatUlang();
          }, function (err) { window.Toast(err.message, 'err'); });
        };
        var bukaForm = function (idKat, batas) {
          var kats = ((window.Sesi.boot && window.Sesi.boot.master.kategori) || []).filter(function (k) { return k.tipe === 'Pengeluaran'; });
          var el = window.Modal.buka('Atur Batas Anggaran',
            '<form id="f-ang">' +
              '<div class="field"><label>Kategori Pengeluaran</label><select class="inp" id="fa-k">' +
                kats.map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === idKat ? ' selected' : '') + '>' + esc(k.nama_kategori) + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="field"><label>Batas Nominal (' + esc(namaBulan(STATE.bulanAnggaran)) + ')</label><input class="inp tnum" id="fa-b" type="number" min="1" value="' + (batas || '') + '" required></div>' +
              '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan Anggaran</button></div>' +
            '</form>');
          el.querySelector('#f-ang').onsubmit = function (e) {
            e.preventDefault();
            window.T('anggaran.simpan', { bulan_tahun: STATE.bulanAnggaran, id_kategori: el.querySelector('#fa-k').value, batas_nominal: Number(el.querySelector('#fa-b').value) }).then(function () {
              window.Modal.tutup(); window.Toast('Anggaran disimpan!', 'ok'); window.Router.muatUlang();
            }, function (err) { window.Toast(err.message, 'err'); });
          };
        };
        ctx.el.querySelector('#ang-add').onclick = function () { bukaForm('', ''); };
        ctx.el.querySelectorAll('[data-edit-ang]').forEach(function (b) {
          b.onclick = function () { bukaForm(b.getAttribute('data-edit-ang'), b.getAttribute('data-batas')); };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 5: TABUNGAN & DANA DARURAT
   * ========================================================== */
  Pages.tabungan = {
    judul: 'Tabungan',
    muat: function () { return [['tabungan.list', {}]]; },
    render: function (ctx) {
      return window.Q('tabungan.list', {}).then(function (d) {
        if (ctx.basi() || !d) return;
        var dd = d.items.find(function (t) { return t.jenis === 'Dana Darurat'; });
        var lainnya = d.items.filter(function (t) { return t.jenis !== 'Dana Darurat'; });
        var isAnak = window.Sesi.me.role === 'anak';
        var canAdd = isAdminOrMgr() || isAnak;
        var mult = (d.dana_darurat_auto && d.dana_darurat_auto.pengali) || 6;

        ctx.el.innerHTML = '' +
          '<div class="card-hd" style="margin:0"><h3>Target & Dana Darurat</h3>' +
            (canAdd ? '<button class="btn btn-pri btn-sm" id="btn-add-tgt">' + window.ikon('plus', 15) + ' Target Baru</button>' : '') + '</div>' +
          (!isAnak && dd ? '<div class="card card-hi">' +
            '<div style="display:flex;gap:16px;align-items:center">' +
              window.Charts.cincinProgres(dd.persen, 82) +
              '<div style="flex:1;min-width:0"><span class="badge b-bad" style="margin-bottom:5px">TARGET DANA DARURAT</span>' +
              '<div class="tnum" style="font-size:20px;font-weight:800">' + rp(dd.terkumpul_nominal, true) + ' <span class="muted" style="font-size:13px;font-weight:500">/ ' + rp(dd.target_nominal, true) + '</span></div>' +
              '<small class="muted" style="display:block;margin-top:3px">Rata-rata keluar ' + rp(d.dana_darurat_auto.rata_keluar, true) + ' × ' + mult + ' bulan</small></div>' +
            '</div>' +
            (canAdd ? '<button class="btn btn-pri btn-block" style="margin-top:14px" data-setor="' + esc(dd.id) + '" data-nama="' + esc(dd.nama_target) + '">Setor Dana Darurat</button>' : '') +
          '</div>' : '') +
          (lainnya.length ? '<div class="grid-2">' + lainnya.map(function (t) {
            var ok = t.status === 'tercapai' || t.persen >= 100;
            return '<div class="card">' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">' +
                '<div><b style="font-size:15px">' + esc(t.nama_target) + '</b><div class="muted" style="font-size:12px">' + (t.tenggat_waktu ? 'Tenggat: ' + esc(t.tenggat_waktu) : esc(t.jenis)) + '</div></div>' +
                '<span class="badge ' + (ok ? 'b-ok' : 'b-info') + '">' + (ok ? 'Tercapai' : 'Berjalan') + '</span></div>' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><b class="tnum ' + (ok ? 'txt-in' : '') + '">' + rp(t.terkumpul_nominal, true) + '</b><span class="muted tnum">Target ' + rp(t.target_nominal, true) + ' (' + t.persen + '%)</span></div>' +
              '<div class="pbar ' + (ok ? 'ok' : 'bad') + '"><i style="width:' + Math.min(100, t.persen) + '%"></i></div>' +
              (canAdd ? '<button class="btn btn-sec btn-block btn-sm" style="margin-top:12px" data-setor="' + esc(t.id) + '" data-nama="' + esc(t.nama_target) + '">Setor ke Target</button>' : '') +
            '</div>';
          }).join('') + '</div>'
          : '<div class="empty"><div class="e-ico">' + window.ikon('shield', 24) + '</div><b>Belum Ada Target Tabungan</b><p>Buat target impian keluarga untuk memantau progres secara disiplin.</p></div>');

        var addBtn = ctx.el.querySelector('#btn-add-tgt');
        if (addBtn) addBtn.onclick = function () {
          var el = window.Modal.buka('Target Tabungan Baru',
            '<form id="f-tgt">' +
              '<div class="field"><label>Nama Target</label><input class="inp" id="ft-nm" required placeholder="Misal: Pendidikan Anak"></div>' +
              (!isAnak ? '<div class="field"><label>Jenis</label><select class="inp" id="ft-jn"><option>Tabungan</option><option>Dana Darurat</option></select></div>' : '') +
              '<div class="grid-2">' +
                '<div class="field"><label>Target Nominal (Rp)</label><input class="inp tnum" id="ft-tr" type="number" min="1" required></div>' +
                '<div class="field"><label>Saldo Awal (Rp)</label><input class="inp tnum" id="ft-aw" type="number" value="0"></div>' +
              '</div>' +
              '<div class="field"><label>Tenggat Waktu (Opsional)</label><input class="inp" id="ft-tg" type="date"></div>' +
              '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan Target</button></div>' +
            '</form>');
          el.querySelector('#f-tgt').onsubmit = function (e) {
            e.preventDefault();
            window.T('tabungan.simpan', {
              nama_target: el.querySelector('#ft-nm').value.trim(),
              jenis: isAnak ? 'Tabungan Anak' : el.querySelector('#ft-jn').value,
              target_nominal: Number(el.querySelector('#ft-tr').value),
              terkumpul_nominal: Number(el.querySelector('#ft-aw').value) || 0,
              tenggat_waktu: el.querySelector('#ft-tg').value
            }).then(function () { window.Modal.tutup(); window.Toast('Target ditambahkan!', 'ok'); window.Router.muatUlang(); },
              function (err) { window.Toast(err.message, 'err'); });
          };
        };
        ctx.el.querySelectorAll('[data-setor]').forEach(function (b) {
          b.onclick = function () {
            var doms = (window.Sesi.boot && window.Sesi.boot.master.dompet) || [];
            var el = window.Modal.buka('Setor: ' + b.getAttribute('data-nama'),
              '<form id="f-str">' +
                '<div class="field"><label>Nominal Setoran (Rp)</label><input class="inp tnum" id="fs-nom" type="number" min="1" required></div>' +
                (!isAnak && doms.length ? '<div class="field"><label>Ambil dari Dompet (Opsional — tercatat Transfer)</label><select class="inp" id="fs-ak"><option value="">— Tanpa memotong dompet —</option>' +
                  doms.map(function (w) { return '<option value="' + esc(w.id) + '">' + esc(w.nama_akun) + ' (' + rp(w.saldo_terkini) + ')</option>'; }).join('') +
                '</select></div>' : '') +
                '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Konfirmasi Setoran</button></div>' +
              '</form>');
            el.querySelector('#f-str').onsubmit = function (e) {
              e.preventDefault();
              window.T('tabungan.setor', {
                id_target: b.getAttribute('data-setor'),
                nominal: Number(el.querySelector('#fs-nom').value),
                id_akun_sumber: el.querySelector('#fs-ak') ? el.querySelector('#fs-ak').value : ''
              }).then(function () { window.Modal.tutup(); window.Toast('Setoran berhasil dicatat!', 'ok'); window.Router.muatUlang(); },
                function (err) { window.Toast(err.message, 'err'); });
            };
          };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 6: UTANG & CICILAN
   * ========================================================== */
  Pages.cicilan = {
    judul: 'Utang & Cicilan',
    muat: function () { return [['cicilan.list', {}]]; },
    render: function (ctx) {
      return window.Q('cicilan.list', {}).then(function (d) {
        if (ctx.basi() || !d) return;
        ctx.el.innerHTML = '' +
          '<div class="card-hd" style="margin:0"><h3>Kewajiban Keluarga</h3><button class="btn btn-pri btn-sm" id="btn-add-cic">' + window.ikon('plus', 15) + ' Tambah Cicilan</button></div>' +
          '<div class="grid-3">' +
            '<div class="card"><small class="muted">Total Sisa Kewajiban</small><div class="tnum txt-out" style="font-size:20px;font-weight:800;margin-top:4px">' + rp(d.total_sisa) + '</div></div>' +
            '<div class="card"><small class="muted">Cicilan Bulan Ini</small><div class="tnum txt-warn" style="font-size:20px;font-weight:800;margin-top:4px">' + rp(d.cicilan_bulan_ini) + '</div></div>' +
            '<div class="card"><small class="muted">Status Kewajiban</small><div style="font-size:18px;font-weight:700;margin-top:4px">' + d.jumlah_aktif + ' Aktif • ' + d.jumlah_lunas + ' Lunas</div></div>' +
          '</div>' +
          (d.items.length ? '<div class="grid-2">' + d.items.map(function (c) {
            var bs = c.badge_status;
            var bCls = bs === 'lunas' ? 'b-ok' : (bs === 'segera' ? 'b-warn' : (bs === 'terlambat' ? 'b-bad' : 'b-info'));
            var bLbl = bs === 'lunas' ? 'Lunas' : (bs === 'segera' ? 'Jatuh Tempo H-' + Math.max(0, c.sisa_hari) : (bs === 'terlambat' ? 'Terlambat' : 'Aman'));
            var pct = c.tenor_bulan ? Math.min(100, Math.round((c.terbayar_kali / c.tenor_bulan) * 100)) : 0;
            return '<div class="card ' + (bs === 'segera' ? 'card-warn' : (bs === 'lunas' ? 'card-ok' : '')) + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">' +
                '<div><b style="font-size:15px">' + esc(c.nama_kewajiban) + '</b><div class="muted" style="font-size:12px">' + esc(c.pihak_kreditur) + ' • Setiap tgl ' + esc(c.jatuh_tempo_tgl) + '</div></div>' +
                '<span class="badge ' + bCls + '">' + bLbl + '</span></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">' +
                '<div class="tnum"><b style="font-size:17px">' + rp(c.nominal_cicilan) + '</b><span class="muted" style="font-size:12px">/bln</span></div>' +
                '<span class="muted tnum" style="font-size:12px">Sisa ' + rp(c.sisa_kewajiban) + '</span></div>' +
              '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px"><span class="muted">Progres Tenor</span><b class="tnum">' + c.terbayar_kali + ' / ' + c.tenor_bulan + ' bulan</b></div>' +
              '<div class="pbar ' + (bs === 'lunas' ? 'ok' : (bs === 'segera' ? 'warn' : 'info')) + '"><i style="width:' + pct + '%"></i></div>' +
              (bs !== 'lunas' ? '<button class="btn ' + (bs === 'segera' || bs === 'terlambat' ? 'btn-pri' : 'btn-sec') + ' btn-block btn-sm" style="margin-top:12px" data-bayar="' + esc(c.id) + '" data-nom="' + c.nominal_cicilan + '" data-nm="' + esc(c.nama_kewajiban) + '">Bayar Cicilan</button>' : '') +
            '</div>';
          }).join('') + '</div>'
          : '<div class="empty"><div class="e-ico" style="background:var(--success-tint);color:var(--success)">' + window.ikon('shield', 24) + '</div><b>Tidak Ada Utang atau Cicilan Aktif</b><p>Keuangan keluarga bebas kewajiban cicilan.</p></div>');

        ctx.el.querySelector('#btn-add-cic').onclick = function () {
          var el = window.Modal.buka('Tambah Utang / Cicilan',
            '<form id="f-cic">' +
              '<div class="field"><label>Nama Kewajiban</label><input class="inp" id="fc-nm" required placeholder="Misal: Cicilan KPR Rumah"></div>' +
              '<div class="field"><label>Pihak Kreditur / Bank</label><input class="inp" id="fc-kr" placeholder="Misal: Bank Mandiri"></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Total Pokok (Rp)</label><input class="inp tnum" id="fc-pk" type="number" min="1" required></div>' +
                '<div class="field"><label>Cicilan / Bulan (Rp)</label><input class="inp tnum" id="fc-cl" type="number" min="1" required></div>' +
              '</div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Tenor (Bulan)</label><input class="inp tnum" id="fc-tn" type="number" min="1" value="12"></div>' +
                '<div class="field"><label>Tgl Jatuh Tempo (1-31)</label><input class="inp tnum" id="fc-jt" type="number" min="1" max="31" value="5"></div>' +
              '</div>' +
              '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan Cicilan</button></div>' +
            '</form>');
          el.querySelector('#f-cic').onsubmit = function (e) {
            e.preventDefault();
            var pk = Number(el.querySelector('#fc-pk').value);
            window.T('cicilan.simpan', {
              nama_kewajiban: el.querySelector('#fc-nm').value.trim(),
              pihak_kreditur: el.querySelector('#fc-kr').value.trim(),
              total_pokok: pk, sisa_kewajiban: pk,
              nominal_cicilan: Number(el.querySelector('#fc-cl').value),
              tenor_bulan: Number(el.querySelector('#fc-tn').value),
              jatuh_tempo_tgl: Number(el.querySelector('#fc-jt').value)
            }).then(function () { window.Modal.tutup(); window.Toast('Cicilan ditambahkan!', 'ok'); window.Router.muatUlang(); },
              function (err) { window.Toast(err.message, 'err'); });
          };
        };

        ctx.el.querySelectorAll('[data-bayar]').forEach(function (b) {
          b.onclick = function () {
            var doms = (window.Sesi.boot && window.Sesi.boot.master.dompet) || [];
            var el = window.Modal.buka('Bayar ' + b.getAttribute('data-nm'),
              '<form id="f-byr">' +
                '<div class="field"><label>Nominal Pembayaran (Rp)</label><input class="inp tnum" id="fb-nom" type="number" value="' + b.getAttribute('data-nom') + '" required></div>' +
                '<div class="field"><label>Bayar dari Dompet</label><select class="inp" id="fb-ak">' +
                  doms.map(function (w) { return '<option value="' + esc(w.id) + '">' + esc(w.nama_akun) + ' (' + rp(w.saldo_terkini) + ')</option>'; }).join('') +
                '</select></div>' +
                '<p class="muted" style="font-size:12px;margin:0">Pembayaran otomatis tercatat sebagai transaksi Pengeluaran & mengurangi sisa kewajiban.</p>' +
                '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Konfirmasi Bayar</button></div>' +
              '</form>');
            el.querySelector('#f-byr').onsubmit = function (e) {
              e.preventDefault();
              window.T('cicilan.bayar', { id: b.getAttribute('data-bayar'), nominal: Number(el.querySelector('#fb-nom').value), id_akun: el.querySelector('#fb-ak').value }).then(function () {
                window.Modal.tutup(); window.Toast('Cicilan berhasil dibayar!', 'ok'); window.Router.muatUlang();
              }, function (err) { window.Toast(err.message, 'err'); });
            };
          };
        });
      });
    }
  };

  /* ==========================================================
   * HALAMAN 7: UANG SAKU ANAK (MODE ORANG TUA & ANAK)
   * ========================================================== */
  Pages.uangsaku = {
    judul: 'Uang Saku',
    muat: function () { return [['uangsaku.list', { id_user_anak: STATE.anakAktif }]]; },
    render: function (ctx) {
      return window.Q('uangsaku.list', { id_user_anak: STATE.anakAktif }).then(function (d) {
        if (ctx.basi() || !d) return;
        var isAnak = window.Sesi.me.role === 'anak';
        var kids = d.daftar_anak || [];
        var aktifKid = kids.find(function (k) { return k.id === d.id_user_anak; }) || kids[0];

        ctx.el.innerHTML = '' +
          (!isAnak && kids.length ? '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center">' +
            '<div class="chips">' + kids.map(function (k) {
              return '<button class="chip' + (k.id === d.id_user_anak ? ' on' : '') + '" data-kid="' + esc(k.id) + '">' + esc(k.nama_lengkap) + '</button>';
            }).join('') + '</div>' +
            '<button class="btn btn-pri btn-sm" id="btn-beri">' + window.ikon('plus', 15) + ' Beri Uang Saku</button></div>' : '') +
          '<div class="card card-hi">' +
            '<div class="hero-label">' + (isAnak ? 'Saldo Uang Saku Kamu' : 'Saldo Uang Saku ' + esc(aktifKid ? aktifKid.nama_lengkap : '')) + '</div>' +
            '<div class="hero-val tnum">' + rp(d.saldo) + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="badge b-ok tnum">Masuk ' + rp(d.total_pemberian) + '</span><span class="badge b-bad tnum">Keluar ' + rp(d.total_pengeluaran) + '</span></div>' +
            (isAnak ? '<button class="btn btn-pri btn-block" style="margin-top:14px" id="btn-jajan">' + window.ikon('plus', 16) + ' Catat Pengeluaran Saya</button>' : '') +
          '</div>' +
          '<div class="card"><div class="card-hd"><h3>Riwayat Uang Saku</h3></div>' +
            (d.riwayat.length ? '<div class="list-stack">' + d.riwayat.map(function (r) {
              var isIn = r.jenis === 'Pemberian';
              return '<div class="trx-row"><div class="trx-ico" style="background:' + (isIn ? 'var(--success-tint)' : 'var(--danger-tint)') + ';color:' + (isIn ? 'var(--success)' : 'var(--danger)') + '">' + window.ikon(isIn ? 'arrowDown' : 'coins', 18) + '</div>' +
                '<div class="trx-mid"><b>' + esc(r.keterangan) + '</b><small>' + esc(r.tanggal) + ' • ' + esc(r.kategori_saku || r.jenis) + ' • Oleh: ' + esc(r.nama_pencatat) + '</small></div>' +
                '<div class="trx-right"><b class="tnum ' + (isIn ? 'txt-in' : 'txt-out') + '">' + (isIn ? '+' : '-') + rp(r.nominal) + '</b></div></div>';
            }).join('') + '</div>' : '<div class="empty"><div class="e-ico">' + window.ikon('coins', 24) + '</div><b>Belum Ada Riwayat Uang Saku</b><p>Mulai catat pemberian atau pengeluaran uang saku.</p></div>') +
          '</div>';

        ctx.el.querySelectorAll('[data-kid]').forEach(function (b) {
          b.onclick = function () { STATE.anakAktif = b.getAttribute('data-kid'); window.Router.muatUlang(); };
        });
        var bukaCatat = function (jenis) {
          var doms = (window.Sesi.boot && window.Sesi.boot.master.dompet) || [];
          var el = window.Modal.buka(jenis === 'Pemberian' ? 'Beri Uang Saku' : 'Catat Pengeluaran Pribadi',
            '<form id="f-sak">' +
              '<div class="field"><label>Nominal (Rp)</label><input class="inp tnum" id="fk-nom" type="number" min="1" required></div>' +
              (jenis === 'Pengeluaran' ? '<div class="field"><label>Kategori</label><select class="inp" id="fk-kat"><option>Jajan</option><option>Buku/Alat Tulis</option><option>Transport</option><option>Tabungan</option><option>Lainnya</option></select></div>' : '') +
              '<div class="field"><label>Keterangan</label><input class="inp" id="fk-ket" placeholder="' + (jenis === 'Pemberian' ? 'Uang saku mingguan' : 'Misal: Jajan kantin sekolah') + '"></div>' +
              (jenis === 'Pemberian' && doms.length ? '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12.5px"><span>Catat juga sebagai pengeluaran dompet keluarga</span><label class="switch"><input type="checkbox" id="fk-dom" checked><span></span></label></div>' +
                '<div class="field" id="wrap-fk-ak"><label>Dompet Sumber</label><select class="inp" id="fk-ak">' + doms.map(function (w) { return '<option value="' + esc(w.id) + '">' + esc(w.nama_akun) + '</option>'; }).join('') + '</select></div>' : '') +
              '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan</button></div>' +
            '</form>');
          el.querySelector('#f-sak').onsubmit = function (e) {
            e.preventDefault();
            window.T('uangsaku.catat', {
              id_user_anak: d.id_user_anak, jenis: jenis,
              nominal: Number(el.querySelector('#fk-nom').value),
              kategori_saku: el.querySelector('#fk-kat') ? el.querySelector('#fk-kat').value : 'Uang Saku',
              keterangan: el.querySelector('#fk-ket').value.trim(),
              catat_dompet: el.querySelector('#fk-dom') ? el.querySelector('#fk-dom').checked : false,
              id_akun: el.querySelector('#fk-ak') ? el.querySelector('#fk-ak').value : ''
            }).then(function () { window.Modal.tutup(); window.Toast('Berhasil disimpan!', 'ok'); window.Router.muatUlang(); },
              function (err) { window.Toast(err.message, 'err'); });
          };
        };
        var bBeri = ctx.el.querySelector('#btn-beri'); if (bBeri) bBeri.onclick = function () { bukaCatat('Pemberian'); };
        var bJjn = ctx.el.querySelector('#btn-jajan'); if (bJjn) bJjn.onclick = function () { bukaCatat('Pengeluaran'); };
      });
    }
  };

  /* ==========================================================
   * HALAMAN 8: LAPORAN KEUANGAN (GRAFIK + TABEL + EKSPOR)
   * ========================================================== */
  Pages.laporan = {
    judul: 'Laporan',
    muat: function () { return [['laporan.data', STATE.filterLap]]; },
    render: function (ctx) {
      return window.Q('laporan.data', STATE.filterLap).then(function (d) {
        if (ctx.basi() || !d) return;
        var r = d.ringkasan;
        var master = (window.Sesi.boot && window.Sesi.boot.master) || { dompet: [], kategori: [], anggota: [] };

        ctx.el.innerHTML = '' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center" class="no-print">' +
            '<div class="chips">' +
              [['harian','Harian'],['mingguan','Mingguan'],['bulanan','Bulanan'],['tahunan','Tahunan']].map(function (p) {
                return '<button class="chip' + (STATE.filterLap.periode === p[0] ? ' on' : '') + '" data-lp="' + p[0] + '">' + p[1] + '</button>';
              }).join('') +
            '</div>' +
            '<div class="row-act">' +
              '<button class="btn btn-out-ok btn-sm" id="btn-xls">' + window.ikon('download', 14) + ' Unduh Excel</button>' +
              '<button class="btn btn-pri btn-sm" id="btn-pdf">' + window.ikon('printer', 14) + ' Unduh PDF</button>' +
            '</div>' +
          '</div>' +
          '<div class="card no-print"><div class="grid-4">' +
            '<div class="field" style="margin:0"><label>Tipe</label><select class="inp" id="lf-tipe">' + ['Semua','Pemasukan','Pengeluaran','Transfer'].map(function (x) { return '<option' + (STATE.filterLap.tipe === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
            '<div class="field" style="margin:0"><label>Kategori</label><select class="inp" id="lf-kat"><option value="">Semua Kategori</option>' + master.kategori.map(function (k) { return '<option value="' + esc(k.id) + '"' + (STATE.filterLap.id_kategori === k.id ? ' selected' : '') + '>' + esc(k.nama_kategori) + '</option>'; }).join('') + '</select></div>' +
            '<div class="field" style="margin:0"><label>Dompet</label><select class="inp" id="lf-ak"><option value="">Semua Dompet</option>' + master.dompet.map(function (w) { return '<option value="' + esc(w.id) + '"' + (STATE.filterLap.id_akun === w.id ? ' selected' : '') + '>' + esc(w.nama_akun) + '</option>'; }).join('') + '</select></div>' +
            '<div class="field" style="margin:0"><label>Anggota</label><select class="inp" id="lf-us"><option value="">Semua Anggota</option>' + master.anggota.map(function (u) { return '<option value="' + esc(u.id) + '"' + (STATE.filterLap.id_user === u.id ? ' selected' : '') + '>' + esc(u.nama_lengkap) + '</option>'; }).join('') + '</select></div>' +
          '</div></div>' +
          '<div class="grid-3">' +
            '<div class="card"><small class="muted">Total Pemasukan</small><div class="tnum txt-in" style="font-size:21px;font-weight:800;margin-top:4px">' + rp(r.pemasukan, true) + '</div><small class="muted">Periode ' + esc(d.dari) + ' s.d. ' + esc(d.sampai) + '</small></div>' +
            '<div class="card"><small class="muted">Total Pengeluaran</small><div class="tnum txt-out" style="font-size:21px;font-weight:800;margin-top:4px">' + rp(r.pengeluaran, true) + '</div><small class="muted">' + r.jumlah + ' transaksi tercatat</small></div>' +
            '<div class="card card-hi"><div style="display:flex;justify-content:space-between;align-items:center"><small class="muted">Selisih Bersih</small><span class="badge ' + (r.bersih >= 0 ? 'b-ok' : 'b-bad') + '">' + (r.bersih >= 0 ? 'Sehat' : 'Defisit') + '</span></div><div class="tnum" style="font-size:21px;font-weight:800;margin-top:4px">' + rp(r.bersih, true) + '</div></div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="card"><div class="card-hd"><h3>Tren Arus Kas 6 Bulan</h3><div style="font-size:11px;display:flex;gap:8px"><span class="txt-in">● Masuk</span><span class="txt-out">● Keluar</span></div></div>' + window.Charts.arusKasBar(d.tren_6_bulan, 195) + '</div>' +
            '<div class="card"><div class="card-hd"><h3>Komposisi Pengeluaran</h3></div>' + window.Charts.komposisiDonut(d.komposisi) + '</div>' +
          '</div>' +
          '<div class="card"><div class="card-hd"><h3>Realisasi vs Anggaran</h3></div>' + window.Charts.budgetHorizontal(d.vs_anggaran) + '</div>' +
          '<div class="card"><div class="card-hd"><h3>Rincian Data Laporan</h3><span class="muted" style="font-size:12px">' + d.rows.length + ' baris</span></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Deskripsi</th><th>Dompet</th><th>Oleh</th><th class="num">Nominal</th></tr></thead><tbody>' +
            (d.rows.length ? d.rows.map(function (row) {
              var cl = row.tipe === 'Pemasukan' ? 'txt-in' : (row.tipe === 'Pengeluaran' ? 'txt-out' : 'txt-info');
              return '<tr><td class="tnum">' + esc(String(row.tanggal).slice(0, 10)) + '</td>' +
                '<td><span class="badge ' + (row.tipe === 'Pemasukan' ? 'b-ok' : (row.tipe === 'Pengeluaran' ? 'b-bad' : 'b-info')) + '">' + esc(row.tipe) + '</span></td>' +
                '<td>' + esc(row.nama_kategori) + '</td><td>' + esc(row.deskripsi) + '</td><td>' + esc(row.nama_akun) + '</td><td>' + esc(row.nama_user) + '</td>' +
                '<td class="num tnum ' + cl + '"><b>' + rp(row.nominal, true) + '</b></td></tr>';
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px" class="muted">Tidak ada data pada filter ini.</td></tr>') +
            '</tbody><tfoot><tr><td colspan="6">Subtotal Arus Kas Bersih (Pemasukan − Pengeluaran)</td><td class="num tnum">' + rp(r.bersih, true) + '</td></tr></tfoot></table></div></div>';

        ctx.el.querySelectorAll('[data-lp]').forEach(function (b) {
          b.onclick = function () { STATE.filterLap.periode = b.getAttribute('data-lp'); window.Router.muatUlang(); };
        });
        ['#lf-tipe', '#lf-kat', '#lf-ak', '#lf-us'].forEach(function (sel) {
          ctx.el.querySelector(sel).onchange = function () {
            STATE.filterLap.tipe = ctx.el.querySelector('#lf-tipe').value;
            STATE.filterLap.id_kategori = ctx.el.querySelector('#lf-kat').value;
            STATE.filterLap.id_akun = ctx.el.querySelector('#lf-ak').value;
            STATE.filterLap.id_user = ctx.el.querySelector('#lf-us').value;
            window.Router.muatUlang();
          };
        });
        ctx.el.querySelector('#btn-xls').onclick = function () {
          eksporCSV(d.rows, 'Laporan_FamilyFinancePro_' + d.dari + '_' + d.sampai + '.csv');
          window.Toast('Laporan CSV/Excel berhasil diunduh!', 'ok');
        };
        ctx.el.querySelector('#btn-pdf').onclick = function () { window.print(); };
      });
    }
  };

  /* ==========================================================
   * HALAMAN 9: PROFIL, PENGATURAN, RBAC, MIGRASI & LOG
   * ========================================================== */
  Pages.profil = {
    judul: 'Profil & Pengaturan',
    muat: function () { return []; },
    render: function (ctx) {
      var me = window.Sesi.me;
      var inisial = (me.nama_lengkap || 'FF').split(' ').slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
      var darkOn = document.documentElement.getAttribute('data-theme') !== 'light';
      var set = (window.Sesi.boot && window.Sesi.boot.settings) || {};

      ctx.el.innerHTML = '' +
        '<div class="card card-hi prof-hd">' +
          '<div class="avatar">' + (me.avatar_url ? '<img src="' + esc(me.avatar_url) + '" alt="Avatar">' : esc(inisial)) + '</div>' +
          '<b style="font-size:18px">' + esc(me.nama_lengkap) + '</b>' +
          '<span class="badge b-bad">' + esc(me.role_label || me.role) + '</span>' +
          '<small class="muted">' + esc(me.email || '@' + me.username) + '</small>' +
          '<div class="row-act" style="margin-top:6px"><button class="btn btn-sec btn-sm" id="pf-edit">Edit Profil</button><button class="btn btn-out btn-sm" id="pf-sandi">Ubah Sandi</button></div>' +
        '</div>' +

        '<div class="menu-list">' +
          '<div class="menu-row"><div class="mi-ico">' + window.ikon(darkOn ? 'moon' : 'sun', 17) + '</div><div class="mi-txt"><b>Mode Gelap (Dark Mode)</b><small>Tampilan default Obsidian Crimson</small></div><label class="switch"><input type="checkbox" id="tg-dark"' + (darkOn ? ' checked' : '') + '><span></span></label></div>' +
          (isAdminOrMgr() ? '<button class="menu-row" data-go="dompet"><div class="mi-ico">' + window.ikon('wallet', 17) + '</div><div class="mi-txt"><b>Kelola Dompet & Kartu</b><small>Bank, E-Wallet, Cash, Dana Darurat</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" id="pf-kat"><div class="mi-ico">' + window.ikon('tag', 17) + '</div><div class="mi-txt"><b>Kelola Kategori</b><small>Pemasukan & pengeluaran keluarga</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" data-go="uangsaku"><div class="mi-ico">' + window.ikon('coins', 17) + '</div><div class="mi-txt"><b>Uang Saku Anak</b><small>Berikan & pantau pengeluaran anak</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" data-go="cicilan"><div class="mi-ico">' + window.ikon('calendar', 17) + '</div><div class="mi-txt"><b>Utang & Cicilan</b><small>Tracking jatuh tempo & tenor</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" data-go="tabungan"><div class="mi-ico">' + window.ikon('shield', 17) + '</div><div class="mi-txt"><b>Tabungan & Dana Darurat</b><small>Target finansial & kalkulator otomatis</small></div>' + window.ikon('chevR', 16) + '</button>' : '') +
        '</div>' +

        (isAdmin() ? '<div class="menu-list">' +
          '<button class="menu-row" id="pf-users"><div class="mi-ico" style="color:var(--primary)">' + window.ikon('users', 17) + '</div><div class="mi-txt"><b>Kelola Pengguna & Hak Akses</b><small>Atur akun keluarga & izin menu RBAC</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" id="pf-param"><div class="mi-ico" style="color:var(--warning)">' + window.ikon('settings', 17) + '</div><div class="mi-txt"><b>Parameter Keuangan & Notifikasi</b><small>' + esc(set.nama_keluarga || 'Keluarga Pratama') + ' • Ambang ' + esc(set.ambang_waspada_anggaran || '80') + '% • DD ' + esc(set.target_bulan_dana_darurat || '6') + ' bln</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" id="pf-mig"><div class="mi-ico" style="color:var(--info)">' + window.ikon('db', 17) + '</div><div class="mi-txt"><b>Migrasi & Sinkronisasi Spreadsheet</b><small>Impor aman (dry-run & delta-sync) dari app lama</small></div>' + window.ikon('chevR', 16) + '</button>' +
          '<button class="menu-row" id="pf-log"><div class="mi-ico">' + window.ikon('clock', 17) + '</div><div class="mi-txt"><b>Log Aktivitas (Audit Trail)</b><small>Riwayat perubahan penting keluarga</small></div>' + window.ikon('chevR', 16) + '</button>' +
        '</div>' : '') +

        '<button class="btn btn-sec btn-block btn-lg" id="pf-logout" style="color:var(--danger)">' + window.ikon('logout', 18) + ' Keluar dari Akun</button>';

      ctx.el.querySelector('#tg-dark').onchange = function () {
        var tema = this.checked ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', tema);
        try { localStorage.setItem('ffp_tema', tema); } catch (e) {}
      };
      ctx.el.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { location.hash = '#/' + b.getAttribute('data-go'); }; });
      ctx.el.querySelector('#pf-logout').onclick = function () { window.Sesi.keluar(); };
      ctx.el.querySelector('#pf-edit').onclick = function () {
        var el = window.Modal.buka('Edit Profil',
          '<form id="f-pe"><div class="field"><label>Nama Lengkap</label><input class="inp" id="pe-nm" value="' + esc(me.nama_lengkap) + '" required></div>' +
          '<div class="field"><label>Email</label><input class="inp" id="pe-em" type="email" value="' + esc(me.email) + '"></div>' +
          '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan</button></div></form>');
        el.querySelector('#f-pe').onsubmit = function (e) {
          e.preventDefault();
          window.T('profil.update', { nama_lengkap: el.querySelector('#pe-nm').value.trim(), email: el.querySelector('#pe-em').value.trim() }).then(function (u) {
            window.Sesi.me = u; window.Modal.tutup(); window.Toast('Profil diperbarui!', 'ok'); window.Router.muatUlang();
          }, function (err) { window.Toast(err.message, 'err'); });
        };
      };
      ctx.el.querySelector('#pf-sandi').onclick = function () {
        var el = window.Modal.buka('Ubah Kata Sandi',
          '<form id="f-ps"><div class="field"><label>Kata Sandi Lama</label><input class="inp" id="ps-l" type="password" required></div>' +
          '<div class="field"><label>Kata Sandi Baru (min. 6 karakter)</label><input class="inp" id="ps-b" type="password" minlength="6" required></div>' +
          '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Ganti Sandi</button></div></form>');
        el.querySelector('#f-ps').onsubmit = function (e) {
          e.preventDefault();
          window.T('profil.gantiSandi', { sandi_lama: el.querySelector('#ps-l').value, sandi_baru: el.querySelector('#ps-b').value }).then(function () {
            window.Modal.tutup(); window.Toast('Kata sandi berhasil diperbarui!', 'ok');
          }, function (err) { window.Toast(err.message, 'err'); });
        };
      };

      var bKat = ctx.el.querySelector('#pf-kat');
      if (bKat) bKat.onclick = function () {
        window.Q('kategori.list', {}).then(function (list) {
          var el = window.Modal.buka('Kelola Kategori',
            '<form id="f-kat" style="display:flex;gap:8px;margin-bottom:14px">' +
              '<input class="inp" id="fk-nm" placeholder="Nama kategori baru" required>' +
              '<select class="inp" id="fk-tp" style="width:135px"><option>Pengeluaran</option><option>Pemasukan</option></select>' +
              '<button class="btn btn-pri btn-sm" type="submit">Tambah</button></form>' +
            '<div class="list-stack" style="max-height:50vh;overflow-y:auto">' + list.map(function (k) {
              return '<div class="trx-row" style="padding:9px 12px"><div class="trx-mid"><b>' + esc(k.nama_kategori) + '</b></div><span class="badge ' + (k.tipe === 'Pemasukan' ? 'b-ok' : 'b-bad') + '">' + esc(k.tipe) + '</span></div>';
            }).join('') + '</div>');
          el.querySelector('#f-kat').onsubmit = function (e) {
            e.preventDefault();
            window.T('kategori.simpan', { nama_kategori: el.querySelector('#fk-nm').value.trim(), tipe: el.querySelector('#fk-tp').value }).then(function () {
              window.Modal.tutup(); window.Toast('Kategori ditambahkan!', 'ok'); window.Sesi.muatBootSegar();
            }, function (err) { window.Toast(err.message, 'err'); });
          };
        });
      };

      var bUsr = ctx.el.querySelector('#pf-users');
      if (bUsr) bUsr.onclick = function () {
        window.Q('users.list', {}, { paksa: true }).then(function (list) {
          var el = window.Modal.buka('Kelola Pengguna & RBAC',
            '<button class="btn btn-pri btn-block btn-sm" id="u-new" style="margin-bottom:12px">' + window.ikon('plus', 15) + ' Tambah Anggota Keluarga</button>' +
            '<div class="list-stack">' + list.map(function (u) {
              return '<div class="trx-row"><div class="trx-mid"><b>' + esc(u.nama_lengkap) + '</b><small>@' + esc(u.username) + ' • ' + esc(u.role_label) + '</small></div>' +
                '<span class="badge ' + (u.status === 'aktif' ? 'b-ok' : 'b-neu') + '">' + esc(u.status) + '</span></div>';
            }).join('') + '</div>');
          el.querySelector('#u-new').onclick = function () {
            var m2 = window.Modal.buka('Tambah Akun Keluarga',
              '<form id="f-un"><div class="field"><label>Nama Lengkap</label><input class="inp" id="un-nm" required></div>' +
              '<div class="grid-2"><div class="field"><label>Username</label><input class="inp" id="un-us" required></div>' +
              '<div class="field"><label>Peran</label><select class="inp" id="un-rl"><option value="pengelola">Ibu / Pengelola</option><option value="anak">Anak</option><option value="anggota">Anggota Keluarga</option><option value="admin_utama">Admin Utama</option></select></div></div>' +
              '<div class="field"><label>Password Awal (min. 6 karakter)</label><input class="inp" id="un-pw" type="password" minlength="6" required></div>' +
              '<div class="field"><label>Izin Menu (Khusus Anggota Keluarga)</label><div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12.5px">' +
                ['beranda','transaksi','anggaran','tabungan','laporan'].map(function (id) { return '<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" class="un-iz" value="' + id + '" checked> ' + id + '</label>'; }).join('') +
              '</div></div>' +
              '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan Akun</button></div></form>');
            m2.querySelector('#f-un').onsubmit = function (e) {
              e.preventDefault();
              var izin = Array.prototype.slice.call(m2.querySelectorAll('.un-iz:checked')).map(function (c) { return c.value; });
              window.T('users.simpan', {
                nama_lengkap: m2.querySelector('#un-nm').value.trim(),
                username: m2.querySelector('#un-us').value.trim(),
                role: m2.querySelector('#un-rl').value,
                password_baru: m2.querySelector('#un-pw').value,
                izin_menu: izin
              }).then(function () { window.Modal.tutup(); window.Toast('Akun berhasil dibuat!', 'ok'); },
                function (err) { window.Toast(err.message, 'err'); });
            };
          };
        });
      };

      var bPar = ctx.el.querySelector('#pf-param');
      if (bPar) bPar.onclick = function () {
        window.Q('pengaturan.get', {}, { paksa: true }).then(function (r) {
          var s = r.settings || {};
          var el = window.Modal.buka('Parameter & Notifikasi',
            '<form id="f-par"><div class="field"><label>Nama Keluarga</label><input class="inp" id="pp-nm" value="' + esc(s.nama_keluarga) + '"></div>' +
            '<div class="grid-2"><div class="field"><label>Ambang Waspada Anggaran (%)</label><input class="inp tnum" id="pp-aw" type="number" value="' + esc(s.ambang_waspada_anggaran || 80) + '"></div>' +
            '<div class="field"><label>Pengali Dana Darurat (Bulan)</label><input class="inp tnum" id="pp-dd" type="number" value="' + esc(s.target_bulan_dana_darurat || 6) + '"></div></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span>Email Pengingat Cicilan & Anggaran</span><label class="switch"><input type="checkbox" id="pp-em"' + (String(s.email_notifikasi_aktif) === 'true' ? ' checked' : '') + '><span></span></label></div>' +
            '<div class="sheet-foot"><button type="button" class="btn btn-sec" data-close-modal>Batal</button><button type="submit" class="btn btn-pri">Simpan</button></div></form>');
          el.querySelector('#f-par').onsubmit = function (e) {
            e.preventDefault();
            window.T('pengaturan.simpan', {
              nama_keluarga: el.querySelector('#pp-nm').value.trim(),
              ambang_waspada_anggaran: el.querySelector('#pp-aw').value,
              target_bulan_dana_darurat: el.querySelector('#pp-dd').value,
              email_notifikasi_aktif: el.querySelector('#pp-em').checked ? 'true' : 'false'
            }).then(function () { window.Modal.tutup(); window.Toast('Pengaturan disimpan!', 'ok'); window.Sesi.muatBootSegar(); window.Router.muatUlang(); },
              function (err) { window.Toast(err.message, 'err'); });
          };
        });
      };

      var bMig = ctx.el.querySelector('#pf-mig');
      if (bMig) bMig.onclick = function () {
        var el = window.Modal.buka('Migrasi Database Spreadsheet',
          '<p class="muted" style="font-size:12.5px;margin:0 0 12px">Spreadsheet lama hanya DIBACA (tidak disentuh). Gunakan <b>Pindai (Dry-Run)</b> terlebih dahulu sebelum sinkronisasi nyata.</p>' +
          '<div class="field"><label>URL / ID Spreadsheet Lama</label><input class="inp" id="mg-id" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
          '<div id="mg-res"></div>' +
          '<div class="sheet-foot"><button class="btn btn-sec" id="mg-scan">Pindai (Dry-Run)</button><button class="btn btn-pri" id="mg-run">Jalankan Migrasi</button></div>');
        var run = function (dry) {
          var id = el.querySelector('#mg-id').value.trim();
          window.T(dry ? 'migrasi.pindai' : 'migrasi.jalankan', { spreadsheet_lama: id }).then(function (res) {
            el.querySelector('#mg-res').innerHTML = '<div class="preview-box" style="font-size:12px">' +
              '<b>' + (dry ? 'Hasil Simulasi (belum ditulis):' : 'Migrasi Selesai:') + '</b>' +
              (res.hasil || []).map(function (h) { return '<div>' + esc(h.sheet) + ': +' + h.inserted + ' baru, ' + h.updated + ' ubah, ' + h.skipped + ' lewati</div>'; }).join('') +
            '</div>';
            window.Toast(dry ? 'Pemindaian selesai.' : 'Migrasi berhasil!', 'ok');
          }, function (err) { window.Toast(err.message, 'err'); });
        };
        el.querySelector('#mg-scan').onclick = function () { run(true); };
        el.querySelector('#mg-run').onclick = function () { run(false); };
      };

      var bLog = ctx.el.querySelector('#pf-log');
      if (bLog) bLog.onclick = function () {
        window.Q('log.list', { limit: 40 }, { paksa: true }).then(function (logs) {
          window.Modal.buka('Log Aktivitas (Audit Trail)',
            '<div class="list-stack" style="max-height:60vh;overflow-y:auto">' +
              (logs.length ? logs.map(function (l) {
                return '<div class="trx-row" style="padding:10px 12px"><div class="trx-mid"><b>' + esc(l.aksi) + ' • ' + esc(l.modul) + '</b><small>' + esc(l.username) + ' — ' + esc(l.detail) + '</small></div><small class="muted tnum" style="white-space:nowrap">' + esc(String(l.timestamp).slice(5, 16)) + '</small></div>';
              }).join('') : '<div class="muted" style="text-align:center;padding:18px">Belum ada log aktivitas.</div>') +
            '</div>');
        });
      };
      return Promise.resolve();
    }
  };

  window.Pages = Pages;
})();
