/* icerik-koruma.js — PAKETLİ İÇERİKTE KOPYA/YAZDIRMA KİLİDİ + TELİF ŞERİDİ (09.10.2026)
 *
 * Cem 09.10: "sitede soruyu görün, bilgisayara indiremesin; bu işi en iyi yapan nasıl yapıyorsa aynısı."
 * UWorld sözleşmesi (terms_conditions.aspx, 09.10 okundu): test sürerken pano (kopyala/yapıştır/yazdır/
 * diske kaydet) kapatılır, ekranda telif uyarısı durur ("Please do not save, print, cut, copy or paste
 * anything while a test is active"), ekran görüntüsü ve kopya sözleşme ihlalidir.
 * Bu dosya o katmanın tarayıcı ayağıdır; kasa-yukle.js paketli sayfada yükler, sinav-gibi.html doğrudan bağlar.
 *
 * NE YAPAR: metin seçimi kapalı (not/yorum kutuları hariç) · sağ tık, kopyala/kes, sürükle kapalı ·
 * Ctrl/Cmd+C/S/P/U, F12 ve Ctrl+Shift+I/J/C engeli · yazdırmada sayfa boş + uyarı · altta telif şeridi.
 *
 * ⚠ DÜRÜST SINIR (KAPI KURMA KURALLARI m.3): bunlar KİLİT DEĞİL, kapı tokmağı. Tarayıcı araçlarını bilen
 * biri 10 saniyede aşar; ekran görüntüsünü ve kamerayı tarayıcı engelleyemez. Asıl kilit sunucuda:
 * radar-app/sql/2026-10-09-kasa-olcer.sql (sayılan, tavanlı okuma) + cihaz-kapisi.js (tek ekran, filigran).
 * Erişilebilirlik: metin DOM'da kalır, ekran okuyucu etkilenmez; klavye ile gezinme (ok tuşları) dokunulmaz.
 * Renk yazılmaz: sayfa jetonları (Kaydır-Çöz: --bg/--kart/--yazi · site: --taban/--panel/--ink).
 */
