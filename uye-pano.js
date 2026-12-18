/* 18.12 ÜYE PANOSU (Cem "üye olanın gördüğü ekran bu olmalı: çözmesi gereken sorular konu konu, hangi konular başarılı, belki
   grafikle; ders ders ve konu konu eksikler; sen bunları çöz, bu konuyu oku" + "amazon, youtube, netflix örnek alsak" → "Evet, kur").
   Yalnız GİRİŞLİ üyede ve seçili sınav Yeterlilik iken, ana sayfanın en üstünde:
     1. Sıradaki adımın (Netflix büyük öneri): sınavda çok çıkan + senin zayıf / hiç başlamadığın konu → ▶ önce oku · ✏️ sonra 10 soru
     2. Kaldığın yerden devam (Netflix şeridi): en son çalıştığın konular, YouTube çizgisi = konunun gördüğün payı
     3. Ders ders, konu konu (18.12): her ders tek sıra — dersin çubuğu + altında o dersin konuları, yapılacak sırayla
   Ölçütler konular.html ile AYNI (Güçlü ≥%70 · Orta %55–69 · Zayıf <%55, konuda en az 5 cevap) — iki sayfa aynı konuya farklı ad vermesin.
   Veri: uye_calisma_ozetim() (hesaptaki bütün cevaplar) + veri/deneme/smmm-ders-havuz.json · smmm-konu-kanit.json · smmm-konu-dersi.json.
   🚫 YOK: "bu konuda zorlananlar şunda da zorlanıyor" (Amazon) — üyeler arası toplu sayım sunucuda yok; uydurma oran yazılmaz.
   Yerel sınama: 127.0.0.1/localhost + ?sahte=1 → hesap yerine uydurma özet (canlıda çalışmaz). */
