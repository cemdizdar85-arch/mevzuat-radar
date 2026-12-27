/* ilerleme-web.js — SİTEDE "KALDIĞIN YERDEN DEVAM" + HESABA EŞİTLEME (29.09.2026, Cem "1.2.3" madde 3)
 *
 * Sorun (ölçüldü 29.09): web Kaydır-Çöz sayfaları ilerlemeyi yalnız o tarayıcıda tutuyordu (kc_* anahtarları)
 * ve kaldığın kartı hiç yazmıyordu; telefonda başlayan bilgisayarda devam edemiyordu. Uygulama ise aynı işi
 * mobil/uygulama/ilerleme.js ile hesaba (public.ogrenci_ilerleme) yazıyordu.
 * Bu dosya AYNI kaydı sitede kullanır: tek kaynak mobil/uygulama/ilerleme.js (kopya yok) → site ile uygulama
 * birbirinin kaldığı yeri ve cevaplarını görür (sid = soru metni özeti, yol = kaydir/<sınav>/<ders>.html; ikisi de aynı).
 *
 * Yüklenme: paket-kapisi.js, aktif paket görülüp sayfa AÇILDIKTAN sonra ttIlerlemeWeb.kur(sb, kullanici) çağırır.
 * Arızada (betik inmezse, tablo/ağ yoksa) sayfa olduğu gibi çalışır; ilerleme yerelde kalır (fail-open).
 *
 * YAPAR: cevap kaydı (doğru/yanlış, ders, konu) · kaldığın kart (kaydırınca) · açılışta hesapla eşitle, sonra o karta git
 *        ("Baştan" düğmesiyle) · cevaptan 4 sn sonra ve sayfadan çıkarken hesaba yaz.
 *        29.09 (2. tur): sayfanın yanlış kutusu + hazırlık skoru girdileri (kc_kutu/kc_kayit/kc_oyun) de hesaba taşınır.
 * YAPMAZ / GÖRMEZ: seri sayacı (kc_seri) ve kâğıt notları (kc_kagit) tarayıcıda kalır; uygulama kutuyu TAŞIR ama göstermez;
 *        iki cihazda AYNI ANDA çözülürse kutu kaydı "en yeni kazanır"la birleşir (soru başına); tek kart (?tek=1), derin bağlantı (#s=N) ve vitrin sayfalarında kaldığın yer yazılmaz/uygulanmaz;
 *        sinav-gibi.html gibi #akis olmayan sayfalarda hiçbir şey yapmaz.
 *
 * 09.11 UYGULAMA KÖPRÜSÜ (Cem "bul ve düzelt"; üye "yanlışlarımı göremiyorum"): uygulama (mobil/uygulama/uygulama-kapisi.js)
 * bu dosyayı kur(sb, kullanici, { yalnizKutu: true }) ile çağırır. O kipte YALNIZ hesapla eşitleme + yanlış kutusu/kayıt/oyun
 * taşıması çalışır; cevap kaydı, Nöbetçi notu ve kaldığın yer uygulamanın kendi katmanında (uygulama-kaydir.js) kalır (çift yazım yok).
 * ÖLÇÜLDÜ 09.11 (ogrenci_ilerleme, en az 5 ders cevabı olan 89 üye): yalnız sitede çözen 42 üyenin 42'sinde kayıt dolu;
 * yalnız uygulamada çözen 16 üyenin 10'unda kayıt + kutu BOŞ (kalan 6'sı uygulamada Yanlışlarım'ı açıp kutu-esitle.js ile taşımış);
 * karışık 31 üyede kayıt ≈ sitede çözülen kadar. Uygulamadaki ders sayfası kutuyu yalnız telefona yazıyordu.
 */
