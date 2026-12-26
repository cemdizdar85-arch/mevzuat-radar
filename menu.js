/* Tetikte — ortak araç menüsü.
   Her sayfaya <script src="menu.js" defer></script> ile eklenir:
   sağ altta "☰ Araçlar" düğmesi + tam ekran aranabilir katalog paneli. */
(function(){
if(window.MRMenu) return;

/* ==== KAYNAK-ETIKETI-BASI (arac/kaynak-etiketi-sinavi.js bu işaretler arasını sınar - işaretleri silme) ==== */
/* ---- 08.10.2026 KAYNAK ETİKETİ: "hangi link kaç kişi getirdi" --------------
   Gruplara/Instagram'a atılan link ?k=grup-whatsapp gibi bir etiket taşır (yoksa ?utm_source=). Etiket biçim
   süzgecinden geçer (küçük harf; a-z 0-9 _ -; en çok 32), cihazda 30 gün saklanır (son gelen link kazanır) ve
   oturumda etiket başına BİR ziyaret sayılır. Seviye testi başlayınca ttKaynak.olay('test'), hesap açılınca
   ttKaynak.uye() (sunucu ayrıca bakar: hesap <= 2 gün, hesap başına 1). Etiketsiz gelende (16.10'dan beri: ne ?k=
   ne tıklama kimliği ne tanınan yönlendiren site varsa) HİÇBİR istek gitmez.
   Sunucu: radar-app/sql/2026-10-08-kaynak-sayac.sql - yalnız gün + etiket + olay + adet; IP/e-posta yok.
   🚫 GÖRMEZ: linki etiketsiz paylaşan · depolaması kapalı tarayıcıda sonraki sayfadaki test/üyelik (ziyaret yine
   sayılır) · linki bir cihazda açıp başka cihazda üye olan · yönlendireni gizleyen tarayıcı/uygulama (doğrudan
   gelen gibi görünür) · ücretli ile ücretsiz Instagram'ı ayırmak (?k=ig yoksa ikisi de ref-instagram). */
(function(){
  var SB='https://bjrleanjpyujtajmazxn.supabase.co', KEY='sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg';
  var DESEN=/^[a-z0-9][a-z0-9_-]{0,31}$/, OMUR=30*86400000, AD='tt_kaynak', OT='tt_kaynak_say', HESAP_GUN=2;
  function suz(v){ if(v==null) return null; v=String(v).trim().toLowerCase(); return DESEN.test(v)?v:null; }
  function oku(){
    try{ var x=JSON.parse(localStorage.getItem(AD)||'null'); if(x&&suz(x.k)===x.k&&Date.now()-x.t<OMUR) return x.k; }catch(e){}
    try{ return suz(sessionStorage.getItem(AD)); }catch(e){ return null; }
  }
  var bellek=[];   /* sessionStorage kapalıysa aynı sayfa içinde çift saymasın */
  function sayildi(a){
    if(bellek.indexOf(a)>-1) return true; bellek.push(a);
    try{ var s=JSON.parse(sessionStorage.getItem(OT)||'[]'); if(s.indexOf(a)>-1) return true; s.push(a); sessionStorage.setItem(OT,JSON.stringify(s.slice(-20))); }catch(e){}
    return false;
  }
  function gonder(fn,govde,jeton){
    try{
      var h={'apikey':KEY,'Content-Type':'application/json'}; if(jeton) h.Authorization='Bearer '+jeton;
      return fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(govde),keepalive:true})
        .then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; });
    }catch(e){ return Promise.resolve(null); }
  }
  var q=null; try{ q=new URLSearchParams(location.search); }catch(e){}
  /* 28.10 GOOGLE ADS ÇEVRİMDIŞI DÖNÜŞÜM (Cem 27.10 "satışı Google'a bildirelim"): reklam tıklama kimliği bu CİHAZDA
     saklanır (tt_gclid = {tur, deger, t}, 90 gün, yeni tıklama eskiyi ezer); satin-al.html siparişe ttKaynak.tiklama()
     ile yazar, arac/gads-cevrimdisi-donusum.js ödenen siparişten Google'a yüklenecek CSV'yi üretir. Değer kaynak_say'a
     GİTMEZ (orada yalnız 'gads' etiketi). Biçim süzgeci SQL ile aynı (radar-app/sql/2026-10-28-gads-tiklama.sql).
     🚫 GÖRMEZ: tıklayıp başka cihazdan alan · depolaması kapalı tarayıcı · gbraid/wbraid saklanır ama siparişe gitmez
     (ilk sürüm yalnız gclid; iOS uygulama-içi tıklamalar CSV'ye girmez). */
  var TK='tt_gclid', TK_OMUR=90*86400000, TK_DESEN=/^[A-Za-z0-9_-]{10,200}$/;
  if(q) ['gclid','gbraid','wbraid'].some(function(tur){
    var d=q.get(tur); if(!d||!TK_DESEN.test(d)) return false;
    try{ localStorage.setItem(TK,JSON.stringify({tur:tur,deger:d,t:Date.now()})); }catch(e){}
    return true;
  });
  function tiklama(){
    try{ var x=JSON.parse(localStorage.getItem(TK)||'null');
      if(x&&x.tur==='gclid'&&TK_DESEN.test(x.deger)&&x.t<=Date.now()&&Date.now()-x.t<TK_OMUR) return {deger:x.deger,zaman:new Date(x.t).toISOString()}; }catch(e){}
    return null;
  }
  var gelen=q?(suz(q.get('k'))||suz(q.get('utm_source'))):null;
  /* 16.10 (Cem "üye çekemiyoruz"; ölçüldü: 13–16.10 açılan 23 hesabın 7'si etiketsiz bağlantıdan, ör. Instagram profil
     linki): ?k= yoksa reklam tıklama kimliği ya da yönlendiren site OTOMATİK etiket olur. Yalnız etiket adı gider
     (adres/kimlik değeri gitmez). Otomatik etiket cihazdaki geçerli bir etiketi EZMEZ; açık ?k= her zaman kazanır. */
  var oto=null;
  if(!gelen){
    if(q&&(q.get('gclid')||q.get('gbraid')||q.get('wbraid'))) oto='gads';
    else{
      var rh=''; try{ rh=new URL(document.referrer).hostname.toLowerCase(); }catch(e){}
      var ua=''; try{ ua=navigator.userAgent||''; }catch(e){}
      if(/(^|\.)instagram\.com$/.test(rh)||/Instagram/.test(ua)) oto='ref-instagram';
      else if(/(^|\.)facebook\.com$/.test(rh)||/FBAN|FBAV|FB_IAB/.test(ua)||(q&&q.get('fbclid'))) oto='ref-facebook';
      else if(/(^|\.)google\.[a-z.]+$/.test(rh)) oto='ref-google';
      else if(/(^|\.)(t\.me|telegram\.org)$/.test(rh)||/Telegram/.test(ua)) oto='ref-telegram';
      else if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(rh)||/WhatsApp/.test(ua)) oto='ref-whatsapp';
      else if(/(^|\.)(tiktok\.com)$/.test(rh)||/musical_ly|BytedanceWebview/.test(ua)) oto='ref-tiktok';
      else if(/(^|\.)(bing\.com|yandex\.[a-z.]+|duckduckgo\.com)$/.test(rh)) oto='ref-arama';
    }
    if(oto&&oku()) oto=null;   /* cihazda geçerli etiket var: o kalır, otomatik etiket sayılmaz */
    gelen=oto;
  }
  if(gelen){
    try{ localStorage.setItem(AD,JSON.stringify({k:gelen,t:Date.now()})); }catch(e){}
    try{ sessionStorage.setItem(AD,gelen); }catch(e){}
    if(!sayildi('ziyaret:'+gelen)) gonder('kaynak_say',{p_etiket:gelen,p_olay:'ziyaret'});
  }
  function oturum(){   /* supabase-js'in cihazdaki oturum kaydı (sb-<proje>-auth-token); ağ isteği yok */
    try{ var a=Object.keys(localStorage).filter(function(x){ return /^sb-.+-auth-token$/.test(x); })[0]; if(!a) return null;
      var o=JSON.parse(localStorage.getItem(a)); return o&&o.access_token&&o.user&&o.user.id?o:null; }catch(e){ return null; }
  }
  var uyeYolda=false;
  window.ttKaynak={
    etiket:oku,
    tiklama:tiklama,
    olay:function(tur){ var k=oku(); if(!k||tur!=='test'||sayildi(tur+':'+k)) return; gonder('kaynak_say',{p_etiket:k,p_olay:tur}); },
    uye:function(){
      var k=oku(); if(!k||uyeYolda) return;
      var o=oturum(); if(!o) return;
      var id=o.user.id, acilis=Date.parse(o.user.created_at||'');
      if(!(Date.now()-acilis<HESAP_GUN*86400000)) return;               /* eski hesap: sunucu da saymaz, istek boşa gitmesin */
      if(o.expires_at&&o.expires_at*1000<Date.now()) return;            /* süresi dolmuş jeton: sonraki sayfada supabase-js tazeler */
      try{ if(localStorage.getItem(AD+'_uye')===id) return; }catch(e){}
      uyeYolda=true;
      gonder('kaynak_uye',{p_etiket:k},o.access_token).then(function(r){
        if(r===null){ uyeYolda=false; return; }                         /* ağ/yetki hatası: sonraki sayfada yeniden dener */
        try{ localStorage.setItem(AD+'_uye',id); }catch(e){}
      });
    }
  };
  window.ttKaynak.uye();
})();
/* ==== KAYNAK-ETIKETI-SONU ==== */

/* ---- 14.08 MOBIL DOKUNMA HEDEFI (Cem: "onlari buyut") ----------------------
   Olculdu: ust menu baglantilari mobilde 21px yuksekligindeydi; parmakla
   basmak icin onerilen alt sinir ~44px. Duzeltme YALNIZ MOBILDE (<=600px)
   uygulanir - masaustu tasarimi degismesin. Menu 20+ sayfada ayni oldugu icin
   her dosyaya dokunmak yerine tek noktadan, menu.js'ten cozuluyor.
   Metin ICI baglantilar (cumle icinde gecenler) bilerek DISARIDA: onlari
   buyutmek metni bozar, standart uygulama da onlari muaf tutar. */
try {
  var dk = document.createElement('style');
  dk.textContent = '@media (max-width:600px){'
    + '.top a{display:inline-block;padding:15px 4px;line-height:1.1}'
    + '.top{gap:4px 10px}'
    + '}';
  (document.head||document.documentElement).appendChild(dk);
} catch(e){}

/* ---- 29.08 CERCEVE KALKANI (anti-clickjacking) -----------------------------
   Neden: GitHub Pages statik barindirma HTTP basligi yazdirmiyor; bu yuzden
   X-Frame-Options ve CSP frame-ancestors GONDERILEMIYOR (olculdu: alti guvenlik
   basliginin altisi da yok). Basliksiz sitede tek savunma JS tarafinda kalir.
   Risk somut: ODEME sayfasi (satin-al.html) baskasinin iframe'ine alinip
   ustune sahte form bindirilebilir - kullanici bizim adresi gorur, veriyi
   dolandiriciya yazar. Bu blok sayfayi yabanci cerceve icinde CIZDIRMEZ.
   Olculdu (29.08): depoda HICBIR sayfa iframe kullanmiyor (0 eslesme),
   bu yuzden mesru bir kullanimi kirma ihtimali yok.
   NOT: Bu blok PERDE-BASI isaretinin DISINDA duruyor - gong.ps1 acilista
   perdeyi siler ama bu kalkan yerinde kalir. */
try {
  if (window.top !== window.self) {
    var kacabildi = false;
    try { window.top.location = window.self.location; kacabildi = true; } catch (e) {}
    if (!kacabildi) {
      /* Cerceve yabanci (cross-origin): disari cikamiyoruz, o halde icerigi
         hic gostermeyelim ve kullaniciyi gercek adrese yollayalim. */
      document.documentElement.innerHTML =
        '<body style="margin:0;background:#0f1115;color:#e8e8ea;font:15px/1.6 -apple-system,\'Segoe UI\',system-ui,Roboto,Arial,sans-serif;'
        + 'display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px">'
        + '<div><p style="margin:0 0 14px"><b>Bu sayfa baska bir sitenin cercevesi icinde acilmis.</b><br>'
        + 'Guvenligin icin icerik gosterilmiyor.</p>'
        + '<p style="margin:0"><a href="https://tetikte.com/" target="_top" style="color:#f5a524;font-weight:700">'
        + 'tetikte.com adresinden devam et &rarr;</a></p></div></body>';
    }
  }
} catch (e) {}

