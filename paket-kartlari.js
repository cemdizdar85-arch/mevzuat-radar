/* paket-kartlari.js — 28.10.2026 Cem ("tüm fiyatlar sekmesi ilk sayfadaki gibi olsun, nerede fiyat göster varsa"):
   paket kartlarının TEK kaynağı. index.html ve fiyat.html aynı kartları, aynı rakamı, aynı süzgeci kullanır; kart içeriği ya da
   fiyat yazımı yalnız burada değişir. Rakamlar fiyat-motoru.js'ten (önce o yüklenir). Biçim: paket-kartlari.css.
   Kullanım: <section id="paketler"> içinde <p id="paketBas"> + <div class="pk-kartlar" data-pk-kartlar></div>;
   PaketKartlari.kur() bir kez, PaketKartlari.suz('sgs'|'yeterlilik'|'kgk') her sınav seçiminde. */
(function(){
  /* 17.10 SGS Tam Paket + 28.10 Sadece 7 Deneme · 18.10 Yeterlilik ders sayısı seçicili kart · 28.10 Yeterlilik Son 20 Gün
     (son20-yet, 8 Kasım = 28 Kasım − 20; kalan gün [data-yet20-gun]). Üstü çizili fiyat YOK (25.09 kararı).
     28.10 Cem şart onayı: Yeterlilik kartlarında ders ders devam sözü satırları (kampanya-son-20-gun.html 5. madde). */
  var KARTLAR =
    /* 23.11 Cem: Tam Paket kartı SGS 2027 paketi olur, "Son 20 Gün: 7 deneme" maddesi ve "Sadece 7 Deneme" kartı kalkar */
    '<article class="pk-kart" data-paket="sgs-2027"><p class="pk-sinav">SMMM Staja Giriş · 2027</p><h3>SGS 2027 Paketi</h3>'
  + '<p class="pk-fiyat" data-fiyat>—</p><p class="pk-alt" data-dahil></p><p class="pk-alt pk-taksit" data-taksit hidden></p>'
  + '<ul><li>Sınırsız soru: bankanın tamamı</li><li>Her sorunun dayandığı madde altında yazar</li><li>Nisan 2027 SGS\'sinden 3 gün sonrasına kadar</li></ul>'
  + '<a class="pk-al" href="satin-al.html?paket=sgs-2027">Satın al</a><p class="pk-sonra" data-sonra></p><p class="pk-guven">🔒 iyzico ile güvenli ödeme · e-arşiv fatura · <a href="teslimat-iade.html">iade koşulları</a></p></article>'
  + '<article class="pk-kart" data-paket="yeterlilik-1"><p class="pk-sinav">SMMM Yeterlilik</p><h3>Seçtiğin dersler</h3>'
  + '<div class="pk-ders" role="group" aria-label="Kaç ders seçiyorsun?"><button type="button" data-n="1" aria-pressed="true">1 ders</button><button type="button" data-n="2" aria-pressed="false">2 ders</button><button type="button" data-n="3" aria-pressed="false">3 ders</button><button type="button" data-n="4" aria-pressed="false">4 ders</button></div>'
  + '<p class="pk-fiyat" data-fiyat>—</p><p class="pk-alt" data-dahil></p><p class="pk-alt pk-taksit" data-taksit hidden></p>'
  + '<ul><li>Yalnız kaldığın sınav dersleri</li><li>Sorularda Nöbetçi&#39;nin sesli, tahtada çizerek çözümü</li></ul>'   /* 02.11 Cem: söz kalktı · 19.12 Cem ("onları kaldırdık, soruları siteye ekledik, ses anlatım hepsini yaptık"): deneme maddesi kalktı. Ölçüm 19.12: ses kovasında 2.913 Yeterlilik sorusunun çözüm sesi var; konu dersi sesi 0 (konu_dersi tablosu boş) → konu anlatımı yazılmadı, yüklenince eklenir */
  + '<a class="pk-al" href="satin-al.html?paket=yeterlilik-1">Satın al</a><p class="pk-sonra" data-sonra></p><p class="pk-guven">🔒 iyzico ile güvenli ödeme · e-arşiv fatura · <a href="teslimat-iade.html">iade koşulları</a></p></article>'
  + '<article class="pk-kart pk-one" data-paket="yeterlilik-tum"><p class="pk-sinav">SMMM Yeterlilik</p><h3>Tüm dersler</h3>'
  + '<p class="pk-fiyat" data-fiyat>—</p><p class="pk-alt" data-dahil></p><p class="pk-alt pk-taksit" data-taksit hidden></p>'
  + '<ul><li>Sınırsız soru: sekiz dersin tamamı</li><li>Sorularda Nöbetçi&#39;nin sesli, tahtada çizerek çözümü</li></ul>'
  + '<a class="pk-al" href="satin-al.html?paket=yeterlilik-tum">Satın al</a><p class="pk-sonra" data-sonra></p><p class="pk-guven">🔒 iyzico ile güvenli ödeme · e-arşiv fatura · <a href="teslimat-iade.html">iade koşulları</a></p></article>'
  + '<article class="pk-kart" data-paket="son20-yet"><p class="pk-sinav">SMMM Yeterlilik · Son 20 Gün</p><h3>Sadece Denemeler</h3>'
  + '<p class="pk-fiyat" data-fiyat>—</p><p class="pk-alt" data-dahil></p>'
  + '<ul><li>8 dersin her birinde 5 deneme</li><li>Konu görevleri ve açıklamalar</li><li>Kalırsan sonraki dönemin Son 20 Gün paketi ücretsiz</li></ul>'
  + '<a class="pk-al" href="satin-al.html?paket=son20-yet">Satın al</a><p class="pk-sonra" data-yet20-gun></p></article>';

  function tlx(n){ return typeof tl === 'function' ? tl(n) : String(n); }

  /* 31.12 Cem ("Düzelt, yayına al": paketi alan üye fiyat sayfasında hâlâ "Satın al" görüp "satın aldım, niye böyle görünüyor"
     diye yazdı): paketi AÇIK üyede kart "Paketin açık · … kadar" + "Derslere git" olur. Kural sunucudaki _paket_kapsar ile aynı:
     SGS 2027'yi yalnız sgs-2027/tam/kurucu kapsar (süren 2026 SGS paketi kapsamaz, üye yeni yılı alabilir); Yeterlilik'te ders
     listesi yoksa hepsi kapsanır, ders ders alan üye ders ekleyebilir ya da tüm derslere geçebilir. Kaynak uye-durumu.js.
     🚫 GÖRMEZ: girişsiz tarayıcı (kim olduğu bilinmez, normal kart) · Son 20 Gün kartı · yalnız görünümdür, kilit sunucuda. */
  var UYE = null;
  function sahiplik(id){
    var x = UYE && UYE.sinavlar && UYE.sinavlar[sinavi(id)]; if(!x || x.durum !== 'aktif' || !x.paket || /^son20-/.test(id)) return '';
    var v = x.paket; if(v === 'tam' || v === 'kurucu') return 'tam';
    if(id === 'sgs-2027') return v === 'sgs-2027' ? 'tam' : '';
    if(!/^yeterlilik/.test(id)) return '';
    if(!x.dersler || !x.dersler.length) return 'tam';
    return id === 'yeterlilik-tum' ? '' : 'ders';
  }
  function kadar(t){
    var y = window.TetikteUye && TetikteUye.tarihYazi ? TetikteUye.tarihYazi(t) : ''; if(!y) return '';
    var ek = { 2026:'ya', 2027:'ye', 2028:'e', 2029:'a', 2030:'a', 2031:'e' }[String(t).slice(0, 4)];
    return ' · ' + y + (ek ? "'" + ek + ' kadar' : ' tarihine kadar');
  }
  function uyeCiz(k){
    [].forEach.call(k.querySelectorAll('.pk-acik,.pk-ekle'), function(e){ e.remove(); }); k.classList.remove('pk-sahip');
    var id = k.getAttribute('data-paket'), s = sahiplik(id); if(!s) return;
    var sn = sinavi(id), x = UYE.sinavlar[sn], a = k.querySelector('.pk-al'), p = document.createElement('p');
    p.className = 'pk-acik'; p.textContent = '✓ Paketin açık' + (s === 'ders' ? ' · ' + x.dersler.join(', ') : '') + kadar(x.bitis);
    k.querySelector('h3').insertAdjacentElement('afterend', p);
    if(s === 'tam') k.classList.add('pk-sahip');
    else { var e = document.createElement('a'); e.className = 'pk-ekle'; e.href = 'satin-al.html?paket=' + id + '&ekle=1'; e.textContent = 'Paketine ders ekle'; a.insertAdjacentElement('afterend', e); }
    a.textContent = 'Derslere git'; a.setAttribute('href', TetikteUye.SINAVLAR[sn].gir); a.removeAttribute('aria-disabled');
  }
  function uye(d){
    UYE = d && d.oturum ? d : null;
    [].forEach.call(document.querySelectorAll('.pk-kart[data-paket]'), function(k){ try{ ciz(k); }catch(e){} });
  }
  document.addEventListener('tetikte-uye', function(e){ uye(e.detail); });

  function ciz(k){ kartCiz(k); if(k.parentNode) uyeCiz(k); }

  /* kart çizimi (17.10 ana sayfadan taşındı): ana rakam + KDV yazımı, erken kayıt, ön satış */
  function kartCiz(k){
    var p = paketBul(k.getAttribute('data-paket')); if(!p){ k.hidden = true; return; }
    if(!p.acik && /^son20-/.test(p.id)){ k.remove(); return; }   /* 23.11: süresi geçen Son 20 Gün kartı hiç görünmez (suz() geri açmasın) */
    var hr = KDV_HARIC_GOSTER[p.id], a = k.querySelector('.pk-al');
    if(p.id === 'son20-sgs' || p.id === 'son20-yet'){   /* Son 20 Gün kartları KDV dahil (kampanya kartlarıyla aynı dil) */
      k.querySelector('[data-fiyat]').innerHTML = tlx(p.fiyat) + ' <small>TL</small>';
      /* 02.11 Cem ("açıldı, hâlâ 1 Kasım açılacak gibi duruyor"): açılış yazısı fiyat-motoru acilis gününe bağlı, geçince "açık" */
      var once = p.acilis && Date.now() < Date.parse(p.acilis + 'T00:00:00+03:00'), gun = p.id === 'son20-yet' ? '8' : '1';
      k.querySelector('[data-dahil]').textContent = 'KDV dahil · ' + kdvHaric(p.fiyat) + ' TL + KDV · ' + (once ? 'denemeler ' + gun + ' Kasım\'da açılır' : 'denemeler açık, hemen başla');
      a.textContent = once ? 'Satın al · ' + gun + ' Kasım\'da başla' : 'Satın al · hemen başla';
      var ds = k.querySelector('[data-sonra]'); if(ds) ds.innerHTML = ''; return;
    }
    if(typeof erkenYetInd === 'function' && erkenYetInd(p.id)){   /* Yeterlilik erken kayıt (tüm + ders ders) */
      var yn = erkenNet(p);
      k.querySelector('[data-fiyat]').innerHTML = kdvHaric(yn) + ' <small>TL + KDV</small>';
      k.querySelector('[data-dahil]').textContent = 'KDV dahil ' + tlx(yn) + ' TL · ' + tlx(p.fiyat) + ' TL yerine · 7 Kasım 23:59\'a kadar erken kayıt';
      k.querySelector('[data-sonra]').innerHTML = '';
      a.textContent = 'Satın al'; a.setAttribute('href', 'satin-al.html?paket=' + p.id); a.removeAttribute('aria-disabled');
      return;
    }
    /* 28.10 Cem ("burada 2388 yazıyor başka yerde farklı fiyatlar"): erken kayıtta SGS Tam Paketin TEK büyük rakamı KDV dahil */
    if(p.id === 'sgs' && typeof erkenKayitAcik === 'function' && erkenKayitAcik()){
      var ek = p.fiyat - ERKEN_KAYIT.indirim;
      k.querySelector('[data-fiyat]').innerHTML = tlx(ek) + ' <small>TL</small>';
      k.querySelector('[data-dahil]').textContent = 'KDV dahil · ' + tlx(p.fiyat) + ' TL yerine · ' + kdvHaric(ek) + ' TL + KDV · 1 Kasım 23:59\'a kadar';
      k.querySelector('[data-sonra]').innerHTML = '';
      a.textContent = 'Satın al'; a.setAttribute('href', 'satin-al.html?paket=sgs'); a.removeAttribute('aria-disabled');
      return;
    }
    /* 23.11 Cem "2027 diye belirtelim": Yeterlilik kartı da yılı söyler (SGS kartındaki gibi) */
    var psn = k.querySelector('.pk-sinav'); if(psn && /^yeterlilik-/.test(p.id) && typeof yet2027Evre === 'function' && yet2027Evre() > 0) psn.textContent = 'SMMM Yeterlilik · 2027';
    k.querySelector('[data-fiyat]').innerHTML = hr ? tlx(Math.round(p.fiyat / (1 + KDV_ORAN))) + ' <small>TL + KDV</small>' : tlx(p.fiyat) + ' <small>TL</small>';
    k.querySelector('[data-dahil]').textContent = (hr ? fiyatDahilNot(p.id, p.fiyat) : '') + (p.kota && p.liste > p.fiyat ? (hr ? ' · ' : '') + 'açılış fiyatı · ilk ' + tlx(p.kota) + ' üye' : '');
    /* 23.11 Cem "Yasal güçlü kart": tarihli pakette fiyatın yanında "31 Ocak'a kadar" rozeti (KAMPANYA_SON, 21.12) + altında büyük artış satırı (üstü çizili YOK) */
    var ar = (typeof artisBilgi === 'function') ? artisBilgi(p) : null, fy = k.querySelector('[data-fiyat]');
    if(ar) fy.innerHTML += ' <span class="pk-son-gun">' + (typeof KAMPANYA_SON !== 'undefined' ? KAMPANYA_SON.son : '31 Ocak') + '\'a kadar</span>';
    var arE = k.querySelector('[data-artis]');
    if(!arE){ arE = document.createElement('p'); arE.className = 'pk-artis'; arE.setAttribute('data-artis', ''); fy.insertAdjacentElement('afterend', arE); }
    arE.innerHTML = ar ? '🔺 ' + ar.tarih + ' <b>' + ar.yeni + '</b> oluyor · şimdi alırsan <b>' + ar.fark + ' daha az</b> ödersin' : '';
    arE.hidden = !ar;
    var kt = k.querySelector('[data-taksit]'), tks = (typeof taksitGoster === 'function') ? taksitGoster(p) : '';
    if(kt){ kt.textContent = tks; kt.hidden = !tks; }   /* 23.11: yalnız taksit açıkken (FIYAT.sgs2027.taksit) */
    /* 23.11: üstü çizili eski fiyat YOK; tarihli paket "1 Şubat 2027'den itibaren …" der */
    k.querySelector('[data-sonra]').innerHTML = (p.liste > p.fiyat && !ar) ? (p.kota ? 'İlk ' + tlx(p.kota) + ' üyeden sonra ' : p.sonraYazi ? p.sonraYazi + ' ' : 'Sonra ') + fiyatAnaHtml(p.id, p.liste) + fiyatDahilHtml(p.id, p.liste) : '';
    if(!p.acik){ a.textContent = 'Yakında'; a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
    else { a.textContent = 'Satın al'; a.setAttribute('href', 'satin-al.html?paket=' + p.id); a.removeAttribute('aria-disabled'); }
  }

  function sinavi(id){ return (/^sgs/.test(id) || id === 'son20-sgs') ? 'sgs' : (id.indexOf('yeterlilik') === 0 || id === 'son20-yet') ? 'yeterlilik' : 'kgk'; }

  /* seçili sınavın kartları; başlık ve Yeterlilik Son 20 Gün kalan günü */
  function suz(sec){
    var bol = document.getElementById('paketler'); if(!bol) return; var gor = 0;
    if(!UYE && window.TetikteUye && TetikteUye.onbellek) uye(TetikteUye.onbellek);   /* 31.12: üye ilk çizimde "Satın al" görmesin */
    [].forEach.call(bol.querySelectorAll('.pk-kart[data-paket]'), function(k){
      k.hidden = sinavi(k.getAttribute('data-paket')) !== sec; if(!k.hidden) gor++; });
    var g = bol.querySelector('[data-yet20-gun]');
    if(g){ var kal = Math.ceil((Date.parse('2026-11-08T00:00:00+03:00') - Date.now()) / 864e5);
      g.textContent = kal > 1 ? 'Açılışa ' + kal + ' gün var' : kal === 1 ? 'Yarın açılıyor' : 'Denemeler açıldı'; }
    bol.hidden = !gor;
    var b = document.getElementById('paketBas'); if(b) b.textContent = sec === 'yeterlilik' ? 'SMMM Yeterlilik paketleri' : 'SMMM Staja Giriş paketleri';
  }

  var kuruldu = false;
  function kur(){
    if(kuruldu) return; kuruldu = true;
    var kap = document.querySelector('[data-pk-kartlar]');
    if(kap && !kap.children.length) kap.innerHTML = KARTLAR;
    try{ document.documentElement.classList.add('pk-dolu'); }catch(e){}   /* 24.11: fiyat.html yer tutucusu (min-height) kalkar */
    try{
      [].forEach.call(document.querySelectorAll('.pk-kart[data-paket]'), ciz);
      [].forEach.call(document.querySelectorAll('.pk-ders button'), function(b){ b.addEventListener('click', function(){
        var k = b.closest('.pk-kart'); k.setAttribute('data-paket', 'yeterlilik-' + b.getAttribute('data-n'));
        [].forEach.call(k.querySelectorAll('.pk-ders button'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        ciz(k);
      }); });
    }catch(e){}
  }

  window.PaketKartlari = { kur:kur, suz:suz, ciz:ciz };
  /* betik sayfa sonunda yüklenir: kap varsa hemen kur (sayfanın süzgeci suz'u ilk çizimde çağırabilsin) */
  if(document.querySelector('[data-pk-kartlar]')) kur(); else document.addEventListener('DOMContentLoaded', kur);
})();
