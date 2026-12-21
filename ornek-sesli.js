/* ornek-sesli.js — 5 ÖRNEK SORUDA SESLİ ANLATIM (25.11.2026)
 *
 * Cem 25.11: "sitedeki örnek 5 soruyu önce sesli olarak değiştirelim; en son karar verdiğimiz şekil gibi,
 * hem tam konu hem eksik konu". Onaylı iki katman (22.11): (1) SORU DERSİ — Nöbetçi soruyu sesli okur,
 * kâğıtta çözer, eksik kavramı öğretir; (2) KONU DERSİ — konunun tamamı sesli.
 * Dersler kaydir/vitrin/ornek-smmm-yeni.html'de kayıtlı; bu dosya örnek soru sayfasında (ornek-smmm.html)
 * dersi olan sorulara düğme koyar ve dersi tam ekran çerçevede açar (?gom=1). Çerçeve dersi kapatınca kapanır;
 * ayrıca ✕ (yükleme sürerken) ve Esc. Kayıt yazmaz. Yükleyen: paket-kapisi.js (yalnız ornek-smmm sayfası).
 * Soru kimliği sayfada yoksa (robot örnek soruyu değiştirdiyse) düğme çıkmaz, sayfa eskisi gibi kalır.
 */
(function () {
  var DERS = {
    'smmm-4k-a-yfta-kolay-r6/kp-01':   { konu: 'konu/fta-faaliyet',          dk: '5:33' },
    'smmm-4k-a-yvergi-cokzor-r2/kp-02': { konu: 'konu/vergi-gmsi',            dk: '5:26' },
    'smmm-4k-a-fmuh-zor-r3/kp-02':     { konu: 'konu/fm-gelecek-donem',      dk: '5:44' },
    'smmm-w3-maliyet-cokzor/kp-10':    { konu: 'konu/maliyet-gug-yukleme',   dk: '4:45' },
    // 16.12 Cem "kartlardan yaz ve seslendir": konu dersi olmayan 3 örnek soru → canlı tahta konu dersi (kart → iki temiz okuma → Mert v3)
    'smmm-gm2-1-fmuh-zor/kp-05':       { tahta: 'konu-fm-bilanco-gelir-tablosu', dk: '4:53' },
    'smmm-gm12-1-yvergi-zor/kp-01':    { tahta: 'konu-vergi-yillik-beyan',       dk: '5:02' },
    'smmm-4k-a-maliyet-zor-r2/kp-07':  { tahta: 'konu-maliyet-safha',            dk: '5:21' }
  };
  var YOL = 'ornek-smmm-yeni.html?gom=1&';
  var css = document.createElement('style');
  css.textContent =
    '.osKat{position:fixed;inset:0;z-index:9999;background:var(--bg);display:flex}' +
    '.osKat iframe{border:0;width:100%;height:100%;flex:1}' +
    '.osX{position:fixed;top:max(8px,env(safe-area-inset-top));right:8px;z-index:10000;width:44px;height:44px;border-radius:50%;border:0;background:var(--kart);color:var(--yazi);font:22px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px color-mix(in srgb,var(--yazi) 30%,transparent)}' +
    '.osKonu{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:0 0 10px;padding:8px 12px;border:1px solid var(--cizgi);border-radius:10px;background:var(--kart);color:var(--yazi);font:inherit;font-size:.92em;text-align:left;cursor:pointer}' +
    '.osKonu b{font-weight:800}' +
    /* 16.12 Cem ("konuyu bilmiyor musun kısmı daha anlaşılır, YouTube/Netflix nasıl yapardı"): video kartı — solda kareli tahta küçük resmi,
       ortada büyük ▶, sağ altta süre rozeti; sağda KONU DERSİ etiketi + konu adı + ne olduğu. Süre ders kaydından (oku+coz+kapanış sure toplamı). */
    '.osKart{display:flex;align-items:stretch;gap:12px;width:100%;margin:0 0 12px;padding:8px;border:1px solid var(--cizgi);border-radius:14px;background:var(--kart);color:var(--yazi);font:inherit;text-align:left;cursor:pointer;transition:border-color .15s,box-shadow .15s}' +
    '.osKart:hover{border-color:var(--mavi);box-shadow:0 4px 16px rgba(0,0,0,.10)}' +
    '.osOn{position:relative;flex:0 0 132px;height:76px;border-radius:10px;overflow:hidden;background-color:#fbfaf6;background-image:linear-gradient(rgba(31,59,115,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(31,59,115,.10) 1px,transparent 1px);background-size:13px 13px}' +
    '.osOn i{position:absolute;left:10px;top:9px;font:italic 700 12px/1.2 "Segoe Print","Ink Free","Comic Sans MS",cursive;color:#1f3b73;font-style:normal;max-width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.osOyna{position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:rgba(200,30,30,.92);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;padding-left:3px;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
    '.osSure{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.78);color:#fff;font:700 11px/1 system-ui,sans-serif;padding:3px 5px;border-radius:4px}' +
    '.osYazi{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}' +
    '.osEt{font-size:11px;font-weight:800;letter-spacing:.6px;color:var(--mavi)}' +
    '.osAd{font-weight:800;font-size:1em;line-height:1.25}' +
    '.osAlt{font-size:.82em;color:var(--dim);line-height:1.3}' +
    '.osBlok{display:flex;flex-direction:column;gap:8px;margin:10px 0;order:1}' +
    '.osBlok button{min-height:48px;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px}' +
    '.osBlok .osSes{border:2px solid var(--mavi);background:color-mix(in srgb,var(--mavi) 10%,transparent);color:var(--mavi)}' +
    '.osBlok .osKonuC{border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font-weight:700}' +
    '.osBlok small{font-weight:500;opacity:.8}';
  document.head.appendChild(css);

  /* 20.12 Cem ("ekrandan rahat çıkabiliyorlar"): telefonun / tarayıcının GERİ tuşu açık pencereyi kapatır, sayfadan çıkarmaz
     (Netflix/YouTube oynatıcısı gibi). Açılışta geçmişe bir adım eklenir; ✕ / Esc ile kapanınca o adım geri alınır.
     Arka arkaya açılan pencerede (ör. "Konunun tamamı") geri alma bitmeden yeni adım eklenmez (__ttGeriBekle). */
  function geriBagla(kapatFn) {
    var W = window, acik = true, itildi = false;
    if (!W.__ttGeriDin) { W.__ttGeriDin = 1; W.addEventListener('popstate', function () { W.__ttGeriBekle = false; }); }
    function pop() { if (!acik) return; acik = false; itildi = false; W.removeEventListener('popstate', pop); kapatFn(); }
    (function it() { if (!acik) return; if (W.__ttGeriBekle) return setTimeout(it, 40); try { history.pushState({ ttKat: 1 }, ''); itildi = true; W.addEventListener('popstate', pop); } catch (e) {} })();
    return function birak() {
      if (!acik) return; acik = false; W.removeEventListener('popstate', pop);
      if (itildi) { itildi = false; W.__ttGeriBekle = true; try { history.back(); } catch (e) { W.__ttGeriBekle = false; } setTimeout(function () { W.__ttGeriBekle = false; }, 1500); }
    };
  }
  var kat = null, geriBirak = null;
  function kapat() {
    if (!kat) return; kat.remove(); kat = null; document.documentElement.style.overflow = '';
    if (geriBirak) { var g = geriBirak; geriBirak = null; g(); }
  }
  function ac(adres, olay) {
    kapat();
    kat = document.createElement('div'); kat.className = 'osKat'; kat.setAttribute('role', 'dialog'); kat.setAttribute('aria-modal', 'true');
    var f = document.createElement('iframe'); f.src = adres; f.allow = 'autoplay'; f.title = 'Nöbetçi sesli anlatım';
    var x = document.createElement('button'); x.className = 'osX'; x.type = 'button'; x.setAttribute('aria-label', 'Kapat'); x.textContent = '✕';
    x.addEventListener('click', kapat);
    kat.appendChild(f); kat.appendChild(x); document.body.appendChild(kat);
    geriBirak = geriBagla(function () { geriBirak = null; kapat(); });
    document.documentElement.style.overflow = 'hidden';
    try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: 'ornek-sesli/' + olay, title: olay, event: true }); } catch (e) {}
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !kat) return;
    if (e.data.tetikte === 'gom-kapat') kapat();
    if (e.data.tetikte === 'gom-hazir') { var x = kat.querySelector('.osX'); if (x) x.hidden = true; }  /* dersin kendi ✕'i var; ikisi üst üste binmesin */
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });

  function soruId(k) {
    try { var s = SORULAR[+k.dataset.i]; return s && s.id; } catch (e) { return null; }
  }
  function konuDug(id, d, konuAd) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'osKonu osKart';
    b.setAttribute('aria-label', 'Konu dersini izle: ' + (konuAd || '') + ', ' + d.dk);
    b.innerHTML = '<span class="osOn" aria-hidden="true"><i>' + esc(konuAd || 'Konu dersi') + '</i><span class="osOyna">▶</span><span class="osSure">' + d.dk + '</span></span>'
      + '<span class="osYazi"><span class="osEt">KONU DERSİ · SESLİ TAHTA</span><span class="osAd">' + esc(konuAd || 'Konunun tamamı') + '</span>'
      + '<span class="osAlt">Konuyu bilmiyorsan önce bunu izle, sonra soruyu çöz</span></span>';
    b.addEventListener('click', function () {
      var ct = window.__canliTahta;
      if (d.tahta && ct && ct.konuAc) {
        ct.konuAc(d.tahta, konuAd).catch(function (e) { if (window.console) console.warn('konu dersi açılamadı', e); });
        try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: 'ornek-sesli/' + d.tahta, title: d.tahta, event: true }); } catch (e) {}
        return;
      }
      if (d.konu) ac(YOL + 'konu=' + encodeURIComponent(d.konu), 'konu/' + d.konu.replace('konu/', ''));
    });
    return b;
  }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kur() {
    [].forEach.call(document.querySelectorAll('section.kart'), function (k) {
      var id = soruId(k), d = id && DERS[id]; if (!d) return;
      var g = k.querySelector('.govde'), soru = g && g.querySelector('p.soru');
      if (soru && !g.querySelector('.osKonu')) g.insertBefore(konuDug(id, d, (function () { try { return SORULAR[+k.dataset.i].konu; } catch (e) { return ''; } })()), soru);
      var c = k.querySelector('.cipler'), geri = k.querySelector('.panel .geri');
      if (c) [].forEach.call(c.querySelectorAll('button'), function (b) {   /* eski iki anlatım (sessiz tahta, çizerek çöz) yerine onaylı sesli ders; ikisi yan yana kafa karıştırır */
        if (b.classList.contains('bDers') || /sesli çözsün/.test(b.textContent)) b.style.display = 'none';
      });
      if (geri && d.konu && !k.querySelector('.osBlok')) {
        var blok = document.createElement('div'); blok.className = 'osBlok';
        var s = document.createElement('button'); s.type = 'button'; s.className = 'osSes'; s.innerHTML = '<span aria-hidden="true">🔊</span><span>Nöbetçi sesli anlatsın <small>· soruyu okur, kâğıtta çözer</small></span>';
        s.addEventListener('click', function () {
          var y = k.querySelector('.sik.yanlis'); var sec = y ? y.dataset.h : '';
          ac(YOL + 'ders=' + encodeURIComponent(id) + (sec ? '&sec=' + sec : ''), 'ders/' + id);
        });
        var t = document.createElement('button'); t.type = 'button'; t.className = 'osKonuC'; t.innerHTML = '<span aria-hidden="true">📖</span><span>Konunun tamamını dinle <small>· ' + d.dk + ' dk</small></span>';
        t.addEventListener('click', function () { ac(YOL + 'konu=' + encodeURIComponent(d.konu), 'konu/' + d.konu.replace('konu/', '')); });
        blok.appendChild(s); blok.appendChild(t); geri.parentNode.insertBefore(blok, geri.nextSibling);
      }
    });
  }
  function basla() { kur(); document.addEventListener('click', function () { setTimeout(kur, 60); setTimeout(kur, 600); }, true); var akis = document.getElementById('akis') || document.body; new MutationObserver(kur).observe(akis, { childList: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