(function () {
  if (window.ttKoruma) return;
  window.ttKoruma = true;
  var st = document.createElement('style');
  st.textContent =
    'html.tt-koruma body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html.tt-koruma input,html.tt-koruma textarea,html.tt-koruma [contenteditable="true"]{-webkit-user-select:text;user-select:text}' +
    /* 15.10 Cem ("x işareti olmayan bir şey istemiyorum"): şerit ✕ ile kapanır (bu sekmede bir daha çıkmaz) ve açılır pencerelerin
       ALTINDA durur (z 30; önceden en üstteydi, telefonda Nöbetçi notu / set kutusu düğmelerinin üstüne biniyordu). */
    '#ttTelif{position:fixed;left:0;right:0;bottom:0;z-index:30;box-sizing:border-box;font:12px/1.4 -apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif;' +
    'text-align:center;padding:4px 44px calc(4px + env(safe-area-inset-bottom,0px)) 10px;pointer-events:none;' +
    'color:var(--dim,var(--ink));background:color-mix(in srgb,var(--kart,var(--panel)) 85%,transparent);opacity:.85}' +
    '#ttTelif .ttTelifX{pointer-events:auto;position:absolute;top:50%;right:0;transform:translateY(-50%);width:44px;height:44px;border:0;background:none;color:inherit;font:16px/1 system-ui,sans-serif;cursor:pointer}' +
    /* 25.12: telefonda üç satırlık şerit "Sonraki soru" düğmesinin üstüne biniyordu → telefonda tek satır kısa metin (düğmenin altındaki boşluğa sığar);
       daha uzun kalırsa (iPhone alt boşluğu) panel ve alttaki iki düğme o kadar yukarı çıkar (--telif-h, telifBoy) */
    '#ttTelif .tlK{display:none}@media(max-width:899px){#ttTelif .tlU{display:none}#ttTelif .tlK{display:inline}#ttTelif{font-size:11px;line-height:15px;padding-top:2px;padding-bottom:calc(2px + env(safe-area-inset-bottom,0px))}#ttTelif .ttTelifX{top:auto;bottom:0;transform:none;display:flex;align-items:flex-end;justify-content:center;padding:0 0 2px}' +
    '.panel{padding-bottom:calc(20px + max(0px,var(--telif-h,0px) - 20px))!important}.temaB,.evB{translate:0 min(0px,10px - var(--telif-h,0px))}}' +
    '@media print{html.tt-koruma body>*{display:none!important}html.tt-koruma body:before{content:"Bu içerik telif hakkıyla korunur; yazdırılamaz. © Tetikte";display:block;padding:40px;font:16px sans-serif}}';
  (document.head || document.documentElement).appendChild(st);
  document.documentElement.classList.add('tt-koruma');

  function dur(e) { e.preventDefault(); return false; }
  ['contextmenu', 'copy', 'cut', 'dragstart'].forEach(function (t) { document.addEventListener(t, function (e) {
    var h = e.target; if (h && h.closest && h.closest('input,textarea,[contenteditable="true"]')) return;   /* not kutusu serbest */
    dur(e);
  }, true); });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), m = e.ctrlKey || e.metaKey;
    if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]') && !(m && (k === 'p' || k === 's' || k === 'u'))) return;
    if ((m && (k === 'c' || k === 's' || k === 'p' || k === 'u' || k === 'a')) || k === 'f12' || (m && e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))) dur(e);
  }, true);
  window.addEventListener('beforeprint', function () { try { document.title = 'Yazdırma kapalı — Tetikte'; } catch (e) {} });

  function serit() {
    if (document.getElementById('ttTelif') || !document.body) return;
    if (window.__KASA_ONIZLEME) return;   /* 24.11 Cem: telif şeridi yalnız paketli üyede; ders önizlemesindeki ziyaretçiye çizilmez (kopya kilidi kalır) */
    /* 24.11 Cem (denetim D26 + D29): ✕ yalnız o oturumu hatırlıyordu, ödeyen üyeye her girişte "hesap kapatılır" diyordu.
       Artık kapatınca bu cihazda 30 gün çıkmaz (localStorage ttTelifKapali2 = kapatma anı); 30 günde bir hatırlatılır.
       Kural metni üyelik sözleşmesinde durur; kopya/yazdırma kilidi şeritten bağımsız, aynen çalışır. */
    try {
      if (sessionStorage.getItem('ttTelifKapali') === '1') return;
      var kt = Number(localStorage.getItem('ttTelifKapali2') || 0); if (kt && Date.now() - kt < 30 * 86400000) return;
    } catch (e) {}
    var d = document.createElement('div'); d.id = 'ttTelif'; d.setAttribute('role', 'contentinfo');
    d.innerHTML = '<span class="tlU">© Tetikte · Bu sorular kişisel çalışman içindir. Kopyalanması, kaydedilmesi, ekran görüntüsü alınması ve paylaşılması sözleşmeye aykırıdır; hesap kapatılır.</span>' +
      '<span class="tlK">© Tetikte · Kopyalanamaz, paylaşılamaz; hesap kapatılır.</span>';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'ttTelifX'; x.textContent = '✕'; x.setAttribute('aria-label', 'Kapat');
    x.addEventListener('click', function () { d.remove(); try { sessionStorage.setItem('ttTelifKapali', '1'); localStorage.setItem('ttTelifKapali2', String(Date.now())); } catch (e) {} });
    d.appendChild(x);
    document.body.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', serit); else serit();

  /* 24.11 Cem "Amazon gibi" (denetim D24): ders sayfasında üyeye aynı anda 3 ✕'li şerit + filigran düşebiliyordu ("en fazla bir" kuralı
     yalnız ana sayfadaydı). Burada da EN FAZLA BİR şerit: öncelik sırasıyla ilk görünen kalır, ötekiler o kapanana dek BEKLER (silinmez);
     üst üste açılan "tekrar" şeritlerinden yalnız sonuncusu kalır. Filigran (cihaz koruması) şerit değil, dokunulmaz.
     🚫 GÖRMEZ: bu listede olmayan yeni şerit. */
  var ONCELIK = ['#kasaUyari', '#ttEkipBildirim', '.tekrarUyari', '#ttTelif'];
  function telifBoy() { var t = document.getElementById('ttTelif'); document.documentElement.style.setProperty('--telif-h', (t ? t.offsetHeight : 0) + 'px'); }
  window.addEventListener('resize', telifBoy);
  function tekSerit() {
    if (!document.body) return;
    var goren = false;
    ONCELIK.forEach(function (sec) {
      var l = document.querySelectorAll(sec);
      [].forEach.call(l, function (e, i) {
        if (sec === '.tekrarUyari' && i < l.length - 1) { e.remove(); return; }
        if (goren) { if (!e.hasAttribute('data-tt-bekle')) { e.setAttribute('data-tt-bekle', e.style.display || ''); e.style.display = 'none'; } }
        else { if (e.hasAttribute('data-tt-bekle')) { e.style.display = e.getAttribute('data-tt-bekle'); e.removeAttribute('data-tt-bekle'); } goren = true; }
      });
    });
    telifBoy();
  }
  function gozle() { try { tekSerit(); new MutationObserver(tekSerit).observe(document.body, { childList: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gozle); else gozle();
})();