/* ---- 29.09 DÖNÜŞÜM ÖLÇÜMÜ (Cem: "dönüşüm kodları + Instagram reklam") ----------
   donusum.js: Meta Pixel + Conversions API + GoatCounter aynası. PIKSEL_ID boşken
   Meta'ya hiçbir şey gitmez, bant çıkmaz. PERDE-BASI'ndan ÖNCE: perde açıkken de
   ölçülsün (perde e-postası = Lead). Mutlak yol: alt klasör sayfalarında da insin. */
try {
  /* 09.10.2026: Pixel numarası girdi → ?v= ile eski (boş numaralı) kopya önbellekten gelmesin */
  if (!window.ttDonusum && !document.querySelector('script[src*="donusum.js"]')) {
    var dn = document.createElement('script'); dn.src = '/donusum.js?v=20261021a'; dn.async = true;
    (document.head||document.documentElement).appendChild(dn);
  }
} catch (e) {}

/* 04.10.2026 iyzico başvuru şartı: KİMLİK satırı + ödeme/güven bandı - tek yerden (yasal altbilgi, perde, ana sayfa).
   Kimlik kaynağı iletisim.html künye tablosu (ticaret unvanı, MERSİS, sicil, vergi dairesi/no, adres, iletişim).
   PERDE-BASI işaretinin DIŞINDA: açılışta gong.ps1 perdeyi silince de kalır. Yollar KÖKTEN (alt klasör sayfaları için). */
var TT_KIMLIK = 'Dizdar Denetim Danışmanlık ve Yazılım A.Ş. · MERSİS 0301130343200001 · Ticaret Sicil 270764 (İzmir) · ' +
  'Kordon V.D. 3011303432 · Alsancak Mah. Atatürk Cad. Kavalalı İş Merkezi No:378 B, Konak/İzmir · destek@tetikte.com · 0532 344 80 58';
function ttOdemeBandi(yer) {
  if (!yer || document.getElementById('ttOdemeBandi')) return;
  if (!document.getElementById('ttOdemeStil')) {
    var st = document.createElement('style'); st.id = 'ttOdemeStil';
    st.textContent = '#ttOdemeBandi{max-width:980px;margin:18px auto 0;padding:0 18px 90px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;font-size:12px;color:var(--dim);line-height:1.6}' +
      '#ttOdemeBandi img{height:24px;width:auto;max-width:100%;display:block}' +
      '#ttOdemeBandi .ob-marka{text-decoration:none}#ttOdemeBandi .ob-soz{font-size:13px;font-weight:650;color:var(--muted)}' +
      '#ttOdemeBandi .ob-ara{flex-basis:100%;height:0}' +
      /* 08.10 Cem ("yanlışın sebebiyle öğren güzel görünmüyor telefonda"): dar ekranda logo ile slogan yan yana sıkışıyordu
         (logo iri, slogan kalın) -> slogan logonun altında kendi satırında, sade */
      '@media(max-width:560px){#ttOdemeBandi .ob-soz{flex-basis:100%;margin-top:-6px;font-size:13.5px;font-weight:600;color:var(--dim)}}' +
      '#ttOdemeBandi .ob-koyu{display:none}html[data-theme="dark"] #ttOdemeBandi .ob-acik{display:none}html[data-theme="dark"] #ttOdemeBandi .ob-koyu{display:block}' +
      /* 28.10 Cem: App Store + Google Play resmî rozetleri. Google rozeti kendi iç boşluğunu taşır → görünen boyu Apple'la eşit olsun diye
         daha büyük çizilip boşluk kadar kırpılır (Google rozet kuralı: öteki mağaza rozetiyle aynı boyda). */
      '#ttOdemeBandi .ob-mag{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px}' +
      '#ttOdemeBandi .ob-mag span{font-size:13px;font-weight:650;color:var(--muted)}' +
      '#ttOdemeBandi .ob-mag a{display:block;line-height:0}#ttOdemeBandi .ob-mag img.ob-as{height:40px;width:auto}' +
      '#ttOdemeBandi .ob-mag img.ob-gp{height:58px;width:auto;margin:-9px -9px -9px -9px;max-width:none}';
    (document.head || document.documentElement).appendChild(st);
  }
  var b = document.createElement('div'); b.id = 'ttOdemeBandi';
  /* 04.10 Cem "Tetikte ismimiz sadece yukarıda görünüyor, aşağıda olmaz mı": her sayfanın dibinde logo + ana cümle */
  b.innerHTML = '<a class="marka ob-marka" href="/index.html" aria-label="Tetikte ana sayfa" style="--marka-olcu:20px"><span class="marka-lamba" aria-hidden="true"></span><b class="marka-ad">tet<span class="i">ı</span>kte</b></a>' +
    '<span class="ob-soz">Yanlışını, sebebiyle birlikte öğren.</span><span class="ob-ara" aria-hidden="true"></span>' +
    '<span class="ob-mag"><span>Telefonda da çalış:</span>' +
    '<a href="https://apps.apple.com/tr/app/tetikte/id6816072026" target="_blank" rel="noopener"><img class="ob-as" src="/gorsel/magaza/app-store-tr.svg" width="151" height="40" alt="App Store\'dan indirin" loading="lazy"></a>' +
    '<a href="https://play.google.com/store/apps/details?id=com.tetikte.app" target="_blank" rel="noopener"><img class="ob-gp" src="/gorsel/magaza/google-play-tr.png" width="150" height="58" alt="Google Play\'den alın" loading="lazy"></a></span>' +
    '<span class="ob-ara" aria-hidden="true"></span>' +
    '<img class="ob-acik" src="/gorsel/odeme/iyzico-logo-bandi.svg" width="429" height="32" alt="iyzico ile Öde · Mastercard · Visa · American Express · Troy" loading="lazy">' +
    '<img class="ob-koyu" src="/gorsel/odeme/iyzico-logo-bandi-beyaz.svg" width="429" height="32" alt="iyzico ile Öde · Mastercard · Visa · American Express · Troy" loading="lazy">' +
    '<span>🔒 Bu sitedeki bütün bağlantılar SSL (HTTPS) ile şifrelenir.</span>';
  yer.appendChild(b);
}
window.ttOdemeBandi = ttOdemeBandi;

/* 30.09 Cem: "site sadece SMMM başlama ve SMMM bitirme sınavları olacak" (açılış Pzt 05.10).
   Menüde yalnız SINAV grubu kalır. Gümrük, radar ve rehber sayfaları SİLİNMEDİ: robotları çalışır,
   URL'leri açık; yalnız görünmez (aşağıda GİZLİ ARAÇLAR listesine de eklendi). Geri açmak:
   grubu GRUPLAR'a geri koy + adı GIZLI listesinden sil + sitemap satırı. */
var GRUPLAR_GIZLI=[
 {ad:"🛃 Gümrük & İthalat", araclar:[
  ["gtip.html","🔎","GTİP · Kaç Vergi Öderim?","İthalatta gümrük vergisi, KDV ve kesintiler"],
  ["risk-taramasi.html","🛃","Beyanname Risk Taraması","Beyandan önce ceza kapılarını tara"],
  ["senaryo-raporu.html","🌍","Nereden Alsam?","Ülke ülke toplam vergi yükü karşılaştırma"],
  ["hizmet.html","🌐","Yurt Dışı Hizmet Faturası","2 No.lu KDV + stopaj hesabı"],
  ["fiyatfarki.html","💱","Credit / Debit Note","Sonradan gelen fiyat farkının vergisi"],
  ["toplu-gtip.html","📑","Toplu GTİP Kontrolü","Excel'ini yapıştır, kalem kalem vergi yükü"]]},
 {ad:"🧭 Rehberler ve sınav", araclar:[   /* 24.09 Cem: "bunları da kaldıralım, sistem yenileme devam edebilir, şu an sadece sitede görünmesin" - işletme araçları gizli; sayfalar ve robotları yerinde. */
  ["soru-cevap.html","💬","Net Cevap","Mevzuat sorunu sor, kaynaklı cevap al"],
  ["kurulus.html","🏢","Şirket Kuruluşu Rehberi","Şahıs mı, limited mi, anonim mi?"],
  ["tesvik-sihirbazi.html","🧲","Yatırım Teşvik Sihirbazı","9903: bölgen, desteklerin, 2026 fırsatları"],
  ["genc.html","🎓","Genç Müşavir","2026 sınav takvimi, geri sayımlı"],
  ["sinav-gibi.html","📝","Sınav gibi deneme","Süreli, bitince ders ders karne"],
  ["canli-deneme.html","📡","Sınav Provası","Aynı anda, herkese aynı set; katılan üyeler arasında yüzdelik sıralaman"],
  ["tuzak.html","🎯","Günün Tuzağı","Her gün bir soru — cevabı ve kanun maddesi açık"],
  ["karsilastirma.html","⚖️","Hangisi sana lazım?","Kurs, kitap, ücretsiz banka ve biz — dürüst tablo"],
  ["donem-plani.html","🗺️","Dönem Planı","Kalan haftaları haritayla faz faz doldur"],
  ["songun.html","⏳","Son Gün 5 Saat","Dönem finali + sınav sabahı rehberi"]]},
 {ad:"📡 Takip Radarları", araclar:[
  ["radar.html","📰","Bugün Resmî Gazete'de","Günün önemli mevzuat değişiklikleri"],
  ["kartlar.html","💊","Günün Hap Kartları","30 saniyelik özet kartlar"],
  ["destekler.html","🎯","Destek Radarı","Profiline uyan KOSGEB ve destekler"],
  ["alacak-radari.html","🚨","Alacak Radarı","Müşterin konkordato/iflasta — ilk sen duy"],
  ["marka-radari.html","™️","Marka Radarı","Yenileme + benzer başvuru uyarısı"],
  ["marka-portfoy.html","📋","Marka Portföy Panosu","Tüm markaların, tüm tarihler tek ekranda"],
  ["marka-izleme.html","📡","Marka İzleme Radarı","Markana benzer YENİ başvuru düştü mü"],
  ["marka-itiraz.html","🔍","Marka İtiraz & Benzerlik","İtiraz süren dolmadan gör"],
  ["marka-varlik.html","💼","Markanla ne yapabilirsin","Lisans, devir, rehin, muvafakat, Madrid"],
  // 17.08: marka-app.html BITMIS ve CALISAN bir uygulamaydi ama SITEDE HICBIR
  // YERDEN ERISILEMIYORDU - ne menude ne bir sayfada linki vardi. Tarama
  // yakaladi. Ayni durum evrak-app.html'de de vardi (asagida).
  ["marka-app.html","🔐","Marka İzleme — hesabım","Markalarını ekle, yenilemeyi biz takip edelim"]]}
 /* 24.09 Cem: "Muhasebe Bürosu (SMMM)" grubu sitede görünmesin - sonra verilecek (Fiş Fabrikası, Evrak Radarı, Belge Kasası, Süre Hatırlatıcı). */
];
var GRUPLAR=[
 {ad:"🎓 SMMM sınavları", araclar:[
  ["sorular.html","📚","Soru Çöz","Staja Giriş ve Yeterlilik — sınavını seç, ders ders çöz"],
  ["kaydir/vitrin/ornek-sgs.html","🎯","5 Örnek Soru","Ücretsiz, üye olmadan; her cevabın nedeni açılır"],   /* 27.10 Cem ("bütün 30 soru bağlantılarını 5 örnek soruya çevir") */
  /* 08.10 Cem "canlı deneme kaldır": canli-deneme satırı çıktı (sayfa GİZLİ, GIZLI regex aynen) */
  /* 02.10 gizli (sayfa boş). Geri almak: bu satırı aç + GIZLI regex + komut.js + sitemap: ["tuzak.html","🎯","Günün Tuzağı","Her gün bir soru — cevabı ve kanun maddesi açık"], */
  /* 07.10 Cem ("ulaşamasın bunlara"): genc · donem-plani · songun · karsilastirma GİZLİ; sayfalar silinmedi. */
  ["fiyat.html","🏷️","Fiyatlar","Staja Giriş ve Yeterlilik paketleri, KDV dahil"]]}
];

/* ---- KÖK YOLU (28.08.2026) ------------------------------------------------
   Menü, footer ve damga bağlantıları bugüne kadar "gtip.html" gibi GÖRECELİ
   yazılıydı: kök dizindeki 55 sayfada doğru, alt klasördeki sayfalarda
   (sayfalar/…) hepsi kırık olurdu. Kök bir kez hesaplanır, üretilen her
   bağlantının başına eklenir — böylece menü her derinlikte aynı çalışır. */
