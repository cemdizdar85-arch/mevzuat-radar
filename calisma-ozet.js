/* calisma-ozet.js — 03.10.2026 (Cem, V2 madde 6-7-10-11-15 "hepsini yap")
   Panelin "Şimdi bunu yap" kartı, "Son durum" sayıları ve Yanlışlarım sayfası TEK yerden okur.

   KAYNAK (ölçüldü 03.10, yeni veri toplanmaz):
     kc_kayit  — ders sayfalarının son 500 cevabı {id,konu,ders,dogru,t}   (kaydir-coz şablonu cevapKaydet)
     kc_kutu   — yanlış kutusu {id,konu,ders,tur,due,yanlis}                (16.12: yanlış → 1 gün; vadesinde doğru → 3 → 7 → 21 gün, sonra çıkar)
     kc_ileri  — şablonun ileri sarma kaydırması (ms)
     sv_sonuclar / sv_sonuclar_yet — seviye testi geçmişi {gecme,gruplar:[{ad,dogru,soru}],tarih}
   Hepsi BU TARAYICIDA durur; üyeyse ilerleme-web.js hesaba taşır. Sayılar "son 500 cevap" diye yazılır.
   veri/soru-dizini.json — ders adı -> ders sayfası (kaydir/sgs/<ders>.html).

   Bu dosya hiçbir şeyi DOM'a yazmaz; sayfalar ttCalisma.ozet() / ttCalisma.oneri() çağırır.
   GÖRMEZ: başka cihazda çözülüp hesaba taşınmamış cevaplar; deneme.html'in cevap_kaydi tablosu. */