(function () {
  var betik = document.currentScript;
  var KOK = betik ? betik.src.replace(/ilerleme-web\.js.*$/, '') : '/';
  var YOL = (location.pathname.match(/kaydir\/[^?#]+\.html$/) || [''])[0];
  var kuruldu = false;

  function yukle(src) {
    return new Promise(function (tamam, hata) {
      var s = document.createElement('script'); s.src = src; s.onload = tamam; s.onerror = hata;
      (document.head || document.documentElement).appendChild(s);
    });
  }
  function akis() { return document.getElementById('akis'); }
  function kartlar() {
    var a = akis();
    return a ? [].slice.call(a.children).filter(function (k) { return k.classList.contains('kart') && k.querySelector('.sik'); }) : [];
  }
  /* kasa modundaki sayfa kartları kapı açıldıktan sonra doldurur → kart gelene kadar bekle (en çok 30 sn) */
  function kartBekle() {
    return new Promise(function (tamam) {
      var n = 0;
      (function bak() { if (kartlar().length) return tamam(true); if (++n > 150) return tamam(false); setTimeout(bak, 200); })();
    });
  }
  function serit(metin, dugme, fn) {
    var s = document.getElementById('ttwSerit'); if (s) s.remove();
    s = document.createElement('div'); s.id = 'ttwSerit'; s.setAttribute('role', 'status');
    s.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147480000;max-width:92%;' +
      'background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:999px;padding:8px 8px 8px 14px;' +
      'display:flex;align-items:center;gap:10px;font-size:14px;box-shadow:0 6px 20px color-mix(in srgb,var(--yazi) 20%,transparent)';
    var y = document.createElement('span'); y.textContent = metin; s.appendChild(y);
    if (dugme) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = dugme;
      b.style.cssText = 'font:inherit;font-weight:700;border:0;border-radius:999px;padding:6px 12px;background:var(--mavi);color:var(--ustYazi);cursor:pointer';
      b.onclick = function () { s.remove(); fn(); }; s.appendChild(b);
    }
    /* 15.10 Cem ("x işareti olmayan bir şey istemiyorum"): şerit kendiliğinden kaybolmayı beklemeden ✕ ile kapanır; ders sayfasının
       alttaki "Bugün tekrar zamanı" şeridiyle (bottom:18px) üst üste binip onun ✕'ini örtmesin diye onun üstünde durur. */
    s.style.bottom = '84px';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Kapat');
    x.style.cssText = 'font:16px/1 system-ui,sans-serif;border:0;background:none;color:var(--yazi);width:44px;height:44px;flex:0 0 44px;margin:-6px -4px -6px 0;cursor:pointer';
    x.onclick = function () { s.remove(); }; s.appendChild(x);
    document.body.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.remove(); }, 7000);
  }

  async function kur(sb, kullanici, ayar) {
    if (kuruldu || !YOL || !akis() || /\/kaydir\/vitrin\//.test(location.pathname)) return;
    kuruldu = true;
    var yalnizKutu = !!(ayar && ayar.yalnizKutu);   /* 09.11 uygulama köprüsü: yalnız eşitleme + kutu */
    try {
      if (!window.TTIlerleme) await yukle(KOK + 'mobil/uygulama/ilerleme.js?v=20261012b');
    } catch (e) { return; }
    var IL = window.TTIlerleme; if (!IL) return;
    IL_ = IL;
    var uid = kullanici && kullanici.id;
    var tek = document.documentElement.hasAttribute('data-tek');
    var derin = /#s=\d+|[#&]q=/.test(location.hash);   /* 12.10 #q=<kimlik>: kasa-yukle.js kimliği sıraya çevirir */

    /* 1) önce hesapla eşitle (başka cihazdaki kaldığın yer buraya gelsin), sonra kartları bekle */
    var esitleme = IL.esitle(sb, uid).catch(function () { return 'yerel'; });
    var hazir = await kartBekle();
    await esitleme;
    if (!hazir) return;

    var ks = kartlar(), a = akis();
    /* 12.10 NÖBETÇİ NOTU (nobetci-notu.js): bitirme ders sayfasında her 10 cevapta bir kart. Tek kartta yok. İnmezse sayfa aynen. */
    if (/^kaydir\/smmm\//.test(YOL) && !tek && !yalnizKutu) yukle(KOK + 'nobetci-notu.js?v=20261227a').then(function () {
      var s0 = (typeof SORULAR !== 'undefined' && SORULAR[0]) || {};
      if (window.ttNobetciNotu) window.ttNobetciNotu.kur({ yol: YOL, kok: KOK, ders: String(s0.ders || ''), tekrar: typeof kutuEkraniAc === 'function' ? kutuEkraniAc : null });
    }).catch(function () {});
    function sidK(k) { if (!k.__ttsid) { var q = k.querySelector('.soru'); k.__ttsid = IL.sid(q ? q.textContent : ''); } return k.__ttsid; }
    function simdiki() { if (!a.clientHeight) return -1; var i = Math.round(a.scrollTop / a.clientHeight); return i < ks.length ? i : ks.length - 1; }

    /* 2) hesaba yazma: cevaptan 4 sn sonra toplu, sayfadan çıkarken bir kez daha */
    var yazZam = null;
    function sonraEsitle() { clearTimeout(yazZam); yazZam = setTimeout(function () { IL.esitle(sb, uid); }, 4000); }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') IL.esitle(sb, uid); });

    /* 3) cevap kaydı: sayfanın kendi dinleyicisi şıkları boyadıktan SONRA sonucu okunur (uygulama-kaydir.js ile aynı) */
    if (!yalnizKutu) ks.forEach(cevapBagla);
    /* 07.10 parça yükleme (kasa-yukle.js + __kasaEkle): sonradan gelen kartlara da bağlan; kaldığın kart henüz yoksa gelince git */
    if (!yalnizKutu) document.addEventListener('tetikte-kasa-ekle', function () {
      var eski = ks.length; ks = kartlar();
      for (var j = eski; j < ks.length; j++) cevapBagla(ks[j], j);
      if (!tek && !derin) yereGit();
    });
    function cevapBagla(k, i) {
      /* 27.12 (dış rapor): "Bilmiyorum" Nöbetçi notuna sayılmıyordu; set raporu 8 doğru 1 yanlış 1 boş derken not "10'da 9" diyordu */
      var bm = k.querySelector('.bilmiyorum');
      if (bm) bm.addEventListener('click', function () { if (k.__ttcevap) return; setTimeout(function () {
        var q = (typeof SORULAR !== 'undefined' && SORULAR[i]) || {};
        if (k.__ttcevap || !k.querySelector('.sik.dogru')) return;
        k.__ttcevap = 1; if (window.ttNobetciNotu && q.id != null) window.ttNobetciNotu.cevap(q.id, false, true);
      }, 0); });
      [].forEach.call(k.querySelectorAll('.sik'), function (s) {
        s.addEventListener('click', function () {
          if (k.__ttcevap) return;
          setTimeout(function () {
            if (!k.querySelector('.sik.dogru')) return;
            k.__ttcevap = 1;
            var q = (typeof SORULAR !== 'undefined' && SORULAR[i]) || {};
            IL.cevapla(sidK(k), s.classList.contains('dogru'), YOL,
              { d: String(q.ders || '').slice(0, 80), k: String(q.konu || '').slice(0, 80), i: i });
            if (window.ttNobetciNotu && q.id != null) window.ttNobetciNotu.cevap(q.id, s.classList.contains('dogru'));
            sonraEsitle();
          }, 0);
        });
      });
    }

    /* 3b) YANLIŞ KUTUSU + HAZIRLIK SKORU (29.09 Cem "1.2.3" madde 3): sayfa motoru bunları KUTU'da tutar ve kc_* ile
       yalnız bu tarayıcıya yazar. Açılışta hesaptaki kutu sayfaya işlenir (birleşim), sonra sayfanın her yazımı hesaba
       taşınır. Kutudan çıkan soru silinmez, {yok:1,t} damgası alır (öbür cihaz da çıkarsın). KUTU/kutuKaydet/skorCiz
       sayfanın global adlarıdır; yoksa (eski sayfa) bu adım atlanır. */
    kutuEsitle();
    function kutuEsitle() {
      if (typeof KUTU === 'undefined' || !KUTU || !Array.isArray(KUTU.kutu)) return;
      var v = IL.veri(), sirada = {}, k;
      /* ilk aktarım: yalnız hesapta olmayanı ekle, t=1 (eski) → hesaptaki daha yeni karar kazanır; silme yok */
      var ek = {};
      KUTU.kutu.forEach(function (x) { if (!v.kutu[x.id]) ek[x.id] = kutuKaydi(x, 1); });
      IL.haritaYaz('kutu', ek);
      var kay = {}, oy = {};
      KUTU.kayit.forEach(function (r) { var o = v.kayit[r.id]; if (!o || (r.t || 0) > o.t) kay[r.id] = { d: r.dogru ? 1 : 0, t: r.t || 1 }; });
      KUTU.oyun.forEach(function (r) { var o = v.oyun[r.id]; if (!o || (r.t || 0) > o.t) oy[r.id] = { s: r.sonuc, t: r.t || 1 }; });
      IL.haritaYaz('kayit', kay); IL.haritaYaz('oyun', oy);
      /* hesaptan sayfaya: kutu hesaptakinin aynısı olur; kayıt/oyunda hesaptaki daha yeni sonuç sayfa geçmişine eklenir */
      var bilgi = {}; if (typeof SORULAR !== 'undefined') SORULAR.forEach(function (q) { bilgi[q.id] = q; });
      KUTU.kutu.length = 0;
      for (k in v.kutu) { var x = v.kutu[k]; if (!x.yok) KUTU.kutu.push({ id: isNum(k), konu: x.konu, ders: x.ders, donem: x.donem, tur: x.tur, due: x.due, yanlis: x.yanlis }); }
      var sonYerel = {}; KUTU.kayit.forEach(function (r) { sonYerel[r.id] = r.t || 0; });
      for (k in v.kayit) if (v.kayit[k].t > (sonYerel[k] || 0)) { var q = bilgi[k] || {}; KUTU.kayit.push({ id: isNum(k), konu: q.konu, ders: q.ders, donem: q.donem, dogru: !!v.kayit[k].d, t: v.kayit[k].t }); }
      var sonOyun = {}; KUTU.oyun.forEach(function (r) { sonOyun[r.id] = r.t || 0; });
      for (k in v.oyun) if (v.oyun[k].t > (sonOyun[k] || 0)) KUTU.oyun.push({ id: isNum(k), sonuc: v.oyun[k].s, t: v.oyun[k].t });
      KUTU.kayit.sort(function (p, r) { return (p.t || 0) - (r.t || 0); });
      KUTU.oyun.sort(function (p, r) { return (p.t || 0) - (r.t || 0); });
      /* kutuKaydet yalnız diske yazar, çipleri çizmez → skorCiz ayrıca (29.09 ölçüldü: çip "0" kalıyordu) */
      try { if (typeof kutuKaydet === 'function') kutuKaydet(); } catch (e) {}
      try { if (typeof skorCiz === 'function') skorCiz(); } catch (e) {}
      /* sonra: sayfanın her yazımı (kc_kutu/kc_kayit/kc_oyun değişimi) hesaba taşınır */
      var iz = izAl();
      setInterval(function () {
        var yeni = izAl(); if (yeni === iz) return; iz = yeni;
        var simd = Date.now(), vv = IL.veri(), kd = {}, varOlan = {};
        KUTU.kutu.forEach(function (x) {
          varOlan[x.id] = 1; var o = vv.kutu[x.id];
          if (!o || o.yok || o.tur !== x.tur || o.due !== x.due || o.yanlis !== x.yanlis) kd[x.id] = kutuKaydi(x, simd);
        });
        for (var id in vv.kutu) if (!vv.kutu[id].yok && !varOlan[id]) kd[id] = { yok: 1, t: simd };
        var kk = {}, oo = {};
        KUTU.kayit.forEach(function (r) { var o = vv.kayit[r.id]; if (!o || (r.t || 0) > o.t) kk[r.id] = { d: r.dogru ? 1 : 0, t: r.t || simd }; });
        KUTU.oyun.forEach(function (r) { var o = vv.oyun[r.id]; if (!o || (r.t || 0) > o.t) oo[r.id] = { s: r.sonuc, t: r.t || simd }; });
        IL.haritaYaz('kutu', kd); IL.haritaYaz('kayit', kk); IL.haritaYaz('oyun', oo);
        sonraEsitle();
      }, 2000);
    }
    function kutuKaydi(x, t) { return { tur: x.tur, due: x.due, yanlis: x.yanlis || 0, konu: kisa(x.konu), ders: kisa(x.ders), donem: x.donem || 0, t: t }; }
    function kisa(s) { return s == null ? '' : String(s).slice(0, 80); }
    /* sayfadaki kimlik sayıysa sayı olarak geri ver (harita anahtarı hep metindir) */
    function isNum(k) { return /^\d+$/.test(k) && typeof SORULAR !== 'undefined' && SORULAR.length && typeof SORULAR[0].id === 'number' ? +k : k; }
    function izAl() { try { return (localStorage.getItem('kc_kutu') || '') + '|' + (localStorage.getItem('kc_kayit') || '').slice(-160) + '|' + (localStorage.getItem('kc_oyun') || '').slice(-160); } catch (e) { return ''; } }

    /* 4) kaldığın yer: tek kart modunda yazılmaz */
    if (tek || yalnizKutu) return;
    var konumZam = null;
    a.addEventListener('scroll', function () {
      clearTimeout(konumZam);
      konumZam = setTimeout(function () { var i = simdiki(); if (i >= 0) { var q = (typeof SORULAR !== 'undefined' && SORULAR[i]) ? SORULAR[i].id : ''; IL.konumYaz(YOL, i, ks[i] ? sidK(ks[i]) : '', q); sonraEsitle(); } }, 500);
    }, { passive: true });
    if (derin) return;
    yereGit();
  }

  /* 12.10 KALDIĞIN YER KİMLİKLE (Cem kuralı "kaldığın yerden devam kaybolmaz"): bitirme ders sayfalarının soru sırası 12.10'da
     yeniden kuruldu (motor/smmm-ders-sira.js) → eski kayıttaki "i. soru" artık başka soruyu gösterir. Kayıt kartın sid'ini de
     taşır (s); kart sid'den bulunur. s'siz kayıt: SIRASI DEĞİŞEN sayfada (bitirme) ilk cevaplanmamış karta gidilir, ötekilerde i.
     Hedef kart henüz inmediyse (parça yükleme) yeni kartlar gelince yeniden bakılır; şerit bir kez çıkar.
     🚫 GÖRMEZ: inmemiş parçadaki hedef (setli yüklemede öğrenci oraya kaydırmadan inmez — 12.10 öncesi de böyleydi). */
  var gidildi = false;
  function yereGit() {
    if (gidildi || typeof IL_ === 'undefined') return;
    var a = akis(), ks = kartlar(), kk = IL_.konumKaydi ? IL_.konumKaydi(YOL) : null, h = -1, j;
    if (!a || !kk || !ks.length) return;
    var sid = function (k) { if (!k.__ttsid) { var q = k.querySelector('.soru'); k.__ttsid = IL_.sid(q ? q.textContent : ''); } return k.__ttsid; };
    var S_ = (typeof SORULAR !== 'undefined' && SORULAR) || [];
    if (kk.s) { for (j = 0; j < ks.length; j++) if (sid(ks[j]) === kk.s) { h = j; break; } }
    /* q = soru kimliği (sunucu göçü arac/smmm-konum-gocu.js yazar; kart sırası SORULAR sırasıdır) */
    else if (kk.q) { for (j = 0; j < ks.length && j < S_.length; j++) if (String(S_[j].id) === String(kk.q)) { h = j; break; } }
    else if (SIRA_DEGISEN.test(YOL)) { var cv = IL_.veri().cevap || {}; for (j = 0; j < ks.length; j++) if (!cv[sid(ks[j])]) { h = j; break; } }
    else h = kk.i || 0;
    if (h < 0 || (h > 0 && !ks[h])) return;   /* hedef henüz inmedi: sonraki parçada yeniden bakılır */
    gidildi = true;
    /* 26.12 KONUYA DÖNÜNCE ÇÖZÜLMÜŞ SORUYA ATLIYORDU: kasa-yukle.js çözülmemişleri başa, çözülenleri sona dizer; kaldığın soru
       çözüldüyse artık listenin SONUNDADIR → oraya gidince çözülmemişler atlanıyordu (ölçüldü: Amortisman 34 sorunun 17'si).
       Yalnız yeniden dizilen listede, hedef çözülmüş ve ilk kart çözülmemişse başta kalınır; çözülmemiş hedefe eskisi gibi gidilir. */
    if (h > 0 && (window.__KASA_KONU || window.__KASA_COZULEN)) {
      var cz = {}, cvp = (IL_.veri() || {}).cevap || {};
      try { (JSON.parse(localStorage.getItem('kc_kayit') || '[]') || []).forEach(function (x) { if (x && x.id) cz[x.id] = 1; }); } catch (e) {}
      var cozuk = function (n) { return !!((S_[n] && cz[S_[n].id]) || cvp[sid(ks[n])]); };
      if (cozuk(h) && !cozuk(0)) return;
    }
    var simd = a.clientHeight ? Math.round(a.scrollTop / a.clientHeight) : 0;
    if (h > 0 && ks[h] && simd < 1) {
      a.scrollTo({ top: ks[h].offsetTop, behavior: 'instant' });
      serit('Kaldığın yerden: ' + (h + 1) + '. soru', 'Baştan', function () { a.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
  }
  var SIRA_DEGISEN = /^kaydir\/smmm\//, IL_;

  window.ttIlerlemeWeb = { kur: kur };
})();