var KOK=(function(){
  var p=location.pathname.replace(/^\/+/,'');
  var derinlik=p.split('/').length-1;   /* dosya adı hariç klasör sayısı */
  var s=''; for(var i=0;i<derinlik;i++) s+='../';
  return s;
})();

var css=''+
/* ---- GERİ BAĞLANTISI (28.08.2026, Cem: "geri gelme tuşu ekleyelim") -------
   Ölçü: GOV.UK Design System "Back link" bileşeni — sayfanın EN ÜSTÜNE,
   ana içerikten önce konur; breadcrumb ile BİRLİKTE kullanılmaz (bizde
   breadcrumb yok, tepe şerit var). Rozet değil düz bağlantı: tarayıcının
   geri tuşunun yerini almaz, onu görünür kılar.

   28.08 İKİNCİ TUR — Cem: "geri tuşu emanet gibi duruyor". Doğruydu:
   ilk sürüm kendi çerçeveli hapı olarak şeridin ÜSTÜNDE, boşlukta
   duruyordu. Artık şeridin İÇİNE ilk öge olarak giriyor ve şeridin
   tipografisini miras alıyor — ayrı bir nesne değil, gezinme şeridinin
   parçası. Şerit yoksa (6 sayfa) eski hap biçimi .mrxGeriPul sürüyor. */
/* Renk var(--muted) DEĞİL, inherit: şerit kendi rengini dayatır. Site
   sayfalarının bir kısmı koyu, bir kısmı (alacak-radari gibi) açık temalı
   ama şeridi koyu; açık temada --muted koyu gri (#4b5563) olduğu için
   koyu şeridin üstünde okunmaz olurdu. inherit + saydamlık her iki temada
   da şeridin kendi tonunu veriyor (ölçüldü: 7,27:1 → AAA). */
'#mrxGeri{display:inline-flex;align-items:center;gap:6px;color:inherit;opacity:.85;'+
 'text-decoration:none;font-weight:700;letter-spacing:.1px;padding:2px 0;'+
 'transition:opacity .15s}'+
'#mrxGeri:hover{opacity:1}'+
'#mrxGeri:focus-visible{outline:2px solid #f5a524;outline-offset:3px;border-radius:4px}'+
'#mrxGeri .ok{font-size:15px;line-height:1;transition:transform .15s}'+
'#mrxGeri:hover .ok{transform:translateX(-3px)}'+
/* şeridi olmayan sayfalarda tek başına durur; orada çerçeve gerekiyor */
'#mrxGeri.mrxGeriPul{margin:0 0 12px;padding:8px 14px 8px 11px;'+
 'border:1px solid var(--line2);border-radius:999px;'+
 'background:var(--yuzey,#0a0f17);font-size:13.5px}'+
'#mrxGeri.mrxGeriPul:hover{border-color:rgba(245,165,36,.45)}'+
/* mobilde 44px dokunma hedefi - menü linklerine 14.08'de uygulanan ölçünün aynısı.
   28.08 ölçüldü: hapta 12px dolgu 41px veriyordu, 14px'e çekildi. Şerit içinde
   .top a kuralı (15px dolgu) zaten 44px+ üretiyor. */
'@media(max-width:600px){#mrxGeri{padding:15px 4px 15px 0}'+
 '#mrxGeri.mrxGeriPul{padding:14px 16px;font-size:14px}}'+
'@media print{#mrxGeri,.mrxAyrac{display:none!important}}'+
/* 02.10 (Cem "1.2.3 yap"): 320px'te şerit (Ana sayfa · marka · Ara · tema) 328–376px'e taşıyordu
   (veri/mobil-tasma-taban.json 9 yasal sayfa + radar/kurulus). Dar ekranda "Ana sayfa" yazısı
   gizlenir, ok kalır (aria-label "Ana sayfaya git" zaten var) + ayraç gider; yine sığmazsa
   şerit ikinci satıra sarar (son çare, kesik yerine). */
'@media(max-width:360px){.top #mrxGeri{font-size:0}.top #mrxGeri .ok{font-size:18px;margin:0}'+
 '.top .mrxAyrac{display:none}.top{flex-wrap:wrap;row-gap:4px}}'+
/* tepe şeridi tam genişlik — hesap yorumu seritTamGenislik()'te.
   Kutuyu kabından 50vw taşırıp aynı payı iç dolgu olarak geri veriyoruz:
   kutu ekranı kaplıyor, YAZI içerik sütununun tam üstünde kalıyor
   (barSol = içerikSol - pay, yazı = barSol + pay = içerikSol).
   50vw kaydırma çubuğunu da sayar, yani şerit iki yandan ~7px taşar;
   overflow-x:clip onu kırpar — clip, hidden DEĞİL: kaydırma kabı
   oluşturmaz, position:sticky'yi bozmaz.
   Tüm blok @supports içinde: clip bilmeyen eski tarayıcı yatay kaydırma
   çubuğu yemesin diye şeridi hiç taşırmaz, eski görünümde kalır. */
'@supports (overflow-x:clip){'+
 'html{overflow-x:clip}'+
 '.mrxSeritGenis{margin-left:calc(50% - 50vw)!important;margin-right:calc(50% - 50vw)!important;'+
  'padding-left:calc(50vw - 50%)!important;padding-right:calc(50vw - 50%)!important}'+
 '@media print{.mrxSeritGenis{margin:0!important;padding-left:0!important;padding-right:0!important}}'+
'}'+
'#mrxFab{position:fixed;right:18px;bottom:18px;z-index:99990;appearance:none;border:1px solid var(--line2);'+
 'background:linear-gradient(135deg,var(--marka-lamba-1),var(--marka-lamba-2));color:#0f1115;font-weight:800;font-size:14px;'+
 'font-family:-apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif;padding:12px 18px;border-radius:999px;'+
 /* 04.09: gölge MAVİYDİ (rgba(46,140,255)) - düğme amber, markanın paleti
    amber; mavi ışık 30.08'de kaldırılan mavi favicon'un son kalıntısıydı.
    Gölge artık lamba jetonundan türer; sabit renk yok. */
 'cursor:pointer;box-shadow:0 8px 28px color-mix(in srgb,var(--marka-lamba-1) 40%,transparent);letter-spacing:.2px;'+
 'transition:transform .28s ease,opacity .28s ease}'+
'#mrxFab:hover{transform:translateY(-2px)}'+
/* 23.09 tema düğmesi: ÜST ŞERİTTE Ara düğmesinin yanında, onun ölçüsünde (komut.css .kp-dugme);
   şerit yoksa sağ üstte sabit. Yalnız tema jetonu. */
'#mrxTema{appearance:none;cursor:pointer;font:inherit;font-size:15px;line-height:1;color:var(--muted);'+
'background:none;border:1px solid var(--line);border-radius:8px;min-width:34px;height:30px;padding:0 8px;'+
'display:inline-grid;place-items:center;margin-left:6px;vertical-align:middle;transition:border-color .15s,color .15s}'+
'#mrxTema:hover{color:var(--ink);border-color:var(--line2)}'+
'#mrxTema:focus-visible{outline:2px solid var(--amber);outline-offset:2px}'+
'#mrxTema.mrxTemaSabit{position:fixed;top:12px;right:14px;z-index:99990;background:var(--panel);min-width:40px;height:36px}'+
'@media print{#mrxTema{display:none!important}}'+
'#mrxFab.mrxGizli{transform:translateY(140%);opacity:0;pointer-events:none}'+
'#mrxKaplama{position:fixed;inset:0;z-index:99991;background:color-mix(in srgb,var(--taban) 93%,transparent);backdrop-filter:blur(6px);'+
 'display:none;overflow-y:auto;font-family:-apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif}'+
'#mrxKaplama.acik{display:block}'+
'.mrxIc{max-width:1000px;margin:0 auto;padding:26px 18px 60px;color:var(--ink)}'+
'.mrxUst{display:flex;align-items:center;gap:12px;margin-bottom:18px;flex-wrap:wrap}'+
/* 30.08: burada TURUNCU KARE ICINDE "T" HARFI vardi ve bu 54/64 sayfada
   gorunuyordu - yani sitede en cok gorunen marka isareti, markanin kendi
   isareti DEGILDI. Marka motifi: amber lamba + "ı"nin ustundeki kendi noktasi.
   Tanim stil.css'teki .marka-rozet'e tasindi (tek kaynak); burada yalniz
   olcu veriliyor. Renkler --marka-lamba-1/2 jetonlarindan gelir ve temaya
   gore DEGISMEZ - logo.svg/favicon.svg ile birebir ayni. */
'.mrxLogo{--rozet-olcu:26px;margin-right:2px}'+
'.mrxUst b{font-size:16px}'+
'.mrxUst a{color:var(--muted);text-decoration:none;font-size:13.5px;font-weight:600;padding:8px 14px;'+
 'border:1px solid var(--line2);border-radius:10px}'+
'.mrxUst a:hover{color:var(--ink)}'+
'.mrxUst a.mrxUye{background:linear-gradient(135deg,var(--marka-lamba-1),var(--marka-lamba-2));color:#0f1115;border:0;font-weight:800}'+
/* 14.09: giris ikiye ayrildi (ogrenci / isletme). Dar ekranda iki buton alt satira
   yan yana iner; logo + Ana Sayfa + kapat ust satirda kalir. */
'@media(max-width:560px){.mrxUst a.mrxUye{order:5;flex:1 1 40%;text-align:center}}'+
'#mrxKapat{margin-left:auto;appearance:none;border:1px solid var(--line2);background:transparent;'+
 'color:var(--ink);font-size:18px;border-radius:10px;padding:6px 13px;cursor:pointer}'+
'#mrxAra{width:100%;padding:13px 16px;border:1px solid var(--line2);border-radius:12px;'+
 'background:var(--yuzey);color:var(--ink);font-size:15px;font-family:inherit;margin-bottom:6px}'+
'#mrxAra:focus{outline:none;border-color:#f5a524;box-shadow:0 0 0 3px rgba(245,165,36,.18)}'+
'.mrxGrup{margin-top:24px}'+
'.mrxGrup>h3{font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:var(--dim);margin:0 0 12px;'+
 'font-weight:800;display:flex;align-items:center;gap:10px}'+
'.mrxGrup>h3:after{content:"";flex:1;height:1px;background:var(--line)}'+
'.mrxGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}'+
'@media(max-width:860px){.mrxGrid{grid-template-columns:repeat(2,1fr)}}'+
'@media(max-width:540px){.mrxGrid{grid-template-columns:1fr}}'+
'.mrxArac{display:flex;gap:11px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);'+
 'border-radius:13px;background:var(--kagit);text-decoration:none;color:var(--ink);transition:border-color .15s}'+
'.mrxArac:hover{border-color:rgba(245,165,36,.45)}'+
'.mrxArac .em{font-size:20px;line-height:1;margin-top:2px}'+
'.mrxArac b{display:block;font-size:13.5px;letter-spacing:-.2px}'+
'.mrxArac span{display:block;font-size:12px;color:var(--muted);margin-top:2px;line-height:1.4}'+
'#mrxYok{display:none;text-align:center;color:var(--dim);padding:26px 0;font-size:14px}'+
/* 30.07 Cem: arac sayfalarinin tepesindeki duz "Tetikte" yazisi logoyu
   temsil etmiyordu. Ana sayfadaki marka yazisinin aynisi (kucuk harf,
   noktasiz i + ustunde kehribar lamba noktasi) buradan her sayfaya girer. */
'.mrxMarka{font-weight:800 !important;font-size:18px !important;letter-spacing:-.6px;'+
 'color:var(--ink) !important;text-decoration:none !important;line-height:1}'+
'.mrxMarka .mi{position:relative}'+
'.mrxMarka .mi:after{content:"";position:absolute;left:50%;top:-3px;transform:translateX(-50%);'+
 'width:5px;height:5px;border-radius:50%;background:#f5a524;box-shadow:0 0 8px rgba(245,165,36,.8)}'+
'@media print{#mrxFab,#mrxKaplama{display:none!important}}';

function trU(s){return s.replace(/i/g,'İ').replace(/ı/g,'I').toLocaleUpperCase('tr-TR');}

