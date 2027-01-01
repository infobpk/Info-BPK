/* Pembantu data PDPKK/Komkat/Perduki (kalender/pdpkk.json), dipakai Beranda dan kalender/pdpkk/. Naikkan ?v= di keduanya kalau berubah. */
window.BPKPD = {
  // Pertemuan rutin pada tanggal d (Date). ke = minggu ke berapa saja; [] = minggunya tidak diketahui, tidak ditampilkan di tanggal.
  // PD yang sedang seminar di tanggal itu tidak dihitung lagi sebagai pertemuan rutin.
  rutin: function (D, d, iso, dek) {
    var sm = {}; D.seminar.forEach(function (x) { x.t.forEach(function (t) { if (t.tgl === iso) sm[x.pd] = 1; }); });
    return D.rutin.filter(function (p) {
      return p.h === d.getDay() && (!p.ke || p.ke.indexOf(Math.ceil(d.getDate() / 7)) >= 0) && !sm[p.n] && (!dek || p.dek === dek);
    }).sort(function (a, b) { return (parseFloat(a.j) || 99) - (parseFloat(b.j) || 99); });
  },
  // Jadwalnya jatuh di hari ini, tetapi minggu ke berapanya belum ada di data (mis. "Jumat, sebulan 2x"): mungkin ada, mungkin tidak.
  belum: function (D, d, iso, dek) {
    var sm = {}; D.seminar.forEach(function (x) { x.t.forEach(function (t) { if (t.tgl === iso) sm[x.pd] = 1; }); });
    return D.rutin.filter(function (p) { return p.h === d.getDay() && p.ke && !p.ke.length && !sm[p.n] && (!dek || p.dek === dek); })
      .sort(function (a, b) { return (parseFloat(a.j) || 99) - (parseFloat(b.j) || 99); });
  },
  seminar: function (D, iso, dek) {
    var o = []; D.seminar.forEach(function (x) { if (!dek || x.dek === dek) x.t.forEach(function (t) { if (t.tgl === iso) o.push({ pd: x.pd, dek: x.dek, k: x.k, s: t.s, j: t.j }); }); });
    return o;
  },
  dekenat: function (D) { var o = []; D.rutin.forEach(function (p) { if (o.indexOf(p.dek) < 0) o.push(p.dek); }); return o; }
};
