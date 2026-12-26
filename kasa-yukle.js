/* kasa-yukle.js — KASA MODU: paket sorularını kilitli kasadan çeker (ADIM 2 · 16.09.2026)
 *
 * Cem 16.09: "depoda soru içeriği kalmasın". Kasa modundaki Kaydır-Çöz sayfası (motor/kasa-kabuk.js
 * üretir) soru taşımaz: <html data-kasa-sayfa="kaydir/sgs/turkce.html">, asıl betik
 * <script type="text/x-tetikte-kasa" id="kasaAna"> içinde çalışmadan bekler ve
 * `const SORULAR=window.__KASA_SORULAR||[]` ile başlar.
 *
 * Akış: paket-kapisi.js kapıyı açar (window.__pkKapi) -> bu dosya kasa_soru_getir fonksiyonundan o sayfanın
 * satırlarını sıra ile çeker (paket + ders kuralı sunucuda; 09.10'dan beri SAYILAN ve TAVANLI okuma, tabloya
 * doğrudan erişim kapalı) -> window.__KASA_SORULAR -> asıl betiği çalıştırır.
 * Perde çıkarsa kasaya HİÇ istek gitmez. Kasa 0 satır verirse (ders paketinde yok) açıklama gösterilir.
 *
 * Asıl betik DOMContentLoaded/load olaylarına iş bağlıyor (tema düğmesi, #s= kaydırması); bu dosya
 * onu olaylar geçtikten SONRA çalıştırdığı için, çalıştırma anında bu iki olaya yapılan bağlamalar
 * hemen koşturulur. Renk yazılmaz: sayfa jetonları kullanılır.
 */