/* ── GERİ BAĞLANTISI ─────────────────────────────────────────────────────
   NEDEN. Site 62 sayfa ve araçlar birbirine link veriyor; bir araçtan
   ötekine geçen kullanıcının sayfa İÇİNDE dönüş yolu yoktu — tek çare
   tarayıcının geri tuşuydu (mobilde tarayıcı çubuğu gizlenince görünmez).

   DÜRÜSTLÜK KURALI. Etiket ne yapacağını söyler:
   · site içinden gelindiyse → "Geri" (history.back — sayfa eski hâliyle açılır)
   · dışarıdan/doğrudan gelindiyse → "Ana sayfa" (geri gitmek siteden ÇIKARIRDI)
   Yani düğme hiçbir zaman yalan söylemez.

   YER. GOV.UK ölçüsü: en üstte, içerikten önce. Sayfanın kendi kabına
   (.top şeridi / .wrap) sokulur ki metin sütunuyla hizalı dursun; kap
   yoksa gövdenin başına 980px'lik kendi kabıyla girer.

   ERİŞİLEBİLİRLİK. Gerçek <a href> — JS kapalıyken de, orta tıkta da
   çalışır; klavye odağı halkası var; mobilde 44px dokunma hedefi. */
function geriKur(){
  if(document.getElementById('mrxGeri')) return;
  var ad=(location.pathname.split('/').pop()||'index.html');
  /* ana sayfada geri diye bir yer yok */
  if(!KOK && (ad==='index.html'||ad==='')) return;

  var icerden=false;
  try{
    var r=document.referrer;
    icerden = !!r && new URL(r).origin===location.origin && r.split('#')[0]!==location.href.split('#')[0];
  }catch(e){}

  var a=document.createElement('a');
  a.id='mrxGeri';
  a.href=KOK+'index.html';                      /* JS'siz/orta-tık düşüşü */
  a.innerHTML='<span class="ok" aria-hidden="true">←</span>'+(icerden?'Geri':'Ana sayfa');
  a.setAttribute('aria-label', icerden?'Önceki sayfaya dön':'Ana sayfaya git');
  if(icerden){
    a.addEventListener('click',function(e){
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0) return;  /* yeni sekme hakkı */
      e.preventDefault(); history.back();
    });
  }

  var top=document.querySelector('.top');
  if(top){
    /* şeridin İLK ögesi olarak içine gir; ayracı şeridin kendi " · "
       diliyle yaz ki sonradan eklenmiş görünmesin */
    var ayrac=document.createElement('span');
    ayrac.className='mrxAyrac';
    ayrac.textContent=' · ';
    top.insertBefore(ayrac,top.firstChild);
    top.insertBefore(a,top.firstChild);
    return;
  }
  a.classList.add('mrxGeriPul');
  var wrap=document.querySelector('.wrap,main,article');
  if(wrap){ wrap.insertBefore(a,wrap.firstChild); return; }
  var kab=document.createElement('div');
  kab.style.cssText='max-width:980px;margin:0 auto;padding:18px 18px 0';
  kab.appendChild(a);
  document.body.insertBefore(kab,document.body.firstChild);
}

/* ── TEPE ŞERİDİ TAM GENİŞLİK (28.08.2026) ───────────────────────────────
   Cem: "site yarım ekran görünüyor".

   ÖLÇÜLDÜ (1440px pencere, alacak-radari.html): içerik kabı 820px, tepe
   şeridi de 820px — ama şeridin KENDİ koyu zemini var. Sonuç: krem
   sayfanın ortasında duran siyah bir levha; göz bunu "sayfa yarım"
   diye okuyor.

   RAKİP ÖLÇÜMÜ (aynı 1440px pencere, canlı):
   · Companies House: başlık şeridi 1425px = pencerenin TAMAMI,
     içindeki satır 960px (içerikle aynı sütun).
   · SimplyDuty: başlık şeridi 1425px = pencerenin tamamı.
   Yani profesyonel kalıp "içeriği genişlet" değil: ŞERİT tam genişlik,
   İÇİNDEKİ satır içerik sütunuyla hizalı. Metin sütununu genişletmek
   okunurluğu bozardı (820px zaten doğru satır uzunluğu).

   NASIL. Şeridi kabından negatif kenar boşluğuyla taşırıp aynı miktarda
   iç dolgu veriyoruz: kutu ekranı kaplıyor, yazı yerinden kımıldamıyor.
   Ölçü vw ile değil documentElement.clientWidth ile alınır — vw kaydırma
   çubuğunu da sayar ve yatay kaydırma doğurur.

   YALNIZ zemini olan şeritlere dokunulur; koyu temalı sayfalarda şerit
   saydamdır, orada taşırmanın görünür bir karşılığı yoktur. */
function seritTamGenislik(){
  var t=document.querySelector('.top');
  if(!t) return;
  var cs=getComputedStyle(t);
  var z=cs.backgroundColor||'';
  if(!z || z==='transparent' || /^rgba\(0, 0, 0, 0\)$/.test(z)) return;

  /* Hesabı JS'e yaptırmak KIRILGAN çıktı: pencere değiştiğinde ölçüm
     ortamında ne resize olayı ne ResizeObserver ateşledi, şerit 1425px'te
     donup kaldı. Bu yüzden JS'in tek işi işareti koymak; ölçüyü tarayıcı
     kendi yapıyor (yukarıdaki @supports bloğu), yani hiçbir olaya
     bağımlı değil ve her pencere boyunda kendiliğinden doğru.

     İç dolguya şeridin KENDİ dolgusu EKLENMEZ; eklenseydi şerit yazısı
     içerik sütunundan 18px içeride kalırdı (ölçüldü: şerit 339, h1 321).
     Companies House ölçüsü de bu: başlık satırı ile içerik sütunu birebir
     aynı hizada. */
  t.classList.add('mrxSeritGenis');
}

/* ── ORTAK ÜST ŞERİT (04.10.2026, Cem: "üst şerit de ana sayfa gibi olsun - yap bunları da") ──────────────
   Ana sayfa V2 madde 4/5 menüsüyle yenilendi; alt sayfalarda her biri farklı bir ".top" iz satırı kalmıştı
   ("Tetikte · Soru çöz · Seviye testi", "tetikte", "T Tetikte · Genç Müşavir"...). Artık alt sayfanın .top'u kaldırılır,
   yerine ana sayfadakiyle AYNI şerit gelir: tetikte · Sınavlar · Fiyatlar · Giriş yap/Hesabım · [Ücretsiz başla].
   komut.js "Ara"yı ve tema düğmesini "nav .navlinks"e koyar -> yerleri aynı kalır. Logo ana sayfaya döndüğü için
   "← Geri" pulu bu şeritte kurulmaz. DOKUNULMAZ: ana sayfa (kendi #nav'ı) · kaydir/ soru kartları (uygulama şeridi) · perde.
   Renk yalnız jeton; stil-acik.css'in "nav .navlinks a{... !important}" kuralı daha özgül seçiciyle aşılır. */
