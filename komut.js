/* ============================================================================
   TETIKTE — KOMUT PALETI  (Ctrl+K / Cmd+K)          kuruldu 24.08.2026

   NEDEN VAR
   Sitede 40 arac ve 10 konu var. Cem'in tespiti dogruydu: bu kadar farkli
   konunun oldugu yerde ziyaretci kendi konusunu goremiyor. Menu buyudukce
   sorun buyur; arama kutusu ise sayfanin ortasinda kalir.
   Komut paleti iki sorunu birden kapatir: nerede olursan ol Ctrl+K, yaz, git.

   NEDEN BOYLE YAZILDI
   - Bagimlilik yok, cerceve yok. Tek dosya, ~9 KB, onbellege girer.
   - Arac dizini dosyanin icinde: fazladan ag istegi YOK.
   - Turkce arama gercekten Turkce: "musavir" yazan "Musavir"i de bulur,
     "İ" ile "I" ayni sayilir. Bu, Turkiye'de en cok atlanan ayrintidir.
   - Klavye tam: ok tuslari, Enter, Esc, Tab tuzagi, odak geri verilir.
   - Erisilebilir: role=dialog, aria-modal, aria-activedescendant, canli sayim.
   - Sayfa JS'siz de calisir; palet bir EK'tir, gezinmenin sarti degildir.
   ========================================================================== */

