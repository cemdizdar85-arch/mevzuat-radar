/* yorumlar.js — SİTE İÇİ ÜYE YORUMLARI (21.12.2026, Cem "burda yorum yapsınlar, bizle ilgili hiç yorum yok")
 *
 * Veritabanı: radar-app/sql/2026-12-21-site-yorum.sql (yorum_liste A · yorum_durumum / yorum_yaz / yorum_sil_benim U).
 * Kurallar sunucuda: yalnız ödenmiş siparişi + ≥20 çözümü olan üye yazar, yönetici yazamaz, olumsuz yorum gizlenmez,
 * ad "Ayşe K." diye kısaltılır, e-posta/telefon/bağlantı reddedilir, ortalama ≥5 yorumda gelir. Bu dosya yalnız çizer.
 *
 * Yerleşim:
 *   <section data-tetikte-yorumlar data-form="1" id="yorumlar"></section>   liste + (hakkı olan üyeye) yazma formu
 *   <section data-tetikte-yorumlar></section>                               liste + "yorumunu yaz" bağlantısı
 *   <div data-tetikte-yorum-cagri></div>   Hesabım: hakkı olan, henüz yazmamış üyeye ✕'li çağrı kartı
 *   data-form-adres ile bağlantının hedefi değişir (varsayılan yorumlar.html; 21.12 Cem "yorum sayfası olsun sadece").
 * Uydurma / örnek yorum YOK: liste boşsa "henüz yorum yok" yazar.
 * GÖRMEZ: sınav seçicisine göre süzme (hepsi bir arada, sınav adı kartta) · 100'den eski yorum (sunucu 100 döndürür).
 */