function ustSeritKur(){
  var ad=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  if(!KOK && (ad==='index.html'||ad==='')) return false;
  if(/\/kaydir\//.test(location.pathname)) return false;
  if(document.getElementById('ttUst')||document.getElementById('nav')) return false;
  var top=document.querySelector('.top'); if(!top) return false;
  var uye=false; try{ uye=Object.keys(localStorage).some(function(k){ return k.indexOf('-auth-token')>-1; }); }catch(e){}
  var st=document.createElement('style'); st.id='ttUstStil';
  st.textContent='html body #ttUst{position:sticky;top:0;z-index:50;background:var(--bg);border-bottom:1px solid var(--line);font-family:-apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif}'+
    '#ttUst .ic{max-width:1120px;margin:0 auto;padding:0 20px;display:flex;align-items:center;gap:22px;height:64px}'+
    'html body #ttUst a.ust-logo{display:flex;align-items:center;gap:9px;text-decoration:none;font-weight:800;font-size:21px;letter-spacing:-.4px;color:var(--ink)!important}'+
    '#ttUst a.ust-logo i{width:11px;height:11px;border-radius:50%;background:var(--amber-dolgu);display:inline-block}'+
    '#ttUst .navlinks{margin-left:auto;display:flex;align-items:center;gap:20px}'+
    'html body #ttUst .navlinks a.nl{color:var(--muted)!important;text-decoration:none;font-weight:600;font-size:15.5px}'+
    'html body #ttUst .navlinks a.nl:hover,html body #ttUst .navlinks a.nl[aria-current=page]{color:var(--ink)!important}'+
    'html body #ttUst .navlinks a.ust-cta{display:inline-flex;align-items:center;min-height:42px;padding:0 16px;border-radius:10px;background:var(--ink);color:var(--bg)!important;font-weight:750;font-size:15px;text-decoration:none;white-space:nowrap}'+
    '#ttUst a:focus-visible{outline:3px solid var(--link);outline-offset:3px;border-radius:6px}'+
    '@media(max-width:760px){#ttUst .navlinks a.nl{display:none}#ttUst .ic{gap:10px}#ttUst .navlinks{gap:10px}}'+
    '@media(max-width:420px){html body #ttUst a.ust-logo{font-size:19px}html body #ttUst .navlinks a.ust-cta{padding:0 12px}}'+
    /* 04.10 mobil taşma kapısı: 320 px'te yasal sayfalarda şerit 335 px oldu (logo + Ara + tema + düğme) -> en darda sıkılaşır */
    '@media(max-width:360px){#ttUst .ic{padding:0 10px;gap:6px}#ttUst .navlinks{gap:5px}html body #ttUst a.ust-logo{font-size:17px;gap:6px}html body #ttUst .navlinks a.ust-cta{padding:0 9px;font-size:13.5px;min-height:40px}#ttUst .kp-dugme kbd{display:none}}'+
    '@media(min-width:761px){#mrxFab{display:none!important}}'+
    /* 17.10 Cem ("yukarıya WhatsApp hattı, telefon numaramız ... hızlı bir şekilde bize ulaşsınlar"): ana sayfadaki üst bandın aynısı */
    '#ttUlas{background:var(--ink);color:var(--bg);font:14px/1.3 -apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif}'+
    '#ttUlas .ic{max-width:1120px;margin:0 auto;padding:0 20px;display:flex;align-items:center;justify-content:flex-end;gap:6px 18px;min-height:36px;flex-wrap:wrap}'+
    '#ttUlas .ulas-not{margin-right:auto;opacity:.85}'+
    'html body #ttUlas a{color:var(--bg)!important;text-decoration:none;font-weight:700;display:inline-flex;align-items:center;gap:6px;min-height:36px}'+
    'html body #ttUlas a:hover{text-decoration:underline}html body #ttUlas a.ulas-wp{color:var(--amber-dolgu)!important}'+
    /* 21.10 kontrast kapisi: koyu temada bant zemini var(--ink) = acik renk; amber yazi 1.43-1.85 kaliyordu. Koyuda yazi bant yazisi rengi, amber nokta kalir. */
    'html[data-theme="dark"] body #ttUlas a.ulas-wp{color:var(--bg)!important}'+
    '#ttUlas .ulas-wp::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--amber-dolgu)}'+
    '@media(max-width:620px){#ttUlas .ulas-not,#ttUlas .ulas-ep{display:none}#ttUlas .ic{justify-content:center}}'+
    /* 31.10 Cem ("yanlışlarım sekmesini bulmak çok zor"): üyede bilgisayar menüsünde Yanlışlarım; telefonda alt menüde zaten var */
    '@media(max-width:759px){#ttUst .nl-yan{display:none}}';
  document.head.appendChild(st);
  var n=document.createElement('nav'); n.id='ttUst'; n.setAttribute('aria-label','Ana menü');
  function bag(h,y){ return '<a class="nl" href="'+KOK+h+'"'+(ad===h?' aria-current="page"':'')+'>'+y+'</a>'; }
  /* 17.10 Cem: logo üyede Hesabım'a (ana sayfa da üyeyi oraya yönlendirir; burada ara yükleme olmasın) */
  n.innerHTML='<div class="ic"><a class="marka ust-logo" href="'+KOK+(uye?'index.html?ana=1':'index.html')+'" aria-label="Tetikte ana sayfa" style="--marka-olcu:28px"><span class="marka-lamba" aria-hidden="true"></span><b class="marka-ad">tet<span class="i">ı</span>kte</b></a><div class="navlinks">'+
    bag('sorular.html','Sınavlar')+(uye?bag('yanlislarim.html','Yanlışlarım').replace('class="nl"','class="nl nl-yan"'):'')+bag('fiyat.html','Fiyatlar')+bag('ogrenci.html',uye?'Hesabım':'Giriş yap')+
    /* 04.10 Cem'in ekranı: giriş yapmış üyeye "Ücretsiz başla" çıkıyordu -> üyeye "Soru çöz" (sınav seçimi) */
    /* 17.10 Cem ("kimse 30 soru çözmüyor, 5 örnek soru çözsünler"): ziyaretçinin "Ücretsiz başla"sı 5 örnek soruya */
    /* 17.10 Cem ("ücretsiz başla kısmına üye ol desek, oraya basınca soru geçiyor"): ziyaretçinin düğmesi "Üye ol" → üyelik formu */
    (uye ? '<a class="ust-cta" href="'+KOK+'sorular.html">Soru çöz</a>' : '<a class="ust-cta" href="'+KOK+'ogrenci.html#uye-ol">Üye ol</a>')+'</div></div>';
  top.parentNode.removeChild(top);
  document.body.insertBefore(n,document.body.firstChild);
  var u=document.createElement('div'); u.id='ttUlas';
  u.innerHTML='<div class="ic"><span class="ulas-not">Bize hemen ulaş:</span><a class="ulas-wp" href="https://wa.me/905323448058?text=Merhaba%2C%20Tetikte%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum." target="_blank" rel="noopener">WhatsApp</a><a href="tel:+905323448058">0532 344 80 58</a><a class="ulas-ep" href="mailto:destek@tetikte.com">destek@tetikte.com</a></div>';
  document.body.insertBefore(u,n);
  return true;
}

/* 19.12 Cem (5 numara, "yapalım"): telefonda üstteki "Bize hemen ulaş" bandı ekranın üstünü yiyordu (Netflix/Amazon üstte iletişim bandı tutmaz).
   Telefonda (≤759 px) bant gizlenir, yerine sağ altta küçük yuvarlak WhatsApp düğmesi (alt menünün üstünde). Bilgisayarda bant AYNEN.
   Sınav gibi deneme ve satın alma ekranında düğme yok (dikkat dağıtmasın). Oynatıcı katmanı (z 2147483000) düğmenin üstünde kalır. */
function ttWpDugme(){
  /* 20.12 Cem ("üst üste gelmiyor, ekrandan rahat çıkabiliyorlar"): köşedeki yüzen WhatsApp düğmesi telefonda yazı, düğme ve
     alt bilgi satırının üstüne biniyordu (390 px taramasında 20 sayfanın çoğunda). Yüzen düğme KALKTI; telefonda WhatsApp
     sayfa dibindeki bilgi bandının başında tam genişlik bir satır (hiçbir şeyin üstüne binmez). Üst bant telefonda yine gizli. */
  if(document.getElementById('ttWp')) return;
  var yer=document.getElementById('ttOdemeBandi');
  if(!yer){ ttWpDugme.n=(ttWpDugme.n||0)+1; if(ttWpDugme.n<20) setTimeout(ttWpDugme,300); return; }   /* bant menü kurulumundan sonra eklenir */
  if(!document.getElementById('ttWpStil')){ var st=document.createElement('style'); st.id='ttWpStil';
  st.textContent='#ttWp{display:none}'
    +'@media(max-width:759px){html body #ttUlas,html body #ulasBant{display:none!important}'
    +'#ttWp{display:flex;align-items:center;gap:10px;flex-basis:100%;box-sizing:border-box;min-height:48px;padding:10px 14px;margin:0 0 6px;border:1px solid var(--line);border-radius:12px;'
    +'background:var(--kart,var(--bg));color:var(--ink);text-decoration:none;font-weight:700;font-size:14.5px}'
    +'#ttWp small{display:block;font-weight:500;color:var(--muted);font-size:12.5px}'
    +'#ttWp svg{width:22px;height:22px;flex:none}}'
    +'@media print{#ttWp{display:none!important}}';
  document.head.appendChild(st); }
  var a=document.createElement('a'); a.id='ttWp'; a.target='_blank'; a.rel='noopener';
  a.href='https://wa.me/905323448058?text=Merhaba%2C%20Tetikte%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.';
  a.setAttribute('aria-label','WhatsApp ile yaz: 0532 344 80 58');
  a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 20l1.3-5.1A8.4 8.4 0 1 1 21 11.5z"/></svg>';
  a.insertAdjacentHTML('beforeend','<span>WhatsApp\'tan yaz<small>0532 344 80 58 · soru, paket, ödeme</small></span>');
  yer.insertBefore(a, yer.firstChild);
}

/* 28.10 Cem ("bunu en yukarıya koymayalım mı, küçük şeklini"): üstteki "Bize hemen ulaş" bandında uygulama bağlantıları, YAZI hâlinde
   (resmî rozet 40 px'ten küçük gösterilemez — Apple kuralı; rozetler sayfa dibinde). Bant iki yerden gelir: menu.js #ttUlas ve
   index.html kendi #ulasBant'ı → ikisine de buradan eklenir. Telefonda (≤620 px) gizli: orada ana sayfa rozeti + iPhone akıllı bandı var. */
function ttUlasUygulama(){
  var ic = document.querySelector('#ttUlas .ic, #ulasBant .ic'); if(!ic || ic.querySelector('.ulas-uyg')) return;
  if(!document.getElementById('ttUlasUygStil')){
    var s=document.createElement('style'); s.id='ttUlasUygStil';
    s.textContent='.ulas-uyg{display:inline-flex;align-items:center;gap:8px;opacity:.95}.ulas-uyg .uu-ad{opacity:.75;font-weight:500}'+
      '@media(max-width:620px){.ulas-uyg{display:none!important}}';
    document.head.appendChild(s);
  }
  var sp=document.createElement('span'); sp.className='ulas-uyg';
  sp.innerHTML='<span class="uu-ad">Uygulama:</span><a href="https://apps.apple.com/tr/app/tetikte/id6816072026" target="_blank" rel="noopener">App Store</a>'+
    '<span aria-hidden="true">·</span><a href="https://play.google.com/store/apps/details?id=com.tetikte.app" target="_blank" rel="noopener">Google Play</a>';
  var wp=ic.querySelector('.ulas-wp'); ic.insertBefore(sp, wp || null);
}

/* ── YENİ ÜST DÜZEN (24.11.2026, Cem: "Amazon, Netflix, YouTube gibi görünmüyor … siteyi tümden bu gözle bakalım" → taslak onayı
   "YAPALIM"). İki üst yapı da (#ttUst ortak şerit, ana sayfanın #nav'ı) aynı görünüme gelir:
   · Ara düğmesi (komut.js .kp-dugme) BÜYÜK arama kutusu olur: logodan hemen sonra, kalan genişliği alır, ipucu metniyle.
   · Sağda yalnız hesap (👤 Giriş yap / Hesabım) + amber ana eylem (ziyaretçide "Üye ol" - 17.10 kararı, üyede "Soru çöz").
   · Sınavlar / Fiyatlar / Yanlışlarım bağlantıları şeridin altındaki ÇİP satırına iner (YouTube kategori çipleri, yana kayar).
   · "Bize hemen ulaş" bandı (17.10 / 28.10 kararları) yerinde, daha ince.
   Satın alma sayfasında çip satırı YOK (Amazon ödeme ekranı kalıbı: dikkat dağıtılmaz). DOM taşınmaz, yalnız sınıf + CSS + çip
   satırı eklenir; komut.js ve tema düğmesinin yer bulma mantığı aynen çalışır. */
function yeniUst(){
  var ust=document.getElementById('ttUst')||document.getElementById('nav'); if(!ust) return;
  var ad=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  var uye=false; try{ uye=Object.keys(localStorage).some(function(k){ return k.indexOf('-auth-token')>-1; }); }catch(e){}
  document.documentElement.classList.add('tt-yu');
  [].forEach.call(ust.querySelectorAll('.navlinks a.nl'),function(a){
    if(/ogrenci\.html(#.*)?$/.test(a.getAttribute('href')||'')) a.classList.add('nl-hesap'); else a.classList.add('nl-cipe');
  });
  var st=document.createElement('style'); st.id='ttYuStil';
  st.textContent=
    'html.tt-yu #ttUlas,html.tt-yu #ulasBant{font-size:13px}'+   /* 24.11: bant yüksekliği (36) değişmez - ana sayfada geç gelen incelme içeriği kaydırıyordu (ölçüldü) */
    'html.tt-yu #ttUst .ic,html.tt-yu #nav .ic{max-width:1280px;gap:18px}'+
    'html.tt-yu #ttUst .navlinks,html.tt-yu #nav .navlinks{flex:1;margin-left:0;gap:10px;justify-content:flex-end}'+
    'html.tt-yu .navlinks .kp-dugme{order:-1;flex:1 1 auto;max-width:680px;margin-right:auto;height:44px;border-radius:999px;border:1.5px solid var(--line2);background:var(--kagit,var(--bg));padding:0 18px;font-size:15.5px;color:var(--muted);justify-content:flex-start;gap:10px}'+
    'html.tt-yu .navlinks .kp-dugme::before{width:17px;height:17px}'+
    'html.tt-yu .navlinks .kp-dugme>span{font-size:0}html.tt-yu .navlinks .kp-dugme>span::after{content:"Ders ya da konu ara…";font-size:15.5px}'+
    'html.tt-yu .navlinks a.nl-cipe{display:none!important}'+
    'html body.tt-yu-b .navlinks a.nl-hesap,html.tt-yu body .navlinks a.nl-hesap{display:inline-flex!important;align-items:center;gap:8px;height:42px;padding:0 14px 0 6px;border:1px solid var(--line2);border-radius:999px;color:var(--ink)!important;font-weight:700;font-size:15px;text-decoration:none;white-space:nowrap}'+
    'html.tt-yu .navlinks a.nl-hesap::before{content:"👤";width:30px;height:30px;border-radius:50%;background:var(--bg2,var(--line));display:grid;place-items:center;font-size:15px}'+
    'html.tt-yu body #ttUst .navlinks a.ust-cta,html.tt-yu body #nav .navlinks a#navCta{height:44px;min-height:44px;padding:0 20px;border-radius:999px;background:var(--amber-dolgu)!important;color:var(--amber-uzeri)!important;font-weight:800;font-size:15.5px;display:inline-flex;align-items:center}'+
    '.tt-cipler{border-bottom:1px solid var(--line);background:var(--bg);height:57px;box-sizing:border-box;overflow:hidden}'+   /* 24.11 sabit boy: tema-bas.js yer tutucusu 30+65+57 */
    '.tt-cipler .ic{max-width:1280px;margin:0 auto;padding:0 20px;height:56px;align-items:center;display:flex;gap:10px;overflow-x:auto;scrollbar-width:none}'+
    '.tt-cipler .ic::-webkit-scrollbar{display:none}'+
    'html body .tt-cipler a{flex:none;padding:8px 14px;border-radius:10px;background:var(--bg2,color-mix(in srgb,var(--ink) 6%,var(--bg)));color:var(--ink)!important;font-weight:650;font-size:14.5px;white-space:nowrap;text-decoration:none;line-height:20px}'+
    'html body .tt-cipler a:hover{background:color-mix(in srgb,var(--ink) 12%,var(--bg))}'+
    'html body .tt-cipler a[aria-current=page]{background:var(--ink);color:var(--bg)!important}'+
    '@media(max-width:700px){html.tt-yu .navlinks .kp-dugme{flex:0 0 auto;max-width:none;margin-right:0;width:42px;height:42px;padding:0;justify-content:center}'+
      'html.tt-yu .navlinks .kp-dugme>span{display:none!important}'+
      'html.tt-yu .navlinks a.nl-hesap{font-size:0!important;padding:0 5px!important;gap:0!important}'+
      'html.tt-yu body #ttUst .navlinks a.ust-cta,html.tt-yu body #nav .navlinks a#navCta{height:42px;min-height:42px;padding:0 14px;font-size:14.5px}'+
      '.tt-cipler .ic{padding:0 14px}}';
  document.head.appendChild(st);
  if(ad==='satin-al.html'||document.getElementById('ttCipler')) return;
  var K=KOK||'';
  /* 26.12 (dış rapor; Cem "ikisini de düzelt"): bağlantı sayfa açılırken bir kez hesaplanıyordu; ana sayfada Yeterlilik'e basan ya da Yeterlilik
     sayfasına doğrudan gelen ziyaretçi SGS listesine gidiyordu. Sıra: bu sayfada basılan sınav · adres (?sinav= / #) · sayfanın kendisi · son seçim. */
  var basilan='';
  function cokCikan(){
    var v=basilan, m=/[?&#](?:sinav=)?(sgs|smmm|yeterlilik)(?![\w-])/i.exec(location.hash+'&'+location.search);
    if(!v&&m) v=m[1].toLowerCase();
    if(!v&&/\/konu(lar)?(\.html)?$/.test(location.pathname)) v='yeterlilik';   /* 26.12: ?sinav=sgs yazmayan konu sayfası Yeterlilik'tir; son seçim SGS ise menü SGS'ye gidiyordu */
    if(!v) v=/yeterlilik|\/smmm\//.test(location.pathname)?'yeterlilik':/[-\/]sgs[-.\/]/.test(location.pathname)?'sgs':'';
    if(!v) try{ v=localStorage.getItem('tt_sinav')||''; }catch(e){}
    return v==='yeterlilik'||v==='smmm'?'en-cok-cikan-konular-yeterlilik.html':'en-cok-cikan-konular-sgs.html';
  }
  var CIP=[['sorular.html#sgs','Staja Giriş 2027'],['sorular.html#smmm','Yeterlilik 2027'],[cokCikan(),'🎯 En çok çıkan']   /* 18.12 tekrar denetimi: Yeterlilik seçen SGS listesine gidiyordu */,
           ['sinav-gibi.html','⏱️ Sınav gibi deneme'],['yanlislarim.html','🔁 Yanlışlarım'],['sinav-nobeti.html','📰 Sınav duyuruları'],['fiyat.html','Fiyatlar']];
  if(!uye) CIP.splice(4,1);
  CIP=CIP.filter(function(c){ return c[0]!=='sinav-gibi.html'; });   /* 19.12 Cem: denemeler kalktı (soruları normal bankada) */   /* ziyaretçide Yanlışlarım boş sayfa (alt menüyle aynı karar) */
  var h=(location.hash||'').toLowerCase();
  var c=document.createElement('nav'); c.id='ttCipler'; c.className='tt-cipler'; c.setAttribute('aria-label','Bölümler');
  c.innerHTML='<div class="ic">'+CIP.map(function(x){
    var yol=x[0].split('#')[0], hs=x[0].indexOf('#')>-1?'#'+x[0].split('#')[1]:'';
    var akt=(ad===yol)&&(!hs||h===hs||(!h&&hs==='#sgs'));
    return '<a href="'+K+x[0]+'"'+(akt?' aria-current="page"':'')+'>'+x[1]+'</a>';
  }).join('')+'</div>';
  ust.parentNode.insertBefore(c,ust.nextSibling);
  var cokA=c.querySelector('a[href*="en-cok-cikan-konular"]'), cokTazele=function(){ if(cokA) cokA.setAttribute('href',K+cokCikan()); };
  document.addEventListener('click',function(e){ var b=e.target&&e.target.closest&&e.target.closest('button[data-sinav]'); if(b){ basilan=b.getAttribute('data-sinav')||''; cokTazele(); } },true);
  window.addEventListener('hashchange',function(){ basilan=''; cokTazele(); });
}

function kur(){
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var ortakSerit=false; try{ ortakSerit=ustSeritKur(); }catch(e){}
  try{ yeniUst(); }catch(e){}
  try{ ttUlasUygulama(); }catch(e){}
  try{ ttWpDugme(); }catch(e){}
  /* 20.12 Cem ("üst üste gelmiyor"): yapışkan üst şeridin boyu --tt-ust-h; bağlantıyla atlanan başlık ve yapışkan yan kutular (satın almada özet) şeridin altına girmesin */
  try{ var ustOlc=function(){ var u=document.getElementById('ttUst')||document.getElementById('nav'); var h=u&&getComputedStyle(u).position==='sticky'?u.offsetHeight:0; document.documentElement.style.setProperty('--tt-ust-h',h+'px'); };
    ustOlc(); addEventListener('resize',ustOlc); setTimeout(ustOlc,800);
    var us=document.createElement('style'); us.textContent='html{scroll-padding-top:calc(var(--tt-ust-h,0px) + 10px)}'
      /* 20.12 telefon taraması: parmakla zor basılan küçük bağlantılar (yol satırı, konu adı, sık deneme, satır içi Giriş yap) —
         görünüş aynı kalır, basılabilen alan yukarı-aşağı büyür (dolgu + eksi kenar boşluğu, satır kaymaz) */
      +'@media(max-width:759px){nav.yol a,#kListe a.ad,.sik-deneme a,#kOzet a,a.marka.ust-logo{display:inline-block;padding-top:11px;padding-bottom:11px;margin-top:-11px;margin-bottom:-11px}}'; document.head.appendChild(us); }catch(e){}
  /* 07.10: tema-bas.js eski .top iz satırını bu ana dek gizliyordu (görünüp kaybolmasın) - şerit kuruldu ya da kurulmayacak, aç */
  document.documentElement.classList.remove('tt-ust-bekle');
  if(!ortakSerit){ try{ geriKur(); }catch(e){} }
  try{ seritTamGenislik(); }catch(e){}

  /* 07.10 Cem ("gizleme, kaldır"): yüzen "☰ Araçlar" düğmesi ve açtığı katalog paneli KALKTI. Gezinti üst şerit
     (Sınavlar · Fiyatlar · Hesabım · Ara) + telefonda alt menü. GRUPLAR listesi yalnız kayıt olarak duruyor. */

  /* 03.10.2026 MOBİL ALT MENÜ (Cem, V2 madde 24 "hepsini yap"): telefonda (<760 px) öğrenci sayfalarının altında
     Ana sayfa · Sınavlar · Yanlışlar · Deneme · Hesabım. Yalnız aşağıdaki listedeki sayfalarda; satın alma (kendi
     tutar çubuğu var), soru çözme ve sınav ekranlarında ÇIKMAZ. Bu sayfalarda yüzen "Araçlar" düğmesi telefonda gizlenir
     (ikisi üst üste biniyordu). Masaüstünde hiçbir şey değişmez. */
  (function(){
    var yol=(location.pathname.split('/').pop()||'index.html').toLowerCase();
    /* 23.11 Cem "Amazon/YouTube gibi" (denetim C20): sinav-gibi.html eklendi ("Deneme"ye basınca menü kayboluyordu) */
    var SAYFALAR=['','index.html','sorular.html','yanlislarim.html','ogrenci.html','fiyat.html','ucretsiz-dene.html','sinav-gibi.html','konular.html','konu.html'];   /* 18.12: konu listesi ve konu sayfası da alt çubukta */
    if(SAYFALAR.indexOf(yol)<0) return;
    /* 23.11 (denetim C20): ziyaretçi ile üye AYRI sekme görür (YouTube/Amazon kalıbı).
       Ziyaretçi: "Deneme" tam ekran kilide, "Yanlışlar" boş sayfaya düşüyordu → Örnek sorular + Fiyatlar + Giriş.
       Üye: "Ana sayfa" (17.10 kararıyla üyenin ana sayfası Hesabım) ile "Hesabım" aynı yerdi → Hesabım başta, 4 sekme. */
    var uyeAlt=false; try{ uyeAlt=Object.keys(localStorage).some(function(k){ return k.indexOf('-auth-token')>-1; }); }catch(e){}
    var ornekYol='kaydir/vitrin/ornek-sgs.html'; try{ if(localStorage.getItem('tt_sinav')==='yeterlilik') ornekYol='kaydir/vitrin/ornek-smmm.html'; }catch(e){}
    var I={ ev:'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', sinav:'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
            yanlis:'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4', saat:'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
            kisi:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', oynat:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM10 8.5v7l6-3.5z',
            etiket:'M3 12V4h8l10 10-8 8zM7.5 7.5h.01' };
    var OGELER=uyeAlt
      ? [['index.html','Derslerim',I.ev],['sorular.html','Soru çöz',I.sinav],['yanlislarim.html','Yanlışlar',I.yanlis],[(function(){ var v=''; try{ v=localStorage.getItem('tt_sinav')||''; }catch(e){} return (v==='sgs'&&!/[?&]sinav=smmm/.test(location.search)&&!/\/konu(lar)?(\.html)?$/.test(location.pathname))||/[?&]sinav=sgs/.test(location.search)?'konular.html?sinav=sgs':'konular.html'; })(),'Konular',I.oynat],['ogrenci.html','Hesabım',I.kisi]]   /* 20.12: Staja Giriş üyesi kendi konularına · 19.12 Cem: denemeler kalktı; Deneme yerine Konular */
      : [['index.html','Ana sayfa',I.ev],['sorular.html','Sınavlar',I.sinav],[ornekYol,'Örnek sorular',I.oynat],['fiyat.html','Fiyatlar',I.etiket],['ogrenci.html','Giriş yap',I.kisi]];
    var aktif=yol===''?'index.html':yol;
    var st2=document.createElement('style');
    st2.textContent='#ttAltMenu{display:none}'
      +'@media(max-width:759px){#ttAltMenu{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--kagit,var(--panel));'
      +'border-top:1px solid var(--line2);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}'
      +'#ttAltMenu a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:52px;justify-content:center;'
      +'font-size:11.5px;font-weight:600;color:var(--muted);text-decoration:none}'
      +'#ttAltMenu a[aria-current=page]{color:var(--ink)}#ttAltMenu a[aria-current=page] svg{stroke:var(--amber-dolgu)}'
      +'#ttAltMenu svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
      +'body.tt-alt-menu{padding-bottom:calc(64px + env(safe-area-inset-bottom))}body.tt-alt-menu #mrxFab{display:none!important}'
      /* 03.10 canlı tarama: telefonda üst şeritteki ☰ ekrandan taşıp kesiliyordu, "Ücretsiz başla" iki satıra kırılıyordu.
         Alt menü gezinmeyi taşıdığı için bu sayfalarda ☰ gizlenir, üst düğme tek satır kalır. */
      +'html.tt-yu body.tt-alt-menu .navlinks a.nl-hesap{display:none!important}'   /* 19.12 Cem (3 giriş yeri): telefonda hesap/giriş alt menüde; üstteki 👤 tekrarıydı */
      +'body.tt-alt-menu .mobbtn{display:none!important}body.tt-alt-menu #nav a.btn{white-space:nowrap}}';
    document.head.appendChild(st2);
    /* 03.10 canlı tarama: <nav> idi; index.html'in genel "nav{position:fixed;top:0…}" kuralı bunu da yakalıyordu ->
       telefonda menü bütün ekranı kaplayıp ana sayfayı örttü. Öğe <div role=navigation>; sayfa nav kuralları uygulanmaz. */
    var nav=document.createElement('div'); nav.id='ttAltMenu'; nav.setAttribute('role','navigation'); nav.setAttribute('aria-label','Alt menü');
    nav.innerHTML=OGELER.map(function(o){
      return '<a href="'+(o[0]==='index.html'?'index.html?ana=1':o[0])+'"'+(o[0]===aktif?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+o[2]+'"/></svg>'+o[1]+'</a>';
    }).join('');
    document.body.appendChild(nav); document.body.classList.add('tt-alt-menu');
    /* 03.10 canlı tarama: koyu zeminli sayfada (sorular.html, body.bz-koyu) jetonlar açık temadan geliyordu -> beyaz şerit üstünde
       açık yazı, etkin etiket görünmüyordu. Renkler sayfanın KENDİ zemin/yazı renginden alınır; her temada uyumlu. */
    /* 04.10 telefon turu: renk yalnız açılışta okunuyordu -> koyu temaya geçince alt menü kırık beyaz kalıyordu.
       Tema değişince ('tt-tema' olayı) yeniden okunur; tema geçişi bitsin diye bir kare beklenir. */
    function renkAl(){ try{ var bs=getComputedStyle(document.body), zemin=bs.backgroundColor, yazi=bs.color;
      if(zemin && zemin!=='rgba(0, 0, 0, 0)' && zemin!=='transparent'){ nav.style.background=zemin; }
      if(yazi){ nav.style.color=yazi; nav.style.borderTopColor='color-mix(in srgb,'+yazi+' 16%,transparent)';
        [].forEach.call(nav.querySelectorAll('a'),function(a){ a.style.color=yazi; a.style.opacity=a.getAttribute('aria-current')?'1':'.72'; if(a.getAttribute('aria-current')) a.style.fontWeight='800'; }); }
    }catch(e){} }
    renkAl();
    document.addEventListener('tt-tema',function(){ setTimeout(renkAl,60); setTimeout(renkAl,400); setTimeout(renkAl,900); });
  })();

  /* ============================================================================
     TEMA DÜĞMESİ (16.09.2026) — Cem: "site koyu, beyaz bir koyu yapalım; bir de oraya
     bir şey koy, bas beyaz olsun." Açık/koyu artık ZİYARETÇİNİN kararı.

     NASIL: açık tema tek bir dosyadan geliyor (stil-acik.css, her sayfada en sonda bağlı).
     Düğme o bağlantıyı devre dışı bırakır -> altındaki stil.css (koyu palet) ortaya çıkar;
     yeniden açınca açık temaya döner. Yani iki ayrı palet bakımı YOK, tek anahtar var.
     Tercih cihazda saklanır (tt_tema) ve her sayfada geçerlidir - menu.js her sayfada yüklü.
     Kaydır-Çöz'ün kendi anahtarı (kc_tema) ayrıdır, ona dokunulmaz.
     ⚠ Açık tema dosyası bağlı olmayan sayfada düğme HİÇ çıkmaz (zaten koyudur).
     ============================================================================ */
  /* 23.09.2026 — TEK TEMA (Cem: "renk her yerde tümden değişsin, üstten değiştirsinler"): anahtar artık
     Kaydır-Çöz'le ORTAK kc_tema ('dark'/'light'), kaynağı tema-bas.js (<head>'de, çizimden önce). Düğme sağ
     alttan ÜST ŞERİDE, Ara düğmesinin yanına taşındı (komut.js'in kullandığı yer: nav .navlinks / .top);
     şerit olmayan sayfada sağ üstte sabit durur. tema-bas.js yüklenmemiş eski sayfada da aynı anahtarla çalışır. */
  (function(){
    var baglar=[].slice.call(document.querySelectorAll('link[rel="stylesheet"]')).filter(function(l){
      return /stil-acik\.css/.test(l.getAttribute('href')||'');
    });
    if(!baglar.length) return;
    var T=window.TetikteTema||{
      oku:function(){ try{ var t=localStorage.getItem('kc_tema'); if(t==='dark'||t==='light') return t; return localStorage.getItem('tt_tema')==='koyu'?'dark':'light'; }catch(e){ return 'light'; } },   /* 04.10: varsayılan açık (tema-bas.js ile aynı) */
      yaz:function(t){ try{ localStorage.setItem('kc_tema',t); localStorage.removeItem('tt_tema'); }catch(e){} this.uygula(t); try{ document.dispatchEvent(new CustomEvent('tt-tema',{detail:t})); }catch(e){} },
      uygula:function(t){ baglar.forEach(function(l){ l.disabled=(t==='dark'); if(t==='dark') l.setAttribute('media','not all'); else l.removeAttribute('media'); });   /* 21.10: media da (tema-bas.js kapat() ile ayni yaris) */ if(t==='dark') document.documentElement.setAttribute('data-theme','dark'); else document.documentElement.removeAttribute('data-theme'); }
    };
    var dugme=document.createElement('button');
    dugme.id='mrxTema'; dugme.type='button';
    function yaz(){ var koyu=T.oku()==='dark';
      dugme.textContent = koyu ? '☀' : '☾';
      dugme.title = koyu ? 'Açık temaya geç' : 'Koyu temaya geç';
      dugme.setAttribute('aria-label',dugme.title);
    }
    dugme.addEventListener('click',function(){ T.yaz(T.oku()==='dark'?'light':'dark'); yaz(); });
    document.addEventListener('tt-tema',yaz);
    T.uygula(T.oku()); yaz();
    /* yer: Ara düğmesinin hemen yanı; komut.js düğmeyi DOMContentLoaded'da kurar -> kısa süre beklenir */
    /* true = Ara'nın yanına oturdu (son yer). Ara henüz yoksa şeride geçici konur; Ara gelince yanına taşınır. */
    function yerlestir(){
      var ara=document.querySelector('.kp-dugme');
      if(ara){ if(ara.nextSibling!==dugme) ara.parentNode.insertBefore(dugme,ara.nextSibling); dugme.className='mrxTemaSerit'; return true; }
      var yer=document.querySelector('[data-komut-dugme]')||document.querySelector('nav .navlinks')||document.querySelector('.top');
      if(yer){ if(dugme.parentNode!==yer){ if(yer.classList.contains('top')) yer.appendChild(dugme); else yer.insertBefore(dugme,yer.firstChild); } dugme.className='mrxTemaSerit'; return false; }
      if(!dugme.parentNode){ dugme.className='mrxTemaSabit'; document.body.appendChild(dugme); }
      return false;
    }
    var deneme=0;
    if(!yerlestir()){ var zaman=setInterval(function(){ if(yerlestir()||++deneme>20) clearInterval(zaman); },150); }
  })();

  window.MRMenu={ac:function(){},kapat:function(){}};   /* yalnız çift yükleme koruması (satır 5) */

  /* Marka yukseltici: yalniz tepe seritteki (yaninda lamba/logo olan)
     "Tetikte" linkini logo yazisina cevirir; metin ici linklere dokunmaz. */
  try {
    document.querySelectorAll('a').forEach(function(a){
      if(a.textContent.trim()!=='Tetikte') return;
      var p=a.previousElementSibling;
      var tepede=(p&&p.classList&&(p.classList.contains('logo')||p.classList.contains('lamba')))
        ||(a.parentElement&&a.parentElement.classList&&a.parentElement.classList.contains('top'));
      if(!tepede) return;
      a.classList.add('mrxMarka');
      a.innerHTML='tet<span class="mi">ı</span>kte';
    });
  } catch(e) {}

  /* ── YASAL FOOTER (30.07 kurumsallik taramasi, bulgu #7) ──────────────
     13 sayfada KVKK/iletisim baglantisi yoktu; menu.js her sayfada yuklu
     oldugundan footer BURADAN enjekte edilir - tek dosya, 13 sayfa duzelir.
     Sayfanin kendi footer'inda kvkk.html linki zaten varsa EKLENMEZ
     (iletisim.html gibi tam kunyeli sayfalarda cift footer olmasin). */
  try {
    if (!document.querySelector('a[href$="kvkk.html"]')) {
      var yf = document.createElement('div');
      yf.className = 'tt-yasal-alt';   /* 23.11: telefonda 14 px (stil-acik.css) */
      yf.style.cssText = 'max-width:980px;margin:34px auto 0;padding:14px 18px 26px;border-top:1px solid var(--line);font-size:12px;color:var(--dim);font-family:inherit;line-height:1.8';
      yf.innerHTML = '<a href="' + KOK + 'iletisim.html" style="color:var(--muted);text-decoration:none">Hakkımızda ve İletişim</a> · ' +
        '<a href="' + KOK + 'on-bilgilendirme.html" style="color:var(--muted);text-decoration:none">Ön Bilgilendirme</a> · ' +
        '<a href="' + KOK + 'mesafeli-satis.html" style="color:var(--muted);text-decoration:none">Mesafeli Satış</a> · ' +
        '<a href="' + KOK + 'teslimat-iade.html" style="color:var(--muted);text-decoration:none">Teslimat & İade</a> · ' +
        '<a href="' + KOK + 'gizlilik-politikasi.html" style="color:var(--muted);text-decoration:none">Gizlilik ve Çerez</a> · ' +
        '<a href="' + KOK + 'uyelik-sozlesmesi.html" style="color:var(--muted);text-decoration:none">Üyelik Koşulları</a> · ' +
        '<a href="' + KOK + 'kvkk.html" style="color:var(--muted);text-decoration:none">KVKK Aydınlatma</a>' +
        /* 24.11 Cem ("sadece bizim gördüğümüz yerde olsun, başka yerde olmasın şu an"): alt bilgideki "Elçi Programı" bağlantısı kalktı (01.10'da konmuştu). Sayfa (elci-programi.html) duruyor, arama dışı. */
        '<br>' + TT_KIMLIK +
        '<br><span data-veri-damgasi></span>';
      document.body.appendChild(yf);
    }
  } catch (e) {}

  /* ── ÖDEME / GÜVEN BANDI (04.10.2026, Cem: iyzico başvuru şartı) ──────────────
     iyzico domainde istedi: Kimlik · Mesafeli Satış · Teslimat ve İade · İletişim · Gizlilik Politikası · SSL ·
     "iyzico ile Öde" + Visa + MasterCard logoları. Logolar iyzico'nun RESMÎ logo paketinden (docs.iyzico.com →
     Ek Bilgiler → iyzico Logo Paketi, footer_iyzico_ile_ode bandı; elle çizilmedi): gorsel/odeme/. Koyu temada beyaz bant.
     Sayfada #ttOdemeBandi varsa (ana sayfa kendi altbilgisinde taşır) eklenmez. */
  try { ttOdemeBandi(document.body); } catch (e) {}

  /* ── VERİ TAZELİK DAMGASI (25.08.2026) ─────────────────────────────────
     Cem: "bir daha site okunmayan eskide kalmayacak · son güncellenme
     damgasını siteye koy."

     NEDEN. Verinin tazeliğini bugüne kadar YALNIZ BİZ görüyorduk (tazelik
     nöbetçisi, veri kapısı). Ziyaretçi baktığı rakamın ne zamanki veriden
     geldiğini bilmiyordu. Ciddi hukuk yayıncılarının hepsinde bu damga var.
     Yan faydası: bayat veriyi BİZ görmesek de müşteri görür — ikinci göz.

     ÖLÇÜ. veri/tazelik-damgasi.json, her sayfanın çektiği veri dosyalarının
     SON GİT COMMIT tarihinden üretilir; dosyanın İÇİNDEKİ tarihten değil.
     (25.08 dersi: nice-siniflar.json içindeki "30.12.2016" kaynak tebliğin
      RG tarihiydi, bayatlık damgası değil.)

     DÜRÜSTLÜK. Tek rakam gösterip diğerini saklamıyoruz: görünen "son" (veri
     en son ne zaman değişti), ipucu metninde "en eski" de var. Sözleşmedeki
     azami yaş aşılmışsa damga UYARIYA döner — sessizce iyi göstermez.

     Damga bulunamazsa HİÇBİR ŞEY yazılmaz (yanlış tarih basmaktansa boş). */
  try {
    /* Damga yasal footer'dan BAGIMSIZ olmali. Yasal footer yalniz sayfada
       kvkk.html linki YOKSA basiliyor; gtip.html gibi kendi kunyesi olan
       sayfalarda basilmiyor ve damga da onunla birlikte dusuyordu (canli
       olculdu: gtip.html'de [data-veri-damgasi] hic olusmadi). Bu yuzden
       yer bulunamazsa KENDI kabini olusturur. */
    var yer = document.querySelector('[data-veri-damgasi]');
    /* 25.09 Cem: "burda veri güncelleme niye var, böyle eski tarihler sitede olmasın, kaldıralım".
       Sayfa dibi "Veri son güncelleme" satırı KAPALI. Soru/seviye sayfalarında ziyaretçiye bilgi vermiyor, yalnız
       eski tarih gösteriyordu (seviye-testi.html "13.09.2026"); rakip sınav sitelerinde (UWorld, Becker) böyle satır yok.
       Tazeliği önemli sayfaların KENDİ damgası var (Alacak "en yeni ilan" + 3 gün bayatlık uyarısı, ana sayfa
       "Bu sabahın nöbeti"). Ölçüm yerinde: veri/tazelik-damgasi.json + arac/veri-tazelik.ps1 çalışmaya devam eder.
       Geri açmak için alttaki koşulu true yap. */
    if (false) {
      fetch(KOK + 'veri/tazelik-damgasi.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.sayfalar) return;
          var ad = (location.pathname.split('/').pop() || 'index.html');
          if (!ad) ad = 'index.html';
          var k = d.sayfalar[ad];
          if (!k || !k.son) return;                     // bu sayfa veri çekmiyorsa sus
          /* Kap ancak GOSTERILECEK BIR SEY VARSA olusturulur. Onceki surumde
             kap her sayfada pesin yaratiliyordu ve veri cekmeyen 27 sayfada
             (kvkk.html gibi) BOS kalip 22px bosluk birakiyordu - canli
             olculdu. Bos kap birakmaktansa hic birakma. */
          if (!yer) {
            var kab = document.createElement('div');
            kab.className = 'tt-yasal-alt';
            kab.style.cssText = 'max-width:980px;margin:0 auto;padding:0 18px 22px;font-size:12px;color:var(--dim);font-family:inherit;line-height:1.8';
            kab.innerHTML = '<span data-veri-damgasi></span>';
            document.body.appendChild(kab);
            yer = kab.firstChild;
          }
          if (!yer) return;
          var gg = function (s) { var p = s.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; };
          var ipucu = 'Bu sayfanın kullandığı ' + k.dosya + ' veri dosyası. ' +
                      'En eski veri: ' + gg(k.en_eski) + '. Ölçü: verinin depoya son işlendiği an.';
          yer.innerHTML = (k.bayat ? '⚠ ' : '') + 'Veri son güncelleme: ' +
            '<time datetime="' + k.son + '" title="' + ipucu + '" style="color:var(--muted)">' + gg(k.son) + '</time>' +
            (k.bayat ? ' <span style="color:var(--muted)">(beklenen tazelik aşıldı)</span>' : '');
        })
        .catch(function () { /* damga yoksa sessiz kal */ });
    }
  } catch (e) {}
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',kur); else kur();
})();

/* 31.07 Cem: "5 sorgu sonrasi uyelik - her yerde AYNI mantik" (deneme'deki
   5-soru duvarinin arac karsiligi). Ortak sayac: her arac kendi anahtariyla
   cagirir; uye (ayni alan adinda Supabase oturumu) sinirsiz. Donus: true =
   devam, false = duvar (cagiran sayfa uyelik kapisini gosterir). */
/* Ortak duvar: hak bittiyse standart kapak (modal) gosterir, false doner.
   Her aracin hesap fonksiyonu ilk satirda cagirir: if(!ttSorguKapisi('x'))return; */
function ttSorguKapisi(anahtar){
  if (ttSorguHakki(anahtar)) return true;
  try {
    var eski = document.getElementById('ttDuvar'); if (eski) eski.remove();
    var d = document.createElement('div');
    d.id = 'ttDuvar';
    d.style.cssText = 'position:fixed;inset:0;background:rgba(3,6,10,.82);z-index:9999;display:grid;place-items:center;padding:20px';
    /* 15.10 Cem ("x işareti olmayan bir şey istemiyorum"): sağ üstte ✕ + boşluğa dokununca kapanır */
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    d.innerHTML = '<div style="position:relative;max-width:430px;background:var(--kagit);border:1px solid rgba(255,194,75,.4);border-radius:16px;padding:26px;text-align:center;font-family:inherit">' +
      '<button type="button" aria-label="Kapat" onclick="document.getElementById(\'ttDuvar\').remove()" style="position:absolute;top:4px;right:4px;width:44px;height:44px;border:0;background:none;color:var(--ink);font:20px/1 system-ui,sans-serif;cursor:pointer">✕</button>' +
      '<div style="font-size:19px;font-weight:800;color:var(--ink);margin-bottom:8px">Bu ayın 5 bedava sorgusunu kullandın</div>' +
      '<div style="font-size:13.5px;color:var(--muted);line-height:1.6;margin-bottom:16px">Ücretsiz üyelikte tüm araçlar sınırsız — üstelik panelde firmanı tanıt, robot seni ilgilendiren değişiklikte haber versin.</div>' +
      '<a href="radar-app.html" style="display:inline-block;background:linear-gradient(135deg,var(--marka-lamba-1),var(--marka-lamba-2));color:#0f1115;font-weight:800;font-size:15px;padding:12px 22px;border-radius:12px;text-decoration:none">Ücretsiz üye ol →</a>' +
      '<div style="margin-top:12px"><a href="#" onclick="document.getElementById(\'ttDuvar\').remove();return false" style="color:var(--dim);font-size:12.5px">kapat</a></div></div>';
    document.body.appendChild(d);
  } catch (e) {}
  return false;
}
function ttSorguHakki(anahtar){
  try {
    var uye = Object.keys(localStorage).some(function(k){ return k.indexOf('-auth-token') > -1; });
    if (uye) return true;
    // 31.07 Cem onayi: sayac AYLIK sifirlanir (NYT/Similarweb modeli - ayda 5 hak;
    // donen ziyaretci duvarda kalmasin). Anahtara ay damgasi gomulur.
    var simdi = new Date();
    var ay = simdi.getFullYear() + '-' + (simdi.getMonth() + 1);
    var ad = 'ttSayac_' + anahtar + '_' + ay;
    var n = parseInt(localStorage.getItem(ad) || '0', 10) || 0;
    if (n >= 5) return false;
    localStorage.setItem(ad, String(n + 1));
    return true;
  } catch (e) { return true; }
}

/* ---- GİZLİ ARAÇLAR (24.09.2026) --------------------------------------------
   Cem: "bunları da kaldıralım, sistem yenileme varsa devam edebilir, şu an sadece
   sitede görünmesin". Sayfalar ve robotları YERİNDE; yalnız bağlantılar görünmez.
   Menü/katalog/Ctrl+K/site haritasından elle çıkarıldı; sayfa İÇİNDEKİ bağlantılar
   (11 sayfada 28 adet) burada süzülür: düğme ya da "→" bağlantısı kalkar, cümle
   içindeki bağlantı düz yazıya döner. Geri açmak: adı bu listeden sil + menü/komut/
   sitemap satırlarını geri koy (commit "işletme araçları gizlendi").
   Kendi sayfasında süzmez (kendine bağ). ------------------------------------ */
(function () {
  /* 30.09 Cem "site sadece SMMM başlama + bitirme": gümrük, radar, marka, alacak, rehber ve işletme paneli de gizli. */
  /* 02.10: tuzak (Günün Tuzağı) eklendi — robot 0 soru tarıyor, sayfa boş. Geri almak: "tuzak|" sil. */
  /* 07.10 Cem ("ulaşamasın bunlara"): genc · donem-plani · songun · karsilastirma GİZLİ; sayfalar silinmedi. Geri almak: "genc|donem-plani|songun|karsilastirma" sil + sitemap + komut.js. */
  /* 09.10 Cem "b yap sayfayı tümden aç": canli-deneme GIZLI'dan çıktı (adresle açılır + Google'a açık; menü satırı yok). */
  var GIZLI = /(^|\/)(tuzak|ceza-asistani|asgari-kv|arge-kapi-hesabi|kurulus-evrak|kurulus-nobeti|karne|bilgi|sayfalar\/index|gtip|toplu-gtip|risk-taramasi|senaryo-raporu|hizmet|fiyatfarki|soru-cevap|kurulus|tesvik-sihirbazi|radar|kartlar|destekler|alacak-radari|alacakli-rehberi|marka-radari|marka-portfoy|marka-izleme|marka-itiraz|marka-varlik|marka-app|marka-rapor|radar-app|radar-fiyat|genc|donem-plani|songun|karsilastirma)\.html(?:[?#]|$)/;
  /* 03.10 V2 madde 39 (+36): gizli sayfalar bağlantısız ama doğrudan adresle açılıyordu (dosya yükleyen beyanname-oku /
     risk-taramasi ücretli model çağırıyor). Önizleme cihazı (?kapi= ile tanınmış, mrOnizleme=1) dışında ana sayfaya döner.
     Sayfalar SİLİNMEDİ ("silmiyoruz, gizliyoruz"). GÖRMEZ: sunucu uçlarını doğrudan çağıran; o koruma uçlardaki hız sınırında.
     10.10 Cem ("?kapi=tetikte2026 giriş iptal, kimse bu adresten giremesin"): önizleme cihazı muafiyeti KALDIRILDI,
     eski cihazlardaki mrOnizleme işareti de silinir; gizli sayfa artık herkese kapalı. */
  try {
    localStorage.removeItem('mrOnizleme');
    /* 28.10 marka nöbeti (marka kolu ba4ad5f7): sayfa gizli kalır, ama maildeki iki bağlantı açılır — "onayla"
       (?nobet=onay&j=, radar-app/edge/marka-nobet.ts) ve "nöbeti kapat" (?nobet=kapat&jeton=, motor/marka-uyari.js). Kapat
       bağlantısı ana sayfaya düşüyordu → abone maildeki bağlantıyla çıkamıyordu (KVKK). Başka sorgu muaf değil. */
    var mailBag = /(^|\/)marka-itiraz\.html$/.test(location.pathname)
      && /^\?nobet=(onay&j=[A-Za-z0-9]+|kapat&jeton=[A-Za-z0-9_-]+)$/.test(location.search);
    if (GIZLI.test(location.pathname) && !mailBag) { location.replace('/index.html'); return; }
  } catch (e) {}
  function suz() {
    var kendi = location.pathname;
    [].forEach.call(document.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href') || '';
      if (/^(https?:)?\/\//.test(h) && h.indexOf(location.host) < 0) return;
      if (!GIZLI.test(h.replace(/^https?:\/\/[^\/]+/, ''))) return;
      if (GIZLI.test(kendi)) return;
      var metin = (a.textContent || '').trim();
      var dugme = /btn|dugme|kart|arac|mp\b/.test(a.className || '') || /→|›|»/.test(metin) || a.querySelector('div,b,img');
      if (dugme) { a.remove(); return; }
      var s = document.createElement('span'); s.textContent = a.textContent; a.replaceWith(s);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', suz); else suz();
})();

/* ==== EKIBE-SOR-BILDIRIM (10.10.2026, Cem "sitede cevabımızı görsün, bildirim gitsin") ====
   Giriş yapmış üyenin "Ekibe sor" sorusu cevaplandıysa ve cevabı henüz Hesabım'da görmediyse (cevap_goruldu boş) her sayfada
   küçük bildirim + Hesabım bağlantılarında nokta. Kütüphane yüklenmez: cihazdaki oturum jetonuyla tek REST isteği (RLS: yalnız
   kendi satırları). Egress için sonuç oturum içinde 10 dk saklanır; ✕ ile bu oturumda kapanır. Hesabım sayfası damgayı vurur.
   GÖRMEZ: süresi dolmuş jetonla istek atılmaz (sonraki sayfada supabase-js tazeler) · uygulama (mobil) bu dosyayı yüklemez. */
(function () {
  try {
    var yol = (location.pathname.split('/').pop() || '').toLowerCase();
    if (yol === 'ogrenci.html' || yol === 'yonetim.html') return;
    var a = Object.keys(localStorage).filter(function (x) { return /^sb-.+-auth-token$/.test(x); })[0]; if (!a) return;
    var o = JSON.parse(localStorage.getItem(a) || 'null');
    if (!o || !o.access_token || (o.expires_at && o.expires_at * 1000 < Date.now())) return;
    var AD = 'tt_ekip_bildirim', bel = null;
    try { bel = JSON.parse(sessionStorage.getItem(AD) || 'null'); } catch (e) {}
    if (bel && bel.kapali) return;
    var goster = function (n) {
      if (!n) return;
      var ciz = function () {
        [].forEach.call(document.querySelectorAll('a[href$="ogrenci.html"]'), function (l) {
          if (l.querySelector('.ttEkipNokta')) return;
          var s = document.createElement('span'); s.className = 'ttEkipNokta'; s.setAttribute('aria-label', 'yeni cevap');
          s.style.cssText = 'display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--amber-dolgu);margin-left:5px;vertical-align:middle';
          l.appendChild(s);
        });
        if (document.getElementById('ttEkipBildirim')) return;
        var d = document.createElement('div'); d.id = 'ttEkipBildirim'; d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;left:0;right:0;margin:0 auto;width:max-content;bottom:calc(' + (document.body.classList.contains('tt-alt-menu') && window.matchMedia('(max-width:759px)').matches ? 78 : 20) + 'px + env(safe-area-inset-bottom));z-index:70;'
          + 'max-width:min(460px,calc(100vw - 32px));box-sizing:border-box;display:flex;gap:10px;align-items:center;padding:10px 12px 10px 14px;'
          + 'background:var(--kagit,var(--panel));color:var(--ink);border:1px solid var(--amber-dolgu);border-radius:12px;'
          + 'box-shadow:0 6px 24px color-mix(in srgb,var(--ink) 18%,transparent);font-size:14px;line-height:1.4';
        d.innerHTML = '<span style="flex:1"><b>Ekibe sorduğun sorunun cevabı geldi.</b></span>'
          + '<a href="/ogrenci.html#ekipCevaplar" style="font-weight:700;white-space:nowrap;color:var(--ink)">Cevabı gör →</a>'
          + '<button type="button" aria-label="Kapat" style="border:0;background:none;color:var(--muted);font-size:18px;cursor:pointer;padding:0;width:44px;height:44px;margin:-10px -8px -10px 0;flex:0 0 44px">✕</button>';
        d.querySelector('button').addEventListener('click', function () {
          d.remove(); try { sessionStorage.setItem(AD, JSON.stringify({ kapali: true })); } catch (e) {}
        });
        document.body.appendChild(d);
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ciz); else ciz();
    };
    if (bel && typeof bel.n === 'number' && Date.now() - bel.t < 600000) { goster(bel.n); return; }
    fetch('https://bjrleanjpyujtajmazxn.supabase.co/rest/v1/ekibe_soru?select=id&durum=eq.cevaplandi&cevap_goruldu=is.null&limit=5', {
      headers: { apikey: 'sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg', Authorization: 'Bearer ' + o.access_token }
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (l) {
      if (!Array.isArray(l)) return;
      try { sessionStorage.setItem(AD, JSON.stringify({ n: l.length, t: Date.now() })); } catch (e) {}
      goster(l.length);
    }, function () {});
  } catch (e) {}
})();
/* ==== EKIBE-SOR-BILDIRIM-SONU ==== */