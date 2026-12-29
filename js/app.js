/**
 * app.js — Family Finance Pro
 * Router instan (skeleton tertunda 90ms, penjaga seq, segarkan diam),
 * Login 1 panggilan (_sesudah), F5 0-menunggu (sessionStorage),
 * prefetch idle + niat (mouseover/touchstart/focusin), Shell & Auth.
 */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  try {
    var savedTema = localStorage.getItem('ffp_tema') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTema);
  } catch (e) {}

  /* ---------- Toast */
  window.Toast = function (msg, jenis) {
    var host = document.getElementById('toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (jenis || '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 220); }, 2800);
  };

  /* ---------- Modal / Bottom Sheet */
  window.Modal = {
    buka: function (judul, bodyHtml) {
      var host = document.getElementById('modal-host');
      host.innerHTML = '<div class="overlay" id="ov-main"><div class="sheet" role="dialog" aria-modal="true">' +
        '<div class="sheet-handle"></div>' +
        '<div class="sheet-hd"><h3>' + judul + '</h3><button class="icon-btn" style="width:32px;height:32px" data-close-modal aria-label="Tutup">' + window.ikon('x', 16) + '</button></div>' +
        '<div class="sheet-body">' + bodyHtml + '</div></div></div>';
      var ov = host.querySelector('#ov-main');
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('[data-close-modal]')) window.Modal.tutup();
      });
      return ov;
    },
    tutup: function () {
      var host = document.getElementById('modal-host');
      if (host) host.innerHTML = '';
    }
  };

  /* ---------- Sesi (sessionStorage — BUKAN localStorage untuk data keuangan) */
  var Sesi = {
    uid: '',
    me: null,
    boot: null,
    today: function () { return (this.boot && this.boot.today) || new Date().toISOString().slice(0, 10); },
    bulanAktif: function () { return (this.boot && this.boot.bulan_aktif) || this.today().slice(0, 7); },
    simpanToken: function (tok) {
      window.API.token = tok;
      try { sessionStorage.setItem('ffp_tok', tok); } catch (e) {}
    },
    simpan: function (tok, me) {
      this.uid = me.id;
      this.me = me;
      this.simpanToken(tok);
      try { sessionStorage.setItem('ffp_uid', me.id); } catch (e) {}
    },
    terapkanBoot: function (b) {
      this.boot = b;
      this.me = b.me;
      this.uid = b.me.id;
      try { sessionStorage.setItem('ffp_boot_' + this.uid, JSON.stringify(b)); } catch (e) {}
    },
    bootTersimpan: function () {
      try {
        var uid = sessionStorage.getItem('ffp_uid');
        if (!uid) return null;
        return JSON.parse(sessionStorage.getItem('ffp_boot_' + uid) || 'null');
      } catch (e) { return null; }
    },
    muatBootSegar: function () {
      return window.API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(function (b) {
        Sesi.terapkanBoot(b);
        Shell.gambarNav();
      }).catch(function () {});
    },
    keluar: function () {
      var oldUid = this.uid;
      window.Data.hapusSemua();
      try {
        sessionStorage.removeItem('ffp_tok');
        sessionStorage.removeItem('ffp_uid');
        if (oldUid) sessionStorage.removeItem('ffp_boot_' + oldUid);
      } catch (e) {}
      this.uid = ''; this.me = null; this.boot = null; window.API.token = '';
      location.hash = '';
      tampilLogin();
    },
    berakhir: function (msg) {
      window.Toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'warn');
      this.keluar();
    }
  };
  window.Sesi = Sesi;

  /* ---------- Shell (Sidebar Desktop + Topbar + Bottom Nav Mobile) */
  var Shell = {
    terpasang: false,
    pasang: function () {
      var app = document.getElementById('app');
      app.innerHTML = '' +
        (CFG.USE_MOCK ? '<div class="demo-strip">Mode Demo Lokal Aktif — Klik & uji seluruh fitur secara instan. Setelah backend GAS siap, ubah <code>USE_MOCK: false</code> di <code>js/config.js</code>.</div>' : '') +
        '<div class="app-shell">' +
          '<aside class="sidebar" id="sb">' +
            '<div class="sb-brand"><div class="logo-sm">F</div><div><b>Family Finance Pro</b><small id="sb-fam"></small></div></div>' +
            '<nav class="sb-nav" id="sb-nav"></nav>' +
            '<div class="sb-foot"><button class="sb-link" style="width:100%;color:var(--danger)" id="sb-out">' + window.ikon('logout', 17) + '<span>Keluar</span></button></div>' +
          '</aside>' +
          '<div class="main-col">' +
            '<header class="topbar">' +
              '<div class="tb-left"><div class="logo-sm tb-mobile-logo">F</div><h1 class="tb-title" id="tb-title">Beranda</h1></div>' +
              '<div class="tb-right">' +
                '<button class="icon-btn" id="tb-ref" title="Segarkan data">' + window.ikon('refresh', 17) + '</button>' +
                '<a class="icon-btn" href="#/cicilan" id="tb-bell" title="Pengingat jatuh tempo">' + window.ikon('bell', 17) + '<span class="dot" id="tb-dot" hidden>0</span></a>' +
              '</div>' +
            '</header>' +
            '<main id="isi"></main>' +
          '</div>' +
          '<nav class="bottom-nav" id="bnav"></nav>' +
        '</div>';

      this.terpasang = true;
      document.getElementById('sb-out').onclick = function () { Sesi.keluar(); };
      document.getElementById('tb-ref').onclick = function () {
        window.Data.hapusSemua();
        window.Router.muatUlang();
        window.Toast('Data disegarkan dari server.', 'ok');
      };
      this.gambarNav();
      this.ikatPrefetchNiat();
    },
    gambarNav: function () {
      if (!this.terpasang || !Sesi.boot) return;
      var fam = document.getElementById('sb-fam');
      if (fam) fam.textContent = (Sesi.boot.branding && Sesi.boot.branding.nama_keluarga) || 'Keluarga';
      var menu = Sesi.boot.menu || [];
      var cur = Router.aktif();
      var bdg = (Sesi.boot.badges && Sesi.boot.badges.cicilan) || 0;

      var sbNav = document.getElementById('sb-nav');
      if (sbNav) {
        sbNav.innerHTML = menu.map(function (m) {
          return '<a class="sb-link' + (cur === m.id ? ' on' : '') + '" href="#/' + m.id + '">' +
            window.ikon(m.ikon, 17) + '<span>' + m.label + '</span>' +
            (m.id === 'cicilan' && bdg > 0 ? '<span class="bdg-cnt">' + bdg + '</span>' : '') + '</a>';
        }).join('');
      }

      // Mobile bottom nav: 5 tab utama untuk ortu/anggota, 3 tab untuk anak
      var isAnak = Sesi.me && Sesi.me.role === 'anak';
      var bnList = isAnak
        ? menu.filter(function (m) { return ['uangsaku', 'tabungan', 'profil'].indexOf(m.id) !== -1; })
        : menu.filter(function (m) { return ['beranda', 'transaksi', 'anggaran', 'laporan', 'profil'].indexOf(m.id) !== -1; });
      if (!bnList.length) bnList = menu.slice(0, 5);
      var bnav = document.getElementById('bnav');
      if (bnav) {
        bnav.innerHTML = bnList.map(function (m) {
          var lbl = m.label.split(' ')[0];
          return '<a class="bn-item' + (cur === m.id ? ' on' : '') + '" href="#/' + m.id + '">' +
            window.ikon(m.ikon, 20) + '<span>' + lbl + '</span></a>';
        }).join('');
      }

      var dot = document.getElementById('tb-dot');
      var bell = document.getElementById('tb-bell');
      if (bell) bell.hidden = isAnak;
      if (dot) { dot.hidden = bdg <= 0; dot.textContent = String(bdg); }
    },
    ikatPrefetchNiat: function () {
      var terakhir = {};
      ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
        document.addEventListener(ev, function (e) {
          var a = e.target.closest && e.target.closest('a[href^="#/"]');
          if (!a) return;
          var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
          var pg = window.Pages && window.Pages[id];
          if (!pg || !pg.muat || Date.now() - (terakhir[id] || 0) < 30000) return;
          terakhir[id] = Date.now();
          window.Data.prefetch(pg.muat(), true);
        }, { passive: true });
      });
    },
    prefetchIdle: function () {
      if (!Sesi.boot) return;
      var top = (Sesi.boot.menu || []).slice(0, 5);
      var list = [];
      top.forEach(function (m) {
        var pg = window.Pages && window.Pages[m.id];
        if (pg && pg.muat) list = list.concat(pg.muat());
      });
      window.Data.prefetch(list, false);
    }
  };

  /* ---------- Router Instan (90ms skeleton + seq guard + segarkan diam) */
  var Router = {
    seq: 0,
    halDefault: function () {
      if (Sesi.me && Sesi.me.role === 'anak') return 'uangsaku';
      var menu = (Sesi.boot && Sesi.boot.menu) || [];
      return menu.length ? menu[0].id : 'beranda';
    },
    aktif: function () {
      var h = (location.hash || '').replace(/^#\/?/, '').split(/[?\/]/)[0];
      return (h && window.Pages[h]) ? h : this.halDefault();
    },
    tampilkan: function (diam) {
      if (!Sesi.me) { tampilLogin(); return; }
      if (!Shell.terpasang) Shell.pasang();
      var id = this.aktif();
      var izin = (Sesi.boot && Sesi.boot.menu) ? Sesi.boot.menu.map(function (m) { return m.id; }) : [];
      if (izin.length && izin.indexOf(id) === -1) id = this.halDefault();

      var pg = window.Pages[id];
      var main = document.getElementById('isi');
      var tb = document.getElementById('tb-title');
      if (tb) tb.textContent = pg.judul;
      Shell.gambarNav();

      var mySeq = ++this.seq;
      var wrap = document.createElement('div');
      wrap.className = 'isi-hal';
      var ctx = { el: wrap, basi: function () { return mySeq !== Router.seq; } };

      // Skeleton hanya bila render > 90 ms (cache hit tampil 0 kedip)
      var skTimer = diam ? null : setTimeout(function () {
        if (mySeq !== Router.seq) return;
        main.innerHTML = '<div class="isi-hal"><div class="sk-box" style="height:140px"></div><div class="sk-box" style="height:88px"></div><div class="sk-box" style="height:180px"></div></div>';
      }, 90);

      var scrollY = diam ? window.scrollY : 0;
      Promise.resolve(pg.render(ctx)).then(function () {
        if (skTimer) clearTimeout(skTimer);
        if (ctx.basi()) return;
        main.innerHTML = '';
        main.appendChild(wrap);
        if (diam) window.scrollTo(0, scrollY);
        else window.scrollTo(0, 0);
      }).catch(function (err) {
        if (skTimer) clearTimeout(skTimer);
        if (ctx.basi()) return;
        main.innerHTML = '<div class="empty"><div class="e-ico">' + window.ikon('shield', 24) + '</div><b>Gagal Memuat Halaman</b><p>' + (err && err.message || 'Coba muat ulang.') + '</p><button class="btn btn-pri btn-sm" onclick="Router.muatUlang()">Coba Lagi</button></div>';
      });
    },
    muatUlang: function () {
      var cur = document.querySelector('#isi > .isi-hal');
      if (cur) cur.classList.add('memuat-ulang');
      this.tampilkan(true);
    },
    segarkanDiam: window.debounce(function () {
      if (Sesi.me && Shell.terpasang) Router.tampilkan(true);
    }, 120)
  };
  window.Router = Router;
  window.addEventListener('hashchange', function () { Router.tampilkan(false); });

  /* ---------- Layar Login */
  function tampilLogin() {
    Shell.terpasang = false;
    var app = document.getElementById('app');
    var demoHints = {
      'budi.ayah': { lbl: 'Admin Utama', note: 'Akses penuh seluruh fitur keluarga' },
      'siti.ibu': { lbl: 'Pengelola', note: 'Kelola transaksi, anggaran, cicilan' },
      'raka.anak': { lbl: 'Anak', note: 'Ruang privat uang saku & tabungan' },
      'nenek.kartini': { lbl: 'Anggota', note: 'Akses baca sesuai izin' }
    };
    app.innerHTML = '' +
      (CFG.USE_MOCK ? '<div class="demo-strip">Mode Demo Lokal Aktif — Pilih peran cepat di bawah untuk langsung mencoba aplikasi tanpa password backend.</div>' : '') +
      '<div class="login-wrap">' +
        '<div class="login-brand">' +
          '<div class="logo-box">F</div>' +
          '<h1>Family Finance Pro</h1>' +
          '<p>Manajemen Keuangan Keluarga • Aman &amp; Transparan</p>' +
        '</div>' +
        '<div class="login-card">' +
          '<h2>Masuk ke Akun Anda</h2>' +
          '<p>Gunakan username dan kata sandi keluarga yang terdaftar.</p>' +
          (CFG.USE_MOCK ? '<div class="muted" style="font-size:11.5px;margin-bottom:6px">Pratinjau Cepat Peran Keluarga</div>' +
            '<div class="role-preview">' +
              '<button type="button" class="role-pill on" data-rp="budi.ayah">Ayah</button>' +
              '<button type="button" class="role-pill" data-rp="siti.ibu">Ibu</button>' +
              '<button type="button" class="role-pill" data-rp="raka.anak">Anak</button>' +
              '<button type="button" class="role-pill" data-rp="nenek.kartini">Anggota</button>' +
            '</div>' +
            '<div class="role-hint"><span class="muted">Hak akses aktif:</span><span class="badge b-bad" id="rp-bdg">Admin Utama</span></div>' : '') +
          '<form id="f-login">' +
            '<div class="field"><label for="lg-u">Username</label>' +
              '<div class="inp-wrap"><span class="inp-ico">' + window.ikon('user', 16) + '</span>' +
              '<input class="inp" id="lg-u" placeholder="contoh: budi.ayah" value="' + (CFG.USE_MOCK ? 'budi.ayah' : '') + '" autocomplete="username" required></div></div>' +
            '<div class="field"><label for="lg-p">Kata Sandi</label>' +
              '<div class="inp-wrap has-end"><span class="inp-ico">' + window.ikon('lock', 16) + '</span>' +
              '<input class="inp" id="lg-p" type="password" placeholder="Masukkan kata sandi" value="' + (CFG.USE_MOCK ? 'demo1234' : '') + '" autocomplete="current-password" required>' +
              '<button type="button" class="inp-end" id="lg-eye" aria-label="Tampilkan sandi">' + window.ikon('eye', 16) + '</button></div></div>' +
            '<div id="lg-err" class="err-msg" style="margin-bottom:10px" hidden></div>' +
            '<button type="submit" class="btn btn-pri btn-lg btn-block" id="lg-btn">Masuk ke Aplikasi →</button>' +
          '</form>' +
        '</div>' +
        '<div class="login-foot">' + window.ikon('shield', 14, 'txt-in') + ' <span>Google Workspace • Script Properties • Hash + Salt &amp; Token HMAC</span></div>' +
      '</div>';

    // Hangatkan backend GAS selagi user mengetik
    window.API.hangatkan('admin');

    app.querySelectorAll('[data-rp]').forEach(function (b) {
      b.onclick = function () {
        var u = b.getAttribute('data-rp');
        app.querySelectorAll('[data-rp]').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('lg-u').value = u;
        document.getElementById('rp-bdg').textContent = demoHints[u].lbl;
      };
    });
    document.getElementById('lg-eye').onclick = function () {
      var ip = document.getElementById('lg-p');
      var show = ip.type === 'password';
      ip.type = show ? 'text' : 'password';
      this.innerHTML = window.ikon(show ? 'eyeOff' : 'eye', 16);
    };
    document.getElementById('f-login').onsubmit = function (e) {
      e.preventDefault();
      var btn = document.getElementById('lg-btn');
      var errEl = document.getElementById('lg-err');
      errEl.hidden = true;
      btn.disabled = true; btn.textContent = 'Memverifikasi…';

      var uname = document.getElementById('lg-u').value.trim();
      var pass = document.getElementById('lg-p').value;
      var sesudah = [['auth.boot', {}], ['dash.data', {}]];

      window.API.panggil('auth.login', { username: uname, password: pass }, { lengkap: true, sesudah: sesudah }).then(function (res) {
        window.Data.hapusSemua();
        Sesi.simpan(res.data.token, res.data.me);
        var bootRes = res.sesudah && res.sesudah[0];
        var dashRes = res.sesudah && res.sesudah[1];
        if (bootRes && bootRes.ok) {
          Sesi.terapkanBoot(bootRes.data);
          if (dashRes && dashRes.ok) {
            window.Data.c[window.Data.kunci('dash.data', { bulan: Sesi.bulanAktif() })] = { d: dashRes.data, t: Date.now(), h: window.hashData(dashRes.data) };
          }
          location.hash = '#/' + Router.halDefault();
          Router.tampilkan(false);
          Shell.prefetchIdle();
        } else {
          return window.API.panggil('auth.boot', {}).then(function (b) {
            Sesi.terapkanBoot(b);
            location.hash = '#/' + Router.halDefault();
            Router.tampilkan(false);
            Shell.prefetchIdle();
          });
        }
      }, function (err) {
        btn.disabled = false; btn.textContent = 'Masuk ke Aplikasi →';
        errEl.textContent = err.message || 'Login gagal.';
        errEl.hidden = false;
      });
    };
  }

  /* ---------- INIT: F5 Tanpa Menunggu */
  function init() {
    var tok = '';
    try { tok = sessionStorage.getItem('ffp_tok') || ''; } catch (e) {}
    var bootLama = Sesi.bootTersimpan();
    if (tok && bootLama) {
      window.API.token = tok;
      Sesi.terapkanBoot(bootLama);
      window.Data.pulihkanSesi(bootLama.me.id);
      Router.tampilkan(false); // 0 menunggu!
      Shell.prefetchIdle();
      window.API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (window.hashData(b) !== window.hashData(bootLama)) {
          Sesi.terapkanBoot(b);
          Shell.gambarNav();
        }
      }).catch(function (err) {
        if (err.code === 'AUTH_REQUIRED') Sesi.berakhir(err.message);
      });
    } else {
      tampilLogin();
    }
  }

  init();
})();
