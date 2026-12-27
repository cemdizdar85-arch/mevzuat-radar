/* uygulama-sinavlar.js — "SINAVLAR" SEKMESİ (26.09.2026, Cem "kur")
 *
 * Üç görünüm, sekme içinde (Android geri tuşu geri götürür: history.pushState + popstate):
 *   liste    sınav kartları alt alta (SGS · Yeterlilik · KGK; yeni sınav = bir kart daha). Seçim zorunlu DEĞİL;
 *            ilk açılışta seçilen sınav en üstte.
 *   kisa     kısa sınav seçimi (10 / 20 soru) → açık derslerden birinin sayfası ?karma=kisa ile (uygulama-karma.js).
 *   sinav    sınavın içi: ÜCRETSİZ DENE (açık) + dört çalışma yolu — Ders ders çöz · Kısa sınav · En çok çıkanlar ·
 *            Sınav gibi. Cem 26.09: "bunların hepsi kilitli olacak". Paketi olmayana kilitli görünür, altında TEK
 *            "Kilidi aç" düğmesi. Henüz kurulmamış yollar "yakında" diye yazar (kilit açılınca boş çıkmasın diye).
 *   dersler  ders listesi: hesapta açık dersler (#ana, uygulama.js çizer; burada sınava süzülür) + kilitli dersler
 *            + kasaya taşınmamışlar. Soru SAYISI yazılmaz (Cem 26.09: derlemedeki sayı kasadan geride kalıyor).
 * KGK uygulamada henüz yok → kartı "hazırlanıyor".
 *
 * APPLE KURALI: iPhone'da satış kapalıyken (katalog iosSatis false) fiyat, satın alma çağrısı, dış satış
 * bağlantısı GÖSTERİLMEZ. KAPI-SATIS (hazirla.js) sitenin satış düğmesi metinlerini yasaklar.
 * BU DOSYA ŞUNU YAPMAZ: paket okumaz (uygulama.js 'tt-durum' olayıyla bildirir) · satın alma yapmaz (magaza.js).
 */
