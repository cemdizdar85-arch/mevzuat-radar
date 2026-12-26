/* acik-dersler.js — ÜYE OLMADAN AÇILAN SESLİ DERSLER (25.12.2026, Cem "her sınavdan bir dersi de aç")
 *
 * Tek kaynak: konu.html (dersi açar), konular.html ("Ücretsiz" etiketi), index.html (sesli ders rafı) buradan okur.
 * Dersler ZATEN herkese açık klasörde (kaydir/vitrin/tahta/): örnek soru sayfalarının dersleri. Paralı kovadan
 * (cizim-ses-paket) hiçbir şey dışarı ÇIKARILMAZ; yeni ücretsiz ders = önce o klasörde dosyası olan ders.
 *   dersler[].id     Yeterlilik: smmm-konu-dersi.json'daki ders kimliği (paketli üye kendi dersini açar, ötekine bu açılır)
 *   dersler[].tahta  herkese açık ders dosyasının adı · sn = ses süresi (saniye)
 * 🚫 GÖRMEZ: konu adı ders havuzunda değişirse ders o sayfada görünmez (arac/acik-ders-sinavi.js yakalar).
 */
window.TT_ACIK_DERS = {
  smmm: { ders: 'finansal-muhasebe', dersAd: 'Finansal Muhasebe', konu: 'Bilanço ve gelir tablosu düzenleme',
    dersler: [{ id: 'konu/fm-bilanco-gelir', tahta: 'konu-fm-bilanco-gelir-tablosu', ad: 'Bilanço ve gelir tablosu', sn: 293 }] },
  sgs: { ders: 'finansal-muhasebe', dersAd: 'Finansal Muhasebe', konu: 'Gelecek aylara/yıllara ait gelir-gider ve gelir-gider tahakkukları',
    kisa: 'Peşin gelir, peşin gider ve tahakkuklar',
    dersler: [
      { tahta: 'konu-sgs-gelir-1-1', ad: 'Peşin aldığım kira hangi yılın?', sn: 183 },
      { tahta: 'konu-sgs-gelir-2-1', ad: 'Peşin ödediğim kira kimin gideri?', sn: 197 },
      { tahta: 'konu-sgs-gelir-3-1', ad: 'Almadığım kira bu yılın geliri mi?', sn: 201 },
      { tahta: 'konu-sgs-gelir-4-1', ad: 'Ödemediğim kira bu yılın gideri mi?', sn: 194 },
      { tahta: 'konu-sgs-gelir-5-1', ad: 'Üç yıllık peşin kira nasıl bölünür?', sn: 208 }] },
  /* SGS rafının öbür kartları: örnek soruların konuları; örnek soru sayfasında açılır (?konu=<soru no>) */
  sgsOrnek: [
    { soru: 'sgs-t3-maliyet-kolay/kp-04', ders: 'maliyet-muhasebesi', dersAd: 'Maliyet Muhasebesi', ad: 'Satılan mamul maliyeti', dk: 18 },
    { soru: 'sgs-t1-ticaret-zor/kp-09', ders: 'borclar-hukuku', dersAd: 'Borçlar Hukuku', ad: 'Hukuka uygunluk sebepleri', dk: 16 },
    { soru: 'sgs-k13-vergi-kolay/kp-02', ders: 'vergi-hukuku', dersAd: 'Vergi Hukuku', ad: 'Geçmiş yıl zararları', dk: 14 },
    { soru: 'sgs-c5-ticaret-kolay-r1/kp-08', ders: 'ticaret-hukuku', dersAd: 'Ticaret Hukuku', ad: 'Poliçede ciro', dk: 18 }]
};
/* 26.12 SGS KONU DERSLERİ: sitede sorusu olmayan ama sesli dersi yayında olan konular (veri/deneme/sgs-konu-dersi.json "ek") konu
   listesine eklenir; soru düğmesi çıkmaz (konunun sorusu 0). konu.html, konular.html ve uye-pano.js veriyi okuyunca çağırır. */
window.TT_SGS_EK = function (havuz, kanit, kd) {
  if (!havuz || !kd) return;
  /* 26.12 Yeterlilik: sorular okunup doğru konusuna taşınınca sorusu kalmayan ama dersi olan konu listede kalır */
  if (!kd.ek) { Object.keys(kd.dersler || {}).forEach(function (d) { var H = havuz.dersler[d]; if (H) Object.keys(kd.dersler[d]).forEach(function (k) { if (H.konular.indexOf(k) < 0) H.konular.push(k); }); }); return; }
  Object.keys(kd.ek).forEach(function (d) { var H = havuz.dersler[d]; if (!H) return;
    Object.keys(kd.ek[d]).forEach(function (k) { if (H.konular.indexOf(k) > -1) return; H.konular.push(k);
      if (kanit && kanit.dersler) (kanit.dersler[d] = kanit.dersler[d] || {})[k] = kd.ek[d][k]; }); });
};
/* Kaldığın saniye (canli-tahta.js yazar, yalnız bu cihaz): 0-100 arası izlenen pay */
window.TT_DERS_PAY = function (ad) {
  try { var y = (JSON.parse(localStorage.getItem('ct_yer') || '{}') || {})[ad]; return y && y[1] > 0 ? Math.min(100, Math.round(100 * y[0] / y[1])) : 0; } catch (e) { return 0; }
};