(function () {
  var kok = document.documentElement;
  var sayfa = kok.getAttribute('data-kasa-sayfa');
  var ana = document.getElementById('kasaAna');
  if (!sayfa || !ana) return;
  var PARCA = 100;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mesaj(baslik, metin, dugme) {
    var a = document.getElementById('akis');
    if (!a) return;
    a.innerHTML = '<div role="status" style="max-width:440px;margin:18vh auto 0;padding:26px 22px;text-align:center;' +
      'background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;color:var(--yazi);font-family:inherit">' +
      '<h2 style="margin:0 0 8px;font-size:20px">' + esc(baslik) + '</h2>' +
      '<p style="margin:0 0 16px;line-height:1.6;color:var(--dim)">' + esc(metin) + '</p>' + (dugme || '') + '</div>';
  }
  function dugme(href, yazi) {
    return '<a href="' + esc(href) + '" style="display:block;padding:12px 14px;border-radius:11px;font-weight:750;' +
      'text-decoration:none;border:1px solid var(--cizgi);color:var(--yazi)">' + esc(yazi) + '</a>';
  }

  function calistir(sorular) {
    window.__KASA_SORULAR = sorular;
    var dEkle = document.addEventListener, wEkle = window.addEventListener;
    function sar(orj, hedef) {
      return function (tur, fn, secenek) {
        var gecti = (tur === 'DOMContentLoaded' && document.readyState !== 'loading') ||
                    (tur === 'load' && document.readyState === 'complete');
        if (gecti && typeof fn === 'function') {
          setTimeout(function () { fn.call(hedef, new Event(tur)); }, 0);
          return;
        }
        return orj.call(this, tur, fn, secenek);
      };
    }
    document.addEventListener = sar(dEkle, document);
    window.addEventListener = sar(wEkle, window);
    try {
      var s = document.createElement('script');
      s.textContent = ana.textContent;
      document.body.appendChild(s);
    } finally {
      document.addEventListener = dEkle;
      window.addEventListener = wEkle;
    }
  }

  /* 09.10 KASA ÖLÇER (Cem "indiremesin, en iyisi nasıl yapıyorsa aynısı"): tabloya doğrudan okuma kapandı
     (radar-app/sql/2026-10-09-kasa-olcer.sql). Satırlar yalnız kasa_soru_getir(p_sayfa, p_bas, p_adet<=100)
     fonksiyonundan gelir: her çekim üye adına sayılır, tavan (10 dk 1.500 · gün 4.000 · hafta 12.000) aşılınca
     'KASA_TAVAN:<pencere>' hatası döner. Her satırda 'toplam' var (sayfanın paketli üyeye görünen satır sayısı).
     mobil/uygulama/uygulama.js dersIndir AYNI çağrıyı kullanır (hazirla-sinavi.js ölçer). */
  function parca(sb, bas, adet) {
    /* supabase-js sorgusu tembeldir: await/then olmadan GİTMEZ (19.08 dersi). */
    return sb.rpc('kasa_soru_getir', { p_sayfa: sayfa, p_bas: bas, p_adet: adet })
      .then(function (r) { if (r.error) throw r.error; return r.data || []; });
  }
  function tavanMi(e) { return /KASA_TAVAN/.test(String((e && (e.message || e.details || e.hint)) || e)); }
  /* 10.10: tavan hatası sunucuda kendi kütük satırını geri alıyordu (kütükte TAVAN 0) -> ayrı çağrıyla kalıcı yazılır
     (radar-app/sql/2026-10-10-kasa-tavan-gevset.sql). Bildirim düşerse sayfa yine çalışır. */
  function tavanBildir(sb, e) {
    try {
      var p = (String(e && e.message || '').match(/KASA_TAVAN:(\w+)/) || [])[1] || '10dk';
      if (sb) sb.rpc('kasa_tavan_bildir', { p_sayfa: sayfa, p_pencere: p }).then(function () {}, function () {});
    } catch (x) {}
  }
  function tavanMesaji(e) {
    var p = (String(e && e.message || '').match(/KASA_TAVAN:(\w+)/) || [])[1];
    var ne = p === '10dk' ? 'son 10 dakikada' : p === 'gun' ? 'bugün' : p === 'hafta' ? 'bu hafta' : 'kısa sürede';
    mesaj('Soru sınırına ulaştın',
      'Hesabın ' + ne + ' olağan çalışmanın çok üstünde soru çekti; güvenlik için bir süre durduruldu. ' +
      'Gerçekten çalışıyorsan ' + (p === '10dk' ? 'birkaç dakika' : 'yarın') + ' yeniden dene; sorun sürerse bize yaz.',
      dugme('../../ogrenci.html', 'Hesabım'));
  }
  async function cek(sb) {
    var ilk = await parca(sb, 0, PARCA);
    var toplam = ilk.length ? +ilk[0].toplam : 0;
    var istekler = [];
    for (var i = PARCA; i < toplam; i += PARCA) istekler.push(parca(sb, i, PARCA));
    var parcalar = [ilk].concat(await Promise.all(istekler));
    var satir = [].concat.apply([], parcalar);
    satir.sort(function (a, b) { return a.sira - b.sira; });
    if (satir.length !== toplam) throw new Error('eksik satır ' + satir.length + '/' + toplam);
    return satir.map(function (x) { return x.veri; });
  }
  /* 09.10 kopya/yazdırma kilidi + telif şeridi (icerik-koruma.js): kapı açılınca, sorulardan önce yüklenir. */
  function koruma() {
    try {
      var me = document.querySelector('script[src$="kasa-yukle.js"]');
      var s = document.createElement('script'); s.src = (me ? me.getAttribute('src').replace(/kasa-yukle\.js$/, '') : '') + 'icerik-koruma.js';
      document.body.appendChild(s);
    } catch (e) {}
  }

  /* 07.10 PARÇA PARÇA (Cem "1 yap"): ölçüldü - SGS Finansal Muhasebe 1.100 soru, soru başı ~14 KB → ilk soru ~15 MB inince
     görünüyordu. Şablon destekliyorsa (__kasaEkle, motor/kaydir-coz.ps1 07.10+) ilk ILK satır gelince sayfa açılır, kalanı arkadan
     tek seferde eklenir (seviye sırası şablonda korunur). Derin bağlantı (#s=N) ve tek kart (?tek=1) eski yoldan (hepsi) - sıra
     numarası tam listeye göre. Kalan getirilemezse ilk parçanın bekleyenleri yine eklenir, uyarı çıkar. */
  var ILK = 40;
  /* 12.10 KİMLİKLE DERİN BAĞLANTI: #q=<soru kimliği> (sinav-gibi.html "Nöbetçi anlatsın"). Bitirme sayfalarının sırası 12.10'da
     yeniden kuruldu (motor/smmm-ders-sira.js); deneme setlerinde ya da tarayıcıda saklı "#s=<sıra>" başka soruyu açardı.
     Eski yol (hepsi) iner, kimliğin konumu bulunur, adres #s=<konum> olur → şablonun kaydırması o karta gider. Kimlik kasada
     yoksa #s= aynen kalır (bağlantı ikisini birlikte taşır). Derin bağlantıda şablon seviye sırasını UYGULAMAZ (__KASA_SIRALI):
     yoksa konum, seviye testli öğrencide başka karta düşüyordu (12.10 öncesi #s= için de geçerliydi). */
  var qHedef = (location.hash.match(/[#&]q=([^&]+)/) || [])[1] || '';
  try { qHedef = decodeURIComponent(qHedef); } catch (e) {}
  var derinMi = /#s=\d+/.test(location.hash) || !!qHedef;
  var parcali = ana.textContent.indexOf('__kasaEkle') > -1 && !derinMi && !/[?&]tek=1/.test(location.search);
  async function kalaniCek(sb, toplam) {
    var satir = [], bas = ILK, TOPLU = 4;
    while (bas < toplam) {
      var istek = [];
      for (var j = 0; j < TOPLU && bas + j * PARCA < toplam; j++) istek.push(parca(sb, bas + j * PARCA, PARCA));
      var gelen = await Promise.all(istek);
      gelen.forEach(function (p) { satir = satir.concat(p); });
      bas += TOPLU * PARCA;
    }
    satir.sort(function (a, b) { return a.sira - b.sira; });
    return satir.map(function (x) { return x.veri; });
  }
  /* 24.11 Cem "Amazon gibi" (denetim C25): uyarı 9 sn sonra kendiliğinden kayboluyordu, ✕ ve "Tekrar dene" yoktu (kural: her
     bildirim ✕ ile kapanır). Artık kişi kapatana dek durur; tekrar denenebilir hatada "Tekrar dene" kalan soruları yeniden ister
     (__kasaSonraki), o yoksa sayfayı yeniler. Tek uyarı: yenisi eskisinin yerine geçer. */
  function uyar(metin, tekrar) {
    var eski = document.getElementById('kasaUyari'); if (eski) eski.remove();
    var u = document.createElement('div'); u.id = 'kasaUyari'; u.setAttribute('role', 'alert');
    u.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147480000;width:min(460px,92%);box-sizing:border-box;padding:12px 48px 12px 16px;' +
      'border-radius:12px;background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);font-size:14.5px;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.18)';
    var m = document.createElement('div'); m.textContent = metin; u.appendChild(m);
    if (tekrar) {
      var t = document.createElement('button'); t.type = 'button'; t.textContent = 'Tekrar dene';
      t.style.cssText = 'margin-top:8px;padding:8px 14px;border-radius:10px;border:0;font:inherit;font-weight:800;cursor:pointer;background:var(--amber-dolgu,#f5a524);color:var(--amber-uzeri,#0f1b2d)';
      t.addEventListener('click', function () { u.remove(); if (typeof window.__kasaSonraki === 'function' && window.__KASA_DEVAM) window.__kasaSonraki(); else location.reload(); });
      u.appendChild(t);
    }
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Kapat'); x.textContent = '✕';
    x.style.cssText = 'position:absolute;top:4px;right:4px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:20px;cursor:pointer';
    x.addEventListener('click', function () { u.remove(); });
    u.appendChild(x); document.body.appendChild(u);
  }

  /* 11.10 SET + ARKA PLAN CEVAP KAYDI (Cem "askıya almadan önce doğru ölçüyor muyuz emin olmamız lazım" → "set + arka plan
     kaydı bunu yapalım"; SQL radar-app/sql/2026-10-11-kasa-set-cevap.sql). 10.10 ölçümü: bir hesap 3.567 farklı soru "çekti",
     o gün 7 çözdü — sayfa dersin TAMAMINI indiriyordu, sayaç inen soruyu sayıyordu.
     Şablon destekliyorsa (__KASA_FIHRIST, motor/kaydir-coz.ps1 11.10+): önce dersin İÇERİKSİZ fihristi (kimlik, sıra, zorluk,
     konu, dönem; sayılmaz) → seviye sırası burada kurulur → ilk 40 soru → öğrenci son 10 karta yaklaşınca sıradaki 20
     (__kasaSonraki). Her cevap ARKA PLANDA kasa_cevap_yaz'a gider (öğrenci beklemez; doğru/yanlış sunucuda hesaplanır).
     Derin bağlantı (#s=N) ve tek kart (?tek=1) eski yoldan (hepsi). */
  var setli = ana.textContent.indexOf('__KASA_FIHRIST') > -1 && !derinMi && !/[?&]tek=1/.test(location.search);
  var SET_ILK = 40, SET_ADET = 20;
  function fihristCek(sb) {
    return sb.rpc('kasa_ders_fihrist', { p_sayfa: sayfa })
      .then(function (r) { if (r.error) throw r.error; return r.data || []; });
  }
  function parcaCek(sb, ids) {
    return sb.rpc('kasa_soru_parca', { p_sayfa: sayfa, p_ids: ids })
      .then(function (r) {
        if (r.error) throw r.error;
        var m = {}; (r.data || []).forEach(function (x) { m[x.id] = x.veri; });
        return ids.map(function (id) { return m[id]; }).filter(Boolean);   /* fihrist sırası korunur */
      });
  }
  /* SEVİYE SIRASI — şablondaki SIRA_NOTU (motor/kaydir-coz.ps1, "05.10 SEVİYEYE GÖRE SIRA") ile AYNI kural; biri değişirse
     öteki de değişir. Şablon __KASA_SIRALI görünce kendi sıralamasını yapmaz (çifte sıralama yok). */
  function seviyeSirala(fih) {
    try {
      if (/[?&]vitrin=1/.test(location.search) || !fih.length) return fih;
      var yet = /\/smmm\//.test(location.pathname), ders = String(fih[0].ders || '');
      /* 18.10 Cem ("30 soruyu kaldırdık; ölçüm onların aldığı puan üzerinden olsun"): ÖNCE öğrencinin bu dersteki kendi son 30
         cevabı (kc_kayit; üyede hesaptan da iner). En az 10 cevap varsa oran oradan; yoksa (eski) seviye testi; o da yoksa sıra değişmez. */
      var d = null, x, kd = [];
      try { kd = (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).filter(function (y) { return y && String(y.ders || '') === ders; }).slice(-30); } catch (e) {}
      if (kd.length >= 10) d = { dogru: kd.filter(function (y) { return !!y.dogru; }).length, soru: kd.length };
      else {
        var g = []; try { g = JSON.parse(localStorage.getItem(yet ? 'sv_sonuclar_yet' : 'sv_sonuclar') || '[]'); } catch (e) {}
        var son = Array.isArray(g) && g.length ? g[g.length - 1] : null;
        if (!son) return fih;
        d = (son.dersler && son.dersler[ders]) || null;
        if (!d) { x = (son.gruplar || []).find(function (y) { return y.ad === ders; }); if (x) d = { dogru: x.dogru, soru: x.soru }; }
        if (d && d.soru < 3 && d.grup) { x = (son.gruplar || []).find(function (y) { return y.ad === d.grup; }); if (x && x.soru >= 3) d = { dogru: x.dogru, soru: x.soru }; }
      }
      if (!d || !d.soru) return fih;
      var oran = d.dogru / d.soru;
      var SIRA = oran < 0.5 ? { kolay: 0, orta: 1, zor: 2, cokzor: 3 } : (oran >= 0.75 ? { cokzor: 0, zor: 1, orta: 2, kolay: 3 } : null);
      if (!SIRA) return fih;
      var zr = function (f) { var m = String(f.id || '').match(/-(kolay|orta|zor|cokzor)(?=[-\/]|$)/); return f.zorluk || (m && m[1]) || 'orta'; };
      return fih.map(function (f, i) { return { f: f, i: i }; })
        .sort(function (a, b) { return (SIRA[zr(a.f)] - SIRA[zr(b.f)]) || (a.i - b.i); })
        .map(function (o) { return o.f; });
    } catch (e) { return fih; }
  }
  /* 15.10 KONU ÇALIŞMASI (Cem "1.2.3" madde 2): set kutusundaki "Bu konuyu çalış" → aynı sayfa ?konu=<ad>. Sıra yalnız o konunun
     soruları: önce bu cihazda hiç cevaplanmamışlar (kc_kayit), sonra cevaplananlar; ikisinde de seviye sırası korunur.
     Konu fihristte yoksa (ad tutmadı) bütün ders açılır, __KASA_KONU yazılmaz → şablon "konu çalışması" şeridini göstermez.
     Ad karşılaştırması şablondaki konuNrm ile AYNI (küçük harf tr, boşluk tek). 🚫 GÖRMEZ: başka cihazda çözülüp bu cihaza
     inmemiş cevap (o soru "çözülmemiş" sayılır, öne gelir). */
  function konuNrm(t) { return String(t || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); }
  function konuSuz(sira) {
    var m = location.search.match(/[?&]konu=([^&#]*)/), q = '';
    try { q = m ? konuNrm(decodeURIComponent(m[1].replace(/\+/g, ' '))) : ''; } catch (e) { q = ''; }
    if (!q || window.__KASA_KONU) return sira;   /* 26.12: konu havuzu (havuzKonuSuz) bulduysa kasa konu adına bakılmaz */
    var kf = sira.filter(function (f) { return konuNrm(f.konu) === q; });
    if (!kf.length) return sira;
    var coz = {}; try { (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).forEach(function (x) { if (x && x.id) coz[x.id] = 1; }); } catch (e) {}
    window.__KASA_KONU = kf[0].konu;
    return kf.filter(function (f) { return !coz[f.id]; }).concat(kf.filter(function (f) { return coz[f.id]; }));
  }
  /* 20.12 SGS KONU (Cem "sgs aynı şekilde konu konu ders ders"): Staja Giriş konu sayfası (konu.html?sinav=sgs) konuyu kart
     ailesi adıyla gönderir; soruların kasa konu adı daha ince olduğundan ad tutmaz → veri/deneme/sgs-ders-havuz.json içindeki o konunun
     soru kimlikleriyle süzülür. Ad tutarsa (konuSuz) ya da dosya okunamazsa dokunulmaz (fail-open: bütün ders). Yalnız /kaydir/sgs/. */
  /* 26.12 (Cem "tüm siteyi baştan tara, böyle hata istemiyorum"): önce KONU HAVUZU (sgs|smmm-ders-havuz.json, soru kimliğiyle),
     sonra kasa konu adı (konuSuz). İkisi de soru bulamazsa ESKİDEN BÜTÜN DERS açılıyordu ("BDS 500 seçtim BDS 530 geldi")
     → artık konunun kendi sayfası (anlatım) açılır: konuSayfasina(). Kartsız derslerin (Matematik, Türkçe …) konu sayfası yok, dokunulmaz. */
  var HAVUZ_DERS = null;
  function konuSayfasina() {
    var p = location.pathname.match(/\/kaydir\/(sgs|smmm)\/([a-z0-9-]+)\.html/), m = location.search.match(/[?&]konu=([^&#]*)/);
    location.replace('../../konu.html?' + (p[1] === 'sgs' ? 'sinav=sgs&' : '') + 'ders=' + p[2] + '&konu=' + m[1] + '&sorusuz=1');
    return new Promise(function () {});
  }
  function konuEvi() {
    var p = location.pathname.match(/\/kaydir\/(sgs|smmm)\/([a-z0-9-]+)\.html/), e = document.getElementById('evB'), k = window.__KASA_KONU;
    if (!p || !e || !HAVUZ_DERS || !k || (HAVUZ_DERS.konular || []).indexOf(k) < 0) return;
    e.href = '../../konu.html?' + (p[1] === 'sgs' ? 'sinav=sgs&' : '') + 'ders=' + p[2] + '&konu=' + encodeURIComponent(k); e.textContent = '← Konu'; e.setAttribute('aria-label', 'Konuya dön');
  }
  async function havuzKonuSuz(sira) {
    var sn = (location.pathname.match(/\/kaydir\/(sgs|smmm)\//) || [])[1];
    if (window.__KASA_KONU || !sn) return sira;
    var m = location.search.match(/[?&]konu=([^&#]*)/), q = '';
    try { q = m ? konuNrm(decodeURIComponent(m[1].replace(/\+/g, ' '))) : ''; } catch (e) { q = ''; }
    if (!q) return sira;
    try {
      var r = await fetch('../../veri/deneme/' + sn + '-ders-havuz.json', { cache: 'no-cache' }); if (!r.ok) return sira;
      var H = await r.json(), dosya = location.pathname.split('/').pop(), D = null;
      Object.keys(H.dersler || {}).forEach(function (ad) { var d = H.dersler[ad]; if (String(d.sayfa || '').split('/').pop() === dosya) D = d; });
      if (!D) return sira;
      HAVUZ_DERS = D;
      var ix = -1; (D.konular || []).forEach(function (k, i) { if (konuNrm(k) === q) ix = i; });
      if (ix < 0) return sira;
      var v = {}; (D.sorular || []).forEach(function (s) { if (s[1] === ix) v[s[0]] = 1; });
      var kf = sira.filter(function (f) { return v[f.id]; });
      if (!kf.length) return sira;
      var coz = {}; try { (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).forEach(function (x) { if (x && x.id) coz[x.id] = 1; }); } catch (e) {}
      window.__KASA_KONU = D.konular[ix];
      return kf.filter(function (f) { return !coz[f.id]; }).concat(kf.filter(function (f) { return coz[f.id]; }));
    } catch (e) { return sira; }
  }
  /* 05.12 SESLİ DERS ÇALIŞMASI (Cem "burdan göster burdan bulayım"): Hesabım'daki "🔊 Sesli anlatımı olan sorular" → aynı ders
     sayfası ?sesli=1. Sıra yalnız sesli Nöbetçi dersi olan sorular (soru_dersi_liste, paket kapılı); konu şeridi aynı yoldan çıkar.
     Liste boş/okunamazsa bütün ders açılır (fail-open). Önce çözülmemişler (konuSuz ile aynı kural). */
  async function sesliSuz(sb, sira) {
    if (!/[?&]sesli=1/.test(location.search) || !sb || !sb.rpc) return sira;
    var sayfa = document.documentElement.getAttribute('data-kasa-sayfa'); if (!sayfa) return sira;
    var ids = [];
    try { var r = await sb.rpc('soru_dersi_liste', { p_sayfa: sayfa }); ids = (r && !r.error && r.data) || []; } catch (e) { ids = []; }
    if (!ids.length) return sira;
    var v = {}; ids.forEach(function (id) { v[id] = 1; });
    var kf = sira.filter(function (f) { return v[f.id]; });
    if (!kf.length) return sira;
    var coz = {}; try { (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).forEach(function (x) { if (x && x.id) coz[x.id] = 1; }); } catch (e) {}
    window.__KASA_KONU = '🔊 Sesli anlatımı olan sorular';
    return kf.filter(function (f) { return !coz[f.id]; }).concat(kf.filter(function (f) { return coz[f.id]; }));
  }
  /* 18.10 (Cem "1.2.3" madde 1 "kaldığın yerden devam her cihazda"): ders sayfası soru KONUMU saklamıyordu, her açılışta baştan
     başlıyordu. Rakip kalıbı ("unused questions first"): ÇÖZMEDİĞİN SORULAR ÖNCE - hesaptaki bütün cevaplar
     (uye_cozdugum_sorular, 2026-10-18 SQL; en çok 1,5 sn beklenir) + bu cihazdaki kc_kayit. Çözülenler sona, iki grupta da seviye
     sırası korunur. Konu çalışmasında konuSuz zaten aynı işi yapar. Hesap okunamazsa yalnız cihaz kaydıyla (fail-open).
     🚫 GÖRMEZ: ücretsiz örnek cevapları (sunucuya yazılmıyor) · 1,5 sn'de dönmeyen hesap okuması (o açılışta yalnız cihaz). */
  function hesapCozulen(sb) {
    if (!sb || !sb.rpc) return Promise.resolve([]);
    var zaman = new Promise(function (r) { setTimeout(function () { r([]); }, 1500); });
    var istek = sb.rpc('uye_cozdugum_sorular').then(function (r) { return (r && !r.error && Array.isArray(r.data)) ? r.data.map(function (x) { return x.i; }) : []; }, function () { return []; });
    return Promise.race([istek, zaman]);
  }
  function cozulmemisOnce(sira, hesapIds) {
    var coz = {}; (hesapIds || []).forEach(function (id) { coz[id] = 1; });
    try { (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).forEach(function (x) { if (x && x.id) coz[x.id] = 1; }); } catch (e) {}
    var yeni = sira.filter(function (f) { return !coz[f.id]; });
    /* 18.10 madde 2: hepsini gördü → hepsiGordu() yönlendirir. Cem "az soru varsa patlamayalım": dersin sitede 500'den az sorusu varsa
       mesaj YOK (banka küçüklüğü belli olmasın); sıra yine çalışır, görülen sorular sessizce yeniden gelir. Eşik ogrenci.html işaretiyle aynı. */
    if (!yeni.length && sira.length >= 500) window.__KASA_HEPSI = true;
    if (!yeni.length || yeni.length === sira.length) return sira;
    window.__KASA_COZULEN = sira.length - yeni.length;
    return yeni.concat(sira.filter(function (f) { return coz[f.id]; }));
  }
  /* 18.10 (Cem "1.2.3" madde 2): dersin sitedeki BÜTÜN sorularını görmüş öğrenciye tek şerit: yanlış kutusu + deneme.
     Yeterlilik: dersin 20 soruluk denemesi ("sana özel deneme" orada) · Staja Giriş: sınav gibi deneme · KGK: yalnız yanlışlar.
     ✕ ile kapanır (kural); bu ders için bu oturumda bir kez. Banka büyüklüğü yazılmaz. */
  function hepsiGordu(ders) {
    try {
      var an = 'kasa_hepsi_' + location.pathname; if (sessionStorage.getItem(an)) return; sessionStorage.setItem(an, '1');
      var yol = location.pathname, yet = /\/smmm\//.test(yol), sgs = /\/sgs\//.test(yol);
      var den = '';   /* 19.12 Cem: denemeler kalktı (soruları normal bankada) */
      var u = document.createElement('div'); u.className = 'tekrarUyari'; u.style.bottom = 'auto'; u.style.top = '64px';
      u.innerHTML = '<span class="tuMetin">🏁 <b>Bu dersin bütün sorularını gördün.</b> Şimdi yanlışlarını kapat' + (den ? ' ya da kendini denemeyle sına' : '') + ': '
        + '<a href="../../yanlislarim.html">Yanlışlarım →</a>' + (den ? ' · <a href="' + den + '">' + (yet ? 'Ders denemesi →' : 'Sınav gibi deneme →') + '</a>' : '')
        + ' <small>(sorular yine burada, baştan çözebilirsin)</small></span><button type="button" class="tuKapat" aria-label="Kapat">✕</button>';
      document.body.appendChild(u); u.querySelector('.tuKapat').addEventListener('click', function () { u.remove(); });
    } catch (e) {}
  }
  async function setliAc(k) {
    var hesapP = hesapCozulen(k.sb);
    var fih = await fihristCek(k.sb);
    if (!fih.length) {
      return mesaj('Bu ders paketinde yok',
        'Hesabındaki paket bu dersi kapsamıyor. Ders eklemek için paketini güncelleyebilirsin.',
        dugme('../../satin-al.html', 'Paketi güncelle'));
    }
    var sira = await sesliSuz(k.sb, konuSuz(await havuzKonuSuz(seviyeSirala(fih)))), yuklu = {}, imlec = 0, bekliyor = null, durdu = false;
    if (HAVUZ_DERS && !window.__KASA_KONU && /[?&]konu=[^&#]/.test(location.search)) return konuSayfasina();
    konuEvi(); addEventListener('load', konuEvi);
    if (!window.__KASA_KONU) sira = cozulmemisOnce(sira, await hesapP);
    if (window.__KASA_HEPSI) setTimeout(function () { hepsiGordu(fih[0] && fih[0].ders); }, 1200);
    function siradakiIdler(adet) {
      var ids = [];
      while (imlec < sira.length && ids.length < adet) { var id = sira[imlec++].id; if (!yuklu[id]) ids.push(id); }
      return ids;
    }
    function isle(sorular) { sorular.forEach(function (s) { yuklu[s.id] = 1; }); return sorular; }
    function hata(e) {
      if (tavanMi(e)) { tavanBildir(k.sb, e); durdu = true; uyar('Soru sınırına ulaştın: kalan sorular şimdilik getirilmedi.'); }
      else uyar('Sorular getirilemedi. Bağlantını kontrol et.', true);
    }
    var ilk = isle(await parcaCek(k.sb, siradakiIdler(SET_ILK)));
    window.__KASA_FIHRIST = fih;
    window.__KASA_TOPLAM = sira.length;   /* 15.10: konu çalışmasında o konunun soru sayısı (fihrist bütün ders kalır: kutu için) */
    window.__KASA_SIRALI = true;
    window.__KASA_DEVAM = imlec < sira.length;
    window.__kasaSonraki = function () {
      if (bekliyor || durdu || imlec >= sira.length) return bekliyor || Promise.resolve();
      var ids = siradakiIdler(SET_ADET);
      bekliyor = parcaCek(k.sb, ids).then(function (gelen) {
        bekliyor = null;
        if (typeof window.__kasaEkle === 'function') window.__kasaEkle(isle(gelen), imlec < sira.length);
      }, function (e) { bekliyor = null; imlec -= ids.length; hata(e); });
      return bekliyor;
    };
    /* yanlış kutusundan "Şimdi çöz": henüz inmemiş soruyu tek başına getirir, akışın sonuna ekler; dönüş: kart sırası (-1 = yok) */
    window.__kasaIdGetir = function (id) {
      if (yuklu[id]) return Promise.resolve(-1);
      return parcaCek(k.sb, [id]).then(function (g) {
        if (!g.length || typeof window.__kasaEkle !== 'function') return -1;
        window.__kasaEkle(isle(g), imlec < sira.length);
        return (window.__KASA_SORULAR || []).length - 1;
      }, function (e) { hata(e); return -1; });
    };
    /* arka plan cevap kaydı: beklenmez, hata sessiz (ölçüm eksik sayar, fazla saymaz) */
    window.__kasaCevap = function (id, secim) {
      try { k.sb.rpc('kasa_cevap_yaz', { p_sayfa: sayfa, p_id: id, p_secim: secim || '?' }).then(function () {}, function () {}); } catch (e) {}
    };
    document.getElementById('akis').innerHTML = '';
    calistir(ilk);
  }

  /* 23.11 DERS ÖNİZLEMESİ (paket-kapisi.js perde() 'onizleme'): dersin ilk sorusu (Cem 23.11 'dersi başına 1 soru') + sonda "devamı pakette" kartı. Kartlar sayfa motoruyla
     (calistir) çizilir; cevap kasaya yazılmaz (__kasaCevap yok), sayaç 3. Sunucu boş dönerse ya da hata verirse eski kilit metni. */
  async function onizlemeAc(k) {
    var yet = /\/smmm\//.test(location.pathname), KOK = '../../';
    var satinAl = KOK + 'satin-al.html?paket=' + (yet ? 'yeterlilik-1' : 'sgs-2027');
    var giris = KOK + 'ogrenci.html?sonra=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.search);
    var ornek = KOK + 'kaydir/vitrin/ornek-' + (yet ? 'smmm' : 'sgs') + '.html';
    /* 24.11 Cem (GM 2-3): düğmeler sayılır (GoatCounter onizleme/<sınav>/<ders>/<olay>); Yeterlilik'te "Paketi al" o dersi seçili
       getirir (satin-al ?dersler=, ders adı soru-dizini.json'dan sayfa yoluyla). SGS 2027 tek paket: ders seçimi yok. */
    var gcYol = 'onizleme/' + (yet ? 'yeterlilik' : 'sgs') + '/' + (location.pathname.split('/').pop() || '').replace(/\.html$/, '') + '/';
    var olay = function (ad, baslik) {
      try {
        if (typeof gcOlay === 'function') gcOlay(gcYol + ad, baslik);
        else if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: gcYol + ad, title: baslik, event: true });
      } catch (e) {}
    };
    var dersAdP = !yet ? Promise.resolve('') : fetch(KOK + 'veri/soru-dizini.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var ad = ''; ((d && d.sinavlar) || []).forEach(function (x) { (x.dersler || []).forEach(function (y) { if (y.sayfa === sayfa) ad = y.ad; }); }); return ad;
    }).catch(function () { return ''; });
    var dugAna = function (h, y) { return '<a data-olay="paketi-al" href="' + esc(h) + '" style="display:block;margin:10px 0 0;padding:14px;border-radius:12px;font-weight:800;font-size:16px;text-decoration:none;background:var(--amber-dolgu,#f5a524);color:var(--amber-uzeri,#0f1b2d)">' + esc(y) + '</a>'; };
    var dugIki = function (h, y, o) { return '<a data-olay="' + o + '" href="' + esc(h) + '" style="display:block;margin:10px 0 0;padding:13px;border-radius:12px;font-weight:750;font-size:15px;text-decoration:none;border:1px solid var(--cizgi);color:var(--yazi)">' + esc(y) + '</a>'; };
    var dugmeler = dugAna(satinAl, 'Paketi al, bütün soruları aç') + (k.tur === 'giris' ? dugIki(giris, 'Paketim var, giriş yap', 'giris') : '') + dugIki(ornek, 'Ücretsiz 5 örnek soru çöz', 'ornek');
    window.__KASA_ONIZLEME = true;   /* 24.11: icerik-koruma.js telif şeridini önizlemede çizmez (Cem: yalnız paketli üyede) */
    koruma();
    mesaj('Sorular yükleniyor…', 'Bu dersten bir örnek soru açılıyor.');
    var satir = [];
    try { var r = await k.sb.rpc('kasa_onizleme', { p_sayfa: sayfa }); if (r.error) throw r.error; satir = r.data || []; } catch (e) { satir = []; }
    if (!satir.length) {
      var a0 = document.getElementById('akis');
      if (a0) a0.innerHTML = '<div role="status" style="max-width:440px;margin:18vh auto 0;padding:26px 22px;text-align:center;background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;color:var(--yazi)"><div style="font-size:26px">🔒</div><h2 style="margin:0 0 8px;font-size:20px">Bu ders pakete dahil</h2><p style="margin:0 0 6px;line-height:1.6;color:var(--dim)">Dersin bütün soruları paket sahiplerine açık.</p>' + dugmeler + '</div>';
      return;
    }
    satir.sort(function (a, b) { return a.sira - b.sira; });
    window.__KASA_TOPLAM = satir.length; window.__KASA_DEVAM = false; window.__KASA_ONIZLEME = true;
    document.getElementById('akis').innerHTML = '';
    calistir(satir.map(function (x) { return x.veri; }));
    var n = 0, t = setInterval(function () {
      var akis = document.getElementById('akis');
      if (!akis || (akis.querySelectorAll(':scope > .kart').length < satir.length && ++n < 60)) return;
      clearInterval(t);
      if (!akis || document.getElementById('onizSon')) return;
      var s = document.createElement('section'); s.id = 'onizSon';
      s.setAttribute('style', 'height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;max-width:560px;margin:0 auto');
      s.innerHTML = '<div style="width:100%;text-align:center;background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;padding:26px 20px;color:var(--yazi)">'
        + '<div style="font-size:28px" aria-hidden="true">🔓</div><h2 style="margin:6px 0 8px;font-size:21px">Bu dersten bir örnek soru gördün</h2>'
        + '<p style="margin:0 0 6px;font-size:15px;line-height:1.6;color:var(--dim)">Dersin bütün soruları, yanlış kutun ve denemeler pakette. Paketi aldığın anda kaldığın yerden devam edersin.</p>'
        + dugmeler + '</div>';
      akis.appendChild(s);
      olay('goster', 'Ders önizlemesi: son kart');
      dersAdP.then(function (ad) { if (!ad) return; var a = s.querySelector('a[data-olay="paketi-al"]'); if (a) a.href = satinAl + '&dersler=' + encodeURIComponent(ad); });
      s.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-olay]'); if (a) olay(a.getAttribute('data-olay'), 'Ders önizlemesi: ' + a.textContent); });
    }, 150);
  }

  var bekle = window.__pkKapi || Promise.resolve({ acik: false, tur: 'hata' });
  bekle.then(async function (k) {
    if (k && !k.acik && k.onizleme && k.sb) { try { await onizlemeAc(k); } catch (e) {} return; }
    if (!k || !k.acik) return;             /* perde zaten çizildi */
    koruma();
    mesaj('Sorular yükleniyor…', 'Sorular güvenli kasadan getiriliyor.');
    if (setli) {
      try { await setliAc(k); }
      catch (e) {
        if (tavanMi(e)) { tavanBildir(k.sb, e); return tavanMesaji(e); }
        mesaj('Sorular getirilemedi', 'Bağlantını kontrol edip sayfayı yenile. Sorun sürerse bize yaz.',
          dugme(location.href, 'Yeniden dene'));
      }
      return;
    }
    if (parcali) {
      try {
        var ilk = await parca(k.sb, 0, ILK);
        if (!ilk.length) {
          return mesaj('Bu ders paketinde yok',
            'Hesabındaki paket bu dersi kapsamıyor. Ders eklemek için paketini güncelleyebilirsin.',
            dugme('../../satin-al.html', 'Paketi güncelle'));
        }
        var toplam = +ilk[0].toplam, devam = toplam > ilk.length;
        window.__KASA_DEVAM = devam;
        document.getElementById('akis').innerHTML = '';
        calistir(ilk.sort(function (a, b) { return a.sira - b.sira; }).map(function (x) { return x.veri; }));
        if (!devam) return;
        var kalan = [];
        try { kalan = await kalaniCek(k.sb, toplam); }
        catch (e) { if (tavanMi(e)) tavanBildir(k.sb, e); uyar(tavanMi(e) ? 'Soru sınırına ulaştın: kalan sorular bugün getirilmedi.' : 'Soruların bir kısmı getirilemedi. Bağlantını kontrol edip sayfayı yenile.', !tavanMi(e)); }
        if (typeof window.__kasaEkle === 'function') window.__kasaEkle(kalan); else window.__KASA_DEVAM = false;
      } catch (e) {
        if (tavanMi(e)) { tavanBildir(k.sb, e); return tavanMesaji(e); }
        mesaj('Sorular getirilemedi', 'Bağlantını kontrol edip sayfayı yenile. Sorun sürerse bize yaz.',
          dugme(location.href, 'Yeniden dene'));
      }
      return;
    }
    try {
      var sorular = await cek(k.sb);
      if (!sorular.length) {
        return mesaj('Bu ders paketinde yok',
          'Hesabındaki paket bu dersi kapsamıyor. Ders eklemek için paketini güncelleyebilirsin.',
          dugme('../../satin-al.html', 'Paketi güncelle'));
      }
      if (derinMi) {
        window.__KASA_SIRALI = true;
        var qi = -1;
        if (qHedef) for (var n = 0; n < sorular.length; n++) if (String(sorular[n].id) === qHedef) { qi = n; break; }
        if (qi > -1) try { history.replaceState(null, '', location.pathname + location.search + '#s=' + qi + ((location.hash.match(/&incele=(?:[A-E]|bos|yok)\b/) || [])[0] || '')); } catch (e) {}   /* 26.12: Yanlışlarım → Ayrıntılı çözüm */
      }
      document.getElementById('akis').innerHTML = '';
      calistir(sorular);
    } catch (e) {
      if (tavanMi(e)) { tavanBildir(k.sb, e); return tavanMesaji(e); }
      mesaj('Sorular getirilemedi', 'Bağlantını kontrol edip sayfayı yenile. Sorun sürerse bize yaz.',
        dugme(location.href, 'Yeniden dene'));
    }
  });
})();