(function(){
  'use strict';
  var GUN = 86400000;
  function oku(k, v){ try{ var x = JSON.parse(localStorage.getItem(k) || 'null'); return x == null ? v : x; }catch(e){ return v; } }
  function kucuk(s){ return String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); }

  /* 19.12 TEK KAYNAK (Cem "Evet, birleştir"): aynı hesap için pano "Amortisman başlamadın", Hesabım "13 soruda 1 doğru",
     Yanlışlarım "65 çözülen" diyordu (pano hesaptan, öbürleri bu tarayıcının kc_kayit günlüğünden sayıyordu).
     Artık girişli üyede ÜÇ EKRAN DA hesaptaki cevap günlüğünden sayar: uye_cevaplarim() (kasa_cevap, son 3.000 cevap) →
     localStorage tt_hesap_cevap {u: kullanıcı kimliği, t, l}. Önbellek yalnız AYNI kullanıcının oturumu açıkken kullanılır.
     Ziyaretçi / oturumsuz / hesap okunamadı (fonksiyon yok, ağ) → eskisi gibi kc_kayit.
     Paketsiz ve hesapta hiç cevabı olmayan üye de kc_kayit'te kalır (ücretsiz örnek cevapları hesaba yazılmaz).
     🚫 GÖRMEZ: ücretsiz örnek cevapları · 11.10 öncesi cevaplar · son 3.000'den eskisi · ilk açılışta önbellek yoksa
     hesap gelene dek (≈1 sn) cihaz günlüğü görünür, gelince 'tetikte-kutu' olayıyla yeniden çizilir. */
  var HC = 'tt_hesap_cevap';
  function oturumKimlik(){
    try{ var ks = Object.keys(localStorage);
      for(var i = 0; i < ks.length; i++){ if(ks[i].indexOf('-auth-token') > -1){ var o = JSON.parse(localStorage.getItem(ks[i]) || 'null'); if(o && o.user && o.user.id) return o.user.id; } } }catch(e){}
    return null;
  }
  function paketVar(){ try{ var o = JSON.parse(localStorage.getItem('tt_uye_son') || 'null'), s = o && o.sinavlar; return !!s && Object.keys(s).some(function(k){ return s[k] && s[k].durum === 'aktif'; }); }catch(e){ return false; } }
  function hesapKayit(){
    var u = oturumKimlik(); if(!u) return null;
    var c = oku(HC, null); if(!c || c.u !== u || !Array.isArray(c.l)) return null;
    if(!c.l.length && !paketVar()) return null;
    return c.l.map(function(x){ return { id:x.i, ders:x.d || '', konu:x.k || '', dogru:!!x.o, t:+x.t || 0, sec:x.c || '', hesap:1 }; });
  }
  function kayitOku(){ var h = hesapKayit(); if(h) return h; var k = oku('kc_kayit', []); return Array.isArray(k) ? k : []; }
  var __tazele = null;
  function hesapTazele(){
    if(__tazele) return __tazele;
    var u = oturumKimlik(); if(!u) return (__tazele = Promise.resolve(false));
    __tazele = new Promise(function(tamam){
      var dene = 0;
      (function bekle(){
        var sb = window.__pkSb;
        if(!sb){ if(++dene > 40) return tamam(false); return setTimeout(bekle, 250); }
        sb.rpc('uye_cevaplarim').then(function(r){
          if(!r || r.error || !Array.isArray(r.data)) return tamam(false);
          var eski = localStorage.getItem(HC), yeni = JSON.stringify({ u:u, t:Date.now(), l:r.data });
          var degisti = !eski || (function(){ try{ var e = JSON.parse(eski); return e.u !== u || JSON.stringify(e.l) !== JSON.stringify(r.data); }catch(x){ return true; } })();
          try{ localStorage.setItem(HC, yeni); }catch(e){}
          if(degisti){ try{ document.dispatchEvent(new CustomEvent('tetikte-kutu')); }catch(e){} }
          tamam(true);
        }, function(){ tamam(false); });
      })();
    });
    return __tazele;
  }
  if(oturumKimlik()) setTimeout(hesapTazele, 0);

  var __dizin = null;
  function dizin(){
    if(!__dizin){
      __dizin = fetch('veri/soru-dizini.json', { cache:'no-store' })
        .then(function(r){ return r.ok ? r.json() : null; })
        .catch(function(){ return null; });
    }
    return __dizin;
  }
  /* ders adı -> {ad, sayfa, sinav}. Birebir ad, olmazsa içerme. Bulunamazsa null (sayfa sınav listesine düşer). */
  /* 07.10: sinav ('sgs'|'smmm'|'kgk') verilirse yalnız o sınavda arar — Finansal Muhasebe / Maliyet / Meslek Hukuku iki sınavda da var,
     verilmezse eski davranış (ilk açık sınav). 13.10: KGK dizin anahtarı 'kgk'; "Sermaye Piyasası Mevzuatı" Yeterlilik'te de var,
     sınavsız aramada ilk açık sınav (Yeterlilik) kazanır — KGK üyesi için çağıran 'kgk' vermeli. */
  function dersBul(d, ad, sinav){
    if(!d || !d.sinavlar || !ad) return null;
    var a = kucuk(ad), ilk = null;
    if(sinav) d = { sinavlar: d.sinavlar.filter(function(s){ return s.kod === sinav; }) };
    d.sinavlar.forEach(function(s){
      if(s.durum !== 'acik') return;
      (s.dersler || []).forEach(function(x){
        if(!x.sayfa) return;
        var b = kucuk(x.ad);
        if(!ilk && b === a) ilk = { ad:x.ad, sayfa:x.sayfa, sinav:s.kod };
      });
    });
    if(ilk) return ilk;
    d.sinavlar.forEach(function(s){
      if(s.durum !== 'acik') return;
      (s.dersler || []).forEach(function(x){
        if(!x.sayfa || ilk) return;
        var b = kucuk(x.ad);
        if(b.length > 3 && (a.indexOf(b) > -1 || b.indexOf(a) > -1)) ilk = { ad:x.ad, sayfa:x.sayfa, sinav:s.kod };
      });
    });
    return ilk;
  }

  /* 11.10 GÜNLÜK SERİ (Cem "1.2.3" madde 2): en az bir soru çözülen ardışık yerel günler. Bugün henüz çözülmediyse dünden geriye
     sayılır (seri bugün bitene kadar yaşar, bugunVar=false → "bugün çöz, seri sürsün"). Kaynak kc_kayit (kutu-esitle.js hesaba
     taşıyor; yeni cihaza her sorunun SON cevabı iner).
     🚫 GÖRMEZ: son 500 cevaptan eskisi (kc_kayit tavanı) · yeni cihazda aynı soruyu sonradan yeniden çözmüşse eski günü (hesapta
     soru başına son cevap durur) · kc_kayit'e yazmayan sayfalar (seviye testi, sınav gibi). */
  function gunSerisi(kayit, an){
    var gunler = {};
    kayit.forEach(function(x){ if(x && x.t) gunler[new Date(x.t).toDateString()] = 1; });
    var d = new Date(an), bugunVar = !!gunler[d.toDateString()], n = 0;
    if(!bugunVar) d.setDate(d.getDate() - 1);
    while(gunler[d.toDateString()] && n < 400){ n++; d.setDate(d.getDate() - 1); }
    return { gun: n, bugunVar: bugunVar };
  }

  /* 28.10 (Cem "bak ilgilen", girişli hesapta görüldü): Hesabım Yeterlilik seçiliyken kart "Çözülen 18 · tekrar bekleyen 146" diyordu,
     sayıların 15'i/104'ü SGS'dendi; aynı ekranda "0 çözülen" ve "Paketin hazır, ilk sorunla başla" ile çelişiyordu. sinav verilirse
     ('sgs'|'yeterlilik'|'kgk') cevap ve kutu soru kimliğinin önekiyle (sgs-/smmm-/kgk-) o sınava indirilir. Seri hep TÜM sınavlardan
     (hangi sınava çalışılsa çalışılmış gün). sinav verilmezse eskisi gibi hepsi (yanlislarim.html). */
  function ozet(sinav){
    var kayit = kayitOku(), kutu = oku('kc_kutu', []), ileri = parseInt(localStorage.getItem('kc_ileri') || '0') || 0;   /* 19.12 tek kaynak */
    if(!Array.isArray(kayit)) kayit = []; if(!Array.isArray(kutu)) kutu = [];
    var tumKayit = kayit, onek = sinav === 'yeterlilik' ? 'smmm-' : sinav === 'kgk' ? 'kgk-' : sinav === 'sgs' ? 'sgs-' : null;
    if(onek){ var bu = function(x){ return x && String(x.id || '').indexOf(onek) === 0; }; kayit = kayit.filter(bu); kutu = kutu.filter(bu); }
    var an = Date.now() + ileri;
    var dogru = kayit.filter(function(x){ return x && x.dogru; }).length;
    var vadeli = kutu.filter(function(x){ return x && x.due <= an; });
    /* konu ve ders başına doğruluk (en az 3 cevap) */
    var konu = {}, ders = {};
    kayit.forEach(function(x){
      if(!x) return;
      var k = (x.ders || '') + '|' + (x.konu || '');
      if(!konu[k]) konu[k] = { ders:x.ders || '', konu:x.konu || '', soru:0, dogru:0 };
      konu[k].soru++; if(x.dogru) konu[k].dogru++;
      var d = x.ders || '';
      if(!ders[d]) ders[d] = { ders:d, soru:0, dogru:0 };
      ders[d].soru++; if(x.dogru) ders[d].dogru++;
    });
    var oran = function(o){ return o.soru ? o.dogru / o.soru : 0; };
    var zorKonu = Object.keys(konu).map(function(k){ return konu[k]; })
      .filter(function(o){ return o.soru >= 3 && o.konu; })
      .sort(function(a, b){ return oran(a) - oran(b) || b.soru - a.soru; });
    var dersler = Object.keys(ders).map(function(k){ return ders[k]; }).filter(function(o){ return o.ders && o.soru >= 20; })   /* 26.12: 3 cevapla 'en güçlü dersin' diyordu; eşik Hesabım ile aynı */
      .sort(function(a, b){ return oran(b) - oran(a); });
    /* kutu: ders başına bekleyen / vadesi gelen */
    var kutuDers = {};
    kutu.forEach(function(x){
      if(!x) return; var d = x.ders || 'Diğer';
      if(!kutuDers[d]) kutuDers[d] = { ders:d, toplam:0, bugun:0, enYakin:null };
      kutuDers[d].toplam++;
      if(x.due <= an) kutuDers[d].bugun++;
      else if(!kutuDers[d].enYakin || x.due < kutuDers[d].enYakin) kutuDers[d].enYakin = x.due;
    });
    var sv = oku('sv_sonuclar', []); if(!Array.isArray(sv)) sv = [];
    var svYet = oku('sv_sonuclar_yet', []); if(!Array.isArray(svYet)) svYet = [];
    var tekil = {}; kayit.forEach(function(x){ if(x && x.id) tekil[x.id] = 1; });
    return {
      /* 19.12: çözülen = farklı soru (Hesabım ve pano gibi); doğru % ve yanlış = cevaplar üzerinden */
      cozulen: Object.keys(tekil).length, cevap: kayit.length, hesap: !!(kayit[0] && kayit[0].hesap), dogru: dogru, yanlis: kayit.length - dogru,
      dogruYuzde: kayit.length ? Math.round(100 * dogru / kayit.length) : null,
      kutuToplam: kutu.length, vadeli: vadeli.length,
      kutuDers: Object.keys(kutuDers).map(function(k){ return kutuDers[k]; }).sort(function(a, b){ return b.bugun - a.bugun || b.toplam - a.toplam; }),
      zorKonu: zorKonu.slice(0, 5),
      gucluDers: dersler.length ? dersler[0] : null,
      zayifDers: dersler.length ? dersler[dersler.length - 1] : null,
      sonSeviye: sv.length ? sv[sv.length - 1] : null,
      sonSeviyeYet: svYet.length ? svYet[svYet.length - 1] : null,
      /* 04.10 günlük görev (Cem "beş maddeyi yapalım", rakip BPP): bugün (yerel gün) çözülen cevap sayısı */
      bugunCozulen: kayit.filter(function(x){ return x && x.t && new Date(x.t).toDateString() === new Date(an).toDateString(); }).length,
      gunSeri: gunSerisi(tumKayit, an),
      an: an
    };
  }

  /* 07.10 NÖBETÇİ PLANI (Cem "1 ve 2 yap"): sınava kalan güne göre evre. Günlük görevin büyüklüğü ve "Şimdi bunu yap"
     sırası evreye bağlı. Sayılar (tekrar tavanı, yeni soru) bizim önerimizdir, sınav iddiası değildir.
     Son 3 gün ayrı sayfaya gitmez (songun.html gizli, site oturumu 07.10): içerik Hesabım'da = tekrar + sık çıkan konudan kısa set. */
  function evre(gun){
    if(gun == null || isNaN(gun) || gun < 0) return null;
    if(gun <= 3) return { kod:'songun', ad:'Son günler', tekrarTavan:9999, yeni:0, sik:15,
      metin:'Yeni konu açma. Yanlış kutunda ne varsa bitir, sonra en sık çıkan konulardan kısa bir set çöz.' };
    if(gun <= 15) return { kod:'hiz', ad:'Son 15 gün', tekrarTavan:40, yeni:30,
      metin:'Tempo arttı: her gün tekrar + 30 yeni soru, haftada en az bir sınav gibi deneme.' };
    if(gun <= 30) return { kod:'pekistir', ad:'Pekiştirme', tekrarTavan:30, yeni:20,
      metin:'Son ay: zayıf konularına dön, günlük yeni soru sayısı artıyor.' };
    return { kod:'yay', ad:'Konu yayma', tekrarTavan:20, yeni:10,
      metin:'Her gün yeni bir konuya dokun. Henüz hiç başlamadıkların aşağıda.' };
  }

  /* Bu kayıt Yeterlilik sorusu mu? Kimlik smmm-banka-esleme'de ya da "smmm-" önekli. Kalan = SGS.
     🚫 GÖRMEZ: öneksiz bir Yeterlilik kimliği (07.10'da eşlemede yok) SGS sayılır. */
  function yetMi(x, es){ var id = String(x && x.id || ''); return !!(es && es[id]) || /^smmm-/.test(id); }

  /* 07.10 "Hiç dokunmadığın konular".
     Yeterlilik: konu = çıkmış soruların METNİ okunarak bağlandığı konu (veri/sinav/smmm-konu-okuma.json, dönem + soru no kanıtı);
       öğrencinin çözdüğü soru o konulara veri/sinav/smmm-banka-esleme.json ile bağlanır (anahtar = kc_kayit.id).
       Yalnız bankada en az 3 sorusu olan konu önerilir (çalışılabilsin).
     SGS: soru → okunmuş konu bağı YOK (ölçüldü 07.10: düzenli ifade eşlemesi yanlış eşleşiyor) → DERS düzeyinde; konu listesi
       en-cok-cikan-konular-sgs.html'e bağlanır.
     🚫 GÖRMEZ: son 500 cevaptan eskisi (kc_kayit tavanı) · başka cihazda çözülüp hesaba taşınmamış cevap · eşlemeden sonra
       yayına girmiş Yeterlilik sorusu (dokunulmuş sayılmaz) · deneme/seviye testinde çözülen soru.
     cb({ sinav, tur:'konu'|'ders', liste, toplamSik, dokunulanSik, pencere, donem }) ya da cb(null) */
  var __yetVeri = null;
  function yetVeri(){
    if(!__yetVeri){
      var al = function(u){ return fetch(u, { cache:'force-cache' }).then(function(r){ return r.ok ? r.json() : null; }); };
      __yetVeri = Promise.all([al('veri/sinav/smmm-konu-okuma.json'), al('veri/sinav/smmm-banka-esleme.json')])
        .catch(function(){ return [null, null]; });
    }
    return __yetVeri;
  }
  function dokunulmamis(sinav, cb){
    var hk = hesapKayit();   /* 19.12 tek kaynak: hesap günlüğü varsa YALNIZ o (cihaz günlüğü üstüne yazmaz) */
    var kayit = hk || oku('kc_kayit', []); if(!Array.isArray(kayit)) kayit = [];
    /* 18.10 (Cem "1.2.3" madde 1): üyenin sunucudaki BÜTÜN cevapları (uye_cozdugum_sorular → window.TT_HESAP_COZ, ogrenci.html
       koyar) bu cihazın kc_kayit'ine eklenir; telefonda çözülen konu bilgisayarda da "dokundun" sayılır. Kimlik biçimi aynı.
       hesap=true sonuçta: liste hesaptaki cevaplara göre. 🚫 GÖRMEZ: ücretsiz örnek cevapları (sunucuya yazılmıyor; yalnız kc_kayit). */
    var hesapEk = hk ? null : Array.isArray(window.TT_HESAP_COZ) ? window.TT_HESAP_COZ : null;
    /* 28.10 KONU HEDEFİ (Cem "SmartPath gibi yapalım"): soru başına SON cevabın doğruluğu. Önce hesap (uye_cozdugum_sorular 'o',
       2026-10-28 SQL'inden sonra dolu; öncesinde null = bilinmiyor), sonra bu cihaz (kc_kayit.dogru) üstüne yazar. Tekil soru sayılır. */
    var cvp = {};
    (hesapEk || []).forEach(function(x){ if(x && x.i) cvp[x.i] = (x.o === true || x.o === false) ? x.o : null; });
    kayit.forEach(function(x){ if(x && x.id) cvp[x.id] = !!x.dogru; });
    var konuSay = function(r2, id){ r2.coz = (r2.coz || 0) + 1; if(cvp[id] !== null){ r2.olc = (r2.olc || 0) + 1; if(cvp[id]) r2.dog = (r2.dog || 0) + 1; } };
    if(hesapEk) kayit = kayit.concat(hesapEk.map(function(x){ return { id:x.i, ders:x.d }; }));
    var bitir = function(x){ try{ if(x) x.hesap = !!(hesapEk || hk); cb(x); }catch(e){} };
    /* 13.10 KGK (site kolu, KGK açılış hazırlığı): KGK'da seviye testi, deneme seti ve okunmuş konu bağı YOK → DERS düzeyi.
       Ders = kasadaki 'ders' alanı (paket_soru.ders; 13.10 ölçüldü: 7 sayfada 7 ad, dizindeki adlarla birebir). Sıra: dizindeki
       modül sırası (sınav ilanı). 🚫 GÖRMEZ: dizinde 'acik' olmayan KGK (anahtar kapalıyken null döner) · sayfasız modül
       (Sigortacılık, Kurumsal Sürdürülebilirlik Raporlaması: soru yok, listeye girmez) · son 500 cevaptan eskisi. */
    if(sinav === 'kgk'){
      dizin().then(function(d){
        var kgk = d && d.sinavlar ? d.sinavlar.filter(function(s){ return s.kod === 'kgk'; })[0] : null;
        if(!kgk || kgk.durum !== 'acik') return bitir(null);
        var dersler = (kgk.dersler || []).filter(function(x){ return x.sayfa; }), adlar = {};
        dersler.forEach(function(x){ adlar[kucuk(x.ad)] = 1; });
        var say = {}, cozulen = 0;
        kayit.forEach(function(x){ if(!x) return; var k = kucuk(x.ders); if(!adlar[k]) return; cozulen++; say[k] = (say[k] || 0) + 1; });
        var liste = dersler.filter(function(x){ return !say[kucuk(x.ad)]; }).map(function(x){ return { ders:x.ad, sayfa:x.sayfa }; });
        bitir({ sinav:'kgk', tur:'ders', cozulen:cozulen, liste:liste, toplamSik:dersler.length, dokunulanSik:dersler.length - liste.length });
      }, function(){ bitir(null); });
      return;
    }
    if(sinav === 'yeterlilik'){
      Promise.all([yetVeri(), dizin()]).then(function(r){
        var ok = r[0][0], es = r[0][1] && r[0][1].sorular, d = r[1];
        if(!ok || !es || !Array.isArray(ok.kararlar)) return bitir(null);
        var smmm = d && d.sinavlar ? d.sinavlar.filter(function(s){ return s.kod === 'smmm'; })[0] : null, sayfa = {};
        (smmm && smmm.dersler || []).forEach(function(x){ if(x.sayfa) sayfa[x.ad] = x.sayfa; });
        var K = {};
        ok.kararlar.forEach(function(x){
          var k = x.ders + '|' + x.konu, r2 = K[k] || (K[k] = { ders:x.ders, konu:x.konu, don:{}, kanit:[], banka:0, dokundu:false });
          r2.don[x.donem] = 1;
          if(!r2.kanit.some(function(z){ return z.donem === x.donem && z.soru === x.soru; })) r2.kanit.push({ donem:x.donem, soru:x.soru });
        });
        Object.keys(es).forEach(function(id){ var e = es[id]; (e.konular || []).forEach(function(k){ var r2 = K[e.ders + '|' + k]; if(r2) r2.banka++; }); });
        var cozulen = 0;
        kayit.forEach(function(x){ var e = x && es[x.id]; if(!e) return; cozulen++; (e.konular || []).forEach(function(k){ var r2 = K[e.ders + '|' + k]; if(r2) r2.dokundu = true; }); });
        Object.keys(cvp).forEach(function(id){ var e = es[id]; if(!e) return; (e.konular || []).forEach(function(k){ var r2 = K[e.ders + '|' + k]; if(r2) konuSay(r2, id); }); });
        var srt = function(z){ var p = String(z).split('/'); return +p[0] * 10 + +p[1]; };
        var hepsi = Object.keys(K).map(function(k){ var r2 = K[k], dn = Object.keys(r2.don).sort(function(a, b){ return srt(a) - srt(b); });
          r2.kanit.sort(function(a, b){ return srt(a.donem) - srt(b.donem) || String(a.soru).localeCompare(String(b.soru), 'tr', { numeric:true }); });
          return { ders:r2.ders, konu:r2.konu.replace(/ › /g, ' — '), donSay:dn.length, son:dn[dn.length - 1], kanit:r2.kanit, banka:r2.banka, dokundu:r2.dokundu, sayfa:sayfa[r2.ders] || 'sorular.html#smmm',
            coz:r2.coz || 0, olc:r2.olc || 0, dog:r2.dog || 0 };
        }).filter(function(z){ return z.banka >= 3; })
          .sort(function(a, b){ return b.donSay - a.donSay || srt(b.son) - srt(a.son); });
        /* "sık çıkan" = her dersin en sık 5 konusu (en-cok-cikan-konular-yeterlilik.html ile aynı ölçü) */
        var dersSay = {}, sik = hepsi.filter(function(z){ dersSay[z.ders] = (dersSay[z.ders] || 0) + 1; return dersSay[z.ders] <= 5; });
        bitir({ sinav:'yeterlilik', tur:'konu', cozulen:cozulen, pencere:ok.pencere, donem:ok.donem,
          toplamSik:sik.length, dokunulanSik:sik.filter(function(z){ return z.dokundu; }).length,
          liste:sik.filter(function(z){ return !z.dokundu; }).sort(function(a, b){ return b.donSay - a.donSay || srt(b.son) - srt(a.son); }).slice(0, 6),
          tumu:sik });   /* 18.10: Hesabım ders detayı o dersin dokunulmamışlarını buradan süzer */
      }, function(){ bitir(null); });
      return;
    }
    /* SGS konu düzeyi (07.10 ikinci adım): veri/deneme/sgs-sik-kimlik.json — motor/sik-konu-deneme-bas.js'in "Sık çıkan konular
       denemesi" setlerini kurduğu AYNI bağ (okuma ifadesi kökte + DARALT + ders şartı), havuzun tamamı. Konu listesi ve dönem sayısı
       en-cok-cikan-konular-sgs.html ile aynı (Matematik hariç en sık 20). Dosya yoksa ders düzeyine düşer.
       🚫 GÖRMEZ (ek): ifadesi kökte geçmeyen ama konuyu ölçen soru dokunulmuş sayılmaz (havuz alt sınır). */
    var sgsKimlik = fetch('veri/deneme/sgs-sik-kimlik.json', { cache:'no-cache' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
    Promise.all([dizin(), sgsKimlik]).then(function(rr){
      var d = rr[0], sk = rr[1], es = null;
      var sgs = d && d.sinavlar ? d.sinavlar.filter(function(s){ return s.kod === 'sgs'; })[0] : null;
      if(!sgs) return bitir(null);
      if(sk && Array.isArray(sk.konular) && sk.kimlik){
        var dok = {}, coz = 0, bk = {}, ks = {};
        kayit.forEach(function(x){ var i = x && sk.kimlik[x.id]; if(i == null) return; coz++; dok[i] = 1; });
        Object.keys(sk.kimlik).forEach(function(id){ var i = sk.kimlik[id]; bk[i] = (bk[i] || 0) + 1; });
        Object.keys(cvp).forEach(function(id){ var i = sk.kimlik[id]; if(i == null) return; konuSay(ks[i] || (ks[i] = {}), id); });
        var kl = sk.konular.map(function(k, i){ var b = dersBul(d, k.ders, 'sgs'), s2 = ks[i] || {};
          return { ders:k.ders, konu:k.konu, donSay:k.donem, son:k.son, kanit:k.kanit || [], dokundu:!!dok[i], sayfa:b ? b.sayfa : 'sorular.html#sgs',
            banka:bk[i] || 0, coz:s2.coz || 0, olc:s2.olc || 0, dog:s2.dog || 0 }; });
        return bitir({ sinav:'sgs', tur:'konu', cozulen:coz, pencere:sk.pencere, donem:sk.donem, toplamSik:kl.length,
          dokunulanSik:kl.filter(function(z){ return z.dokundu; }).length, liste:kl.filter(function(z){ return !z.dokundu; }).slice(0, 6), tumu:kl });
      }
      var say = {}, cozulen = 0;
      kayit.forEach(function(x){ if(!x || yetMi(x, es)) return; cozulen++; var k = kucuk(x.ders); say[k] = (say[k] || 0) + 1; });
      var dersler = (sgs.dersler || []).filter(function(x){ return x.sayfa; });
      /* sıra: sınavdaki soru payı büyük olan önce (veri/soru-dizini.json sinav_soru; ekranda rakam olarak YAZILMAZ) */
      var liste = dersler.filter(function(x){ return !say[kucuk(x.ad)]; }).sort(function(a, b){ return (b.sinav_soru || 0) - (a.sinav_soru || 0); })
        .map(function(x){ return { ders:x.ad, sayfa:x.sayfa }; });
      bitir({ sinav:'sgs', tur:'ders', cozulen:cozulen, liste:liste, toplamSik:dersler.length, dokunulanSik:dersler.length - liste.length });
    }, function(){ bitir(null); });
  }

  /* "Şimdi bunu yap" — tek öneri. Sıra: vadesi gelen tekrar > en zor konu > (son 15 gün: haftalık deneme) >
     (son 3 gün: sık çıkan konudan kısa set) > seviye testindeki en zayıf ders > seviye testi.
     bag (isteğe bağlı) = { sinav:'sgs'|'yeterlilik'|'kgk', gun:<sınava kalan gün>, sonDeneme:<ms|null> }
     13.10 KGK: seviye testi ve deneme seti olmadığı için son basamak DERS BAZLI — hiç dokunulmamış modül varsa dizin sırasıyla
       ilki, hepsine dokunulduysa doğruluğu en düşük KGK dersi (en az 3 cevap), o da yoksa soru bankası. Evre (gun) KGK'da yok:
       takvimde KGK günü ilan edilmemiş → deneme/son gün basamakları çalışmaz. 🚫 GÖRMEZ: KGK dizini 'acik' değilse ders önerisi
       kurulamaz → soru bankasına yönlendirir · kc_kayit sınav taşımaz, "Sermaye Piyasası Mevzuatı" Yeterlilik cevabı KGK'ya da sayılır.
     cb({baslik, metin, dugme, adres}, ozet, evre|null) */
  function oneri(cb, bag){
    bag = bag || {};
    var o = ozet(bag.sinav);
    var ev = evre(bag.gun), yet = bag.sinav === 'yeterlilik', kgk = bag.sinav === 'kgk', kod = bag.sinav ? (yet ? 'smmm' : kgk ? 'kgk' : 'sgs') : null;
    var sikSayfa = yet ? 'en-cok-cikan-konular-yeterlilik.html' : 'en-cok-cikan-konular-sgs.html';
    dizin().then(function(d){
      var sonuc;
      var kgkDers = function(){
        var s = d && d.sinavlar ? d.sinavlar.filter(function(x){ return x.kod === 'kgk'; })[0] : null;
        if(!s || s.durum !== 'acik') return null;
        var dersler = (s.dersler || []).filter(function(x){ return x.sayfa; }), say = {}, dog = {}, ky = kayitOku();
        if(!Array.isArray(ky)) ky = [];
        ky.forEach(function(x){ if(!x) return; var k = kucuk(x.ders); say[k] = (say[k] || 0) + 1; if(x.dogru) dog[k] = (dog[k] || 0) + 1; });
        var yeni = dersler.filter(function(x){ return !say[kucuk(x.ad)]; })[0];
        if(yeni) return { baslik:'Şimdi bunu yap', metin:yeni.ad + ' modülünden henüz soru çözmedin. Bugün oradan 10 soru çöz, yaklaşık 15 dakika; sonra yanlışların kutuna düşer.',
                          dugme:'Başla', adres:yeni.sayfa };
        var zayif = dersler.filter(function(x){ return (say[kucuk(x.ad)] || 0) >= 3; })
          .sort(function(a, b){ var ka = kucuk(a.ad), kb = kucuk(b.ad); return (dog[ka] || 0) / say[ka] - (dog[kb] || 0) / say[kb]; })[0];
        if(zayif){ var k = kucuk(zayif.ad); return { baslik:'Şimdi bunu yap', metin:'Son cevaplarında en düşük doğruluk ' + zayif.ad + ' modülünde (' + (dog[k] || 0) + '/' + say[k] + '). Bugün oradan 10 soru çöz, yaklaşık 15 dakika.',
                          dugme:'Başla', adres:zayif.sayfa }; }
        return null;
      };
      if(o.vadeli > 0){
        var ilk = o.kutuDers.filter(function(x){ return x.bugun > 0; })[0];
        var b = ilk ? dersBul(d, ilk.ders, kod) : null;
        sonuc = { baslik:'Bugün tekrar zamanı', metin:'Yanlış kutunda vadesi gelen ' + o.vadeli + ' soru var' + (ilk && ilk.ders ? ' (en çok ' + ilk.ders + ')' : '') + '. Tekrar et dersin yanlış kutusunu açık getirir.',
                  dugme:'Tekrar et', adres: b ? b.sayfa + '#kutu' : 'yanlislarim.html' };   /* 07.10: #kutu -> paket-kapisi.js kutuyuAc */
      } else if(o.zorKonu.length && o.zorKonu[0].dogru / o.zorKonu[0].soru < 0.6){
        var z = o.zorKonu[0], zb = dersBul(d, z.ders, kod);
        sonuc = { baslik:'Şimdi bunu yap', metin:(z.ders ? z.ders + ' / ' : '') + z.konu + ': son ' + z.soru + ' cevabının ' + z.dogru + ' tanesi doğru. Bu konudan 10 soru çöz, yaklaşık 15 dakika.',
                  dugme:'Başla', adres: zb ? zb.sayfa + '?konu=' + encodeURIComponent(z.konu) + '&adet=10' : 'sorular.html' };   /* 26.12: dersin tamamı değil, önerilen konu */
      } else if(false /* 19.12 Cem: denemeler kalktı */ && ev && ev.kod === 'hiz' && !yet && !(bag.sonDeneme && o.an - bag.sonDeneme < 7 * GUN)){
        /* sinav-gibi.html yalnız SGS'dir */
        sonuc = { baslik:'Bu hafta deneme zamanı', metin:'Sınava ' + bag.gun + ' gün kaldı ve son 7 günde bitirdiğin bir deneme yok. 130 soruluk sınav gibi denemeyi gerçek süreyle çöz.',
                  dugme:'Denemeye başla', adres:'sinav-gibi.html' };
      } else if(ev && ev.kod === 'songun'){
        sonuc = { baslik:'Son günler', metin:'Yanlış kutunda bugün sırası gelen soru yok. Yeni konu açma: en sık çıkan konular listesinden ilk konulara göz at, her birinden birkaç soru çöz (toplam ' + ev.sik + ' soru).',
                  dugme:'Sık çıkan konular', adres:sikSayfa };
      } else if(kgk){
        sonuc = kgkDers() || { baslik:'Şimdi bunu yap', metin:'Bağımsız Denetçilik sorularını modül modül çöz; yanlışların kutuna düşer, ertesi gün yeniden karşına çıkar.',
                               dugme:'Sorulara git', adres:'sorular.html#kgk' };
      } else {
        var sv = o.sonSeviye || o.sonSeviyeYet;
        var gr = sv && Array.isArray(sv.gruplar) ? sv.gruplar.filter(function(g){ return g && g.soru; }) : [];
        if(gr.length){
          gr.sort(function(a, b){ return a.dogru / a.soru - b.dogru / b.soru; });
          var g = gr[0], gb = dersBul(d, g.ad, kod);
          sonuc = { baslik:'Şimdi bunu yap', metin:'Son seviye testinde en zayıf alanın ' + g.ad + ' (' + g.dogru + '/' + g.soru + '). Bugün oradan 10 soru çöz, yaklaşık 15 dakika.',
                    dugme:'Başla', adres: gb ? gb.sayfa : 'sorular.html' };
        } else {
          /* 27.10 Cem ("bütün 30 soru bağlantılarını 5 örnek soruya çevir") */
          sonuc = { baslik:'Şimdi bunu yap', metin:'5 örnek soruyla başla: her cevabından sonra doğrusu, yanlışının nedeni ve dayandığı madde açılır.',
                    dugme:'5 örnek soru çöz', adres:'kaydir/vitrin/ornek-' + (yet ? 'smmm' : 'sgs') + '.html' };
        }
      }
      try{ cb(sonuc, o, ev); }catch(e){}
    });
  }

  /* 07.10 (Cem "burası doğru çalışıyor mu"): gün farkı saat farkından (ceil) hesaplanıyordu -> aynı gün akşam vadesi gelen
     soru "yarın" yazıyordu; ders sayfasının zaman kaydırması (kc_ileri) da yoktu. Artık TAKVİM günü: bugün/yarın/N gün sonra. */
  function tarihYazi(ms){
    if(!ms) return '';
    var ileri = parseInt(localStorage.getItem('kc_ileri') || '0') || 0;
    var g0 = new Date(Date.now() + ileri); g0.setHours(0, 0, 0, 0);
    var g1 = new Date(ms); g1.setHours(0, 0, 0, 0);
    var gun = Math.round((g1 - g0) / GUN);
    if(gun <= 0){ var s = new Date(ms - ileri); return 'bugün, saat ' + ('0' + s.getHours()).slice(-2) + ':' + ('0' + s.getMinutes()).slice(-2) + ' sonrası'; }   /* ek yok: '13:00'ten/20:00'den' ses uyumu */
    if(gun === 1) return 'yarın';
    return gun + ' gün sonra';
  }

  window.ttCalisma = { kayit:kayitOku, hesapTazele:hesapTazele, ozet:ozet, oneri:oneri, dizin:dizin, dersBul:dersBul, tarihYazi:tarihYazi, evre:evre, dokunulmamis:dokunulmamis };
})();