(function () {
  'use strict';

  /* ---- ARAC DIZINI ---------------------------------------------------------
     Konu adlari ve arac adlari katalogdan okundu, uydurulmadi.
     'e' alani = ek arama kelimeleri (kisaltma, es anlam, halk agzi).      */
  /* 30.09 Cem "site sadece SMMM başlama + bitirme": işletme araçları dizinden çıktı (sayfalar yerinde,
     menu.js GIZLI listesinde). Eski dizin git geçmişinde (bu committen önceki komut.js). */
  var KONULAR = [
    ['SMMM sınavları', [
      ['Soru çöz', 'sorular.html', 'soru coz banka sgs staja giris yeterlilik bitirme ders'],
      ['5 örnek soru çöz', 'kaydir/vitrin/ornek-sgs.html', 'ornek soru ucretsiz seviye test olcum'],   /* 27.10 Cem ("bütün 30 soru bağlantılarını 5 örnek soruya çevir") */
      /* 24.11 Cem ("iki kere arattıran şeyleri düzelt"): menüde olup aramada çıkmayan sayfalar eklendi; 'Deneme' artık
         sınav gibi deneme sayfasına gider (paket kapısı üyeyi kendi sınavının denemesine götürür). */
      ['Yanlışlarım', 'yanlislarim.html', 'yanlis yanlislarim hata tekrar kutu yanlis kutusu'],
      ['Konu konu çöz · Yeterlilik', 'konular.html', 'konu konular konu listesi yeterlilik smmm'],
      ['Konu konu çöz · Staja Giriş', 'konular.html?sinav=sgs', 'konu konular konu listesi sgs staja giris'],   /* 20.12 */
      ['En çok çıkan konular', 'en-cok-cikan-sorular.html', 'cikmis cikmis sorular en cok cikan sik sorulan gecmis sinav'],
      ['Sınav duyuruları', 'sinav-nobeti.html', 'duyuru tesmer turmob sinav tarihi basvuru takvim'],
      /* 08.10 Cem "canlı deneme kaldır": arama satırı çıktı (sayfa GİZLİ) */
      /* 02.10 gizli: ['Günün tuzağı', 'tuzak.html', 'tuzak gunun sorusu'], */
      /* 07.10 Cem ("ulaşamasın bunlara"): genc · donem-plani · songun · karsilastirma GİZLİ; sayfalar silinmedi. */
    ]],
    ['Hesap ve sayfalar', [
      ['Hesabım / öğrenci girişi', 'ogrenci.html', 'giris uye kayit hesap oturum'],
      ['Fiyatlar ve paketler', 'fiyat.html', 'fiyat paket ucret kac para'],
      ['Satın al', 'satin-al.html', 'satin al paket al siparis odeme yap'],
      ['Ödeme, taksit ve fatura', 'fiyat.html', 'taksit odeme kart kredi karti havale eft iyzico fatura e-arsiv'],
      ['İade ve iptal koşulları', 'teslimat-iade.html', 'iade iptal cayma vazgec geri odeme teslimat'],
      ['Şifremi unuttum / şifre değiştir', 'ogrenci.html', 'sifre sifremi unuttum parola degistir sifirla giremiyorum'],
      ['Cihazlarım', 'ogrenci.html', 'cihaz cihazlarim telefon bilgisayar cihaz siniri cikar'],
      ['İletişim', 'iletisim.html', 'iletisim mail telefon ulas destek yardim'],
      ['Aydınlatma metni (KVKK)', 'kvkk.html', 'kvkk gizlilik veri guvenlik aydinlatma kisisel']
    ]]
  ];


  /* ---- TURKCE KATLAMA ------------------------------------------------------
     Aramada "musavir" -> "müşavir", "IHALE" -> "ihale" eslesmeli.
     toLocaleLowerCase('tr') tek basina yetmez: kullanici Turkce harfleri
     genelde ASCII yazar. Iki tarafi da ASCII'ye indiriyoruz.               */
  var HARF = { 'ı':'i','İ':'i','I':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g',
               'ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c' };
  function katla(s) {
    s = String(s == null ? '' : s);
    var o = '', i, c;
    for (i = 0; i < s.length; i++) { c = s[i]; o += (HARF[c] || c); }
    return o.toLowerCase();
  }

  /* ---- DIZINI DUZLESTIR ---------------------------------------------------- */
  var KAYIT = [];
  KONULAR.forEach(function (k) {
    k[1].forEach(function (a) {
      KAYIT.push({ ad: a[0], yol: a[1], konu: k[0], ara: katla(a[0] + ' ' + a[2] + ' ' + k[0]) });
    });
  });

  /* 04.10 site turu (Cem "her tuşa bas"): "amortisman" yazan "Eşleşme yok" görüyordu - dizinde ders/konu yoktu.
     Açık sınavların dersleri ve konu adları soru dizininden (veri/soru-dizini.json, sorular.html ile aynı kaynak)
     palet ilk açıldığında bir kez yüklenir. Ders sayfası paketsize paket kapısını gösterir (giriş / paketler). */
  var dizinYuklendi = false;
  function dersleriYukle() {
    if (dizinYuklendi) return; dizinYuklendi = true;
    try {
      fetch('/veri/soru-dizini.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.sinavlar) return;
        d.sinavlar.forEach(function (s) {
          if (s.durum !== 'acik') return;
          (s.dersler || []).forEach(function (x) {
            if (!x.sayfa) return;
            var konular = (x.konular || []).map(function (k) { return k.ad; }).join(' ');
            KAYIT.push({ sinav: s.kod, ad: x.ad, yol: '/' + x.sayfa, konu: s.ad + ' dersleri', ara: katla(x.ad + ' ' + konular + ' ' + (x.ara || '') + ' ' + s.ad + ' ' + (s.uzun || '')) });
            /* 23.11 Cem "Amazon/YouTube gibi" (denetim C19 "arama konu bulmuyor"): konu da ayrı sonuç olur; tık = ders sayfası
               ?konu=<ad> (kasa-yukle.js sırayı o konuya indirir; ad tutmazsa bütün ders açılır). Konu adı ders adından önce gelir. */
            (x.konular || []).forEach(function (k) {
              if (!k || !k.ad) return;
              var ad = k.ad.charAt(0).toLocaleUpperCase('tr-TR') + k.ad.slice(1);
              KAYIT.push({ sinav: s.kod, ad: ad, yol: '/' + x.sayfa + '?konu=' + encodeURIComponent(k.ad), konu: x.ad + ' · ' + s.ad + ' konusu', ara: katla(k.ad + ' ' + x.ad), tur: 'konu' });
            });
          });
        });
        dizinHazir = true; konulariKoy(); if (acik && girdi) ciz(girdi.value);
      }).catch(function () {});
      konulariYukle();
    } catch (e) {}
  }

  /* 25.12 Cem ("Amazon/YouTube gibi, ne yazsan bulsun"): soru dizini ders başına yalnız 3 konu taşıyor. Konu sayfalarının kendi
     listesi (sgs/smmm-ders-havuz.json) okunur, HER konu ayrı sonuç olur ve kendi sayfasına (konu.html) gider; yeterlilikte sesli
     dersin alt başlıkları da aranır. Listesi olmayan derslerde (Türkçe, Matematik …) dizindeki 3 konu kalır.
     🚫 GÖRMEZ: soru metinleri (paralı içerik, tarayıcıya inmez). */
  var dizinHazir = false, HVZ = {}, KDERS = null, KDSGS = null, konuKondu = {};
  function konulariYukle() {
    var al = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    Promise.all([al('/veri/deneme/sgs-ders-havuz.json'), al('/veri/deneme/sgs-konu-dersi.json')]).then(function (r) { KDSGS = r[1]; HVZ.sgs = r[0];   /* 26.12: dersi yayında olan konu ▶ ile, sorusu olmayanlar (ek) da listede */
      if (r[0] && r[1] && r[1].ek) Object.keys(r[1].ek).forEach(function (d) { var H = r[0].dersler[d]; if (H) Object.keys(r[1].ek[d]).forEach(function (k) { if (H.konular.indexOf(k) < 0) H.konular.push(k); }); });
      konulariKoy(); });
    Promise.all([al('/veri/deneme/smmm-ders-havuz.json'), al('/veri/deneme/smmm-konu-dersi.json')]).then(function (r) { KDERS = r[1]; HVZ.smmm = r[0]; konulariKoy(); });
  }
  function konulariKoy() {
    if (!dizinHazir) return;
    [['smmm', 'Yeterlilik', ''], ['sgs', 'Staja Giriş', 'sinav=sgs&']].forEach(function (S) {
      var kod = S[0], h = HVZ[kod]; if (!h || !h.dersler || konuKondu[kod]) return; konuKondu[kod] = 1;
      Object.keys(h.dersler).forEach(function (dad) {
        var d = h.dersler[dad], sayfa = '/' + d.sayfa, dkod = String(d.sayfa || '').split('/').pop().replace(/\.html$/, ''), dolu = {};
        (d.sorular || []).forEach(function (s) { dolu[s[1]] = 1; });
        KAYIT = KAYIT.filter(function (r) { return !(r.tur === 'konu' && r.sinav === kod && r.yol.indexOf(sayfa + '?') === 0); });
        (d.konular || []).forEach(function (ad, i) {
          var KX = kod === 'smmm' ? KDERS : KDSGS, dr = (KX && KX.dersler && KX.dersler[dad] && KX.dersler[dad][ad]) || [];
          if (!ad || (!dolu[i] && !(kod === 'sgs' && dr.length))) return;
          var ek = dr.map(function (x) { return x.ad + ' ' + (x.basliklar || []).join(' '); }).join(' ');
          KAYIT.push({ sinav: kod, ad: (dr.length ? '▶ ' : '') + ad.charAt(0).toLocaleUpperCase('tr-TR') + ad.slice(1), yol: '/konu.html?' + S[2] + 'ders=' + dkod + '&konu=' + encodeURIComponent(ad), konu: dad + ' · ' + S[1] + ' konusu', ara: katla(ad + ' ' + dad + ' ' + ek), tur: 'konu' });
        });
      });
    });
    if (acik && girdi) ciz(girdi.value);
  }

  /* ---- ESLESTIRME ----------------------------------------------------------
     Puanlama: adin basindan eslesme > ad icinde > ek kelimelerde.
     Boylece "marka" yazinca "Marka Radari" once, "Markanla ne
     yapabilirsin" sonra gelir.                                            */
  /* 24.11 Cem ("iki kere arattıran"): Yeterlilik üyesi "kıdem tazminatı" yazınca ilk sonuç Staja Giriş dersiydi (paketinde yok).
     Cihazda seçili sınavın (tt_sinav; Hesabım ve ana sayfadaki sekme yazar) dersleri ve konuları öne alınır; öteki sınav
     listeden ÇIKMAZ, arkaya düşer. 🚫 GÖRMEZ: paketi; yalnız cihazdaki sınav seçimine bakar. */
  function benimSinav() { try { var v = localStorage.getItem('tt_sinav'); return v === 'yeterlilik' ? 'smmm' : (v === 'sgs' || v === 'kgk' ? v : ''); } catch (e) { return ''; } }
  /* harf hatası: iki kelime arasındaki düzeltme uzaklığı (ekle / sil / değiştir); 'en' aşılınca erken çıkar */
  function uzaklik(a, b, en) {
    if (Math.abs(a.length - b.length) > en) return en + 1;
    var o = [], i, j; for (j = 0; j <= b.length; j++) o[j] = j;
    for (i = 1; i <= a.length; i++) {
      var sol = o[0], kucuk = i; o[0] = i;
      for (j = 1; j <= b.length; j++) { var t2 = o[j]; o[j] = Math.min(o[j] + 1, o[j - 1] + 1, sol + (a[i - 1] === b[j - 1] ? 0 : 1)); sol = t2; if (o[j] < kucuk) kucuk = o[j]; }
      if (kucuk > en) return en + 1;
    }
    return o[b.length];
  }
  function yakinAra(parca) {
    var ben = benimSinav();
    return KAYIT.map(function (r) {
      var kel = r.kel || (r.kel = r.ara.split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 4; })), adk = katla(r.ad), puan = 0, tutan = 0;
      parca.forEach(function (p) {
        if (p.length < 5) return;
        var en = p.length >= 8 ? 2 : 1, iyi = en + 1, adda = false;
        for (var i = 0; i < kel.length; i++) { var u = uzaklik(p, kel[i], en); if (u < iyi) { iyi = u; adda = adk.indexOf(kel[i]) > -1; if (!u) break; } }
        if (iyi <= en) { tutan++; puan += (adda ? 50 : 10) - iyi; }
      });
      return tutan === parca.length ? { r: r, puan: puan + (r.tur === 'konu' ? 30 : 0) + (r.sinav && r.sinav === ben ? 60 : 0) } : null;
    }).filter(Boolean).sort(function (a, b) { return b.puan - a.puan; }).map(function (x) { return x.r; });
  }
  function ara(q, suzulu) {
    var t = katla(q).trim(), ben = benimSinav();
    if (!t) return KAYIT.filter(function (r) { return !r.sinav || !ben || r.sinav === ben; }).concat(KAYIT.filter(function (r) { return r.sinav && ben && r.sinav !== ben; }));
    var parca = t.split(/\s+/);
    /* 23.11: Türkçe ek toleransı - kelimenin sonundaki TEK ek atılmış hâli de aranır, kök en az 4 harf
       ("iadesi" -> "iade", "amortismani" -> "amortisman"; "turkce" -> "turkc", "ataturk"e düşmez) */
    var EKLER = ['leri', 'lari', 'nin', 'nun', 'dan', 'den', 'tan', 'ten', 'ler', 'lar', 'si', 'su', 'in', 'un', 'da', 'de', 'ta', 'te', 'i', 'u', 'e', 'a'];
    var kok = parca.map(function (p) {
      for (var j = 0; j < EKLER.length; j++) { var e = EKLER[j]; if (p.length - e.length >= 4 && p.slice(-e.length) === e) return p.slice(0, -e.length); }
      return p;
    });
    function puanla(tumu) {
      return KAYIT.map(function (r) {
        var ad = katla(r.ad).replace(/^▶ /, ''), puan = 0, tutan = 0;
        parca.forEach(function (p, n) {
          var q = r.ara.indexOf(p) > -1 ? p : (r.ara.indexOf(kok[n]) > -1 ? kok[n] : '');
          if (!q) return;
          tutan++;
          if (ad.indexOf(q) === 0) puan += 100;
          else if (ad.indexOf(q) > -1) puan += 50;
          else puan += 10;
        });
        if (ad === t) puan += 200;   /* 25.12: yazılanın tam adı (ders ya da konu) en üstte */
        if (r.tur === 'konu' && puan >= 50) puan += 30;
        if (puan && r.sinav && r.sinav === ben) puan += 30;   /* 24.11: üyenin kendi sınavı önce */   /* adında geçen konu, aynı kelimeyi yalnız anahtar listesinde taşıyan dersten önce */
        return (tumu ? tutan === parca.length : tutan > 0) ? { r: r, puan: puan + tutan * 5 } : null;
      }).filter(Boolean).sort(function (a, b) { return b.puan - a.puan; })
        .map(function (x) { return x.r; });
    }
    /* 26.12 (dış rapor): "sgs vergi hukuku" 204 sonuç veriyordu; sınav adı konu adlarında geçmediği için "en az bir kelime" aramasına düşüyordu.
       Sınav adı artık süzgeçtir: o sınavın kayıtları ile sınavsız sayfalar kalır, geri kalan kelimeler aranır. */
    if (!suzulu) {
      var sn = '', kalan = ' ' + t + ' ';
      [['sgs', /\b(smmm )?staja giris\b|\bsgs\b/g], ['kgk', /\bkgk\b/g], ['smmm', /\b(smmm )?(yeterlilik|yeterlik|bitirme)\b|\bsmmm\b/g]].forEach(function (x) {
        if (sn) return; var y = kalan.replace(x[1], ' '); if (y !== kalan) { sn = x[0]; kalan = y; } });
      kalan = kalan.replace(/\s+/g, ' ').trim();
      if (sn && kalan) {
        var hepsi = KAYIT, l; KAYIT = KAYIT.filter(function (r) { return !r.sinav || r.sinav === sn; });
        try { l = ara(kalan, true); } finally { KAYIT = hepsi; }
        if (l.length) return l;
      }
    }
    var tam = puanla(true);
    /* hiçbir sonuç bütün kelimeleri taşımıyorsa en az birini taşıyanlar ("kdv iadesi" -> KDV geçen dersler) */
    if (tam.length) return tam;
    var bir = puanla(false);
    /* 24.11: hiç eşleşme yoksa harf hatasına bak ("amortsman" -> Amortisman; 5+ harfte 1, 8+ harfte 2 harf) */
    return bir.length ? bir : yakinAra(parca);
  }

  /* GTIP kodu yazildiysa dogrudan sorguya goturen ozel satir uretilir.
     Gumruk tarife pozisyonu 4, 6, 8, 10 veya 12 hanelidir; nokta serbest. */
  function gtipSatiri(q) {
    return null; /* 30.09: GTİP gizli (site yalnız SMMM sınavları) */
    var rakam = q.replace(/[.\s]/g, '');
    if (!/^\d{4}(\d{2})?(\d{2})?(\d{2})?(\d{2})?$/.test(rakam)) return null;
    return { ad: rakam + ' kodunu sorgula', yol: 'gtip.html?kod=' + rakam,
             konu: 'Doğrudan işlem', vurgu: true };
  }

  /* ---- ARAYUZ -------------------------------------------------------------- */
  var kok, girdi, liste, sayim, acik = false, sonuc = [], secili = 0, oncekiOdak = null;

  function kur() {
    kok = document.createElement('div');
    kok.className = 'kp-ort';
    kok.hidden = true;
    kok.innerHTML =
      '<div class="kp-perde" data-kapat="1"></div>' +
      '<div class="kp" role="dialog" aria-modal="true" aria-label="Komut paleti">' +
        '<div class="kp-ust">' +
          '<input class="kp-girdi" type="text" role="combobox" aria-expanded="true" ' +
                 'aria-controls="kp-liste" aria-autocomplete="list" autocomplete="off" ' +
                 'spellcheck="false" placeholder="Ara: ders, konu, sayfa… (ör. amortisman)">' +
          '<kbd class="kp-esc">esc</kbd>' +
          /* 31.10 telefon taraması: telefonda "esc" gizli, ✕ yoktu (kural: her katman ✕ ile kapanır) */
          '<button type="button" class="kp-x" aria-label="Aramayı kapat">✕</button>' +
        '</div>' +
        '<ul class="kp-liste" id="kp-liste" role="listbox" aria-label="Sonuçlar"></ul>' +
        '<div class="kp-alt">' +
          '<span><kbd>↑</kbd><kbd>↓</kbd> gez</span>' +
          '<span><kbd>enter</kbd> aç</span>' +
          '<span class="kp-sayim" aria-live="polite"></span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(kok);
    girdi = kok.querySelector('.kp-girdi');
    liste = kok.querySelector('.kp-liste');
    sayim = kok.querySelector('.kp-sayim');

    girdi.addEventListener('input', function () { ciz(girdi.value); });
    kok.addEventListener('mousedown', function (e) { if (e.target.dataset.kapat) kapat(); });
    kok.querySelector('.kp-x').addEventListener('click', function (e) { e.preventDefault(); kapat(); });
    liste.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-yol]');
      if (li) git(li.dataset.yol);
    });
    liste.addEventListener('mousemove', function (e) {
      var li = e.target.closest('li[data-yol]');
      if (li && +li.dataset.i !== secili) { secili = +li.dataset.i; imle(); }
    });
  }

  function ciz(q) {
    sonuc = ara(q);
    var ozel = gtipSatiri(q.trim());
    if (ozel) sonuc.unshift(ozel);
    secili = 0;

    if (!sonuc.length) {
      liste.innerHTML = '<li class="kp-yok">Eşleşme yok.</li><li class="kp-satir" role="option" id="kp-s0" data-i="0" data-yol="/sorular.html" aria-selected="false"><span>Bütün dersler: Sınavlar sayfası</span></li>';
      sonuc = [{ ad: 'Bütün dersler', yol: '/sorular.html', konu: '' }];
      sayim.textContent = 'sonuç yok';
      return;
    }
    var oncekiKonu = null, html = '';
    sonuc.forEach(function (r, i) {
      if (r.konu !== oncekiKonu) {
        html += '<li class="kp-konu" role="presentation">' + kacir(r.konu) + '</li>';
        oncekiKonu = r.konu;
      }
      html += '<li class="kp-satir' + (r.vurgu ? ' kp-vurgu' : '') + '" role="option" ' +
              'id="kp-s' + i + '" data-i="' + i + '" data-yol="' + kacir(r.yol) + '" ' +
              'aria-selected="false"><span>' + kacir(r.ad) + '</span>' +
              '<kbd class="kp-git">↵</kbd></li>';
    });
    liste.innerHTML = html;
    sayim.textContent = sonuc.length + ' sonuç';
    imle();
  }

  function kacir(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
    });
  }

  function imle() {
    var satirlar = liste.querySelectorAll('.kp-satir');
    satirlar.forEach(function (li) {
      var s = +li.dataset.i === secili;
      li.classList.toggle('secili', s);
      li.setAttribute('aria-selected', s ? 'true' : 'false');
      if (s) {
        girdi.setAttribute('aria-activedescendant', li.id);
        var lr = li.getBoundingClientRect(), kr = liste.getBoundingClientRect();
        if (lr.bottom > kr.bottom) liste.scrollTop += lr.bottom - kr.bottom;
        else if (lr.top < kr.top) liste.scrollTop -= kr.top - lr.top;
      }
    });
  }

  function ac() {
    if (acik) return;
    if (!kok) kur();
    oncekiOdak = document.activeElement;
    acik = true;
    kok.hidden = false;
    document.documentElement.classList.add('kp-kilit');
    girdi.value = '';
    ciz('');
    dersleriYukle();
    girdi.focus();
  }

  function kapat() {
    if (!acik) return;
    acik = false;
    kok.hidden = true;
    document.documentElement.classList.remove('kp-kilit');
    if (oncekiOdak && oncekiOdak.focus) oncekiOdak.focus();   /* odagi geri ver */
  }

  function git(yol) { if (yol) location.href = yol; }

  /* ---- KLAVYE --------------------------------------------------------------
     Ctrl+K her yerden acar. Kullanici bir metin kutusuna yaziyorsa
     kisayol yine calisir (Ctrl+K yazi yazarken kullanilan bir tus degil),
     ama tek basina "/" gibi bir kisayol koymuyoruz - o, form doldururken
     kullaniciyi bogar.                                                     */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      acik ? kapat() : ac();
      return;
    }
    if (!acik) return;

    if (e.key === 'Escape') { e.preventDefault(); kapat(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!sonuc.length) return;
      secili = (secili + (e.key === 'ArrowDown' ? 1 : -1) + sonuc.length) % sonuc.length;
      imle();
      return;
    }
    if (e.key === 'Home') { e.preventDefault(); secili = 0; imle(); return; }
    if (e.key === 'End')  { e.preventDefault(); secili = sonuc.length - 1; imle(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (sonuc[secili]) git(sonuc[secili].yol);
      return;
    }
    /* Tab tuzagi: palet acikken odak disari kacmasin. Icinde tek odaklanabilir
       oge var (girdi), o yuzden Tab'i girdiye geri baglamak yeterli. */
    if (e.key === 'Tab') { e.preventDefault(); girdi.focus(); }
  });

  /* ---- ACMA DUGMESI --------------------------------------------------------
     Kisayolu bilmeyen de gorsun diye. Dokunmatik cihazda klavye yok, orada
     dugme tek yoldur; bu yuzden dugme her zaman durur.                     */
  function dugmeKur() {
    if (document.querySelector('.kp-dugme')) return;          /* iki kez kurulmasin */

    /* Sitede iki ayri ust yapi var (olculdu 24.08): ana sayfada nav.navlinks,
       45 arac sayfasinda .top seridi. 12 sayfada hicbiri yok - oralarda dugme
       KONMAZ, kisayol yine calisir. Yazdirilan sayfalara da dugme konmaz. */
    var yer = document.querySelector('[data-komut-dugme]') ||
              document.querySelector('nav .navlinks') ||
              document.querySelector('.top');
    if (!yer) return;

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'kp-dugme';
    b.setAttribute('aria-keyshortcuts', 'Control+K');
    b.innerHTML = '<span>Ara</span><kbd>Ctrl</kbd><kbd>K</kbd>';
    b.addEventListener('click', ac);

    if (yer.classList.contains('top')) yer.appendChild(b);    /* serit: sona */
    else yer.insertBefore(b, yer.firstChild);                 /* nav: basa */
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', dugmeKur);
  else dugmeKur();

  /* disaridan da acilabilsin (ornegin sayfa icindeki bir baglantidan) */
  window.TetikteKomut = { ac: ac, kapat: kapat };
})();
