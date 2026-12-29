/**
 * api.js — Family Finance Pro (Standar gas-scale-turbo2)
 * Menyediakan:
 *  - API.panggil()   : POST text/plain (anti CORS preflight), retry baca & SERVER_BUSY,
 *                      sliding tokenBaru, antrean notif (nq), dan dukungan _sesudah.
 *  - Data.ambil()/Q(): SWR 30 detik, dedupe in-flight, write epoch,
 *                      same-tick batcher (maks. 10 baca), prefetch idle & niat,
 *                      dan persistensi sessionStorage per pengguna (BUKAN localStorage).
 */
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};
  var BACA = {};
  ('auth.boot dash.data transaksi.list dompet.list kategori.list anggaran.list ' +
   'tabungan.list cicilan.list uangsaku.list laporan.data users.list pengaturan.get ' +
   'log.list migrasi.pindai notif.kuras').split(/\s+/).forEach(function (a) { BACA[a] = 1; });

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  }
  function hashData(d) {
    var s = JSON.stringify(d) || '', h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  var Muat = {
    n: 0,
    mulai: function () {
      this.n++;
      var el = document.getElementById('top-bar-load');
      if (el) { el.classList.remove('done'); el.classList.add('on'); }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        var el = document.getElementById('top-bar-load');
        if (el) {
          el.classList.remove('on');
          el.classList.add('done');
          setTimeout(function () { el.classList.remove('done'); }, 220);
        }
      }
    }
  };

  var API = {
    token: '',
    putus: false,
    lastMs: 0,
    versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: payload ? Object.assign({}, payload) : {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();

      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) {
          self.token = res.tokenBaru;
          if (window.Sesi) window.Sesi.simpanToken(res.tokenBaru);
        }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login' && window.Sesi) {
            window.Sesi.berakhir(er.message);
          }
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && action !== 'auth.login') {
          Data.setelahTulis(o.sesudah, res.sesudah);
        }
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      // Mode Demo lokal (saat USE_MOCK: true atau URL belum diisi)
      if (CFG.USE_MOCK && window.DEMO_API) {
        return window.DEMO_API.handle(req);
      }
      var self = this;
      var url = CFG.GAS_API_URL || '';
      if (!url || url.indexOf('TEMPEL_URL_EXEC') !== -1) {
        return Promise.reject(new ApiError('CONFIG', 'URL server belum diisi di js/config.js.'));
      }
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = !!BACA[req.action] || req.action === 'batch';

      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Simple request: tanpa preflight CORS
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('Respons server bukan JSON. Pastikan URL /exec benar dan akses "Siapa saja".'); }
      })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(650 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) {
          return jeda(550 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (timeout). Silakan coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
    },
    hangatkan: function (lingkup) {
      if (CFG.USE_MOCK) return;
      var url = CFG.GAS_API_URL || '';
      if (!url || url.indexOf('TEMPEL_URL_EXEC') !== -1) return;
      try {
        var k = 'ffp_warm_' + lingkup;
        var t = Number(sessionStorage.getItem(k) || 0);
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, String(Date.now()));
        fetch(url + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  var kurasNotif = debounce(function () {
    API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  var Data = {
    c: {},
    inflight: {},
    epoch: 0,
    dipakai: {},
    antre: null,
    SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p);
      var e = this.c[k];
      var ttl = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || (Date.now() - e.t > ttl)) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this;
      var ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k];
        var h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && window.Router) {
          window.Router.segarkanDiam();
        }
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 0);
        }
        self.antre.push({ a: a, p: p || {}, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre;
      this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (pk) {
          API.panggil('batch', {
            calls: pk.map(function (item) { return { action: item.a, payload: item.p }; })
          }, { diam: pk.every(function (item) { return item.diam; }) }).then(function (hasil) {
            pk.forEach(function (item, idx) {
              var r = (hasil && hasil[idx]) || {};
              if (r.tokenBaru) {
                API.token = r.tokenBaru;
                if (window.Sesi) window.Sesi.simpanToken(r.tokenBaru);
              }
              if (r.ok) item.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED' && window.Sesi) window.Sesi.berakhir(er.message);
                item.gagal(new ApiError(er.code, er.message));
              }
            });
          }, function (er) {
            pk.forEach(function (item) { item.gagal(er); });
          });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var self = this;
      Object.keys(this.c).forEach(function (k) {
        self.c[k].basi = true;
        self.c[k].tulis = true;
      });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          var act = Array.isArray(q) ? q[0] : q.action;
          var pl = Array.isArray(q) ? (q[1] || {}) : (q.payload || {});
          self.c[self.kunci(act, pl)] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        }
      });
      this.simpanSesi();
    },
    hapusSemua: function () {
      this.c = {};
      this.inflight = {};
      this.dipakai = {};
      this.epoch++;
      try {
        var uid = window.Sesi && window.Sesi.uid;
        if (uid) sessionStorage.removeItem('ffp_swr_' + uid);
      } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      if (!daftar || !daftar.length) return;
      var run = function () {
        daftar.forEach(function (x) {
          var k = self.kunci(x[0], x[1] || {});
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) run();
      else if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2200 });
      else setTimeout(run, 700);
    },
    simpanSesi: debounce(function () {
      try {
        var uid = window.Sesi && window.Sesi.uid;
        if (!uid) return;
        var out = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
          .forEach(function (k) { out[k] = Data.c[k]; });
        sessionStorage.setItem('ffp_swr_' + uid, JSON.stringify(out));
      } catch (e) {}
    }, 800),
    pulihkanSesi: function (uid) {
      try {
        var raw = sessionStorage.getItem('ffp_swr_' + uid);
        if (!raw) return;
        var obj = JSON.parse(raw);
        Object.keys(obj).forEach(function (k) {
          obj[k].basi = true;
          Data.c[k] = obj[k];
        });
      } catch (e) {}
    }
  };

  window.API = API;
  window.Data = Data;
  window.Muat = Muat;
  window.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  window.T = function (a, p, o) { return API.panggil(a, p, o); };
  window.hashData = hashData;
  window.debounce = debounce;
})();
