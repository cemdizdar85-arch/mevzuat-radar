/* soru-dersi.js — ÜYE SORU SAYFASINDA SESLİ NÖBETÇİ DERSİ (27.11.2026 prova)
 *
 * Cem 27.11: "provayı başlat, hazır soruları siteye al". Dersi yazılıp sesi basılmış soruda, cevaptan sonra
 * "Nöbetçi sesli anlatsın" düğmesi çıkar; ders 5 örnek soruda onaylanan ekranla (kaydir/vitrin/ornek-smmm-yeni.html)
 * tam ekran çerçevede açılır. Ders verisi ve ses paralı içeriktir: veri soru_dersi_getir (paket kapılı RPC), ses
 * cizim-ses-paket kovasından 30 dk'lık imzalı adresle gelir; bu dosyada ve ders sayfasında soru içeriği DURMAZ.
 * Yükleyen: paket-kapisi.js (/kaydir/smmm/ ve /kaydir/sgs/ ders sayfaları; SGS 20.12). Dersi olmayan soruda hiçbir şey değişmez.
 * 🚫 GÖRMEZ: imzalı adres 30 dk boyunca adresi bilen herkese açıktır; ders dinleme kasa sayacına yazılmaz.
 */
(function () {
  if (window.__soruDersi) return; window.__soruDersi = true;
  var KOVA = 'cizim-ses-paket', MOTOR = '../vitrin/ornek-smmm-yeni.html?gom=1&uye=1';
  var VAR = null, kat = null, bekleyen = null;
  var css = document.createElement('style');
  css.textContent =
    '.sdKat{position:fixed;inset:0;z-index:9999;background:var(--bg);display:flex}' +
    '.sdKat iframe{border:0;width:100%;height:100%;flex:1}' +
    '.sdX{position:fixed;top:max(8px,env(safe-area-inset-top));right:8px;z-index:10000;width:44px;height:44px;border-radius:50%;border:0;background:var(--kart);color:var(--yazi);font:22px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px color-mix(in srgb,var(--yazi) 30%,transparent)}' +
    '.sdBlok{display:flex;flex-direction:column;gap:8px;margin:10px 0;order:1}' +
    '.sdBlok button{min-height:48px;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px;border:2px solid var(--mavi);background:color-mix(in srgb,var(--mavi) 10%,transparent);color:var(--mavi)}' +
    '.sdBlok button[disabled]{opacity:.6;cursor:progress}' +
    '.sdBlok small{font-weight:500;opacity:.8}' +
    '.sdKonu{min-height:48px;box-sizing:border-box;margin:10px 0;order:1;border-radius:12px;font:inherit;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px;border:2px solid var(--mavi);color:var(--mavi);text-decoration:none;text-align:center}' +
    '.sdKonu small{font-weight:500;opacity:.8}' +
    '.sdNot{margin:0;font-size:.85em;color:var(--yazi);opacity:.8}';
  document.head.appendChild(css);

  function say(olay) { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: 'soru-dersi/' + olay, title: olay, event: true }); } catch (e) {} }
  function kapat() { if (!kat) return; kat.remove(); kat = null; bekleyen = null; document.documentElement.style.overflow = ''; }
  function ac(soru, drs, sec, sessiz) {
    kapat(); bekleyen = { tetikte: 'gom-ders', soru: soru, drs: drs };
    kat = document.createElement('div'); kat.className = 'sdKat'; kat.setAttribute('role', 'dialog'); kat.setAttribute('aria-modal', 'true');
    var f = document.createElement('iframe'); f.allow = 'autoplay'; f.title = 'Nöbetçi sesli anlatım'; f.src = MOTOR + (sec ? '&sec=' + sec : '') + (sessiz ? '&sessiz=1' : '');
    var x = document.createElement('button'); x.className = 'sdX'; x.type = 'button'; x.setAttribute('aria-label', 'Kapat'); x.textContent = '✕';
    x.addEventListener('click', kapat);
    kat.appendChild(f); kat.appendChild(x); document.body.appendChild(kat);
    document.documentElement.style.overflow = 'hidden';
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !kat) return;
    var f = kat.querySelector('iframe'); if (!f || e.source !== f.contentWindow) return;
    if (e.data.tetikte === 'gom-bekliyor' && bekleyen) { f.contentWindow.postMessage(bekleyen, location.origin); bekleyen = null; }
    if (e.data.tetikte === 'gom-kapat') kapat();
    if (e.data.tetikte === 'gom-hazir') { var x = kat.querySelector('.sdX'); if (x) x.hidden = true; }   /* dersin kendi ✕'i var */
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });

  function soruAl(k) { try { return SORULAR[+k.dataset.i] || null; } catch (e) { return null; } }
  /* 17.12: canlı tahta oynatıcısı yalnız örnek sayfalarda hazır yüklü; üye sayfasında ilk derste buradan yüklenir (bir kez). */
  var tahtaP = null;
  function tahtaYukle() {
    if (window.__canliTahta && window.__canliTahta.uyeAc) return Promise.resolve();
    if (tahtaP) return tahtaP;
    var bu = document.querySelector('script[src*="soru-dersi.js"]'), yer = bu ? bu.src.replace(/soru-dersi\.js.*$/, '') : '/';
    window.__ctUye = true;
    tahtaP = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = yer + 'canli-tahta.js?v=38'; s.onload = ok; s.onerror = function () { tahtaP = null; no(); }; document.head.appendChild(s); });
    return tahtaP;
  }
  function dersAc(k, q, dugme, not, sessiz) {
    var sb = window.__pkSb; if (!sb) return;
    var kl = q.id.replace(/\//g, '__'), y = k.querySelector('.sik.yanlis'), sec = y ? y.dataset.h : '';
    dugme.disabled = true; not.textContent = '';
    /* 15.12 Cem: "Senin hatan" bölümü artık Mert'in sesiyle (kapanis-ses.js). Seçilen yanlış şıkkın kaydı varsa (kap[h].ses = kap-H.mp3)
       kovadaki ders-kap-H.mp3 de imzalanır; imza alınamazsa bölüm eskisi gibi sessiz altyazıyla akar, ders yine açılır. */
    /* 17.12 Cem "bu olacak" (canlı tahta): ders verisinde tahta varsa yeni oynatıcı; ses kl/tahta-<bölüm>.mp3, seçilen yanlış şıkkın bölümü dahil. */
    if (!dugme.__eski) {
      sb.rpc('soru_dersi_getir', { p_id: q.id }).then(function (r0) {
        var drs = r0 && !r0.error && r0.data, t = drs && drs.tahta;
        if (!t) { dugme.__eski = true; dersAc(k, q, dugme, not, sessiz); return; }   /* eski biçim ders: eski oynatıcı */
        var bl = Object.keys(t.hiz || {}).filter(function (b) { return b !== 'kapx' && (!/^yanlis-/.test(b) || b === 'yanlis-' + sec); });
        return Promise.all([tahtaYukle(), sb.storage.from(KOVA).createSignedUrls(bl.map(function (b) { return kl + '/tahta-' + b + '.mp3'; }), 1800)]).then(function (rr) { var r1 = rr[1];
          dugme.disabled = false; var u = (r1 && !r1.error && r1.data) || [], ses = {};
          bl.forEach(function (b, i) { if (u[i] && u[i].signedUrl) ses[b] = u[i].signedUrl; });
          if ((!ses.oku && !ses.coz) || !window.__canliTahta || !window.__canliTahta.uyeAc) { not.textContent = 'Ders şu an açılamadı. Biraz sonra yeniden dene.'; say('acilamadi'); return; }
          window.__canliTahta.uyeAc(t, ses, sec, { sus: !!sessiz }, q); say(sessiz ? 'tahta-sessiz' : 'tahta');
        }, function () { dugme.disabled = false; not.textContent = 'Ders şu an açılamadı. Bağlantını kontrol et.'; say('acilamadi'); });
      }, function () { dugme.disabled = false; not.textContent = 'Ders şu an açılamadı. Bağlantını kontrol et.'; });
      return;
    }
    var dosya = [kl + '/ders-oku.mp3', kl + '/ders-coz.mp3']; if (/^[A-E]$/.test(sec)) dosya.push(kl + '/ders-kap-' + sec + '.mp3');
    Promise.all([sb.rpc('soru_dersi_getir', { p_id: q.id }), sb.storage.from(KOVA).createSignedUrls(dosya, 1800)]).then(function (r) {
      dugme.disabled = false;
      var drs = r[0] && !r[0].error && r[0].data, u = (r[1] && !r[1].error && r[1].data) || [];
      if (!drs || !u[0] || !u[0].signedUrl || !u[1] || !u[1].signedUrl) { not.textContent = 'Ders şu an açılamadı. Biraz sonra yeniden dene.'; say('acilamadi'); return; }
      drs.yol = ''; drs.oku.ses = u[0].signedUrl; drs.coz.ses = u[1].signedUrl;
      var kp = drs.kap && drs.kap[sec];
      if (kp && /^kap-[A-E]\.mp3$/.test(kp.ses || '')) kp.ses = (u[2] && u[2].signedUrl) || '../../ses/cizim/ortak/sessiz.mp3';
      ac({ id: q.id, ders: q.ders, konu: q.konu, soru: q.soru, siklar: q.siklar, dogru: q.dogru }, drs, sec, sessiz); say(sessiz ? 'sessiz' : 'ac');
    }, function () { dugme.disabled = false; not.textContent = 'Ders şu an açılamadı. Bağlantını kontrol et.'; });
  }
  function kur() {
    if (!VAR) return;
    [].forEach.call(document.querySelectorAll('section.kart'), function (k) {
      if (k.querySelector('.sdBlok')) return;
      var q = soruAl(k); if (!q || !VAR[q.id]) return;
      var geri = k.querySelector('.panel .geri'); if (!geri) return;
      var blok = document.createElement('div'); blok.className = 'sdBlok';
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<span aria-hidden="true">🔊</span><span>Nöbetçi sesli anlatsın <small>· tahtada çizerek anlatır</small></span>';
      var not = document.createElement('p'); not.className = 'sdNot'; not.setAttribute('role', 'status');
      b.addEventListener('click', function () { dersAc(k, q, b, not); });
      /* 16.12 Cem: aynı ders sessiz de izlenebilsin; ses kapalı, 0,5× başlar (hız düğmesiyle değişir). */
      var s2 = document.createElement('button'); s2.type = 'button';
      s2.innerHTML = '<span aria-hidden="true">🔇</span><span>Sessiz izle <small>· aynı ders, yavaş başlar</small></span>';
      s2.addEventListener('click', function () { dersAc(k, q, s2, not, true); });
      blok.appendChild(b); blok.appendChild(s2); blok.appendChild(not); geri.parentNode.insertBefore(blok, geri.nextSibling);
    });
  }
  function listeAl(deneme) {
    var sb = window.__pkSb, sayfa = document.documentElement.getAttribute('data-kasa-sayfa');
    if (!sayfa) return;
    if (!sb || !sb.rpc) { if (deneme < 40) setTimeout(function () { listeAl(deneme + 1); }, 500); return; }
    sb.rpc('soru_dersi_liste', { p_sayfa: sayfa }).then(function (r) {
      var d = (r && !r.error && r.data) || []; if (!d.length) return;
      VAR = {}; d.forEach(function (id) { VAR[id] = 1; });
      kur();
      document.addEventListener('click', function () { setTimeout(kur, 60); setTimeout(kur, 600); }, true);
      new MutationObserver(kur).observe(document.getElementById('akis') || document.body, { childList: true, subtree: true });
    }, function () { });
  }
  /* 26.12 Cem ("soru çözen konuyu öğren deyince dersi gelsin"): Staja Giriş sorusunda cevaptan sonra "Konuyu baştan öğren". Konu, sorunun
     kimliğinden bulunur (sgs-ders-havuz); düğme yalnız konunun BÜTÜN bölümleri yayındaysa çıkar (sgs-konu-dersi). Yeni sekmede açılır:
     soru yerinde kalır. Sesli soru dersi olmayan soruda da görünür. */
  var KONU = null;
  function konuKur() {
    if (!KONU) return;
    [].forEach.call(document.querySelectorAll('section.kart'), function (k) {
      if (k.querySelector('.sdKonu')) return;
      var q = soruAl(k), x = q && KONU[q.id], geri = x && k.querySelector('.panel .geri'); if (!geri) return;
      var a = document.createElement('a'); a.className = 'sdKonu'; a.target = '_blank'; a.rel = 'noopener'; a.href = x.adr;
      a.innerHTML = '<span aria-hidden="true">📖</span><span>Konuyu baştan öğren <small></small></span>';
      a.querySelector('small').textContent = '· ' + (x.bol > 1 ? x.bol + ' bölüm · ' : '') + x.dk + ' dk sesli ders';
      a.addEventListener('click', function () { say('konuya-git'); });
      var b = k.querySelector('.sdBlok') || geri; b.parentNode.insertBefore(a, b.nextSibling);
    });
  }
  function konuAl() {
    if (!/\/kaydir\/sgs\//.test(location.pathname)) return;
    var al = function (u) { return fetch('../../veri/deneme/' + u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }); };
    Promise.all([al('sgs-konu-dersi.json'), al('sgs-ders-havuz.json')]).then(function (r) {
      var KD = r[0] && r[0].dersler, HV = r[1] && r[1].dersler; if (!KD || !HV) return;
      var M = {}, n = 0;
      Object.keys(KD).forEach(function (d) {
        var h = HV[d]; if (!h) return; var kod = String(h.sayfa || '').split('/').pop().replace(/\.html$/, '');
        (h.sorular || []).forEach(function (s) {
          var ad = h.konular[s[1]], B = KD[d][ad]; if (!B || !B.length) return; n++;
          M[s[0]] = { bol: B.length, dk: B.reduce(function (t, b) { return t + (+b.dk || 0); }, 0), adr: '../../konu.html?sinav=sgs&ders=' + encodeURIComponent(kod) + '&konu=' + encodeURIComponent(ad) };
        });
      });
      if (!n) return; KONU = M; konuKur();
      document.addEventListener('click', function () { setTimeout(konuKur, 90); setTimeout(konuKur, 700); }, true);
      new MutationObserver(konuKur).observe(document.getElementById('akis') || document.body, { childList: true, subtree: true });
    }).catch(function () { });
  }
  function basla() { listeAl(0); konuAl(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
