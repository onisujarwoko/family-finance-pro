/**
 * charts.js — Pure SVG Chart Engine (0 CDN, tajam Retina, Dark/Light adaptif)
 * Menyediakan: arusKasBar(), komposisiDonut(), budgetHorizontal(), cincinProgres()
 */
(function () {
  'use strict';
  var BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function labelBulan(ym) {
    var p = String(ym || '').split('-');
    var idx = Number(p[1]) - 1;
    return BULAN_ID[idx] || ym;
  }

  function formatJt(v) {
    if (v >= 1000000) return (v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1).replace('.', ',') + ' Jt';
    if (v >= 1000) return Math.round(v / 1000) + ' Rb';
    return String(v);
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  window.Charts = {
    arusKasBar: function (seri, tinggi) {
      var h = tinggi || 180;
      var w = 360;
      var padL = 42, padR = 12, padT = 14, padB = 26;
      var cw = w - padL - padR, ch = h - padT - padB;
      if (!seri || !seri.length) return '<div class="chart-empty">Belum ada data arus kas</div>';

      var maxVal = 1000000;
      seri.forEach(function (d) {
        if (d.pemasukan > maxVal) maxVal = d.pemasukan;
        if (d.pengeluaran > maxVal) maxVal = d.pengeluaran;
      });
      maxVal = Math.ceil(maxVal / 1000000) * 1000000;

      var grid = '';
      for (var g = 0; g <= 4; g++) {
        var val = (maxVal / 4) * g;
        var y = padT + ch - (val / maxVal) * ch;
        grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1"/>';
        grid += '<text x="' + (padL - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" fill="var(--text-2)" font-size="9" font-weight="500">' + formatJt(val) + '</text>';
      }

      var step = cw / seri.length;
      var bw = Math.min(14, step * 0.28);
      var bars = '';
      seri.forEach(function (d, i) {
        var cx = padL + step * i + step / 2;
        var hIn = Math.max(d.pemasukan > 0 ? 4 : 0, (d.pemasukan / maxVal) * ch);
        var hOut = Math.max(d.pengeluaran > 0 ? 4 : 0, (d.pengeluaran / maxVal) * ch);
        bars += '<rect x="' + (cx - bw - 2).toFixed(1) + '" y="' + (padT + ch - hIn).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hIn.toFixed(1) + '" rx="5" fill="#22C55E"><title>' + esc(labelBulan(d.bulan)) + ' Masuk: Rp ' + Number(d.pemasukan).toLocaleString('id-ID') + '</title></rect>';
        bars += '<rect x="' + (cx + 2).toFixed(1) + '" y="' + (padT + ch - hOut).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hOut.toFixed(1) + '" rx="5" fill="#E21221"><title>' + esc(labelBulan(d.bulan)) + ' Keluar: Rp ' + Number(d.pengeluaran).toLocaleString('id-ID') + '</title></rect>';
        bars += '<text x="' + cx.toFixed(1) + '" y="' + (h - 7) + '" text-anchor="middle" fill="var(--text-2)" font-size="10" font-weight="500">' + esc(labelBulan(d.bulan)) + '</text>';
      });

      return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="chart-svg" role="img" aria-label="Grafik arus kas 6 bulan">' + grid + bars + '</svg>';
    },

    komposisiDonut: function (items) {
      if (!items || !items.length) return '<div class="chart-empty">Belum ada pengeluaran pada periode ini</div>';
      var palette = ['#E21221', '#F59E0B', '#3B82F6', '#22C55E', '#8B5CF6', '#EC4899', '#14B8A6'];
      var total = items.reduce(function (s, x) { return s + (Number(x.total) || 0); }, 0);
      if (total <= 0) return '<div class="chart-empty">Belum ada pengeluaran pada periode ini</div>';

      var r = 64, cx = 90, cy = 90, circ = 2 * Math.PI * r;
      var offset = 0;
      var slices = '';
      var legend = '';
      items.slice(0, 6).forEach(function (x, i) {
        var col = x.warna || palette[i % palette.length];
        var pct = x.total / total;
        var dash = Math.max(2, pct * circ);
        slices += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + col +
          '" stroke-width="22" stroke-dasharray="' + dash.toFixed(2) + ' ' + circ.toFixed(2) +
          '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
        offset += dash;
        legend += '<div class="leg-row"><span class="leg-dot" style="background:' + col + '"></span>' +
          '<span class="leg-nm">' + esc(x.label) + '</span>' +
          '<span class="leg-val tnum">' + Math.round(pct * 100) + '% • Rp ' + Number(x.total).toLocaleString('id-ID') + '</span></div>';
      });

      return '<div class="donut-wrap"><svg viewBox="0 0 180 180" class="donut-svg" role="img" aria-label="Komposisi pengeluaran">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--surface-2)" stroke-width="22"/>' +
        slices +
        '<text x="90" y="85" text-anchor="middle" fill="var(--text-2)" font-size="10">Total</text>' +
        '<text x="90" y="102" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">' + formatJt(total) + '</text>' +
        '</svg><div class="donut-leg">' + legend + '</div></div>';
    },

    budgetHorizontal: function (items) {
      if (!items || !items.length) return '<div class="chart-empty">Belum ada data anggaran bulan ini</div>';
      return '<div class="hbar-list">' + items.map(function (x) {
        var max = Math.max(x.batas || 1, x.realisasi || 0);
        var pReal = Math.min(100, Math.round((x.realisasi / max) * 100));
        var pBat = Math.min(100, Math.round((x.batas / max) * 100));
        var col = x.realisasi > x.batas ? '#E21221' : (x.realisasi >= x.batas * 0.8 ? '#F59E0B' : '#22C55E');
        return '<div class="hbar-item">' +
          '<div class="hbar-top"><span>' + esc(x.label) + '</span><span class="tnum muted">Rp ' + Number(x.realisasi).toLocaleString('id-ID') + ' / ' + Number(x.batas).toLocaleString('id-ID') + '</span></div>' +
          '<div class="hbar-track"><div class="hbar-bat" style="width:' + pBat + '%"></div><div class="hbar-real" style="width:' + pReal + '%;background:' + col + '"></div></div>' +
          '</div>';
      }).join('') + '</div>';
    },

    cincinProgres: function (persen, ukuran, warna) {
      var sz = ukuran || 68;
      var p = Math.max(0, Math.min(100, Math.round(Number(persen) || 0)));
      var r = 27, circ = 2 * Math.PI * r;
      var dash = (p / 100) * circ;
      var col = warna || (p >= 100 ? '#22C55E' : '#E21221');
      return '<svg class="ring-svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 68 68">' +
        '<circle cx="34" cy="34" r="' + r + '" fill="none" stroke="var(--surface-2)" stroke-width="6"/>' +
        '<circle cx="34" cy="34" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round" ' +
        'stroke-dasharray="' + dash.toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 34 34)"/>' +
        '<text x="34" y="38" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700" class="tnum">' + p + '%</text></svg>';
    }
  };
})();