(function () {
  var betik = document.currentScript;
  var KOK = betik ? betik.src.replace(/yorumlar\.js.*$/, '') : '/';
  var SB_URL = 'https://bjrleanjpyujtajmazxn.supabase.co', SB_KEY = 'sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg';
  var SN = { sgs: 'Staja Giriş', yeterlilik: 'SMMM Yeterlilik', kgk: 'KGK Bağımsız Denetçilik' };
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GOSTER = 6, CAGRI_KAPALI = 'tt_yorum_cagri_kapali';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tarih(t) { var p = String(t || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + AYLAR[+p[1] - 1] + ' ' + p[0] : ''; }
  function yildiz(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="ty-y' + (i <= n ? ' dolu' : '') + '" aria-hidden="true">★</span>'; return '<span class="ty-yildiz" role="img" aria-label="5 üzerinden ' + n + '">' + s + '</span>'; }
  function anahtarVar() { try { return Object.keys(localStorage).some(function (k) { return k.indexOf('-auth-token') > -1; }); } catch (e) { return false; } }
  function yukle(src) {
    return new Promise(function (tamam, hata) {
      var s = document.createElement('script'); s.src = src; s.onload = tamam; s.onerror = hata;
      (document.head || document.documentElement).appendChild(s);
    });
  }
  async function istemci() {
    if (window.__pkSb) return window.__pkSb;
    if (window.__pkKapi) { try { var k = await window.__pkKapi; if (k && k.sb) return k.sb; } catch (e) {} if (window.__pkSb) return window.__pkSb; }
    if (window.TetikteUye && TetikteUye.hazir) { try { await TetikteUye.hazir; } catch (e) {} if (window.__pkSb) return window.__pkSb; }
    if (!(window.supabase && window.supabase.createClient)) await yukle(KOK + 'kutuphane/supabase-2.112.3.js');
    return window.__pkSb || (window.__pkSb = window.supabase.createClient(SB_URL, SB_KEY));
  }

  var STIL = '.ty{margin:28px 0}.ty h2{margin:0 0 6px}.ty-ozet{color:var(--muted);margin:0 0 14px}.ty-ozet b{color:var(--ink)}'
    + '.ty-liste{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}'
    + '.ty-kart{background:var(--kagit);border:1px solid var(--line);border-radius:14px;padding:14px 16px}'
    + '.ty-kart p{margin:8px 0;white-space:pre-line;color:var(--ink);line-height:1.5}'
    + '.ty-alt{font-size:.85em;color:var(--muted)}.ty-gecti{display:inline-block;font-size:.8em;padding:1px 8px;border-radius:99px;'
    + 'background:color-mix(in srgb,var(--green) 18%,transparent);color:var(--ink);margin-left:6px}'
    + '.ty-yildiz{letter-spacing:1px}.ty-y{color:var(--line2)}.ty-y.dolu{color:var(--accent)}'
    + '.ty-bos{background:var(--kagit);border:1px dashed var(--line2);border-radius:14px;padding:16px;color:var(--muted)}'
    + '.ty-not{font-size:.85em;color:var(--muted);margin:10px 0 0}.ty-dugme{cursor:pointer;border:1px solid var(--line2);background:transparent;color:var(--ink);border-radius:10px;padding:8px 14px;font:inherit}'
    + '.ty-ana{cursor:pointer;border:0;background:var(--amber-dolgu);color:var(--amber-uzeri);border-radius:10px;padding:10px 18px;font:inherit;font-weight:600}'
    + '.ty-ana[disabled]{opacity:.6;cursor:default}'
    + '.ty-form{background:var(--kagit);border:1px solid var(--line);border-radius:14px;padding:16px;margin-top:16px;display:grid;gap:12px}'
    + '.ty-form label{display:grid;gap:4px;font-size:.92em}.ty-form textarea,.ty-form input[type=text],.ty-form select{font:inherit;color:var(--ink);background:var(--yuzey);'
    + 'border:1px solid var(--line2);border-radius:10px;padding:9px 11px}.ty-form textarea{min-height:110px;resize:vertical}'
    + '.ty-puan{display:flex;gap:4px;border:0;padding:0;margin:0}.ty-puan legend{font-size:.92em;margin-bottom:4px}'
    + '.ty-puan input{position:absolute;opacity:0;width:1px;height:1px}.ty-puan label{font-size:1.9em;cursor:pointer;color:var(--line2);line-height:1}'
    + '.ty-puan label.dolu{color:var(--accent)}.ty-puan input:focus-visible+label{outline:2px solid var(--link);border-radius:4px}'
    + '.ty-onay{display:flex!important;grid-template-columns:none;gap:8px;align-items:center}'
    + '.ty-mesaj{font-size:.92em}.ty-mesaj.hata{color:var(--red)}.ty-mesaj.tamam{color:var(--green)}'
    + '.ty-cagri{position:relative;background:var(--kagit);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:14px;padding:14px 44px 14px 16px;margin:0 0 16px}'
    + '.ty-cagri p{margin:4px 0 10px;color:var(--muted)}.ty-kapat{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;background:transparent;color:var(--muted);font-size:1.2em;cursor:pointer;border-radius:8px}'
    + '.ty-kapat:hover{background:var(--yuzey)}';
  function stilKoy() { if (document.getElementById('tyStil')) return; var s = document.createElement('style'); s.id = 'tyStil'; s.textContent = STIL; document.head.appendChild(s); }

  function kart(y) {
    return '<article class="ty-kart">' + yildiz(y.puan) + (y.gecti ? '<span class="ty-gecti" title="Üyenin kendi beyanı">Sınavı geçtiğini belirtti</span>' : '')
      + '<p>' + esc(y.metin) + '</p><div class="ty-alt"><b>' + esc(y.ad) + '</b> · ' + esc(SN[y.sinav] || y.sinav) + ' · ' + tarih(y.tarih)
      + (y.duzeltildi ? ' · düzenlendi' : '') + '</div></article>';
  }

  function listeCiz(kap, v) {
    var L = (v && v.yorumlar) || [], hepsi = kap.__hepsi;
    var ozet = !L.length ? ''
      : (v.ortalama != null ? '<p class="ty-ozet"><b>' + String(v.ortalama).replace('.', ',') + ' / 5</b> · ' + v.sayi + ' üye yorumu</p>'
        : '<p class="ty-ozet">' + v.sayi + ' üye yorumu · ortalama puan 5 yorumdan sonra gösterilir</p>');
    var govde = !L.length
      ? '<div class="ty-bos">Henüz yorum yok. İlk yorumlar üyelerimizden gelecek: burada yalnız ödemesi yapılmış ve en az 20 soru çözmüş üyelerin yorumu yayınlanır.</div>'
      : '<div class="ty-liste">' + (hepsi ? L : L.slice(0, GOSTER)).map(kart).join('') + '</div>'
        + (!hepsi && L.length > GOSTER ? '<p><button type="button" class="ty-dugme" data-ty-hepsi>Tüm yorumları göster (' + L.length + ')</button></p>' : '');
    kap.querySelector('[data-ty-liste]').innerHTML = ozet + govde
      + '<p class="ty-not">Yorumlar yalnız ödemesi yapılmış üyelerden gelir; olumlu ya da olumsuz, yazıldığı gibi yayınlanır. Yalnız küfür ve kişisel veri içeren yorumlar kaldırılır.</p>';
  }

  async function listeYukle(kap) {
    try {
      var sb = await istemci(); var r = await sb.rpc('yorum_liste', { p_sinav: null });
      if (r.error) throw r.error;
      kap.__veri = r.data; listeCiz(kap, r.data);
    } catch (e) {
      kap.querySelector('[data-ty-liste]').innerHTML = '<div class="ty-bos">Yorumlar şu an yüklenemedi.</div>';
    }
  }

  var MESAJ = {
    paket_yok: 'Yorum yazmak için ödemesi yapılmış bir paketin olmalı.', az_cozum: 'Yorum yazmak için en az 20 soru çözmüş olmalısın.',
    sinav_gecersiz: 'Yalnız satın aldığın sınav için yorum yazabilirsin.', puan_gecersiz: 'Lütfen 1 ile 5 arasında puan seç.',
    kisa: 'Yorum en az 20 karakter olmalı.', uzun: 'Yorum en fazla 1.200 karakter olabilir.',
    kisisel_veri: 'Yorumda telefon numarası ya da e-posta olmamalı.', baglanti: 'Yorumda internet bağlantısı olmamalı.',
    cok_sik: 'Az önce kaydettin; bir dakika sonra yeniden dene.', oturum_yok: 'Oturumun kapanmış, yeniden giriş yap.',
    yonetici: 'Yönetici hesabı yorum yazamaz.', gizli_kaldi: 'Kaydedildi. Bu yorum daha önce yönetim tarafından gizlenmişti; yeniden bakılıp yayına alınacak.'
  };

  function formCiz(kap, d) {
    var alan = kap.querySelector('[data-ty-form]'), y = d.yorumum || {}, ss = d.sinavlar || [];
    var puan = y.puan || 0;
    alan.innerHTML = '<form class="ty-form" novalidate>'
      + '<strong>' + (d.yorumum ? 'Yorumunu düzenle' : 'Tetikte hakkında yorum yaz') + '</strong>'
      + (d.yorumum && d.yorumum.durum === 'gizli' ? '<div class="ty-mesaj hata">Bu yorum yönetim tarafından gizlendi: ' + esc(d.yorumum.gizleme_neden || '') + '</div>' : '')
      + (ss.length > 1 ? '<label>Hangi sınav için?<select name="sinav">' + ss.map(function (s) { return '<option value="' + s + '"' + (s === y.sinav ? ' selected' : '') + '>' + esc(SN[s] || s) + '</option>'; }).join('') + '</select></label>'
        : '<input type="hidden" name="sinav" value="' + esc(ss[0] || '') + '">')
      + '<fieldset class="ty-puan"><legend>Puanın</legend>' + [1, 2, 3, 4, 5].map(function (i) {
          return '<input type="radio" name="puan" id="tyP' + i + '" value="' + i + '"' + (i === puan ? ' checked' : '') + '><label for="tyP' + i + '" title="' + i + ' yıldız" aria-label="' + i + ' yıldız">★</label>';
        }).join('') + '</fieldset>'
      + '<label>Yorumun<textarea name="metin" maxlength="1200" placeholder="Neyi işine yaradı, neyi eksik buldun? Olumsuz görüş de yayınlanır.">' + esc(y.metin || '') + '</textarea><span class="ty-not" data-ty-say></span></label>'
      + '<label>Adın (isteğe bağlı)<input type="text" name="ad" maxlength="60" autocomplete="name" placeholder="Örn. Ayşe Kaya → &quot;Ayşe K.&quot; diye görünür" value="' + esc(y.ad && y.ad !== 'Tetikte üyesi' ? y.ad : '') + '"></label>'
      + '<label class="ty-onay"><input type="checkbox" name="gecti"' + (y.gecti ? ' checked' : '') + '> Sınavı geçtim</label>'
      + '<p class="ty-not" style="margin:0">Yorumun adının yalnız ilk kelimesi ve soyadının baş harfiyle herkese açık yayınlanır; ad yazmazsan "Tetikte üyesi" görünür. Telefon, e-posta ya da bağlantı yazma. İstediğin zaman düzenleyip silebilirsin.</p>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="ty-ana" type="submit">' + (d.yorumum ? 'Güncelle' : 'Yayınla') + '</button>'
      + (d.yorumum ? '<button class="ty-dugme" type="button" data-ty-sil>Yorumumu sil</button>' : '') + '<span class="ty-mesaj" data-ty-mesaj role="status"></span></div>'
      + '</form>';
    var f = alan.querySelector('form'), say = alan.querySelector('[data-ty-say]'), mesaj = alan.querySelector('[data-ty-mesaj]');
    function boya() { var p = +((f.querySelector('input[name=puan]:checked') || {}).value || 0); f.querySelectorAll('.ty-puan label').forEach(function (l, i) { l.classList.toggle('dolu', i < p); }); }
    function sayac() { var n = f.metin.value.trim().length; say.textContent = n < 20 ? 'En az 20 karakter (' + n + ')' : n + ' / 1.200'; }
    f.addEventListener('change', boya); f.metin.addEventListener('input', sayac); boya(); sayac();
    function yaz(t, tur) { mesaj.textContent = t; mesaj.className = 'ty-mesaj' + (tur ? ' ' + tur : ''); }
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var p = +((f.querySelector('input[name=puan]:checked') || {}).value || 0);
      if (!p) return yaz(MESAJ.puan_gecersiz, 'hata');
      if (f.metin.value.trim().length < 20) return yaz(MESAJ.kisa, 'hata');
      var b = f.querySelector('button[type=submit]'); b.disabled = true; yaz('Kaydediliyor…');
      try {
        var sb = await istemci();
        var r = await sb.rpc('yorum_yaz', { p_sinav: f.sinav.value, p_puan: p, p_metin: f.metin.value, p_ad: f.ad.value, p_gecti: f.gecti.checked });
        if (r.error) throw r.error;
        var dr = r.data && r.data.durum;
        if (dr === 'tamam' || dr === 'gizli_kaldi') {
          yaz(dr === 'tamam' ? 'Teşekkürler, yorumun yayında.' : MESAJ.gizli_kaldi, 'tamam');
          document.querySelectorAll('[data-tetikte-yorumlar]').forEach(listeYukle);
          setTimeout(function () { durumYukle(kap); }, 1500);
        } else { yaz(MESAJ[dr] || 'Kaydedilemedi.', 'hata'); b.disabled = false; }
      } catch (er) { yaz('Kaydedilemedi, bağlantını kontrol edip yeniden dene.', 'hata'); b.disabled = false; }
    });
    var sil = alan.querySelector('[data-ty-sil]');
    if (sil) sil.addEventListener('click', async function () {
      if (sil.dataset.emin !== '1') { sil.dataset.emin = '1'; sil.textContent = 'Silmek için yeniden tıkla'; return; }
      sil.disabled = true;
      try {
        var sb = await istemci(); var r = await sb.rpc('yorum_sil_benim'); if (r.error) throw r.error;
        document.querySelectorAll('[data-tetikte-yorumlar]').forEach(listeYukle); durumYukle(kap);
      } catch (er) { yaz('Silinemedi, yeniden dene.', 'hata'); sil.disabled = false; }
    });
  }

  async function durumYukle(kap) {
    var alan = kap.querySelector('[data-ty-form]'); if (!alan) return;
    var formVar = kap.getAttribute('data-form') === '1', adres = kap.getAttribute('data-form-adres') || 'yorumlar.html';
    if (!anahtarVar()) {
      alan.innerHTML = '<p class="ty-not">Tetikte üyesiysen <a href="ogrenci.html">giriş yapıp</a> yorumunu yazabilirsin.</p>'; return;
    }
    try {
      var sb = await istemci(); var r = await sb.rpc('yorum_durumum'); if (r.error) throw r.error;
      var d = r.data || {};
      if (d.hak) {
        if (formVar) formCiz(kap, d);
        else alan.innerHTML = '<p><a class="ty-dugme" style="display:inline-block;text-decoration:none" href="' + esc(adres) + '">' + (d.yorumum ? 'Yorumunu düzenle →' : 'Sen de yorumunu yaz →') + '</a></p>';
      } else if (d.neden === 'az_cozum') {
        alan.innerHTML = '<p class="ty-not">Yorum yazabilmek için en az ' + d.gereken + ' soru çözmüş olmalısın (şu an ' + d.cozulen + ').</p>';
      } else alan.innerHTML = '';
    } catch (e) { alan.innerHTML = ''; }
  }

  async function cagriKur(el) {
    try { if (localStorage.getItem(CAGRI_KAPALI)) return; } catch (e) {}
    if (!anahtarVar()) return;
    try {
      var sb = await istemci(); var r = await sb.rpc('yorum_durumum'); if (r.error) return;
      var d = r.data || {}; if (!d.hak || d.yorumum) return;
      var adres = el.getAttribute('data-form-adres') || 'yorumlar.html';
      el.innerHTML = '<div class="ty-cagri" role="region" aria-label="Tetikte\'yi değerlendir"><strong>Tetikte\'yi değerlendirir misin?</strong>'
        + '<p>Görüşün sınava hazırlanan diğer adaylara yol gösterir. Olumlu ya da olumsuz, yazdığın gibi yayınlanır.</p>'
        + '<a class="ty-ana" style="display:inline-block;text-decoration:none" href="' + esc(adres) + '">Yorum yaz</a>'
        + '<button type="button" class="ty-kapat" aria-label="Kapat" data-ty-kapat>✕</button></div>';
      el.querySelector('[data-ty-kapat]').addEventListener('click', function () { try { localStorage.setItem(CAGRI_KAPALI, String(Date.now())); } catch (e) {} el.innerHTML = ''; });
    } catch (e) {}
  }

  function kur() {
    var kaplar = document.querySelectorAll('[data-tetikte-yorumlar]'), cagrilar = document.querySelectorAll('[data-tetikte-yorum-cagri]');
    if (!kaplar.length && !cagrilar.length) return;
    stilKoy();
    kaplar.forEach(function (kap) {
      kap.classList.add('ty');
      kap.innerHTML = '<h2>' + esc(kap.getAttribute('data-baslik') || 'Üyelerimiz ne diyor?') + '</h2><div data-ty-liste><p class="ty-ozet">Yorumlar yükleniyor…</p></div><div data-ty-form></div>';
      kap.addEventListener('click', function (e) { if (e.target.closest('[data-ty-hepsi]')) { kap.__hepsi = true; listeCiz(kap, kap.__veri); } });
      listeYukle(kap); durumYukle(kap);
    });
    cagrilar.forEach(cagriKur);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