(function () {
  'use strict';
  var kok = document.getElementById('uyePano'); if (!kok) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nrm = function (t) { return String(t || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); };
  var buyuk = function (t) { t = String(t || ''); return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); };
  var getir = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  var SAHTE = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && new URLSearchParams(location.search).get('sahte') === '1';
  var HAVUZ = null, KANIT = null, KD = null, OZET = null, GIRIS = false, YUKLENDI = null;

  function durum(b) { if (!b || !+b.cevap) return 'b'; if (+b.cevap < 5) return 'a'; var o = b.dogru / b.cevap; return o >= 0.7 ? 'g' : o >= 0.55 ? 'o' : 'z'; }
  function secili() { var b = document.querySelector('.sinav[data-sinav][aria-pressed="true"]'); return b ? b.getAttribute('data-sinav') : ''; }

  function veri() {
    if (YUKLENDI) return YUKLENDI;
    var uye = SAHTE ? Promise.resolve('sahte') : (window.TetikteUye && TetikteUye.hazir ? TetikteUye.hazir : Promise.resolve(null)).then(function (d) {
      if (!d || !d.oturum || !window.__pkSb) return null;
      return window.__pkSb.rpc('uye_calisma_ozetim').then(function (x) { return (x && !x.error && x.data) ? x.data : { dersler: [], konular: [] }; }, function () { return null; });
    });
    YUKLENDI = Promise.all([uye, getir('veri/deneme/smmm-ders-havuz.json'), getir('veri/deneme/smmm-konu-kanit.json'), getir('veri/deneme/smmm-konu-dersi.json')]).then(function (r) {
      HAVUZ = r[1]; KANIT = r[2]; KD = r[3];
      if (r[0] === 'sahte' && HAVUZ) { r[0] = sahteOzet(); }
      OZET = r[0]; GIRIS = !!OZET;
    });
    return YUKLENDI;
  }
  function sahteOzet() {
    var K = [], D = [], g = 0;
    Object.keys(HAVUZ.dersler).forEach(function (d, di) {
      var top = 0, dg = 0;
      HAVUZ.dersler[d].konular.forEach(function (k, i) { if (!k || (i + di) % 3 === 2) return; var c = 2 + ((i * 7 + di) % 15), y = Math.round(c * [0.3, 0.5, 0.62, 0.8, 0.9][(i + di) % 5]);
        top += c; dg += y; g++; K.push({ sinav: 'smmm', ders: d, konu: k, cevap: c, dogru: y, cozulen: c - 1, son: new Date(Date.now() - g * 3600e3).toISOString() }); });
      D.push({ sinav: 'smmm', ders: d, cozulen: top, cevap: top, dogru: dg, son: new Date(Date.now() - di * 86400e3).toISOString() });
    });
    return { dersler: D, konular: K };
  }

  /* bütün Yeterlilik konuları tek listede: ders, sayfa, sınav sayısı, senin durumun, konu dersi süresi */
  function konular() {
    var BEN = {}; ((OZET && OZET.konular) || []).forEach(function (x) { if (x.sinav === 'smmm') BEN[nrm(x.ders) + '|' + nrm(x.konu)] = x; });
    var L = [];
    Object.keys(HAVUZ.dersler).forEach(function (dAd) {
      var H = HAVUZ.dersler[dAd], KN = (KANIT && KANIT.dersler && KANIT.dersler[dAd]) || {}, kod = String(H.sayfa || '').split('/').pop().replace(/\.html$/, '');
      var say = {}; (H.sorular || []).forEach(function (s) { say[s[1]] = (say[s[1]] || 0) + 1; });
      (H.konular || []).forEach(function (ad, i) {
        if (!ad || !say[i]) return;
        var dm = {}; (KN[ad] || []).forEach(function (p) { dm[p[0]] = 1; });
        var sira = Object.keys(dm).sort(function (a, b) { return b.localeCompare(a, 'tr', { numeric: true }); });
        var b = BEN[nrm(dAd) + '|' + nrm(ad)] || null, kd = (KD && KD.dersler && KD.dersler[dAd] && KD.dersler[dAd][ad]) || [];
        var gor = b ? Math.min(100, Math.round(100 * (+b.cozulen || 0) / say[i])) : 0; if (b && +b.cozulen > 0 && gor < 1) gor = 1;
        L.push({ ders: dAd, kod: kod, sayfa: H.sayfa, ad: ad, soru: say[i], donem: sira.length, son: sira[0] || '', b: b, du: durum(b),
          oran: b && +b.cevap ? Math.round(100 * b.dogru / b.cevap) : null, gor: gor, dk: kd.reduce(function (t, y) { return t + (+y.dk || 0); }, 0) });
      });
    });
    return L;
  }
  var konuAdr = function (x) { return 'konu.html?ders=' + encodeURIComponent(x.kod) + '&konu=' + encodeURIComponent(x.ad); };
  var cozAdr = function (x) { return x.sayfa + '?konu=' + encodeURIComponent(x.ad) + '&adet=10'; };
  /* 18.12 Cem "ekranlar kapkara olmasa": kapak = dersin kapak resmi (ana sayfa ders rafıyla aynı gorsel/ders/*.webp) */
  var KAPAK = { 'finansal-muhasebe': 1, 'maliyet-muhasebesi': 1, hukuk: 1, 'meslek-hukuku': 1, 'sermaye-piyasasi': 1 }, ESLE = { 'finansal-tablolar': 'mali-tablolar-analizi', 'muhasebe-denetimi': 'denetim', vergi: 'vergi-hukuku' };
  var resim = function (kod) { var b = ESLE[kod] || kod; return (KAPAK[b] || ESLE[kod]) ? 'gorsel/ders/' + b + '.webp' : ''; };
  var ETK = { g: 'Güçlü', o: 'Orta', z: 'Zayıf', a: 'Az çözdün', b: 'Başlamadın' };

  /* YouTube kartı: koyu kapak + konu adı + süre etiketi + altta ilerleme çizgisi; altında ders adı ve durum */
  function kart(x, alt) {
    var rs = resim(x.kod);
    return '<a class="up-k" href="' + esc(konuAdr(x)) + '"><span class="up-kapak">' + (rs ? '<img src="' + rs + '" alt="" loading="lazy" decoding="async" width="480" height="270"><span class="up-ort"></span>' : '') + '<small>' + esc(x.ders) + '</small><b>' + esc(buyuk(x.ad)) + '</b>'
      + (x.dk ? '<span class="up-sure">▶ ' + x.dk + ' dk</span>' : '')
      + (x.gor ? '<span class="up-cizgi"><i style="width:' + x.gor + '%"></i></span>' : '') + '</span>'
      + '<span class="up-alt">' + alt + '</span></a>';
  }
  function raf(bas, acik, L, altF, tumAdr) {
    if (!L.length) return '';
    return '<section class="up-raf"><div class="up-rbas"><h3>' + esc(bas) + '</h3>' + (tumAdr ? '<a href="' + esc(tumAdr) + '">Tümü →</a>' : '') + '</div>'
      + (acik ? '<p class="up-acik">' + acik + '</p>' : '') + '<div class="up-serit">' + L.map(function (x) { return kart(x, altF(x)); }).join('') + '</div></section>';
  }
  var oranYazi = function (x) { return x.oran == null ? 'Henüz soru çözmedin' : '<b class="up-' + x.du + '">%' + x.oran + '</b> doğru · ' + ETK[x.du]; };
  var sinavYazi = function (x) { return x.donem ? x.donem + ' sınavda soruldu' : 'sınavda sorulmadı'; };

  function ciz() {
    if (!GIRIS || !HAVUZ || secili() !== 'yeterlilik') { kok.hidden = true; document.body.classList.remove('uye-pano-acik'); return; }
    var L = konular();
    var cevapli = L.filter(function (x) { return x.b && +x.b.cevap; });
    /* 1. sıradaki adım — konular.html "Nöbetçi diyor ki" ile aynı ağırlık: sınav sayısı × eksiklik */
    var puan = function (x) { if (x.du === 'z') return x.donem * (1 - (x.oran || 0) / 100) * 1.5; if (x.du === 'b') return x.donem * 0.9; if (x.du === 'a') return x.donem * 0.7; if (x.du === 'o') return x.donem * 0.5; return 0; };
    var hoca = L.filter(function (x) { return x.donem > 0 && puan(x) > 0; }).sort(function (a, b) { return puan(b) - puan(a); })[0];
    var h = '';
    if (hoca) {
      var neden = hoca.du === 'z' || hoca.du === 'o' ? 'Doğru oranın <b>%' + hoca.oran + '</b>' + (hoca.du === 'o' ? ', güçlü sayılmak için %70 gerek' : '') + '. '
        : hoca.du === 'a' ? 'Bu konuda yalnız ' + (+hoca.b.cevap) + ' soru çözdün. ' : 'Bu konudan henüz soru çözmedin. ';
      var hr = resim(hoca.kod);
      h += '<div class="up-hero">' + (hr ? '<img class="up-hero-img" src="' + hr + '" alt="" decoding="async" width="480" height="270">' : '') + '<div class="up-hero-sol"><span class="up-et">Sıradaki adımın · ' + esc(hoca.ders) + '</span><h2>' + esc(buyuk(hoca.ad)) + '</h2>'
        + '<p>' + neden + '2016\'dan bu yana Yeterlilik\'te <b>' + hoca.donem + ' sınavda</b> soruldu · en son ' + esc(hoca.son) + '.</p>'
        + '<div class="up-dug">' + (hoca.dk ? '<a class="up-b ana" href="' + esc(konuAdr(hoca)) + '">▶ Önce konuyu oku · ' + hoca.dk + ' dk</a>' : '')
        + '<a class="up-b' + (hoca.dk ? '' : ' ana') + '" href="' + esc(cozAdr(hoca)) + '">✏️ ' + (hoca.dk ? 'Sonra ' : '') + '10 soru çöz</a></div></div></div>';
    }
    /* 2. kaldığın yerden devam: en son cevap verdiğin konular */
    var devam = cevapli.filter(function (x) { return x.b.son; }).sort(function (a, b) { return String(b.b.son).localeCompare(String(a.b.son)); }).slice(0, 10);
    h += raf('Kaldığın yerden devam', '', devam, function (x) { return oranYazi(x) + ' · konunun %' + x.gor + '\'ini gördün'; });
    /* 3. 18.12 Cem "ders ders, sonra konu konu ayrı yerde olmasın": HER DERS TEK SIRA — üstte dersin çubuğu, altında O DERSİN konuları.
       Konu sırası = yapman gereken sıra: zayıf → orta → az çözdün → hiç başlamadın (sınavda çok çıkan önce) → güçlü en sonda.
       Eski ayrı raflar (eksik / hiç başlamadığın / güçlü) kaldırıldı: aynı konu iki yerde görünmesin. */
    var DS = {}; ((OZET && OZET.dersler) || []).forEach(function (x) { if (x.sinav === 'smmm') DS[nrm(x.ders)] = x; });
    var W = { z: 0, o: 1, a: 2, b: 3, g: 4 };
    var sinavSira = function (a, b) { return (b.donem - a.donem) || ((a.oran == null ? 101 : a.oran) - (b.oran == null ? 101 : b.oran)); };
    var konuAlt = function (x) { return x.du === 'b' ? '<span class="up-et2 up-eb">Başlamadın</span> · ' + sinavYazi(x) : '<span class="up-et2 up-e' + x.du + '">' + ETK[x.du] + (x.oran != null ? ' %' + x.oran : '') + '</span> · ' + sinavYazi(x); };
    var dsat = Object.keys(HAVUZ.dersler).map(function (dAd) {
      var H = HAVUZ.dersler[dAd], kod = String(H.sayfa || '').split('/').pop().replace(/\.html$/, ''), x = DS[nrm(dAd)], top = (H.sorular || []).length;
      var oran = x && +x.cevap ? Math.round(100 * x.dogru / x.cevap) : null, gor = x && top ? Math.min(100, Math.round(100 * (+x.cozulen || 0) / top)) : 0;
      if (x && +x.cozulen > 0 && gor < 1) gor = 1;
      var du = durum(x), kl = L.filter(function (k) { return k.ders === dAd; });
      var say = function (d) { return kl.filter(function (k) { return k.du === d; }).length; }, zz = say('z'), gg = say('g');
      var sirali = kl.slice().sort(function (a, b) { return (W[a.du] - W[b.du]) || sinavSira(a, b); }).slice(0, 12);
      return '<section class="up-ders"><a class="up-dbas" href="konular.html?ders=' + esc(kod) + '"><span class="up-dad">' + esc(dAd) + '</span>'
        + '<span class="up-dtum">' + kl.length + ' konunun hepsi →</span>'
        + '<span class="up-cubuk" title="Doğru oranı">' + (oran == null ? '' : '<i class="up-' + du + '" style="width:' + Math.max(3, oran) + '%"></i>') + '</span>'
        + '<span class="up-dsay">' + (oran == null ? 'Bu dersten henüz soru çözmedin' : '<b>%' + oran + '</b> doğru · soruların %' + gor + '\'ini gördün' + (zz ? ' · <span class="up-z">' + zz + ' zayıf konu</span>' : '') + (gg ? ' · <span class="up-g">' + gg + ' güçlü konu</span>' : '')) + '</span></a>'
        + '<div class="up-serit">' + sirali.map(function (k) { return kart(k, konuAlt(k)); }).join('') + '</div></section>';
    }).join('');
    h += '<section class="up-raf"><div class="up-rbas"><h3>Ders ders, konu konu durumun</h3></div><p class="up-acik">Her dersin altında konuları: önce zayıf olduğun ve sınavda çok çıkanlar, güçlü olduğun en sonda. Konuya bas: dersini oku, sorularını çöz.</p>' + dsat + '</section>';
    if (!cevapli.length) h += '<p class="up-not">Henüz soru çözmedin. İlk soruyu çözünce konu konu durumun burada belirir.</p>';
    else h += '<p class="up-not">Durum: hesabındaki bütün cevaplar, telefon ve bilgisayar birlikte. Güçlü ≥ %70 · Orta %55–69 · Zayıf %55 altı; bir konu en az 5 cevaptan sonra renk alır.</p>';
    $('upIc').innerHTML = h;
    kok.hidden = false; document.body.classList.add('uye-pano-acik');   /* 18.12: üyede şerit + büyük karşılama gizlenir (index.html stili) */
  }

  function basla() { veri().then(ciz); }
  if (SAHTE) basla();
  else if (window.TetikteUye && TetikteUye.hazir) TetikteUye.hazir.then(function (d) { if (d && d.oturum) basla(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.sinav[data-sinav]')) setTimeout(function () { if (YUKLENDI) YUKLENDI.then(ciz); }, 0); });
})();
