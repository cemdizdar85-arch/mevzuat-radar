/* 18.12 ÜYE PANOSU (Cem "üye olanın gördüğü ekran bu olmalı: çözmesi gereken sorular konu konu, hangi konular başarılı, belki
   grafikle; ders ders ve konu konu eksikler; sen bunları çöz, bu konuyu oku" + "amazon, youtube, netflix örnek alsak" → "Evet, kur").
   Yalnız GİRİŞLİ üyede ve seçili sınav Yeterlilik iken, ana sayfanın en üstünde:
     1. Seçici (18.12): ders çipleri → konu çipleri → seçili konu: ▶ anlatım · ✏️ soru · 🎯 sınavda nasıl soruldu (açılışta Nöbetçi'nin sıradaki adımı)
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
          oran: b && +b.cevap ? Math.round(100 * b.dogru / b.cevap) : null, gor: gor, dk: kd.reduce(function (t, y) { return t + (+y.dk || 0); }, 0), bas: (kd[0] && kd[0].basliklar) || [], sira: sira });
      });
    });
    return L;
  }
  var konuAdr = function (x) { return 'konu.html?ders=' + encodeURIComponent(x.kod) + '&konu=' + encodeURIComponent(x.ad); };
  var cozAdr = function (x) { return x.sayfa + '?konu=' + encodeURIComponent(x.ad) + '&adet=10'; };
  /* 18.12 Cem "ekranlar kapkara olmasa": kapak = dersin kapak resmi (ana sayfa ders rafıyla aynı gorsel/ders/*.webp) */
  var KAPAK = { 'finansal-muhasebe': 1, 'maliyet-muhasebesi': 1, hukuk: 1, 'meslek-hukuku': 1, 'sermaye-piyasasi': 1 }, ESLE = { 'finansal-tablolar': 'mali-tablolar-analizi', 'muhasebe-denetimi': 'denetim', vergi: 'vergi-hukuku' };
  var resim = function (kod) { var b = ESLE[kod] || kod; return (KAPAK[b] || ESLE[kod]) ? 'gorsel/ders/' + b + '-sade.webp?v=2' : ''; };
  var ETK = { g: 'Güçlü', o: 'Orta', z: 'Zayıf', a: 'Az çözdün', b: 'Başlamadın' };

  /* YouTube kartı: koyu kapak + konu adı + süre etiketi + altta ilerleme çizgisi; altında ders adı ve durum */
  function kart(x, alt, sec) {
    var rs = resim(x.kod), sc = sec !== undefined;
    return (sc ? '<button type="button" class="up-k' + (sec ? ' sec' : '') + '" aria-pressed="' + !!sec + '" data-sk="' + esc(x.ad) + '">' : '<a class="up-k" href="' + esc(konuAdr(x)) + '">')
      + '<span class="up-kapak">' + (rs ? '<img src="' + rs + '" alt="" loading="lazy" decoding="async" width="480" height="270"><span class="up-ort"></span>' : '') + '<small>' + esc(x.ders) + '</small><b>' + esc(buyuk(x.ad)) + '</b>'
      + (x.dk ? '<span class="up-sure">' + (sc ? '🎧 ' : '▶ ') + x.dk + ' dk</span>' : '')   /* seçicide karta basmak dersi oynatmaz, karneyi açar → ▶ yok */
      + (x.gor ? '<span class="up-cizgi"><i style="width:' + x.gor + '%"></i></span>' : '') + '</span>'
      + '<span class="up-alt">' + alt + '</span>' + (sc ? '</button>' : '</a>');
  }
  function raf(bas, acik, L, altF, tumAdr) {
    if (!L.length) return '';
    return '<section class="up-raf"><div class="up-rbas"><h3>' + esc(bas) + '</h3>' + (tumAdr ? '<a href="' + esc(tumAdr) + '">Tümü →</a>' : '') + '</div>'
      + (acik ? '<p class="up-acik">' + acik + '</p>' : '') + '<div class="up-serit">' + L.map(function (x) { return kart(x, altF(x)); }).join('') + '</div></section>';
  }
  var oranYazi = function (x) { return x.oran == null ? 'Henüz soru çözmedin' : '<b class="up-' + x.du + '">%' + x.oran + '</b> doğru · ' + ETK[x.du]; };
  var sinavYazi = function (x) { return x.donem ? x.donem + ' sınavda soruldu' : 'sınavda sorulmadı'; };

  var TUM = [], HOCA = null, SEC = null, h0 = '', DBAS = {}, DORAN = {}, KAL = null;
  /* 18.12 Cem "üçünü yap": seçili konuya (1) bu konudaki yanlışların (2) tekrar zamanı (3) 5 soruluk süreli konu sınavı.
     (1)(2) kaynak: kc_kutu — ders sayfalarının yanlış kutusu {id,konu,ders,due} (1→3→7→21 gün). ilerleme-web.js ders sayfası açılınca
     hesapla eşitler; ana sayfa yalnız BU TARAYICIDAKİ kopyayı okur. 🚫 GÖRMEZ: başka cihazda yapılıp bu tarayıcıda hiç ders sayfası
     açılmamışsa o yanlışlar (o zaman yalnız hesap özetindeki "N yanlış cevap" yazar, düğme çıkmaz).
     (1)(3) sinav-gibi.html'in kendi kipleri: ?tur=ders&sinav=smmm&ders=&konu=&adet=5 (süreli, karne) · &yanlis=1 (kutudaki o konu soruları). */
  function kutuKonu(x) {
    var L = []; try { L = JSON.parse(localStorage.getItem('kc_kutu') || '[]') || []; } catch (e) {}
    var q = nrm(x.ad), d = nrm(x.ders);
    return L.filter(function (k) { return k && nrm(k.konu) === q && (!k.ders || nrm(k.ders) === d); });
  }
  function tekrarYazi(due) {
    var g = Math.ceil((due - Date.now()) / 864e5);
    return g <= 0 ? '<b class="up-z">tekrar zamanı geldi</b>' : g === 1 ? 'sıradaki tekrar <b>yarın</b>' : 'sıradaki tekrar <b>' + g + ' gün sonra</b>';
  }
  /* 18.12 Cem "burda ne koyabiliriz ki dikkat çekelim, bu konu hakkında yanlışlarım olabilir": sağdaki ders resminin yerine KONU KARNESİ.
     (1) Sınavda yıl yıl: kanıt dosyasındaki dönemlerden yıl başına kaç sınavda soruldu (sütun) — "31'in N'i" YAZILMAZ (kural), yalnız yıllar.
     (2) Senin durumun: hesap özetinden doğru oranı + konunun soru havuzunun gördüğün payı.
     (3) Son cevapların: bu tarayıcının kc_kayit kaydından o konunun son 10 cevabı ✓/✗ (yalnız bu cihaz; hesap özeti sayı verir, sıra vermez).
     (4) Yanlış kutun: kc_kutu'daki o konu soruları + en yakın tekrar günü. */
  function sonCevaplar(x) {
    var L = []; try { L = (window.ttCalisma && ttCalisma.kayit) ? ttCalisma.kayit() : (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []); } catch (e) {}   /* 19.12 tek kaynak */
    var q = nrm(x.ad), d = nrm(x.ders);
    return L.filter(function (k) { return k && nrm(k.konu) === q && (!k.ders || nrm(k.ders) === d); }).sort(function (a, b) { return (+a.t || 0) - (+b.t || 0); }).slice(-10);
  }
  /* 18.12 Cem "üçünü yap" (Khan Academy ustalık · UWorld süre · Magoosh günlük plan):
     USTALIK (hesap özetinden; eşikler konular.html renkleriyle aynı aile): 0 Başlamadın · 1 Tanıştın (≥1 cevap) ·
       2 Öğrendin (≥5 cevap ve ≥%55) · 3 Ustalaştın (≥10 cevap, ≥%70, konunun sorularının ≥%50'si görülmüş). */
  function ustalik(x) {
    var b = x.b, c = b ? +b.cevap || 0 : 0, o = x.oran || 0;
    var sev = !c ? 0 : (c >= 10 && o >= 70 && x.gor >= 50) ? 3 : (c >= 5 && o >= 55) ? 2 : 1, ger = [];
    if (sev === 0) ger.push('ilk sorunu çöz');
    if (sev === 1) { if (c < 5) ger.push((5 - c) + ' cevap daha'); if (o < 55) ger.push('%55 doğru'); }
    if (sev === 2) { if (c < 10) ger.push((10 - c) + ' cevap daha'); if (o < 70) ger.push('%70 doğru'); if (x.gor < 50) ger.push('soruların yarısını gör'); }
    return { sev: sev, ger: ger };
  }
  var USTA = ['Başlamadın', 'Tanıştın', 'Öğrendin', 'Ustalaştın'];
  /* SÜRE: kc_kayit yalnız cevap anını (t) tutar → aynı oturumda art arda iki cevap arası (≤5 dk) = o soruya harcanan süre
     (soruyu okuma + açıklamaya bakma DAHİL). Yeterlilik'te 20 soru 45 dk → soru başına 2 dk 15 sn. Yalnız bu tarayıcı. */
  function sure(x) {
    var L = []; try { L = (window.ttCalisma && ttCalisma.kayit) ? ttCalisma.kayit() : (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []); } catch (e) {}   /* 19.12 tek kaynak */
    L = L.filter(function (k) { return k && +k.t; }).sort(function (a, b) { return a.t - b.t; });
    var q = nrm(x.ad), top = 0, n = 0;
    for (var i = 1; i < L.length; i++) { var f = L[i].t - L[i - 1].t; if (nrm(L[i].konu) === q && f > 3000 && f <= 300000) { top += f; n++; } }
    return n >= 3 ? Math.round(top / n / 1000) : null;
  }
  var dkSn = function (sn) { var d = Math.floor(sn / 60), k = sn % 60; return (d ? d + ' dk ' : '') + (k ? k + ' sn' : (d ? '' : '0 sn')); };
  function karne(x) {
    var yil = {}, y0 = 2016, y1 = 2026, i; for (i = y0; i <= y1; i++) yil[i] = 0;
    (x.sira || []).forEach(function (d) { var y = parseInt(String(d), 10); if (yil[y] != null) yil[y]++; });
    var enc = Math.max.apply(null, Object.keys(yil).map(function (k) { return yil[k]; }).concat([1]));
    var son3 = yil[y1] + yil[y1 - 1] + yil[y1 - 2];
    var u = ustalik(x);
    var h = '<div class="up-karne"><div class="up-kb">Ustalık</div><div class="up-usta" role="img" aria-label="Ustalık: ' + USTA[u.sev] + '">'
      + [1, 2, 3].map(function (i) { return '<span class="' + (u.sev >= i ? 'dolu' : '') + '">' + USTA[i] + '</span>'; }).join('') + '</div>'
      + '<p class="up-kn">' + (u.sev === 3 ? '🏆 Bu konuda ustalaştın.' : 'Sıradaki basamak <b>' + USTA[u.sev + 1] + '</b>: ' + u.ger.join(' · ') + '.') + '</p>'
      + '<div class="up-kb">Sınavda yıl yıl</div><div class="up-yil" role="img" aria-label="Yıl yıl kaç sınavda soruldu">';
    for (i = y0; i <= y1; i++) h += '<span title="' + i + ': ' + yil[i] + ' sınavda"><i style="height:' + (yil[i] ? Math.round(18 + 82 * yil[i] / enc) : 4) + '%"' + (yil[i] ? '' : ' class="bos"') + '></i><small>' + String(i).slice(2) + '</small></span>';
    h += '</div><p class="up-kn">' + (son3 ? 'Son 3 yılda <b>' + son3 + ' sınavda</b> soruldu.' : 'Son 3 yılda sorulmadı.') + '</p>';
    if (x.b && +x.b.cevap) h += '<div class="up-kb">Senin durumun</div><p class="up-kn"><b class="up-buyuk up-' + x.du + '">%' + x.oran + '</b> doğru · ' + ETK[x.du] + '</p>'
      + '<span class="up-cubuk"><i class="up-' + x.du + '" style="width:' + Math.max(3, x.gor) + '%"></i></span><p class="up-kn">Konunun <b>' + x.soru + '</b> sorusunun <b>%' + x.gor + '</b>\'ini gördün.</p>';
    else h += '<div class="up-kb">Senin durumun</div><p class="up-kn">Bu konuda henüz soru çözmedin. İlk 5 sorudan sonra burada doğru oranın çıkar.</p>';
    var ss = sure(x);
    if (ss) h += '<div class="up-kb">Soru başına süren</div><p class="up-kn"><b class="' + (ss > 135 ? 'up-z' : 'up-g') + '">' + dkSn(ss) + '</b> · sınavda soru başına <b>2 dk 15 sn</b> düşer' + (ss > 135 ? '. Hızlanman gerek.' : '.') + '</p>';
    var sc = sonCevaplar(x);
    if (sc.length) h += '<div class="up-kb">Son ' + sc.length + ' cevabın</div><div class="up-son">' + sc.map(function (c) { return c.dogru ? '<b class="d" title="doğru">✓</b>' : '<b class="y" title="yanlış">✗</b>'; }).join('') + '</div>';
    var kk = kutuKonu(x);
    if (kk.length) { var en = Math.min.apply(null, kk.map(function (k) { return +k.due || 0; }));
      h += '<a class="up-kutuk" href="' + esc(sgAdr(x, '&yanlis=1')) + '">🔁 Yanlış kutunda <b>' + kk.length + ' soru</b> · ' + tekrarYazi(en) + ' <span>Tekrar çöz →</span></a>'; }
    else if (x.b && +x.b.cevap > +x.b.dogru) h += '<p class="up-kn">Bu konuda hesabında <b>' + (x.b.cevap - x.b.dogru) + ' yanlış cevap</b> var.</p>';
    return h + '</div>';
  }
  var sgAdr = function (x, ek) { return 'sinav-gibi.html?tur=ders&sinav=smmm&ders=' + encodeURIComponent(x.ders) + '&konu=' + encodeURIComponent(x.ad) + ek; };
  function secici() {
    var x = SEC; if (!x) return '';
    var dersler = Object.keys(HAVUZ.dersler);
    var kl = TUM.filter(function (k) { return k.ders === x.ders; }).sort(function (a, b) { return (b.donem - a.donem) || a.ad.localeCompare(b.ad, 'tr'); });
    var h = '<div class="up-cipler" role="tablist" aria-label="Ders">' + dersler.map(function (d) {
      return '<button type="button" role="tab" class="up-cip' + (d === x.ders ? ' sec' : '') + '" aria-selected="' + (d === x.ders) + '" data-sd="' + esc(d) + '">' + esc(d) + (DORAN[d] && DORAN[d].oran != null ? ' <small class="up-' + DORAN[d].du + '">%' + DORAN[d].oran + '</small>' : '') + '</button>'; }).join('') + '</div>';
    h += '<div class="up-dsec">' + (DBAS[x.ders] || '') + '</div>';
    var konuAlt = function (k) { return (k.du === 'b' ? '<span class="up-et2 up-eb">Başlamadın</span>' : '<span class="up-et2 up-e' + k.du + '">' + ETK[k.du] + (k.oran != null ? ' %' + k.oran : '') + '</span>') + ' · ' + sinavYazi(k); };
    h += '<p class="up-ksira">Konular · sınavda en çok çıkan önce</p><div class="up-serit up-kserit" aria-label="Konular">' + kl.map(function (k) { return kart(k, konuAlt(k), k === x); }).join('') + '</div>';
    var neden = x.du === 'z' || x.du === 'o' || x.du === 'g' ? 'Doğru oranın <b class="up-' + x.du + '">%' + x.oran + '</b> · ' + ETK[x.du] + '. '
      : x.du === 'a' ? 'Bu konuda ' + (+x.b.cevap) + ' soru çözdün, renk için en az 5 gerek. ' : 'Bu konudan henüz soru çözmedin. ';
    h += '<div class="up-hero up-hero-k">' + karne(x) + '<div class="up-hero-sol">'
      + '<span class="up-et">' + (x === HOCA ? 'Nöbetçi diyor ki: sıradaki adımın · ' : '') + esc(x.ders) + '</span><h2>' + esc(buyuk(x.ad)) + '</h2>'
      + '<p>' + neden + (x.donem ? '🎯 2016\'dan bu yana Yeterlilik\'te <b>' + x.donem + ' sınavda</b> soruldu · en son ' + esc(x.son) + '.' : 'Sınavda henüz sorulmadı.') + '</p>'
      + (x.bas.length ? '<p class="up-bas">Anlatımda: ' + x.bas.slice(0, 5).map(esc).join(' · ') + '</p>' : '')
      + '<div class="up-dug">' + (x.dk ? '<a class="up-b ana" href="' + esc(konuAdr(x)) + '">▶ Konu anlatımı · ' + x.dk + ' dk</a>' : '')
      + '<a class="up-b' + (x.dk ? '' : ' ana') + '" href="' + esc(cozAdr(x)) + '">✏️ ' + Math.min(10, x.soru) + ' soru çöz</a>'
      + (kutuKonu(x).length ? '<a class="up-b" href="' + esc(sgAdr(x, '&yanlis=1')) + '">🔁 Yanlışlarını tekrar çöz (' + kutuKonu(x).length + ')</a>' : '')
      + (x.soru >= 5 ? '<a class="up-b" href="' + esc(sgAdr(x, '&adet=5')) + '">⏱️ 5 soruluk konu sınavı · 5 dk</a>' : '')
      + (x.donem ? '<a class="up-b" href="' + esc(konuAdr(x)) + '#sinavda">🎯 Sınavda nasıl soruldu</a>' : '') + '</div></div></div>';
    return h;
  }
  kok.addEventListener('click', function (e) {
    var pk = e.target.closest && e.target.closest('[data-pk]');
    if (pk) { var pd = pk.getAttribute('data-sd'), pa = pk.getAttribute('data-pk'); SEC = TUM.filter(function (x) { return x.ders === pd && x.ad === pa; })[0] || SEC;
      $('upSec').innerHTML = secici(); $('upSec').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    var d = e.target.closest && e.target.closest('[data-sd]'), k = e.target.closest && e.target.closest('[data-sk]');
    if (!d && !k) return;
    if (d) { var ad = d.getAttribute('data-sd'), y = TUM.filter(function (x) { return x.ders === ad; });
      SEC = (HOCA && HOCA.ders === ad) ? HOCA : y.slice().sort(function (a, b) { var w = { z: 0, o: 1, a: 2, b: 3, g: 4 }; return (w[a.du] - w[b.du]) || (b.donem - a.donem); })[0] || SEC; }
    else { var ka = k.getAttribute('data-sk'); SEC = TUM.filter(function (x) { return x.ders === SEC.ders && x.ad === ka; })[0] || SEC; }
    $('upSec').innerHTML = secici();
    var s1 = $('upSec').querySelector('.up-k.sec'); if (s1 && s1.scrollIntoView) s1.scrollIntoView({ block: 'nearest', inline: 'center' });
  });

  /* GÜNLÜK PLAN (Magoosh/Kaplan kalıbı): sıradaki Yeterlilik sınavına kalan gün + "bugün şu konular".
     Kaynak: TÜRMOB 2027 Yılı Sınav Takvimi (resmî PDF, 18.12.2026 okundu): SMMM 1. dönem 20 Mart 2027 · 2. dönem 24 Temmuz 2027 ·
     3. dönem 13 Kasım 2027. Takvim "güncel gelişmelere göre yenilenebilir" diyor → değişirse BURASI ve veri/sinav-takvimi.json birlikte.
     Kalan iş = sınavda sorulmuş ve henüz Ustalaşmadığın konular; günlük konu = kalan iş / kalan gün (en az 1, en çok 4).
     Bugünün konuları = Nöbetçi puanıyla (sınav sayısı × eksiklik) en öndekiler — sıradaki adımla aynı sıra. */
  var SINAVLAR = [['2027-03-20', '20 Mart 2027', '2027/1'], ['2027-07-24', '24 Temmuz 2027', '2027/2'], ['2027-11-13', '13 Kasım 2027', '2027/3']];
  function plan(L, puan) {
    var bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    var s = SINAVLAR.filter(function (z) { return new Date(z[0] + 'T00:00:00') >= bugun; })[0]; if (!s) return '';
    var gun = Math.round((new Date(s[0] + 'T00:00:00') - bugun) / 864e5);
    var kalan = L.filter(function (x) { return x.donem > 0 && ustalik(x).sev < 3; });
    var gunluk = Math.max(1, Math.min(4, Math.ceil(kalan.length / Math.max(1, gun))));
    var gd = {}, bugunL = kalan.filter(function (x) { return puan(x) > 0 && x !== KAL; }).sort(function (a, b) { return puan(b) - puan(a); })
      .filter(function (x) { if (gd[x.ders]) return false; gd[x.ders] = 1; return true; }).slice(0, gunluk);   /* 19.12: Bugün'ün konuları farklı derslerden (hepsi tek dersten geliyordu) */
    var usta = L.filter(function (x) { return x.donem > 0; }).length - kalan.length;
    return '<section class="up-plan" aria-label="Günlük plan"><div class="up-pgun"><b>' + gun + '</b><span>gün</span></div><div class="up-pic">'
      + '<div class="up-pbas">Yeterlilik ' + s[2] + ' · ' + s[1] + '</div>'
      + '<p>Sınavda sorulmuş <b>' + (kalan.length + usta) + '</b> konunun <b>' + usta + '</b>\'inde ustalaştın. Yetişmek için her gün <b>' + gunluk + ' konu</b>.</p>'
      + '<div class="up-pl">' + (KAL ? '<button type="button" class="up-pk up-pkal" data-sd="' + esc(KAL.ders) + '" data-pk="' + esc(KAL.ad) + '"><small>▶ Kaldığın yer</small>' + esc(buyuk(KAL.ad)) + '<em>' + esc(KAL.ders) + ' · ' + USTA[ustalik(KAL).sev] + '</em></button>' : '') + bugunL.map(function (x, i) { return '<button type="button" class="up-pk" data-sd="' + esc(x.ders) + '" data-pk="' + esc(x.ad) + '"><small>Bugün ' + (i + 1) + '</small>' + esc(buyuk(x.ad)) + '<em>' + esc(x.ders) + ' · ' + USTA[ustalik(x).sev] + '</em></button>'; }).join('') + '</div></div></section>';
  }

  function ciz() {
    if (!GIRIS || !HAVUZ || secili() !== 'yeterlilik') { kok.hidden = true; document.body.classList.remove('uye-pano-acik'); return; }
    var L = konular();
    var cevapli = L.filter(function (x) { return x.b && +x.b.cevap; });
    /* 1. sıradaki adım — konular.html "Nöbetçi diyor ki" ile aynı ağırlık: sınav sayısı × eksiklik */
    var puan = function (x) { if (x.du === 'z') return x.donem * (1 - (x.oran || 0) / 100) * 1.5; if (x.du === 'b') return x.donem * 0.9; if (x.du === 'a') return x.donem * 0.7; if (x.du === 'o') return x.donem * 0.5; return 0; };
    var hoca = L.filter(function (x) { return x.donem > 0 && puan(x) > 0; }).sort(function (a, b) { return puan(b) - puan(a); })[0];
    /* 1. 18.12 Cem "yukarıdan niye seçtirmiyoruz: hangi ders, hangi konu, konu anlatımı mı soru çözümü mü, yanında sınavda en çok çıkan":
       SEÇİCİ (Netflix/YouTube çip satırı) — üstte ders çipleri, altında o dersin konuları (sınavda en çok çıkan önce, renk = senin durumun),
       seçili konunun kartı: ▶ konu anlatımı · ✏️ 10 soru · 🎯 sınavda nasıl soruldu. Açılışta seçili konu = Nöbetçi'nin sıradaki adımı. */
    TUM = L; HOCA = hoca;
    SEC = (SEC && L.filter(function (x) { return x.ders === SEC.ders && x.ad === SEC.ad; })[0]) || hoca || L[0];   /* yeniden çizimde eski nesne kalmasın: seçili kart işaretli görünsün */
    /* 18.12 Cem "kaldığın yerle ders ders aynı şey mi, tekrarlayanları incele": aynı konu 4 yerde çıkıyordu (Bugün · seçici çipi ·
       Kaldığın yerden devam şeridi · Ders ders şeridi). TEK YER: ders çipi (oranıyla) → o dersin özeti → resimli konu kartları →
       seçilen konunun karnesi. "Kaldığın yerden devam" şeridi yerine Bugün kutusunda tek "▶ Kaldığın yer" kartı (Netflix'te en üstteki). */
    KAL = cevapli.filter(function (x) { return x.b.son; }).sort(function (a, b) { return String(b.b.son).localeCompare(String(a.b.son)); })[0] || null;
    h0 = plan(L, puan);
    var h = '';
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
      DORAN[dAd] = { oran: oran, du: du };
      DBAS[dAd] = '<a class="up-dbas" href="konular.html?ders=' + esc(kod) + '"><span class="up-dad">' + esc(dAd) + '</span>'
        + '<span class="up-dtum">' + kl.length + ' konunun hepsi →</span>'
        + '<span class="up-cubuk" title="Doğru oranı">' + (oran == null ? '' : '<i class="up-' + du + '" style="width:' + Math.max(3, oran) + '%"></i>') + '</span>'
        + '<span class="up-dsay">' + (oran == null ? 'Bu dersten henüz soru çözmedin' : '<b>%' + oran + '</b> doğru · soruların %' + gor + '\'ini gördün' + (zz ? ' · <span class="up-z">' + zz + ' zayıf konu</span>' : '') + (gg ? ' · <span class="up-g">' + gg + ' güçlü konu</span>' : '')) + '</span></a>'
;
      return '';
    }).join('');
    h = h0 + '<section class="up-sec" id="upSec" aria-label="Ders ve konu seç">' + secici() + '</section>';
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
