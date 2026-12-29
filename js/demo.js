/**
 * demo.js — Adaptor Demo Lokal Family Finance Pro
 * Hanya aktif saat window.APP_CONFIG.USE_MOCK === true.
 * Memakai struktur data & kontrak API yang identik dengan backend GAS
 * sehingga semua menu, klik, tambah/edit/hapus, laporan, dan RBAC
 * dapat langsung dicoba tanpa delay sebelum backend GAS di-deploy.
 */
(function () {
  'use strict';

  var MENU_ALL = [
    { id: 'beranda',   label: 'Beranda',                 ikon: 'home' },
    { id: 'transaksi', label: 'Transaksi',               ikon: 'arrows' },
    { id: 'dompet',    label: 'Dompet & Kartu',          ikon: 'wallet' },
    { id: 'anggaran',  label: 'Anggaran Bulanan',        ikon: 'pie' },
    { id: 'tabungan',  label: 'Tabungan & Dana Darurat', ikon: 'shield' },
    { id: 'cicilan',   label: 'Utang & Cicilan',         ikon: 'calendar' },
    { id: 'uangsaku',  label: 'Uang Saku Anak',          ikon: 'coins' },
    { id: 'laporan',   label: 'Laporan Keuangan',        ikon: 'chart' },
    { id: 'profil',    label: 'Profil & Pengaturan',     ikon: 'user' }
  ];

  var LABEL_ROLE = {
    admin_utama: 'Ayah • Admin Utama',
    pengelola: 'Ibu • Pengelola',
    anak: 'Anak',
    anggota: 'Anggota Keluarga'
  };

  var TODAY = '2026-12-29';
  var BULAN = '2026-12';

  function initState() {
    return {
      settings: {
        nama_keluarga: 'Keluarga Pratama',
        ambang_waspada_anggaran: '80',
        target_bulan_dana_darurat: '6',
        pengingat_cicilan_hari: '3',
        email_notifikasi_aktif: 'true',
        email_ringkasan_bulanan: 'true',
        tahun_aktif: '2026'
      },
      users: [
        { id: 'USR-AYAH', username: 'budi.ayah', nama_lengkap: 'Budi Pratama', email: 'budi.pratama@keluarga.id', role: 'admin_utama', izin_menu: MENU_ALL.map(function (m) { return m.id; }), status: 'aktif' },
        { id: 'USR-IBU',  username: 'siti.ibu',  nama_lengkap: 'Siti Rahmawati', email: 'siti@keluarga.id', role: 'pengelola', izin_menu: MENU_ALL.map(function (m) { return m.id; }), status: 'aktif' },
        { id: 'USR-ANAK', username: 'raka.anak', nama_lengkap: 'Raka Pratama', email: 'raka@keluarga.id', role: 'anak', izin_menu: ['uangsaku', 'tabungan', 'profil'], status: 'aktif' },
        { id: 'USR-NENEK',username: 'nenek.kartini', nama_lengkap: 'Nenek Kartini', email: 'kartini@keluarga.id', role: 'anggota', izin_menu: ['beranda', 'anggaran', 'laporan', 'profil'], status: 'aktif' }
      ],
      dompet: [
        { id: 'ACC-01', nama_akun: 'BCA Utama',    jenis: 'Bank',         nomor_mask: '4821', warna_kartu: 'crimson', saldo_awal: 20000000, saldo_terkini: 22450000, pemilik: 'Ayah',    status: 'aktif' },
        { id: 'ACC-02', nama_akun: 'Bank Mandiri', jenis: 'Bank',         nomor_mask: '8842', warna_kartu: 'slate',   saldo_awal: 12000000, saldo_terkini: 14200000, pemilik: 'Ibu',     status: 'aktif' },
        { id: 'ACC-03', nama_akun: 'Dana Darurat', jenis: 'Dana Darurat', nomor_mask: '3319', warna_kartu: 'emerald', saldo_awal: 6000000,  saldo_terkini: 8000000,  pemilik: 'Keluarga',status: 'aktif' },
        { id: 'ACC-04', nama_akun: 'GoPay Keluarga', jenis: 'E-Wallet',   nomor_mask: '0912', warna_kartu: 'indigo',  saldo_awal: 3000000,  saldo_terkini: 2850000,  pemilik: 'Ibu',     status: 'aktif' },
        { id: 'ACC-05', nama_akun: 'Kas Rumah',    jenis: 'Cash',         nomor_mask: '',     warna_kartu: 'amber',   saldo_awal: 1500000,  saldo_terkini: 1250000,  pemilik: 'Bersama', status: 'aktif' }
      ],
      kategori: [
        { id: 'KAT-IN-1', nama_kategori: 'Gaji & Honor',       tipe: 'Pemasukan',   ikon: 'briefcase', warna: '#22C55E', status: 'aktif' },
        { id: 'KAT-IN-2', nama_kategori: 'Bonus & THR',        tipe: 'Pemasukan',   ikon: 'gift',      warna: '#10B981', status: 'aktif' },
        { id: 'KAT-IN-3', nama_kategori: 'Usaha / Sampingan',  tipe: 'Pemasukan',   ikon: 'store',     warna: '#14B8A6', status: 'aktif' },
        { id: 'KAT-EX-1', nama_kategori: 'Belanja Dapur',      tipe: 'Pengeluaran', ikon: 'cart',      warna: '#E21221', status: 'aktif' },
        { id: 'KAT-EX-2', nama_kategori: 'Listrik, Air & Wifi',tipe: 'Pengeluaran', ikon: 'bolt',      warna: '#F59E0B', status: 'aktif' },
        { id: 'KAT-EX-3', nama_kategori: 'Transportasi & BBM', tipe: 'Pengeluaran', ikon: 'fuel',      warna: '#3B82F6', status: 'aktif' },
        { id: 'KAT-EX-4', nama_kategori: 'Pendidikan Anak',    tipe: 'Pengeluaran', ikon: 'cap',       warna: '#8B5CF6', status: 'aktif' },
        { id: 'KAT-EX-5', nama_kategori: 'Kesehatan Keluarga', tipe: 'Pengeluaran', ikon: 'heart',     warna: '#EC4899', status: 'aktif' },
        { id: 'KAT-EX-6', nama_kategori: 'Jajan & Hiburan',    tipe: 'Pengeluaran', ikon: 'utensils',  warna: '#F97316', status: 'aktif' },
        { id: 'KAT-EX-7', nama_kategori: 'Cicilan & Tagihan',  tipe: 'Pengeluaran', ikon: 'calendar',  warna: '#FF4D58', status: 'aktif' },
        { id: 'KAT-EX-9', nama_kategori: 'Uang Saku Anak',     tipe: 'Pengeluaran', ikon: 'coins',     warna: '#F59E0B', status: 'aktif' }
      ],
      transaksi: [
        { id: 'TRX-1', tanggal: '2026-12-29', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 485000, deskripsi: 'Belanja Mingguan Superindo', id_user: 'USR-IBU', created_at: '2026-12-29 10:12', url_bukti: '' },
        { id: 'TRX-2', tanggal: '2026-12-29', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-6', id_akun: 'ACC-04', id_akun_tujuan: '', nominal: 150000, deskripsi: 'Makan Siang Keluarga', id_user: 'USR-AYAH', created_at: '2026-12-29 13:20', url_bukti: '' },
        { id: 'TRX-3', tanggal: '2026-12-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 12500000, deskripsi: 'Gaji Bulanan Ayah', id_user: 'USR-AYAH', created_at: '2026-12-28 08:00', url_bukti: '' },
        { id: 'TRX-4', tanggal: '2026-12-27', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-2', id_akun: 'ACC-04', id_akun_tujuan: '', nominal: 352500, deskripsi: 'Token Listrik PLN Rumah', id_user: 'USR-IBU', created_at: '2026-12-27 19:05', url_bukti: '' },
        { id: 'TRX-5', tanggal: '2026-12-26', tipe: 'Transfer',    id_kategori: '',         id_akun: 'ACC-01', id_akun_tujuan: 'ACC-03', nominal: 2000000, deskripsi: 'Setor Dana Darurat Bulanan', id_user: 'USR-AYAH', created_at: '2026-12-26 09:30', url_bukti: '' },
        { id: 'TRX-6', tanggal: '2026-12-25', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-3', id_akun: 'ACC-05', id_akun_tujuan: '', nominal: 250000, deskripsi: 'Isi BBM Pertamax', id_user: 'USR-AYAH', created_at: '2026-12-25 16:40', url_bukti: '' },
        { id: 'TRX-7', tanggal: '2026-12-24', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-3', id_akun: 'ACC-02', id_akun_tujuan: '', nominal: 2500000, deskripsi: 'Bonus Proyek Desain Ibu', id_user: 'USR-IBU', created_at: '2026-12-24 14:15', url_bukti: '' },
        { id: 'TRX-8', tanggal: '2026-12-18', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 2365000, deskripsi: 'Belanja Bulanan & Sembako', id_user: 'USR-IBU', created_at: '2026-12-18 11:10', url_bukti: '' },
        { id: 'TRX-9', tanggal: '2026-12-15', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-3', id_akun: 'ACC-04', id_akun_tujuan: '', nominal: 1430000, deskripsi: 'Tol & Servis Berkala Motor', id_user: 'USR-AYAH', created_at: '2026-12-15 15:00', url_bukti: '' },
        { id: 'TRX-10',tanggal: '2026-12-12', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-6', id_akun: 'ACC-04', id_akun_tujuan: '', nominal: 1470000, deskripsi: 'Rekreasi Akhir Pekan Anak', id_user: 'USR-AYAH', created_at: '2026-12-12 18:30', url_bukti: '' },
        { id: 'TRX-11',tanggal: '2026-12-08', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-2', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 622500, deskripsi: 'Internet Rumah & PDAM', id_user: 'USR-IBU', created_at: '2026-12-08 09:00', url_bukti: '' },
        { id: 'TRX-12',tanggal: '2026-12-05', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-4', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 875000, deskripsi: 'SPP & Buku Sekolah Raka', id_user: 'USR-IBU', created_at: '2026-12-05 08:20', url_bukti: '' },
        { id: 'TRX-13',tanggal: '2026-12-04', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-5', id_akun: 'ACC-05', id_akun_tujuan: '', nominal: 420000, deskripsi: 'Vitamin & Periksa Gigi', id_user: 'USR-IBU', created_at: '2026-12-04 17:00', url_bukti: '' },
        // Bulan lalu (data grafik 6 bulan)
        { id: 'TRX-H1',tanggal: '2026-11-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 14200000, deskripsi: 'Gaji & Freelance Nov', id_user: 'USR-AYAH', created_at: '2026-11-28 08:00', url_bukti: '' },
        { id: 'TRX-H2',tanggal: '2026-11-20', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 8900000,  deskripsi: 'Total Pengeluaran Nov', id_user: 'USR-IBU', created_at: '2026-11-20 09:00', url_bukti: '' },
        { id: 'TRX-H3',tanggal: '2026-10-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 14500000, deskripsi: 'Gaji & Sampingan Okt', id_user: 'USR-AYAH', created_at: '2026-10-28 08:00', url_bukti: '' },
        { id: 'TRX-H4',tanggal: '2026-10-19', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 8400000,  deskripsi: 'Total Pengeluaran Okt', id_user: 'USR-IBU', created_at: '2026-10-19 09:00', url_bukti: '' },
        { id: 'TRX-H5',tanggal: '2026-09-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 13800000, deskripsi: 'Gaji Sept', id_user: 'USR-AYAH', created_at: '2026-09-28 08:00', url_bukti: '' },
        { id: 'TRX-H6',tanggal: '2026-09-21', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 9400000,  deskripsi: 'Total Pengeluaran Sept', id_user: 'USR-IBU', created_at: '2026-09-21 09:00', url_bukti: '' },
        { id: 'TRX-H7',tanggal: '2026-08-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 13500000, deskripsi: 'Gaji Agu', id_user: 'USR-AYAH', created_at: '2026-08-28 08:00', url_bukti: '' },
        { id: 'TRX-H8',tanggal: '2026-08-22', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 8650000,  deskripsi: 'Total Pengeluaran Agu', id_user: 'USR-IBU', created_at: '2026-08-22 09:00', url_bukti: '' },
        { id: 'TRX-H9',tanggal: '2026-07-28', tipe: 'Pemasukan',   id_kategori: 'KAT-IN-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 13200000, deskripsi: 'Gaji Jul', id_user: 'USR-AYAH', created_at: '2026-07-28 08:00', url_bukti: '' },
        { id: 'TRX-H10',tanggal:'2026-07-18', tipe: 'Pengeluaran', id_kategori: 'KAT-EX-1', id_akun: 'ACC-01', id_akun_tujuan: '', nominal: 9100000,  deskripsi: 'Total Pengeluaran Jul', id_user: 'USR-IBU', created_at: '2026-07-18 09:00', url_bukti: '' }
      ],
      anggaran: [
        { id: 'ANG-1', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-1', batas_nominal: 4000000, catatan: 'Sembako & belanja dapur' },
        { id: 'ANG-2', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-3', batas_nominal: 2000000, catatan: 'BBM, tol, parkir' },
        { id: 'ANG-3', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-6', batas_nominal: 1500000, catatan: 'Makan luar & hiburan' },
        { id: 'ANG-4', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-2', batas_nominal: 1500000, catatan: 'PLN, PDAM, internet' },
        { id: 'ANG-5', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-5', batas_nominal: 1000000, catatan: 'Obat & kesehatan' },
        { id: 'ANG-6', bulan_tahun: '2026-12', id_kategori: 'KAT-EX-4', batas_nominal: 1000000, catatan: 'Kebutuhan sekolah' },
        { id: 'ANG-7', bulan_tahun: '2026-11', id_kategori: 'KAT-EX-1', batas_nominal: 3800000, catatan: 'Belanja Nov' }
      ],
      tabungan: [
        { id: 'TGT-DD', nama_target: 'Dana Darurat Keluarga', jenis: 'Dana Darurat', id_pemilik: 'Keluarga', target_nominal: 50000000, terkumpul_nominal: 34000000, tenggat_waktu: '2027-12-31', id_akun_terkait: 'ACC-03', status: 'berjalan' },
        { id: 'TGT-1',  nama_target: 'Pendidikan Anak',       jenis: 'Tabungan',     id_pemilik: 'Keluarga', target_nominal: 25000000, terkumpul_nominal: 18000000, tenggat_waktu: '2027-07-01', id_akun_terkait: 'ACC-02', status: 'berjalan' },
        { id: 'TGT-2',  nama_target: 'Tabungan Qurban & Mudik', jenis: 'Tabungan',   id_pemilik: 'Keluarga', target_nominal: 8500000,  terkumpul_nominal: 8500000,  tenggat_waktu: '2027-05-15', id_akun_terkait: 'ACC-02', status: 'tercapai' },
        { id: 'TGT-3',  nama_target: 'Renovasi Dapur Rumah',  jenis: 'Tabungan',     id_pemilik: 'Keluarga', target_nominal: 30000000, terkumpul_nominal: 12000000, tenggat_waktu: '2027-08-01', id_akun_terkait: 'ACC-01', status: 'berjalan' },
        { id: 'TGT-A1', nama_target: 'Beli Sepeda Lipat',     jenis: 'Tabungan Anak',id_pemilik: 'USR-ANAK', target_nominal: 1500000,  terkumpul_nominal: 900000,   tenggat_waktu: '2027-06-01', id_akun_terkait: '', status: 'berjalan' }
      ],
      cicilan: [
        { id: 'UTG-1', nama_kewajiban: 'Cicilan KPR Rumah',      pihak_kreditur: 'Bank Mandiri', total_pokok: 210000000, nominal_cicilan: 3500000, tenor_bulan: 60, terbayar_kali: 18, jatuh_tempo_tgl: 1,  sisa_kewajiban: 147000000, status: 'aktif' },
        { id: 'UTG-2', nama_kewajiban: 'Kredit Mobil Keluarga',  pihak_kreditur: 'BCA Finance',  total_pokok: 66600000,  nominal_cicilan: 1850000, tenor_bulan: 36, terbayar_kali: 24, jatuh_tempo_tgl: 15, sisa_kewajiban: 21400000,  status: 'aktif' },
        { id: 'UTG-3', nama_kewajiban: 'Cicilan Laptop Sekolah', pihak_kreditur: 'Kredivo 0%',   total_pokok: 9600000,   nominal_cicilan: 800000,  tenor_bulan: 12, terbayar_kali: 12, jatuh_tempo_tgl: 20, sisa_kewajiban: 0,         status: 'lunas' }
      ],
      uangsaku: [
        { id: 'SAK-1', id_user_anak: 'USR-ANAK', tanggal: '2026-12-28', jenis: 'Pemberian',   kategori_saku: 'Uang Saku',       nominal: 250000, keterangan: 'Pemberian Uang Saku Mingguan', sisa_saldo: 250000, dicatat_oleh: 'USR-AYAH', created_at: '2026-12-28 07:30' },
        { id: 'SAK-2', id_user_anak: 'USR-ANAK', tanggal: '2026-12-28', jenis: 'Pengeluaran', kategori_saku: 'Buku/Alat Tulis', nominal: 30000,  keterangan: 'Beli Buku Tulis & Pulpen',     sisa_saldo: 220000, dicatat_oleh: 'USR-ANAK', created_at: '2026-12-28 14:15' },
        { id: 'SAK-3', id_user_anak: 'USR-ANAK', tanggal: '2026-12-29', jenis: 'Pengeluaran', kategori_saku: 'Jajan',           nominal: 35000,  keterangan: 'Jajan Kantin Sekolah',         sisa_saldo: 185000, dicatat_oleh: 'USR-ANAK', created_at: '2026-12-29 10:05' }
      ],
      logs: [
        { id: 'LOG-1', timestamp: '2026-12-29 10:12', id_user: 'USR-IBU',  username: 'siti.ibu',  aksi: 'TAMBAH_TRANSAKSI', modul: 'Transaksi', detail: 'Belanja Mingguan Superindo Rp 485.000' },
        { id: 'LOG-2', timestamp: '2026-12-26 09:30', id_user: 'USR-AYAH', username: 'budi.ayah', aksi: 'SETOR_TARGET',     modul: 'Tabungan',  detail: 'Setor Dana Darurat Rp 2.000.000' },
        { id: 'LOG-3', timestamp: '2026-12-29 10:05', id_user: 'USR-ANAK', username: 'raka.anak', aksi: 'CATAT_UANG_SAKU',  modul: 'Uang Saku', detail: 'Jajan Kantin Sekolah Rp 35.000' }
      ]
    };
  }

  var DBM = null;
  try { DBM = JSON.parse(sessionStorage.getItem('ffp_demo_db') || 'null'); } catch (e) {}
  if (!DBM) DBM = initState();
  function save() { try { sessionStorage.setItem('ffp_demo_db', JSON.stringify(DBM)); } catch (e) {} }
  function uid(p) { return p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }
  function prevMonth(ym) {
    var a = String(ym || BULAN).split('-'); var y = +a[0], m = +a[1] - 1;
    if (m <= 0) { m = 12; y--; } return y + '-' + (m < 10 ? '0' + m : m);
  }
  function pubUser(u) {
    return Object.assign({}, u, { role_label: LABEL_ROLE[u.role] || u.role });
  }
  function mapBy(arr) {
    var m = {}; arr.forEach(function (x) { m[x.id] = x; }); return m;
  }
  function ringkas(list) {
    var i = 0, o = 0, t = 0;
    list.forEach(function (x) {
      var n = +x.nominal || 0;
      if (x.tipe === 'Pemasukan') i += n;
      else if (x.tipe === 'Pengeluaran') o += n;
      else t += n;
    });
    return { pemasukan: i, pengeluaran: o, transfer: t, bersih: i - o, jumlah: list.length };
  }
  function efek(trx, m) {
    var n = (+trx.nominal || 0) * m;
    var a = DBM.dompet.find(function (d) { return d.id === trx.id_akun; });
    var b = trx.id_akun_tujuan ? DBM.dompet.find(function (d) { return d.id === trx.id_akun_tujuan; }) : null;
    if (trx.tipe === 'Pemasukan' && a) a.saldo_terkini += n;
    else if (trx.tipe === 'Pengeluaran' && a) a.saldo_terkini -= n;
    else if (trx.tipe === 'Transfer') { if (a) a.saldo_terkini -= n; if (b) b.saldo_terkini += n; }
  }
  function addLog(u, aksi, modul, detail) {
    DBM.logs.unshift({
      id: uid('LOG'), timestamp: TODAY + ' ' + new Date().toTimeString().slice(0, 5),
      id_user: u.id, username: u.username, aksi: aksi, modul: modul, detail: detail
    });
  }

  function exec(action, p, tok) {
    p = p || {};
    var u = tok ? DBM.users.find(function (x) { return tok === 'demo-' + x.id; }) : null;
    if (action !== 'auth.login' && !u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Silakan masuk terlebih dahulu.' } };

    if (action === 'auth.login') {
      var uname = String(p.username || '').trim().toLowerCase();
      var found = DBM.users.find(function (x) { return x.username === uname && x.status === 'aktif'; });
      if (!found) return { ok: false, error: { code: 'AUTH_FAILED', message: 'Di mode demo, pilih salah satu peran cepat (budi.ayah / siti.ibu / raka.anak / nenek.kartini).' } };
      return { ok: true, data: { token: 'demo-' + found.id, me: pubUser(found) } };
    }
    if (action === 'auth.boot') {
      var menu = MENU_ALL.filter(function (m) { return (u.izin_menu || []).indexOf(m.id) !== -1; });
      var bdg = (u.role === 'admin_utama' || u.role === 'pengelola') ? DBM.cicilan.filter(function (c) { return c.status !== 'lunas' && c.jatuh_tempo_tgl <= 5; }).length : 0;
      return {
        ok: true,
        data: {
          me: pubUser(u), menu: menu,
          branding: { app_name: 'Family Finance Pro', nama_keluarga: DBM.settings.nama_keluarga, versi: '1.0.0-demo' },
          settings: DBM.settings, badges: { cicilan: bdg },
          master: {
            dompet: u.role === 'anak' ? [] : DBM.dompet.filter(function (d) { return d.status !== 'nonaktif'; }),
            kategori: DBM.kategori.filter(function (k) { return k.status !== 'nonaktif'; }),
            anggota: DBM.users.map(pubUser)
          },
          today: TODAY, bulan_aktif: BULAN
        }
      };
    }
    if (action === 'dash.data') {
      var bln = p.bulan || BULAN;
      var kMap = mapBy(DBM.kategori), dMap = mapBy(DBM.dompet), uMap = mapBy(DBM.users);
      var trxBln = DBM.transaksi.filter(function (t) { return t.tanggal.slice(0, 7) === bln; });
      var seri = []; var cur = bln;
      for (var i = 0; i < 6; i++) {
        var r = ringkas(DBM.transaksi.filter(function (t) { return t.tanggal.slice(0, 7) === cur; }));
        seri.unshift({ bulan: cur, pemasukan: r.pemasukan, pengeluaran: r.pengeluaran });
        cur = prevMonth(cur);
      }
      var real = {};
      trxBln.forEach(function (t) { if (t.tipe === 'Pengeluaran') real[t.id_kategori] = (real[t.id_kategori] || 0) + t.nominal; });
      var angTop = DBM.anggaran.filter(function (a) { return a.bulan_tahun === bln; }).map(function (a) {
        var tp = real[a.id_kategori] || 0;
        return { id: a.id, id_kategori: a.id_kategori, nama_kategori: kMap[a.id_kategori] ? kMap[a.id_kategori].nama_kategori : a.id_kategori, terpakai: tp, batas: a.batas_nominal, persen: Math.round((tp / a.batas_nominal) * 100) };
      }).sort(function (a, b) { return b.persen - a.persen; });
      var dd = DBM.tabungan.find(function (t) { return t.jenis === 'Dana Darurat'; });
      var terbaru = DBM.transaksi.slice().sort(function (a, b) { return (b.tanggal + b.created_at).localeCompare(a.tanggal + a.created_at); }).slice(0, 8).map(function (t) {
        return Object.assign({}, t, {
          nama_kategori: kMap[t.id_kategori] ? kMap[t.id_kategori].nama_kategori : 'Transfer Antar Dompet',
          ikon: kMap[t.id_kategori] ? kMap[t.id_kategori].ikon : 'arrows',
          nama_akun: dMap[t.id_akun] ? dMap[t.id_akun].nama_akun : '-',
          nama_akun_tujuan: t.id_akun_tujuan && dMap[t.id_akun_tujuan] ? dMap[t.id_akun_tujuan].nama_akun : '',
          nama_user: uMap[t.id_user] ? uMap[t.id_user].nama_lengkap.split(' ')[0] : 'Admin'
        });
      });
      return {
        ok: true,
        data: {
          bulan: bln,
          total_saldo: DBM.dompet.filter(function (d) { return d.status !== 'nonaktif'; }).reduce(function (s, d) { return s + d.saldo_terkini; }, 0),
          ringkasan: ringkas(trxBln),
          dompet: DBM.dompet.filter(function (d) { return d.status !== 'nonaktif'; }),
          arus_kas_6_bulan: seri,
          anggaran_top: angTop.slice(0, 4),
          total_anggaran_terpakai: angTop.reduce(function (s, x) { return s + x.terpakai; }, 0),
          total_anggaran_batas: angTop.reduce(function (s, x) { return s + x.batas; }, 0),
          cicilan_terdekat: (u.role === 'admin_utama' || u.role === 'pengelola') ? Object.assign({}, DBM.cicilan[0], { sisa_hari: 3 }) : null,
          dana_darurat: { id_target: dd.id, terkumpul: dd.terkumpul_nominal, target: dd.target_nominal, persen: Math.round((dd.terkumpul_nominal / dd.target_nominal) * 100), pengali: +DBM.settings.target_bulan_dana_darurat || 6, rata_keluar: 8300000 },
          transaksi_terbaru: terbaru
        }
      };
    }
    if (action === 'transaksi.list') {
      var kM = mapBy(DBM.kategori), dM = mapBy(DBM.dompet), uM = mapBy(DBM.users);
      var q = String(p.q || '').toLowerCase();
      var rows = DBM.transaksi.filter(function (t) {
        if (p.tipe && p.tipe !== 'Semua' && t.tipe !== p.tipe) return false;
        if (p.id_kategori && t.id_kategori !== p.id_kategori) return false;
        if (p.id_akun && t.id_akun !== p.id_akun && t.id_akun_tujuan !== p.id_akun) return false;
        if (p.id_user && t.id_user !== p.id_user) return false;
        if (p.dari && t.tanggal < p.dari) return false;
        if (p.sampai && t.tanggal > p.sampai) return false;
        if (q) {
          var s = (t.deskripsi + ' ' + (kM[t.id_kategori] ? kM[t.id_kategori].nama_kategori : '') + ' ' + (dM[t.id_akun] ? dM[t.id_akun].nama_akun : '') + ' ' + t.nominal).toLowerCase();
          if (s.indexOf(q) === -1) return false;
        }
        return true;
      }).sort(function (a, b) { return (b.tanggal + b.created_at).localeCompare(a.tanggal + a.created_at); }).map(function (t) {
        return Object.assign({}, t, {
          nama_kategori: kM[t.id_kategori] ? kM[t.id_kategori].nama_kategori : 'Transfer Antar Dompet',
          ikon: kM[t.id_kategori] ? kM[t.id_kategori].ikon : 'arrows',
          warna_kat: kM[t.id_kategori] ? kM[t.id_kategori].warna : '#3B82F6',
          nama_akun: dM[t.id_akun] ? dM[t.id_akun].nama_akun : '-',
          nama_akun_tujuan: t.id_akun_tujuan && dM[t.id_akun_tujuan] ? dM[t.id_akun_tujuan].nama_akun : '',
          nama_user: uM[t.id_user] ? uM[t.id_user].nama_lengkap.split(' ')[0] : 'Admin'
        });
      });
      return { ok: true, data: { items: rows, ringkasan: ringkas(rows) } };
    }
    if (action === 'transaksi.simpan') {
      if (u.role !== 'admin_utama' && u.role !== 'pengelola') return { ok: false, error: { code: 'FORBIDDEN', message: 'Akses ditolak.' } };
      var nom = +p.nominal || 0;
      if (nom <= 0) return { ok: false, error: { code: 'VALIDATION', message: 'Nominal harus lebih dari 0.' } };
      if (p.id) {
        var idx = DBM.transaksi.findIndex(function (x) { return x.id === p.id; });
        if (idx >= 0) {
          efek(DBM.transaksi[idx], -1);
          DBM.transaksi[idx] = Object.assign({}, DBM.transaksi[idx], p, { nominal: nom, url_bukti: p.bukti_data_url || DBM.transaksi[idx].url_bukti });
          efek(DBM.transaksi[idx], 1);
          addLog(u, 'UBAH_TRANSAKSI', 'Transaksi', DBM.transaksi[idx].deskripsi + ' Rp ' + nom.toLocaleString('id-ID'));
          save(); return { ok: true, data: DBM.transaksi[idx] };
        }
      }
      var rec = {
        id: uid('TRX'), tanggal: p.tanggal || TODAY, tipe: p.tipe || 'Pengeluaran',
        id_kategori: p.tipe === 'Transfer' ? '' : p.id_kategori, id_akun: p.id_akun,
        id_akun_tujuan: p.tipe === 'Transfer' ? p.id_akun_tujuan : '',
        nominal: nom, deskripsi: p.deskripsi || p.tipe, id_user: u.id,
        url_bukti: p.bukti_data_url || '', created_at: TODAY + ' ' + new Date().toTimeString().slice(0, 5)
      };
      DBM.transaksi.unshift(rec); efek(rec, 1);
      addLog(u, 'TAMBAH_TRANSAKSI', 'Transaksi', rec.deskripsi + ' Rp ' + nom.toLocaleString('id-ID'));
      save(); return { ok: true, data: rec };
    }
    if (action === 'transaksi.hapus') {
      var idH = DBM.transaksi.findIndex(function (x) { return x.id === p.id; });
      if (idH >= 0) {
        efek(DBM.transaksi[idH], -1);
        addLog(u, 'HAPUS_TRANSAKSI', 'Transaksi', DBM.transaksi[idH].deskripsi);
        DBM.transaksi.splice(idH, 1); save();
      }
      return { ok: true, data: { deleted: p.id } };
    }
    if (action === 'dompet.list') {
      return { ok: true, data: { items: DBM.dompet, total_saldo: DBM.dompet.filter(function (d) { return d.status !== 'nonaktif'; }).reduce(function (s, d) { return s + d.saldo_terkini; }, 0) } };
    }
    if (action === 'dompet.simpan') {
      if (p.id) {
        var fd = DBM.dompet.find(function (d) { return d.id === p.id; });
        if (fd) { Object.assign(fd, p, { saldo_awal: +p.saldo_awal || fd.saldo_awal }); addLog(u, 'UBAH_DOMPET', 'Dompet', fd.nama_akun); save(); return { ok: true, data: fd }; }
      }
      var nw = { id: uid('ACC'), nama_akun: p.nama_akun, jenis: p.jenis || 'Bank', nomor_mask: String(p.nomor_mask || '').slice(-4), warna_kartu: p.warna_kartu || 'crimson', saldo_awal: +p.saldo_awal || 0, saldo_terkini: +p.saldo_awal || 0, pemilik: p.pemilik || 'Bersama', status: 'aktif' };
      DBM.dompet.push(nw); addLog(u, 'TAMBAH_DOMPET', 'Dompet', nw.nama_akun); save(); return { ok: true, data: nw };
    }
    if (action === 'kategori.list') return { ok: true, data: DBM.kategori };
    if (action === 'kategori.simpan') {
      var kt = { id: p.id || uid('KAT'), nama_kategori: p.nama_kategori, tipe: p.tipe || 'Pengeluaran', ikon: p.ikon || 'tag', warna: p.warna || '#E21221', status: 'aktif' };
      DBM.kategori.push(kt); save(); return { ok: true, data: kt };
    }
    if (action === 'anggaran.list') {
      var blnA = p.bulan || BULAN;
      var kMapA = mapBy(DBM.kategori);
      var rl = {};
      DBM.transaksi.forEach(function (t) { if (t.tipe === 'Pengeluaran' && t.tanggal.slice(0, 7) === blnA) rl[t.id_kategori] = (rl[t.id_kategori] || 0) + t.nominal; });
      var amb = +DBM.settings.ambang_waspada_anggaran || 80;
      var itemsA = DBM.anggaran.filter(function (a) { return a.bulan_tahun === blnA; }).map(function (a) {
        var tp = rl[a.id_kategori] || 0; var pct = Math.round((tp / a.batas_nominal) * 100);
        return Object.assign({}, a, {
          nama_kategori: kMapA[a.id_kategori] ? kMapA[a.id_kategori].nama_kategori : a.id_kategori,
          ikon: kMapA[a.id_kategori] ? kMapA[a.id_kategori].ikon : 'tag',
          terpakai: tp, sisa: a.batas_nominal - tp, persen: pct,
          status: pct >= 100 ? 'overbudget' : (pct >= amb ? 'waspada' : 'aman')
        });
      }).sort(function (a, b) { return b.persen - a.persen; });
      var tb = itemsA.reduce(function (s, x) { return s + x.batas_nominal; }, 0);
      var tt = itemsA.reduce(function (s, x) { return s + x.terpakai; }, 0);
      return { ok: true, data: { bulan: blnA, ambang_waspada: amb, items: itemsA, total_batas: tb, total_terpakai: tt, persen_total: tb ? Math.round((tt / tb) * 100) : 0 } };
    }
    if (action === 'anggaran.simpan') {
      var ex = DBM.anggaran.find(function (a) { return a.bulan_tahun === p.bulan_tahun && a.id_kategori === p.id_kategori; });
      if (ex) { ex.batas_nominal = +p.batas_nominal; ex.catatan = p.catatan || ''; }
      else DBM.anggaran.push({ id: uid('ANG'), bulan_tahun: p.bulan_tahun, id_kategori: p.id_kategori, batas_nominal: +p.batas_nominal, catatan: p.catatan || '' });
      save(); return { ok: true, data: { ok: true } };
    }
    if (action === 'anggaran.salinBulanLalu') {
      var src = DBM.anggaran.filter(function (a) { return a.bulan_tahun === prevMonth(p.bulan || BULAN); });
      var n = 0;
      src.forEach(function (a) {
        if (!DBM.anggaran.find(function (x) { return x.bulan_tahun === p.bulan && x.id_kategori === a.id_kategori; })) {
          DBM.anggaran.push({ id: uid('ANG'), bulan_tahun: p.bulan, id_kategori: a.id_kategori, batas_nominal: a.batas_nominal, catatan: a.catatan });
          n++;
        }
      });
      save(); return { ok: true, data: { disalin: n, dari: prevMonth(p.bulan || BULAN), ke: p.bulan } };
    }
    if (action === 'tabungan.list') {
      var listT = u.role === 'anak' ? DBM.tabungan.filter(function (t) { return t.jenis === 'Tabungan Anak' && t.id_pemilik === u.id; }) : DBM.tabungan;
      return {
        ok: true,
        data: {
          items: listT.map(function (t) { return Object.assign({}, t, { persen: Math.min(100, Math.round((t.terkumpul_nominal / t.target_nominal) * 100)) }); }),
          dana_darurat_auto: { rata_keluar: 8300000, pengali: +DBM.settings.target_bulan_dana_darurat || 6, rekomendasi: 8300000 * (+DBM.settings.target_bulan_dana_darurat || 6) }
        }
      };
    }
    if (action === 'tabungan.simpan') {
      var tg = {
        id: uid('TGT'), nama_target: p.nama_target, jenis: u.role === 'anak' ? 'Tabungan Anak' : (p.jenis || 'Tabungan'),
        id_pemilik: u.role === 'anak' ? u.id : 'Keluarga', target_nominal: +p.target_nominal || 0,
        terkumpul_nominal: +p.terkumpul_nominal || 0, tenggat_waktu: p.tenggat_waktu || '',
        id_akun_terkait: p.id_akun_terkait || '', status: (+p.terkumpul_nominal >= +p.target_nominal) ? 'tercapai' : 'berjalan'
      };
      DBM.tabungan.push(tg); save(); return { ok: true, data: tg };
    }
    if (action === 'tabungan.setor') {
      var foundT = DBM.tabungan.find(function (t) { return t.id === p.id_target; });
      if (foundT) {
        foundT.terkumpul_nominal += +p.nominal || 0;
        if (foundT.terkumpul_nominal >= foundT.target_nominal) foundT.status = 'tercapai';
        addLog(u, 'SETOR_TARGET', 'Tabungan', 'Setor ' + foundT.nama_target + ' Rp ' + (+p.nominal).toLocaleString('id-ID'));
        save();
      }
      return { ok: true, data: foundT };
    }
    if (action === 'cicilan.list') {
      var its = DBM.cicilan.map(function (c) {
        var bs = c.status === 'lunas' ? 'lunas' : (c.jatuh_tempo_tgl <= 5 ? 'segera' : 'aman');
        return Object.assign({}, c, { badge_status: bs, sisa_hari: bs === 'segera' ? 3 : 16 });
      });
      var ak = its.filter(function (c) { return c.badge_status !== 'lunas'; });
      return {
        ok: true,
        data: {
          items: its,
          total_sisa: ak.reduce(function (s, c) { return s + c.sisa_kewajiban; }, 0),
          cicilan_bulan_ini: ak.reduce(function (s, c) { return s + c.nominal_cicilan; }, 0),
          jumlah_aktif: ak.length, jumlah_lunas: its.length - ak.length
        }
      };
    }
    if (action === 'cicilan.simpan') {
      var nc = {
        id: uid('UTG'), nama_kewajiban: p.nama_kewajiban, pihak_kreditur: p.pihak_kreditur || '',
        total_pokok: +p.total_pokok || 0, nominal_cicilan: +p.nominal_cicilan || 0,
        tenor_bulan: +p.tenor_bulan || 12, terbayar_kali: +p.terbayar_kali || 0,
        jatuh_tempo_tgl: +p.jatuh_tempo_tgl || 10, sisa_kewajiban: +p.sisa_kewajiban || +p.total_pokok || 0, status: 'aktif'
      };
      DBM.cicilan.push(nc); save(); return { ok: true, data: nc };
    }
    if (action === 'cicilan.bayar') {
      var fc = DBM.cicilan.find(function (c) { return c.id === p.id; });
      if (fc) {
        var nb = +p.nominal || fc.nominal_cicilan;
        fc.terbayar_kali++; fc.sisa_kewajiban = Math.max(0, fc.sisa_kewajiban - nb);
        if (fc.sisa_kewajiban === 0) fc.status = 'lunas';
        var tx = { id: uid('TRX'), tanggal: TODAY, tipe: 'Pengeluaran', id_kategori: 'KAT-EX-7', id_akun: p.id_akun || 'ACC-01', id_akun_tujuan: '', nominal: nb, deskripsi: 'Bayar ' + fc.nama_kewajiban + ' (ke-' + fc.terbayar_kali + ')', id_user: u.id, created_at: TODAY + ' 10:00' };
        DBM.transaksi.unshift(tx); efek(tx, 1);
        addLog(u, 'BAYAR_CICILAN', 'Cicilan', tx.deskripsi);
        save();
      }
      return { ok: true, data: fc };
    }
    if (action === 'uangsaku.list') {
      var kids = DBM.users.filter(function (x) { return x.role === 'anak'; });
      var tid = u.role === 'anak' ? u.id : (p.id_user_anak || (kids[0] ? kids[0].id : ''));
      var rw = DBM.uangsaku.filter(function (x) { return x.id_user_anak === tid; }).sort(function (a, b) { return (b.tanggal + b.created_at).localeCompare(a.tanggal + a.created_at); });
      var ms = 0, kl = 0; rw.forEach(function (x) { if (x.jenis === 'Pemberian') ms += x.nominal; else kl += x.nominal; });
      var uM2 = mapBy(DBM.users);
      return { ok: true, data: { daftar_anak: kids, id_user_anak: tid, saldo: ms - kl, total_pemberian: ms, total_pengeluaran: kl, riwayat: rw.map(function (r) { return Object.assign({}, r, { nama_pencatat: uM2[r.dicatat_oleh] ? uM2[r.dicatat_oleh].nama_lengkap.split(' ')[0] : 'Ortu' }); }) } };
    }
    if (action === 'uangsaku.catat') {
      var isK = u.role === 'anak';
      var jn = isK ? 'Pengeluaran' : (p.jenis || 'Pemberian');
      var nr = { id: uid('SAK'), id_user_anak: isK ? u.id : (p.id_user_anak || 'USR-ANAK'), tanggal: TODAY, jenis: jn, kategori_saku: p.kategori_saku || 'Jajan', nominal: +p.nominal || 0, keterangan: p.keterangan || jn, dicatat_oleh: u.id, created_at: TODAY + ' ' + new Date().toTimeString().slice(0, 5) };
      DBM.uangsaku.push(nr);
      addLog(u, 'CATAT_UANG_SAKU', 'Uang Saku', nr.keterangan + ' Rp ' + nr.nominal.toLocaleString('id-ID'));
      save(); return { ok: true, data: nr };
    }
    if (action === 'laporan.data') {
      var kM3 = mapBy(DBM.kategori), dM3 = mapBy(DBM.dompet), uM3 = mapBy(DBM.users);
      var dari = p.dari || '', sampai = p.sampai || '';
      var per = p.periode || 'bulanan';
      if (!dari || !sampai) {
        if (per === 'harian') { dari = TODAY; sampai = TODAY; }
        else if (per === 'mingguan') { dari = '2026-12-23'; sampai = TODAY; }
        else if (per === 'tahunan') { dari = '2026-01-01'; sampai = '2026-12-31'; }
        else { dari = BULAN + '-01'; sampai = BULAN + '-31'; }
      }
      var rowsL = DBM.transaksi.filter(function (t) {
        if (t.tanggal < dari || t.tanggal > sampai) return false;
        if (p.tipe && p.tipe !== 'Semua' && t.tipe !== p.tipe) return false;
        if (p.id_kategori && t.id_kategori !== p.id_kategori) return false;
        if (p.id_akun && t.id_akun !== p.id_akun) return false;
        if (p.id_user && t.id_user !== p.id_user) return false;
        return true;
      }).map(function (t) {
        return Object.assign({}, t, {
          nama_kategori: kM3[t.id_kategori] ? kM3[t.id_kategori].nama_kategori : 'Transfer',
          warna_kat: kM3[t.id_kategori] ? kM3[t.id_kategori].warna : '#3B82F6',
          nama_akun: dM3[t.id_akun] ? dM3[t.id_akun].nama_akun : '-',
          nama_user: uM3[t.id_user] ? uM3[t.id_user].nama_lengkap.split(' ')[0] : 'Admin'
        });
      });
      var byK = {};
      rowsL.forEach(function (t) {
        if (t.tipe !== 'Pengeluaran') return;
        if (!byK[t.nama_kategori]) byK[t.nama_kategori] = { label: t.nama_kategori, total: 0, warna: t.warna_kat };
        byK[t.nama_kategori].total += t.nominal;
      });
      var tren = []; var cc = BULAN;
      for (var ii = 0; ii < 6; ii++) {
        var rr = ringkas(DBM.transaksi.filter(function (t) { return t.tanggal.slice(0, 7) === cc; }));
        tren.unshift({ bulan: cc, pemasukan: rr.pemasukan, pengeluaran: rr.pengeluaran });
        cc = prevMonth(cc);
      }
      var rlB = {};
      DBM.transaksi.forEach(function (t) { if (t.tipe === 'Pengeluaran' && t.tanggal.slice(0, 7) === BULAN) rlB[t.id_kategori] = (rlB[t.id_kategori] || 0) + t.nominal; });
      var vs = DBM.anggaran.filter(function (a) { return a.bulan_tahun === BULAN; }).map(function (a) {
        return { label: kM3[a.id_kategori] ? kM3[a.id_kategori].nama_kategori : a.id_kategori, realisasi: rlB[a.id_kategori] || 0, batas: a.batas_nominal };
      });
      return { ok: true, data: { periode: per, dari: dari, sampai: sampai, ringkasan: ringkas(rowsL), komposisi: Object.values(byK).sort(function (a, b) { return b.total - a.total; }), tren_6_bulan: tren, vs_anggaran: vs, rows: rowsL } };
    }
    if (action === 'users.list') return { ok: true, data: DBM.users.map(pubUser) };
    if (action === 'users.simpan') {
      if (p.id) {
        var fu = DBM.users.find(function (x) { return x.id === p.id; });
        if (fu) Object.assign(fu, { nama_lengkap: p.nama_lengkap || fu.nama_lengkap, email: p.email || fu.email, role: p.role || fu.role, izin_menu: p.izin_menu || fu.izin_menu, status: p.status || fu.status });
        save(); return { ok: true, data: pubUser(fu) };
      }
      var nu = { id: uid('USR'), username: p.username, nama_lengkap: p.nama_lengkap, email: p.email || '', role: p.role || 'anggota', izin_menu: p.izin_menu || ['beranda', 'laporan', 'profil'], status: 'aktif' };
      DBM.users.push(nu); save(); return { ok: true, data: pubUser(nu) };
    }
    if (action === 'pengaturan.get') return { ok: true, data: { settings: DBM.settings, rahasia: { EMAIL_REKAP_TUJUAN: { ada: true, tersamar: 'budi••••••.id' } } } };
    if (action === 'pengaturan.simpan') { Object.assign(DBM.settings, p); save(); return { ok: true, data: DBM.settings }; }
    if (action === 'profil.update') { Object.assign(u, { nama_lengkap: p.nama_lengkap || u.nama_lengkap, email: p.email || u.email }); save(); return { ok: true, data: pubUser(u) }; }
    if (action === 'profil.gantiSandi') return { ok: true, data: { ok: true } };
    if (action === 'log.list') return { ok: true, data: DBM.logs };
    if (action === 'migrasi.pindai') return { ok: true, data: { dryRun: true, hasil: [{ sheet: 'Transaksi', inserted: 12, updated: 2, skipped: 45 }, { sheet: 'Akun_Dompet', inserted: 0, updated: 1, skipped: 4 }] } };
    if (action === 'migrasi.jalankan') return { ok: true, data: { dryRun: false, hasil: [{ sheet: 'Transaksi', inserted: 12, updated: 2, skipped: 45 }] } };
    if (action === 'notif.kuras') return { ok: true, data: { diproses: 0 } };
    return { ok: false, error: { code: 'UNKNOWN', message: 'Aksi demo tidak dikenal: ' + action } };
  }

  window.DEMO_API = {
    handle: function (req) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          var t0 = Date.now();
          if (req.action === 'batch') {
            var resList = (req.payload.calls || []).map(function (c) { return exec(c.action, c.payload, req.token); });
            return resolve({ ok: true, data: resList, ms: Date.now() - t0, v: '1.0.0-demo' });
          }
          var out = exec(req.action, req.payload, req.token);
          if (out.ok && req.payload && Array.isArray(req.payload._sesudah)) {
            var tk = (out.data && out.data.token) || req.token;
            out.sesudah = req.payload._sesudah.map(function (s) { return exec(s[0], s[1], tk); });
          }
          out.ms = Date.now() - t0;
          out.v = '1.0.0-demo';
          resolve(out);
        }, 40);
      });
    }
  };
})();