(function () {
  var K = window.TT_KATALOG || {}, IL = window.TTIlerleme;
  var SINAVLAR = [
    { id: 'sgs', ad: 'SGS · Staja Giriş', kisa: 'SGS', mono: 'SGS' },
    { id: 'yeterlilik', ad: 'SMMM Yeterlilik', kisa: 'Yeterlilik', mono: 'YET' },
    { id: 'kgk', ad: 'KGK Bağımsız Denetçilik', kisa: 'KGK', mono: 'KGK' }
  ];
  /* sınav içi çalışma yolları; hazir:false olanın arkası henüz kurulmadı */
  var YOLLAR = [
    { id: 'dersler', ad: 'Ders ders çöz', alt: 'Kaldığın sorudan devam', ikon: 'kitap', renk: 'mavi', hazir: true },
    { id: 'kisa', ad: 'Kısa sınav', alt: '10 ya da 20 soru, süreli', ikon: 'simsek', renk: 'amber', hazir: true },
    { id: 'cok', ad: 'En çok çıkanlar', alt: 'En çok sorulan konular', ikon: 'alev', renk: 'kizil', hazir: true },
    { id: 'deneme', ad: 'Sınav gibi', alt: 'Gerçek süre, tam deneme', ikon: 'kupa', renk: 'mor', hazir: false }
  ];
  var ANAHTAR = 'tt_uyg_sinavgor';
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(ad, sinif) { return '<svg class="ik' + (sinif ? ' ' + sinif : '') + '" aria-hidden="true"><use href="#i-' + ad + '"/></svg>'; }
  var OK = ik('ok', 'ok');
  function sayi(n) { return Number(n).toLocaleString('tr-TR'); }
  function platform() { return (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web'; }
  function yerel() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  /* bu cihazda uygulama içi satış olabilir mi (magaza.js satisAcik ile aynı kural) */
  function satisMumkun() { return yerel() && (platform() === 'android' || (platform() === 'ios' && K.iosSatis === true)); }
  function durum() { return window.TT_DURUM || { girisli: false, acik: [] }; }
  /* 09.10 Apple 2.1 ("How do users unlock exams?"): iPhone'da satış kapalıyken (B1) açılamayan içerik
     GÖSTERİLMEZ — kilitli çalışma yolları, kilit bandı, "paketinde yok", ders sayısı yok; yalnız ücretsiz sorular. */
  function yalnizUcretsiz() { return !!(window.TT && window.TT.yalnizUcretsiz && window.TT.yalnizUcretsiz()); }

  /* katalogdan sınav özeti — sayılar YALNIZ katalogdan (uydurma yok) */
  function ozet(s) {
    var paket = (K.paket || []).filter(function (d) { return d.sinav === s; });
    var yakin = (K.yakinda || []).filter(function (d) { return d.sinav === s; });
    var ucr = (K.ucretsiz || []).filter(function (d) { return d.sinav === s; })[0] || null;
    var acik = (durum().acik || []).filter(function (y) { return paket.some(function (d) { return d.yol === y; }); });
    var soru = paket.reduce(function (a, d) { return a + (d.adet || 0); }, 0);
    return { paket: paket, yakin: yakin, ucr: ucr, acik: acik, soru: soru, var_: paket.length + yakin.length > 0 || !!ucr };
  }
  function sinavAd(s) { return (SINAVLAR.filter(function (x) { return x.id === s; })[0] || {}).ad || s; }

  var st = document.createElement('style');
  st.textContent = [
    '#ana.gizle,#kilitli.gizle{display:none!important}',
    '#sinavUst .geri{display:inline-flex;align-items:center;gap:4px;margin:0 0 4px -6px;padding:6px;background:none;border:0;color:var(--soluk);font:500 14px/1 inherit}',
    '#sinavUst .geri svg{width:16px;height:16px;transform:scaleX(-1)}',
    '#sinavUst .alt1{color:var(--soluk);margin:4px 0 0;font-size:14px}',
    '.etiketK{flex:none;font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--soluk);border:1px solid var(--cizgi2);border-radius:4px;padding:3px 6px}',
    '.etiketK.acik{color:var(--yazi);border-color:var(--yazi)}',
    '#kilitli .not,#sinavUst .not{font-size:13px;color:var(--soluk);margin:12px 0 0}',
    '#kilitli .ana,#sinavUst .ana{margin-top:14px}'
  ].join('\n');
  document.head.appendChild(st);

  /* görünüm durumu: { g: 'liste'|'sinav'|'dersler', s: sınav } */
  /* 26.09 Cem "bütün sınavları görmesin": sekme doğrudan SEÇİLİ sınavın içiyle açılır; liste yalnız "Sınavı değiştir"de */
  var gor = { g: 'sinav', s: null };
  try { var eski = JSON.parse(sessionStorage.getItem(ANAHTAR) || 'null'); if (eski && eski.g) gor = eski; } catch (e) {}
  function git(g, s, gecmis) {
    gor = { g: g, s: s || null };
    try { sessionStorage.setItem(ANAHTAR, JSON.stringify(gor)); } catch (e) {}
    if (gecmis) try { history.pushState({ ttSinav: gor }, ''); } catch (e) {}
    if (s && s !== 'kgk' && IL && IL.veri().ayar.sinav !== s) { IL.ayarYaz({ sinav: s }); try { document.dispatchEvent(new CustomEvent('tt-sinav', { detail: s })); } catch (e) {} }
    ciz(); window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', function (e) {
    var g = e.state && e.state.ttSinav;
    gor = g || { g: 'liste', s: null };
    try { sessionStorage.setItem(ANAHTAR, JSON.stringify(gor)); } catch (x) {}
    ciz();
  });

  function kilitAc() {
    var D = durum();
    if (!window.TTSekme) return;
    if (!D.girisli) { if (window.TTGiris) window.TTGiris.ac('uye'); else window.TTSekme.sec('hesap', 'giris'); }
    else if (satisMumkun() && window.TTMagaza) { if (!(window.TTOdeme && window.TTOdeme.ac(gor.s))) window.TTSekme.sec('hesap', 'paketler'); }
  }
  /* paketi olmayanın kilit altındaki tek düğme + açıklama */
  /* 27.09: kilit anlatımı düz yazı değil, düğmeli kart */
  function kilitBandi() {
    var D = durum(), dugme, yazi;
    if (!D.girisli) { dugme = 'Ücretsiz üye ol'; yazi = 'Üye ol ya da hesabınla giriş yap; paketin varsa bütün yollar açılır.'; }
    else if (satisMumkun() && window.TTMagaza) { dugme = 'Kilidi aç'; yazi = 'Tam paketle ders ders çözme, kısa sınav ve en çok çıkanlar açılır.'; }
    else return '<div class="kilitBant"><span class="kbIk">' + ik('kilit') + '</span><span class="kbYazi"><b>Paketinde yok</b>Bu sınav hesabındaki pakette değil.</span></div>';
    return '<div class="kilitBant"><span class="kbIk">' + ik('kilit') + '</span><span class="kbYazi"><b>Tam paket kilitli</b>' + yazi + '</span>' +
      '<button type="button" class="ana" data-kilitac="1">' + dugme + '</button></div>';
  }
  function kilitDugmesi() {
    var D = durum();
    if (!D.girisli) return '<button type="button" class="ana" data-kilitac="1">Kilidi aç</button>' +
      '<p class="not">Önce ücretsiz üye ol ya da hesabınla giriş yap; paketin varsa kilitler burada açılır.' +
      (satisMumkun() ? ' Paketin yoksa üye olduktan sonra uygulamadan alabilirsin.' : '') + '</p>';
    if (satisMumkun() && window.TTMagaza) return '<button type="button" class="ana" data-kilitac="1">Kilidi aç</button>';
    return '<p class="not">Bu sınav hesabındaki pakette yok.</p>';
  }

  function listeCiz() {
    var sec = IL ? IL.veri().ayar.sinav : null;
    var sira = SINAVLAR.slice().sort(function (a, b) { return (b.id === sec) - (a.id === sec); });
    var RADAR = '<svg class="radar" viewBox="0 0 200 200" aria-hidden="true"><circle cx="200" cy="0" r="70"/><circle cx="200" cy="0" r="125"/><circle cx="200" cy="0" r="180"/></svg>';
    var h = '<h1>Sınavlar</h1><p class="alt1">Sınavını seç: ücretsiz dene, ders ders çöz, kısa sınav, en çok çıkanlar.</p><div style="margin-top:8px">';
    sira.forEach(function (x) {
      var o = ozet(x.id), etk, alt;
      if (!o.var_) { etk = '<span class="etiketK">Hazırlanıyor</span>'; alt = 'Uygulamada henüz yok'; }
      else if (yalnizUcretsiz()) { etk = ''; alt = o.ucr ? sayi(o.ucr.adet || 30) + ' ücretsiz soru' : 'Uygulamada henüz yok'; }
      else {
        etk = o.acik.length ? '<span class="etiketK acik">Paketin açık</span>' : '';
        alt = (o.ucr ? sayi(o.ucr.adet || 30) + ' soru ücretsiz' : '') + (o.paket.length ? ' · ' + (o.paket.length + o.yakin.length) + ' ders' : '');
      }
      h += '<button type="button" class="sinavKart" data-s="' + x.id + '"' + (o.var_ ? '' : ' disabled') + '>' + RADAR + '<span class="mono">' + x.mono + '</span>' +
        '<span class="ad">' + esc(x.ad) + '<small>' + esc(alt) + '</small></span>' + etk + (o.var_ ? OK : '') + '</button>';
    });
    h += '</div>';
    $('sinavUst').innerHTML = h;
    [].forEach.call($('sinavUst').querySelectorAll('[data-s]'), function (b) { b.onclick = function () { git('sinav', b.dataset.s, true); }; });
  }

  function geriDugmesi(yazi) { return '<button type="button" class="geri" data-geri="1">' + ik('ok') + esc(yazi) + '</button>'; }

  function sinavCiz(s) {
    var o = ozet(s), acik = o.acik.length > 0, yu = yalnizUcretsiz();
    /* 27.09 Cem "A4 kâğıdı, ayarlar listesi gibi": başlığın altında sınav KAPSÜLÜ (altı çizili bağlantı değil) */
    var h = '<div class="bant yalin"><h1>' + esc(sinavAd(s)) + '</h1>' +
      '<button type="button" class="hap" data-degistir="1">' + (o.paket.length && !yu ? (o.paket.length + o.yakin.length) + ' ders · ' : '') +
      'Sınavı değiştir' + ik('ok').replace('class="ik"', 'class="ik asagi"') + '</button></div>';

    /* ücretsiz: ilerleme çubuklu kart (düz satır değil) */
    h += '<span class="etk" style="margin-top:26px">' + (yu ? 'Sorular' : 'Ücretsiz dene') + '</span>';
    if (o.ucr) {
      var r = IL ? IL.dersSonucu(o.ucr.yol) : { ok: 0, yan: 0 }, n = r.ok + r.yan, top = o.ucr.adet || 30;
      h += '<a class="ilerKart" href="' + esc(o.ucr.yol) + '"><span class="iUst"><span class="iAd">Örnek sorular<small>' + sayi(top) +
        ' soru · ücretsiz</small></span><span class="iDugme">' + (n ? 'Devam et' : 'Başla') + ik('ok') + '</span></span>' +
        '<span class="iCubuk"><i style="width:' + Math.min(100, Math.round(n / top * 100)) + '%"></i></span>' +
        '<span class="iAlt">' + n + ' / ' + top + ' soru çözüldü</span></a>';
    } else h += '<div class="kart bosDurum">Bu sınav için ücretsiz soru henüz yok.</div>';
    /* 09.10 (Cem "1.8 seviyesini koy · siteye aynıları olsun"): sitedeki 30 soruluk seviye testi uygulamada — seviye-testi.html
       derlemede gömülür (hazirla.js 2b, köprü uygulama-sayfa.js). Ücretsiz içerik: kilitsiz, iPhone'da da görünür. */
    /* 27.10 Cem ("bütün 30 soru bağlantılarını 5 örnek soruya çevir"): 30 soru kartı kalktı; ücretsiz yol yukarıdaki "Örnek sorular" kartı */
    if (false && s !== 'kgk' && sayfaVar('seviye-testi.html')) {
      h += '<a class="ilerKart" href="seviye-testi.html' + (s === 'yeterlilik' ? '?sinav=yeterlilik' : '') + '"><span class="iUst"><span class="iAd">30 soruda seviyeni ölç<small>' +
        'Geçme ihtimalin ve ders ders karnen · 20 dakika</small></span><span class="iDugme">Başla' + ik('ok') + '</span></span></a>';
    }
    /* 09.10 1.8.1 canlı deneme (sitedeki canli-deneme.html): ücretsiz, herkes aynı anda; sayfa sıradaki denemeyi kendisi okur */
    if (s !== 'kgk' && sayfaVar('canli-deneme.html')) {
      h += '<a class="ilerKart" href="canli-deneme.html"><span class="iUst"><span class="iAd">Sınav provası<small>' +
        'Herkesle aynı anda, sınav saatinde · ücretsiz</small></span><span class="iDugme">Aç' + ik('ok') + '</span></span></a>';
    }
    /* 27.12 1.9.4 konu dersleri (sitedeki konular.html + konu.html): liste herkese açık, işaretli ders ücretsiz, kalanı pakette */
    if (!yu && s !== 'kgk' && sayfaVar('konular.html')) {
      h += '<a class="ilerKart" href="konular.html' + (s === 'sgs' ? '?sinav=sgs' : '') + '"><span class="iUst"><span class="iAd">Sesli konu dersleri<small>' +
        (acik ? 'Konunu seç; Nöbetçi tahtada çizerek anlatsın' : 'Tahtada çizerek anlatım · bir konu ücretsiz') + '</small></span><span class="iDugme">Aç' + ik('ok') + '</span></span></a>';
    }
    if (yu) { $('sinavUst').innerHTML = h; return; }

    /* çalışma yolları: 2×2 kart ızgarası, her yolun kendi renkli ikonu; kilit ve "yakında" köşe rozeti */
    /* 09.10 1.8.1 "Sınav gibi" = sitedeki sinav-gibi.html (130 soru, 165 dk; yalnız SGS setleri var) */
    var denemeVar = s === 'sgs' && sayfaVar('sinav-gibi.html');
    h += '<span class="etk">Çalışma</span><div class="bento">';
    YOLLAR.forEach(function (y) {
      if (y.id === 'deneme') y = { id: y.id, ad: y.ad, alt: denemeVar ? '130 soru, 165 dakika' : y.alt, ikon: y.ikon, renk: y.renk, hazir: denemeVar };
      var kilitli = !acik, gidilir = y.hazir && (y.id === 'dersler' || !kilitli);
      h += '<button type="button" class="bKart ' + y.renk + (y.hazir ? '' : ' yakinda') + '" data-yol="' + y.id + '"' + (gidilir || kilitli ? '' : ' disabled') + '>' +
        '<span class="bIk">' + ik(y.ikon) + '</span>' +
        (!y.hazir ? '<span class="bRozet">Yakında</span>' : kilitli ? '<span class="bRozet kilitR">' + ik('kilit') + '</span>' : '') +
        '<b>' + esc(y.ad) + '</b><small>' + esc(y.alt) + '</small></button>';
    });
    h += '</div>';
    /* 09.10 1.8.1 (sitenin ana sayfasıyla aynı): 20 konu denemesi (pakette) · konu listesi + Yanlışlarım (ücretsiz).
       iPhone'da satış kapalıyken buraya gelinmez (yukarıdaki yu dönüşü): kilitli/pakete çağıran öğe çizilmez. */
    var konuSayfa = 'en-cok-cikan-konular-' + (s === 'yeterlilik' ? 'yeterlilik' : 'sgs') + '.html';
    h += '<div class="satirlar" style="margin-top:14px">';
    /* 31.10 1.9.1: Son 20 Gün denemeleri (son-20-gun.html; SGS 1 Kasım, Yeterlilik 8 Kasım). Erişimi sayfa sunucudan okur
       (s20_erisim: "Sadece 7 Deneme" alan da açılır, uygulamada paketsiz görünse bile) → satır kilitsiz. */
    /* 24.11 Cem: SGS Son 20 Gün kapandı (sınav 21 Kasım) → SGS'de satır yok */
    if (s !== 'kgk' && sayfaVar('son-20-gun.html') && Date.now() < Date.parse(s === 'yeterlilik' ? '2026-11-29T00:00:00+03:00' : '2026-11-22T00:00:00+03:00')) {
      var yetS = s === 'yeterlilik', acT = Date.parse(yetS ? '2026-11-08T00:00:00+03:00' : '2026-11-01T00:00:00+03:00');
      h += '<a class="srt" href="son-20-gun.html' + (yetS ? '?sinav=yeterlilik' : '') + '">' + ik('takvim') + '<span class="ad">Son 20 Gün denemeleri<small>' +
        (Date.now() < acT ? (yetS ? '8' : '1') + ' Kasım\'da açılıyor · takvimin hazır' : (yetS ? 'Ders ders denemeler' : '7 deneme') + ', çalışma görevleri, takvimin') + '</small></span>' + OK + '</a>';
    }
    if (sayfaVar('sinav-gibi.html')) {
      h += '<button type="button" class="srt" data-yol="sik">' + ik('alev') + '<span class="ad">En çok sorulan 20 konu denemesi<small>40 soru, 50 dakika' +
        (acik ? '' : ' · pakette') + '</small></span>' + (acik ? OK : ik('kilit', 'ok')) + '</button>';
    }
    if (sayfaVar(konuSayfa)) h += '<a class="srt" href="' + konuSayfa + '">' + ik('kitap') + '<span class="ad">En çok çıkan konular<small>Son 10 yılın listesi · ücretsiz</small></span>' + OK + '</a>';
    if (sayfaVar('yanlislarim.html')) h += '<a class="srt" href="yanlislarim.html">' + ik('tekrar') + '<span class="ad">Yanlışlarım<small>1 gün sonra yeniden, bildikçe 3, 7, 21 gün sonra son tur</small></span>' + OK + '</a>';
    h += '</div>';
    if (!acik) h += kilitBandi();
    $('sinavUst').innerHTML = h;
    [].forEach.call($('sinavUst').querySelectorAll('[data-yol]'), function (b) {
      b.onclick = function () {
        if (b.dataset.yol === 'dersler') return git('dersler', s, true);
        if (!acik) return kilitAc();
        /* kısa sınav / en çok çıkanlar: açık derslerden birinin sayfası kabuk olur (uygulama-karma.js) */
        var kabuk = o.acik[0];
        if (b.dataset.yol === 'kisa') return git('kisa', s, true);
        if (b.dataset.yol === 'cok' && kabuk) location.href = kabuk + '?karma=cok&n=20';
        if (b.dataset.yol === 'deneme' && denemeVar) location.href = 'sinav-gibi.html';
        if (b.dataset.yol === 'sik') location.href = 'sinav-gibi.html?tur=sik' + (s === 'yeterlilik' ? '&sinav=smmm' : '');
      };
    });
  }
  function sayfaVar(y) { return (K.sayfalar || []).indexOf(y) >= 0; }

  /* kısa sınav: 10 ya da 20 soru; soru başına 90 sn */
  function kisaCiz(s) {
    var o = ozet(s);
    if (!o.acik.length) return sinavCiz(s);
    var h = '<div class="bant">' + geriDugmesi(sinavAd(s)) + '<h1>Kısa sınav</h1><p class="alt1">Paketindeki derslerden karışık sorular. Süre biter ya da hepsini cevaplarsan ders ders karnen çıkar.</p></div>' +
      '<div class="satirlar" style="margin-top:20px">';
    [10, 20].forEach(function (n) {
      h += '<a class="srt" href="' + esc(o.acik[0]) + '?karma=kisa&n=' + n + '">' + ik('bugun') + '<span class="ad">' + n + ' soru<small>' +
        (n * 1.5) + ' dakika</small></span>' + OK + '</a>';
    });
    $('sinavUst').innerHTML = h + '</div>';
  }

  function derslerCiz(s) {
    var o = ozet(s), D = durum();
    $('sinavUst').innerHTML = '<div class="bant yalin">' + geriDugmesi(sinavAd(s)) + '<h1>Ders ders çöz</h1></div>';
    /* açık dersler: seçili sınava süz */
    var gorunen = 0;
    [].forEach.call($('liste').children, function (a) {
      var sn = a.getAttribute && a.getAttribute('data-sinav');
      if (sn === null) return;   // "okunuyor…" gibi durum satırı
      a.hidden = sn !== s; if (!a.hidden) gorunen++;
    });
    var durumSatiri = [].some.call($('liste').children, function (a) { return !a.hasAttribute('data-sinav'); });
    $('ana').classList.toggle('gizle', !gorunen && !durumSatiri);

    var kl = $('kilitli');
    if (D.acik === null) { kl.innerHTML = ''; kl.classList.add('gizle'); return; }
    var kilitli = o.paket.filter(function (d) { return o.acik.indexOf(d.yol) < 0; });
    if (!kilitli.length && !o.yakin.length) { kl.innerHTML = ''; kl.classList.add('gizle'); return; }
    kl.classList.remove('gizle');
    var k = '<span class="etk">' + (o.acik.length ? 'Paketinde olmayanlar' : 'Tam paket') + '</span><div class="satirlar">';
    kilitli.forEach(function (d) {
      k += '<button type="button" class="srt kilit" data-kilitac="1">' + ik('kilit') + '<span class="ad">' + esc(d.baslik) +
        '<small>Pakette</small></span>' + OK + '</button>';
    });
    o.yakin.forEach(function (d) {
      k += '<div class="srt kilit">' + ik('kilit') + '<span class="ad">' + esc(d.baslik) + '<small>Hazırlanıyor</small></span></div>';
    });
    k += '</div>';
    if (kilitli.length) k += kilitDugmesi();
    kl.innerHTML = k;
  }

  function ciz() {
    /* görünüm her zaman seçili sınavda; eski "liste" durumu sınavın içine döner */
    var g = gor.g === 'liste' ? 'sinav' : gor.g, s = (IL && IL.veri().ayar.sinav) === 'sgs' ? 'sgs' : 'yeterlilik';
    if (yalnizUcretsiz() && (g === 'dersler' || g === 'kisa')) g = 'sinav';   // iPhone B1: kilitli görünümlere yol yok
    gor.s = s;
    document.body.setAttribute('data-sinavgor', g);
    if (g !== 'dersler') { $('ana').classList.add('gizle'); $('kilitli').classList.add('gizle'); }
    if (g === 'liste') listeCiz(); else if (g === 'sinav') sinavCiz(s); else if (g === 'kisa') kisaCiz(s); else derslerCiz(s);
    [].forEach.call(document.querySelectorAll('#sinavUst [data-geri]'), function (b) {
      b.onclick = function () { if (history.state && history.state.ttSinav) history.back(); else git('sinav', gor.s, false); };
    });
    [].forEach.call(document.querySelectorAll('#sinavUst [data-degistir]'), function (b) { b.onclick = function () { if (window.TTSinavSec) window.TTSinavSec.ac(); }; });
    [].forEach.call(document.querySelectorAll('#sinavUst [data-kilitac],#kilitli [data-kilitac]'), function (b) { b.onclick = kilitAc; });
  }

  /* soru sayfaları (katalogsuz) ara karnede gerçek paket büyüklüğünü yazsın diye */
  try {
    var po = {};
    SINAVLAR.forEach(function (x) { var o = ozet(x.id); if (o.paket.length) po[x.id] = { ders: o.paket.length + o.yakin.length }; });
    localStorage.setItem('tt_uyg_paket_ozet', JSON.stringify(po));
  } catch (e) {}

  ciz();
  document.addEventListener('tt-durum', ciz);
  document.addEventListener('tt-sinav', function () { gor = { g: 'sinav', s: null }; try { sessionStorage.setItem(ANAHTAR, JSON.stringify(gor)); } catch (e) {} ciz(); });
  try { new MutationObserver(function () { if (gor.g === 'dersler') ciz(); }).observe($('liste'), { childList: true }); } catch (e) {}
  window.addEventListener('pageshow', ciz);
  /* dışarıdan: TTSinavlar.ac('sgs') → o sınavın içi; ac() → liste */
  window.TTSinavlar = {
    ciz: ciz,
    secili: function () { return (IL && IL.veri().ayar.sinav) || 'yeterlilik'; },
    ac: function (s) {
      if (window.TTSekme) window.TTSekme.sec('sinav');
      if (s && IL && s !== 'kgk' && IL.veri().ayar.sinav !== s) IL.ayarYaz({ sinav: s });
      git('sinav', null, false);
    },
    ozet: ozet
  };
})();
