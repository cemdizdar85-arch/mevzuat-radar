#!/usr/bin/env node
/* ============================================================================
 * iOS CİHAZ AKIŞ PROVASI — iPhone simülatöründe uygulamayı WebView'in içinden sürer (16.10.2026, Cem "hepsini
 * deneyelim, Play Store gibi; çarpıya basıp kalmasınlar")
 *
 * cihaz-akis.js'in (Android, CDP) iOS ikizi. iOS'ta CDP yok → Appium XCUITest sürücüsüne düz HTTP (WebDriver) ile
 * bağlanır, ek npm paketi gerekmez:
 *   - sayfa okuma / ölçüm = prova-kumanda.js köprüsü (yalnız prova derlemesine prova-kumanda-kur.js ekler; Appium'un
 *     WEBVIEW bağlamı iOS 18.6 simülatöründe görünmedi, 16.10);
 *   - dokunuş GERÇEK iOS dokunuşudur (NATIVE_APP bağlamında "mobile: tap"; WebView tam ekran, contentInset never →
 *     CSS pikseli = ekran noktası, açılışta ölçülür). Önce o noktada en üstte hangi öğe var bakılır (elementFromPoint)
 *     → "✕ / bildirim tıklanmıyor" türü örtülme yakalanır;
 *   - donma: olay döngüsü gecikmesi + 2 sn boyunca 50 ms'lik saatin en uzun kayması (WebKit'te longtask yok);
 *   - JS hatası: kumanda her sayfanın başında error/unhandledrejection dinler, köprüye bildirir;
 *   - iPhone kuralı (Apple 3.1.1 / 2.1): görünür düğme/bağlantılarda satış çağrısı OLMAMALI.
 * Akış: tanıtım → 4 sekme → Örnek sorular (şık seç, ✕'ler) → Seviye testi (3 soru) → (varsa) Ders ders çöz →
 *       her ekranda ✕ örtülme + kapanma → uygulama hâlâ ön planda mı (çökme yok).
 * Günlüğe soru metni BASILMAZ (depo public): yalnız adım adı, sayı, seçici.
 *
 * GÖRMEZ: girişli üye akışı (giriş otomasyona verilmez) · 12 sn seviye bildirimi (yalnız girişli üyede) · gerçek
 *         telefon başarımı (simülatör, Mac işlemcisi) · iPad düzeni · (iOS 18 + iOS 26 simülatöründe
 *         koşar; mobil-ios-prova.yml matrisi) · Apple'ın imzalı App Store derlemesi (bu Debug
 *         değil Release yapılandırmalı ama imzasız simülatör derlemesi; içerik mobil-ios.yml ile AYNI hazirla.js).
 * Çıkış: 0 = hepsi geçti · 1 = en az bir adım düştü · 2 = sayfa köprüsü bağlanmadı.
 * Kullanım: node cihaz-akis-ios.js <kanitKlasoru>   (ortam: APPIUM=http://127.0.0.1:4723, UDID=<simülatör>)
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const PAKET = 'com.tetikte.app';
const APPIUM = process.env.APPIUM || 'http://127.0.0.1:4723';
const KANIT = path.resolve(process.argv[2] || 'kanit');
fs.mkdirSync(KANIT, { recursive: true });
const DONMA_ESIK = 1500;   // ms: tek seferde bu kadar kilit = kullanıcı "takıldı" der
const sonuclar = []; let sira = 0;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
function sonuc(ad, tamam, not) { sonuclar.push({ ad, tamam }); console.log((tamam ? 'GECTI ' : 'DUSTU ') + ad + (not ? '  — ' + not : '')); }

/* ---------- WebDriver (Appium) ---------- */
let OTURUM = '', WEB = '', olcek = 1;
/* node:http — fetch (undici) 300 sn'de keser; ilk oturumda WebDriverAgent derlemesi daha uzun sürüyor (16.10 koşu 38822058245) */
const http = require('http');
function wd(yontem, yol, govde) {
  const veri = govde ? JSON.stringify(govde) : '';
  return new Promise((res, rej) => {
    const q = http.request(APPIUM + '/session' + (OTURUM ? '/' + OTURUM : '') + yol, {
      method: yontem, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(veri) } }, (r) => {
      let t = ''; r.setEncoding('utf8'); r.on('data', (c) => { t += c; });
      r.on('end', () => {
        let j; try { j = JSON.parse(t); } catch (e) { return rej(new Error('WD ' + yol + ': yanıt JSON değil (' + r.statusCode + ')')); }
        if (r.statusCode >= 300 || (j.value && j.value.error)) return rej(new Error('WD ' + yol + ': ' + String((j.value && (j.value.message || j.value.error)) || r.statusCode).split('\n')[0].slice(0, 200)));
        res(j.value);
      });
    });
    q.on('error', rej); q.setTimeout(0); q.end(veri);
  });
}
async function baglam(ad) { await wd('POST', '/context', { name: ad }); }

/* ---------- sayfa köprüsü (prova-kumanda.js) ----------
 * 16.10 koşu 38835785529: Appium WEBVIEW bağlamını iOS 18.6 simülatöründe GÖRMEDİ (yalnız NATIVE_APP; uygulama ön
 * planda, ayar açık). Sayfayı okumak için prova derlemesine eklenen kumanda bu sunucuya uzun yoklama yapar:
 * GET /al → sıradaki JS ifadesi · POST /ver → sonuç · POST /hata → sayfa açıldığı andan itibaren JS hataları.
 * Dokunuş + ekran görüntüsü Appium'da (NATIVE_APP) kalır. */
const KOPRU_PORT = 8777;
const sira2 = []; const bekleyenJs = new Map(); let alici = null; let sonYoklama = 0; let jsNo = 0;
const sayfaHatalari = [];
function teslim() {
  if (alici && sira2.length) { const a = alici; alici = null; clearTimeout(a.z); a.res.end(JSON.stringify(sira2.shift())); }
}
const kopru = http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*');
  if (q.method === 'OPTIONS') return r.end();
  sonYoklama = Date.now();
  if (q.url.startsWith('/al')) {
    if (alici) { clearTimeout(alici.z); alici.res.end('{}'); }   // eski sayfanın yoklaması boşa döner
    alici = { res: r, z: setTimeout(() => { if (alici && alici.res === r) { alici = null; r.end('{}'); } }, 20000) };
    return teslim();
  }
  let t = ''; q.setEncoding('utf8'); q.on('data', (c) => { t += c; });
  q.on('end', () => {
    r.end('1');
    let v; try { v = JSON.parse(t); } catch (e) { return; }
    if (q.url.startsWith('/ver')) { const b = bekleyenJs.get(v.id); if (b) { bekleyenJs.delete(v.id); b(v); } }
    else if (q.url.startsWith('/hata')) sayfaHatalari.push(v.h + ' @' + v.s);
  });
});
function jsBir(ifade, sn) {
  return new Promise((res, rej) => {
    const id = ++jsNo;
    const z = setTimeout(() => { bekleyenJs.delete(id); const i = sira2.findIndex((k) => k.id === id); if (i >= 0) sira2.splice(i, 1); rej(new Error('köprü zaman aşımı')); }, (sn || 30) * 1000);
    bekleyenJs.set(id, (v) => { clearTimeout(z); v.h ? rej(new Error('JS: ' + v.h.slice(0, 200))) : res(v.v); });
    sira2.push({ id, ifade }); teslim();
  });
}
/* JS ifadesi (Promise olabilir) → değer. Sayfa geçişinde komut eski sayfada kalırsa bir kez yeniden dener. */
async function js(ifade) {
  try { return await jsBir(ifade, 15); }
  catch (e) { if (/^JS: /.test(e.message)) throw e; await bekle(1500); return jsBir(ifade, 30); }
}
async function webBul() {   // köprü bağlı mı (sayfa yoklama yapıyor mu)
  const son = Date.now() + 90000;
  while (Date.now() < son) { try { await jsBir('1', 5); return true; } catch (e) { await bekle(1000); } }
  return false;
}
const hataToplayici = '1';   // hata toplama kumandada (sayfa başında kurulur)
async function sayfaHatalariniAl() { }
async function goruntu(ad) {
  try { fs.writeFileSync(path.join(KANIT, String(++sira).padStart(2, '0') + '-' + ad + '.png'), Buffer.from(await wd('GET', '/screenshot'), 'base64')); } catch (e) { }
}

/* ---------- ölçüler ---------- */
async function donma(ad) {
  await js(hataToplayici);
  const g = await js('new Promise(function(r){var t=performance.now();setTimeout(function(){r(Math.round(performance.now()-t-100));},100);})');
  const u = await js('new Promise(function(r){var s=performance.now(),m=0,i=setInterval(function(){var n=performance.now();if(n-s-50>m)m=n-s-50;s=n;},50);' +
    'setTimeout(function(){clearInterval(i);r(Math.round(m));},2000);})');
  sonuc(ad + ': sayfa donmuyor (gecikme ' + g + ' ms, en uzun kayma ' + u + ' ms)', g < DONMA_ESIK && u < DONMA_ESIK * 2);
}
/* görünür öğe bul: seçici + (isteğe bağlı) metin deseni; merkezi + üstteki öğe kendisi mi */
async function bul(secici, metin) {
  return js(`(function(){var re=${metin ? metin.toString() : 'null'};
    var l=[].slice.call(document.querySelectorAll(${JSON.stringify(secici)})).filter(function(e){var r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&(!re||re.test((e.innerText||e.getAttribute('aria-label')||'').trim()));});
    if(!l.length) return null; var e=l[0]; var r=e.getBoundingClientRect();
    if(r.bottom>innerHeight||r.top<0){ e.scrollIntoView({block:'center'}); r=e.getBoundingClientRect(); }
    var x=r.left+r.width/2, y=r.top+r.height/2;
    var u=document.elementFromPoint(x,y); var k=u&&(u===e||e.contains(u));
    return {x:x,y:y,ustte:k,ortu:k?'':(u?(u.id?'#'+u.id:'')+(u.className&&typeof u.className==='string'?'.'+u.className.split(' ')[0]:'')+'<'+u.tagName+'>':'yok'),adet:l.length};})()`);
}
/* 16.10 iOS 26 koşusu: "Başla"ya dokunuldu, ekran değişmedi. Uygulama mı dokunuşa cevap vermiyor, yoksa iOS 18 SDK'lı
   WebDriverAgent'ın dokunuşu iOS 26'da sayfaya hiç ulaşmıyor mu? Kumanda sayfadaki dokunuş olaylarını sayar (__ttDok). */
let dokunusSay = 0, dokunusKayip = 0, yedekSay = 0;
/* Yedek: gerçek dokunuş sayfaya HİÇ ulaşmadıysa (WebKit tek bir touchstart/pointerdown görmediyse) aynı noktadaki EN ÜSTTEKİ
   öğeye sayfa içinden tıklanır — örtülme yine sınanır (örtülüyse örten öğe tıklanır, kullanıcıdaki gibi). Günlükte YEDEK yazar. */
async function dokun(o) {   // gerçek iOS dokunuşu (oturum hep NATIVE_APP bağlamında)
  let once = null; try { once = await jsBir('window.__ttDok||0', 5); } catch (e) { }
  await wd('POST', '/execute/sync', { script: 'mobile: tap', args: [{ x: Math.round(o.x * olcek), y: Math.round(o.y * olcek) }] });
  dokunusSay++;
  await bekle(400);
  let sonra = null; try { sonra = await jsBir('window.__ttDok||0', 5); } catch (e) { }
  if (once !== null && sonra !== null && sonra === once) {
    dokunusKayip++; yedekSay++;
    /* teşhis: o noktada hangi YEREL iOS görünümleri var (WebView'in üstünde görünmez bir katman mı, araç mı) */
    try {
      const xml = await wd('GET', '/source');
      const ust = [];
      for (const m of xml.matchAll(/<(XCUIElementType\w+)([^>]*)>/g)) {
        const a = (k) => { const v = m[2].match(new RegExp(' ' + k + '="([^"]*)"')); return v ? v[1] : ''; };
        const x = +a('x'), y = +a('y'), w = +a('width'), h = +a('height');
        if (w > 0 && h > 0 && o.x >= x && o.x <= x + w && o.y >= y && o.y <= y + h) ust.push(m[1].replace('XCUIElementType', '') + (a('name') ? '(' + a('name').slice(0, 24) + ')' : '') + (a('visible') === 'false' ? '[gizli]' : ''));
      }
      console.log('BILGI teşhis: noktadaki yerel görünümler (dıştan içe): ' + ust.slice(-8).join(' > '));
    } catch (e) { console.log('BILGI teşhis alınamadı: ' + e.message.slice(0, 100)); }
    /* kullanıcı ikinci kez dokunur: 1,5 sn sonra gerçek dokunuş bir kez daha — ulaşırsa yedeğe gerek yok */
    await bekle(1500);
    const o2 = await jsBir('window.__ttDok||0', 5).catch(() => null);
    await wd('POST', '/execute/sync', { script: 'mobile: tap', args: [{ x: Math.round(o.x * olcek), y: Math.round(o.y * olcek) }] });
    await bekle(400);
    const s2 = await jsBir('window.__ttDok||0', 5).catch(() => null);
    if (o2 !== null && s2 !== null && s2 !== o2) { yedekSay--; console.log('BILGI ikinci gerçek dokunuş ULAŞTI (ilk dokunuş kayboldu)'); return; }
    const t = await js(`(function(){var e=document.elementFromPoint(${o.x},${o.y});if(!e)return 'öğe yok';e.click();return (e.id?'#'+e.id:'')+'<'+e.tagName+'>';})()`).catch((e) => 'hata ' + e.message);
    console.log('BILGI YEDEK dokunuş: gerçek dokunuş sayfaya ulaşmadı @' + Math.round(o.x) + ',' + Math.round(o.y) + ' → sayfa içi tıklama ' + t);
  }
}
async function bekleBul(secici, metin, sn) {
  const son = Date.now() + sn * 1000;
  while (Date.now() < son) { try { const o = await bul(secici, metin); if (o) return o; } catch (e) { } await bekle(700); }
  return null;
}
async function olayYaz() { try { console.log('BILGI son dokunuş olayları: ' + (await jsBir('(window.__ttOlay||[]).slice(-12).join(" ")+" · şimdi "+Math.round(performance.now())', 10))); } catch (e) { console.log('BILGI dokunuş olayları okunamadı'); } }
async function bas(ad, secici, metin, sn) {
  const o = await bekleBul(secici, metin, sn || 20);
  if (!o) { sonuc(ad + ' bulundu', false, secici); await olayYaz(); return false; }
  if (!o.ustte) { sonuc(ad + ' dokunulabilir (örtülü değil)', false, 'üstünde ' + o.ortu); return false; }
  await dokun(o); await bekle(1500); return true;
}
async function adres() { return js('location.pathname.replace(/^.*\\/(www\\/)?/,"/")+location.search'); }

const X = '.tuKapat,[aria-label="Kapat"],.ttSeritX,.pk-x,#kutuKapat,.oyunX,.kagitKapat';
/* 16.10: kapalı "Kâğıdım" paneli visibility:hidden — içindeki ✕ boyutlu ama GÖRÜNMEZ; eski sayım onu "açık ✕" sayıp
   "1 → 1 kapanmadı" yanlış alarmı verdi (koşu 38858109381, görüntüde ✕ yok). Görünürlük + opaklık da denetlenir. */
const gorunurX = `[].slice.call(document.querySelectorAll(${JSON.stringify(X)})).filter(function(e){var r=e.getBoundingClientRect();var s=getComputedStyle(e);
  return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&s.visibility!=='hidden'&&+s.opacity>0.05;}).length`;
/* bütün görünür ✕'ler + çıkışsız katmanlar (28.10: ortak katman-tarama.js, Android ile aynı ölçüm; Cem "çarpı geldi basamadık
   ilerleyemedik olmasın, tek tek Apple ve Play Store incele") */
const KT = require('./katman-tarama');
const A = { js: (e) => js(e), bul: (s, m) => bul(s, m), dokun: (o) => dokun(o), bekle: (ms) => bekle(ms), sonuc: (a, t, n) => sonuc(a, t, n) };
async function xler(ad) { return KT.katmanTara(A, ad); }
/* iPhone kuralı: görünür düğme/bağlantıda satış çağrısı yok (Apple 3.1.1; 08.10 reddi "kilitli yollar") */
/* 30.10: katalog iosSatis true iken App Store satın alması SERBEST (3.1.1 uyumlu); yasak kalan = uygulamadan siteye satış bağlantısı */
let IOS_SATIS_ACIK = false;
async function satisYok(ad) {
  if (IOS_SATIS_ACIK) {
    const d = await js(`[].slice.call(document.querySelectorAll('a[href]')).filter(function(e){var r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&/satin-al|fiyat\\.html|#paketler/i.test(e.getAttribute('href')||'')&&/^https?:/i.test(e.getAttribute('href')||'');}).map(function(e){return e.getAttribute('href').slice(0,40);})`);
    sonuc(ad + ': iPhone\'da siteye satış bağlantısı yok (App Store satışı açık)', !d.length, d.length ? d.slice(0, 3).join(' | ') : '');
    return;
  }
  const l = await js(`[].slice.call(document.querySelectorAll('button,a,[role=button]')).filter(function(e){var r=e.getBoundingClientRect();
    return r.width>0&&r.height>0&&/satın al|paket seç|paketi al|paketinde yok|tam paket|₺/i.test(e.innerText||'');}).map(function(e){return (e.id?'#'+e.id:e.tagName)+':'+(e.innerText||'').trim().slice(0,30);})`);
  sonuc(ad + ': iPhone\'da satış düğmesi yok', !l.length, l.length ? l.slice(0, 3).join(' | ') : '');
}
async function anaSayfa() { await js('(location.href=location.origin+"/index.html",1)'); await bekle(4000); await webBul(); }
async function sekme(ad) {
  const ok = await bas('sekme ' + ad, '#sekmeCubugu button', new RegExp('^' + ad + '$'), 10);
  if (!ok) return false;
  const secili = await js(`[].slice.call(document.querySelectorAll('#sekmeCubugu button')).some(function(b){return b.innerText.trim()===${JSON.stringify(ad)}&&b.getAttribute('aria-selected')==='true';})`);
  sonuc('sekme ' + ad + ' seçildi', !!secili); return true;
}
/* 16.10 (Cem "ölç"): örnek soruda cevaptan sonra "Sonraki" / "Daha fazla" ekranın alt kenarında, ana ekran çizgisi
   hizasında görünüyordu (koşu 38838202866 görüntü 10). Ölçülen: ilk görünümde güvenli alana (home indicator) taşıyor mu,
   kaydırınca tamamı güvenli alanın üstüne geliyor ve en üstteki öğe kendisi mi, "Sonraki"ye gerçek dokunuş soruyu ilerletiyor mu. */
async function altDugmeler(ad) {
  /* 28.10: akışta birden çok kart var; ilk eşleşen ekran dışındaki ESKİ kartın düğmesiydi ("Daha fazla" alt -3574) → ekranda
     görünen (yoksa ekrana en yakın) düğme ölçülür. */
  const olc = (desen) => js(`(function(){var pr=document.createElement('div');pr.style.cssText='position:fixed;bottom:0;height:env(safe-area-inset-bottom);width:1px;pointer-events:none';
    document.body.appendChild(pr);var g=pr.offsetHeight;pr.remove();var sinir=innerHeight-g;
    var b=[].slice.call(document.querySelectorAll('button,a')).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&${desen}.test((e.innerText||'').trim());})
      .sort(function(p,q){var a=p.getBoundingClientRect(),c=q.getBoundingClientRect();var u=function(r){return r.bottom<0?-r.bottom:r.top>innerHeight?r.top-innerHeight:0;};return u(a)-u(c);})[0];
    if(!b) return null; var r=b.getBoundingClientRect(); var x=r.left+r.width/2,y=Math.min(r.top+r.height/2,innerHeight-1);var u=document.elementFromPoint(x,y);
    return {alt:Math.round(r.bottom),ust:Math.round(r.top),sinir:Math.round(sinir),guvenli:g,ic:innerHeight,tasma:Math.max(0,Math.round(r.bottom-sinir)),x:x,y:r.top+r.height/2,ustte:!!u&&(u===b||b.contains(u))};})()`);
  /* kullanıcı gibi: düğmeyi taşıyan her kaydırılabilir ata SONUNA kadar kaydırılır (scrollIntoView 'end' kabın
     padding-bottom'unu atlayıp düğmeyi ekranın dibine yapıştırıyordu → 16.10 ilk ölçüm yanlış DÜŞTÜ verdi) */
  const kaydir = (desen) => js(`(function(){var b=[].slice.call(document.querySelectorAll('button,a')).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&${desen}.test((e.innerText||'').trim());})[0];
    if(!b) return null; for(var e=b.parentElement;e;e=e.parentElement){var o=getComputedStyle(e).overflowY;if((o==='auto'||o==='scroll')&&e.scrollHeight>e.clientHeight){
      /* 28.10: 27.10 "sade cevap sırası"ndan sonra cevap paneli ayrı kaymıyor, en yakın kap bütün akış (#akis); onu sonuna kaydırmak
         düğmeyi ekrandan atıyordu (alt -3463). Akışta düğme ekranın dibine gelecek kadar kaydırılır (kullanıcının parmağı gibi). */
      if(e.id==='akis'){ var br=b.getBoundingClientRect(); if(br.bottom>innerHeight-60) e.scrollTop+=br.bottom-(innerHeight-60); return '#akis (düğmeye kadar) pb='+getComputedStyle(e).paddingBottom; }
      e.scrollTop=e.scrollHeight;
      return (e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ')[0]:'')+' pb='+getComputedStyle(e).paddingBottom;}}
    return 'kaydırılabilir ata yok';})()`);
  /* 16.10 ikinci ölçüm: TÜM atalar kaydırılınca soru akışı (#akis) da sonuna gitti → düğme ekrandan çıktı (alt -3506). Artık
     yalnız EN YAKIN kaydırılabilir kap (cevap paneli) — kullanıcının parmağıyla kaydırdığı yer. */
  for (const [etiket, desen] of [['Sonraki', '/^Sonraki/'], ['Daha fazla', '/Daha fazla/']]) {
    const ilk = await olc(desen);
    if (!ilk) { console.log('BILGI ' + ad + ': "' + etiket + '" düğmesi yok'); continue; }
    console.log('BILGI ' + ad + ' "' + etiket + '" ilk görünüm: alt ' + ilk.alt + ' · güvenli sınır ' + ilk.sinir + ' (alt boşluk ' + ilk.guvenli + ', ekran ' + ilk.ic + ') · taşma ' + ilk.tasma + ' px');
    console.log('BILGI ' + ad + ' "' + etiket + '" kaydırılan: ' + (await kaydir(desen))); await bekle(800);
    const son = await olc(desen);
    await goruntu('alt-' + etiket.replace(/\s/g, ''));
    sonuc(ad + ': "' + etiket + '" kaydırınca tamamı ana ekran çizgisinin üstünde', son && son.tasma === 0 && son.ust >= 0, son ? 'alt ' + son.alt + ' / sınır ' + son.sinir + ' · taşma ' + son.tasma + ' px' : 'kayboldu');
    sonuc(ad + ': "' + etiket + '" dokunulabilir (örtülü değil)', !!(son && son.ustte));
  }
  /* "Sonraki" gerçekten ilerletiyor mu (üstteki "1/5" sayacı) */
  /* ekrandaki kartın sayacı (16.10: ekran dışındaki önceki kartın "1/5"i okunuyordu; görüntüde 2/5'e geçmişti) */
  /* 27.12: site sayaci "1/5" yerine "Soru 1/5" yaziyor; eski desen bulamayip null → null ile DUSTU verdi (dugme calisiyordu, 393x852 olculdu) */
  const sayac = () => js(`(function(){var e=[].slice.call(document.querySelectorAll('body *')).filter(function(e){var r=e.getBoundingClientRect();return e.children.length===0&&/^(Soru )?\\d+\\/\\d+$/.test((e.textContent||'').trim())&&r.height>0&&r.top>=0&&r.bottom<=innerHeight;})[0];return e?e.textContent.trim():null;})()`);
  const once = await sayac();
  const s = await olc('/^Sonraki/');
  if (s && s.ustte && s.tasma === 0) {
    await dokun(s); await bekle(2000);
    const sonra = await sayac();
    await goruntu('sonraki-dokunuldu');
    sonuc(ad + ': "Sonraki"ye dokununca sonraki soruya geçti', !!once && !!sonra && once !== sonra, once + ' → ' + sonra);
  }
}
/* kartın içindeki Başla/Devam düğmesi (yoksa kartın kendisi) */
async function kartDugmesi(desen, dugme) {
  return js(`(function(){var k=[].slice.call(document.querySelectorAll('button,a')).find(function(e){return ${desen}.test(e.innerText)&&e.getBoundingClientRect().height>0;}); if(!k) return null;
    var kap=k.closest('.kart,.satir,li,section,div')||k; var b=[].slice.call(kap.querySelectorAll('button,a')).find(function(e){return ${dugme}.test(e.innerText.trim());})||k;
    b.scrollIntoView({block:'center'}); var r=b.getBoundingClientRect(); var x=r.left+r.width/2,y=r.top+r.height/2; var u=document.elementFromPoint(x,y); return {x:x,y:y,ustte:u===b||b.contains(u)};})()`);
}

/* ================================================================ */
(async () => {
  await new Promise((r) => kopru.listen(KOPRU_PORT, '127.0.0.1', r));
  OTURUM = '';
  const s = await wd('POST', '', { capabilities: { alwaysMatch: {
    platformName: 'iOS', 'appium:automationName': 'XCUITest', 'appium:udid': process.env.UDID, 'appium:bundleId': PAKET,
    'appium:noReset': true, 'appium:wdaLaunchTimeout': 600000,
    /* WDA Xcode 16.4 ile önceden derlenip simülatöre kuruldu (Xcode 26 simülatör platformunda derlenemiyor, 16.10) */
    ...(process.env.WDA_APP ? { 'appium:usePreinstalledWDA': true, 'appium:prebuiltWDAPath': process.env.WDA_APP } : {}), 'appium:simulatorStartupTimeout': 600000, 'appium:newCommandTimeout': 600 } } });
  OTURUM = s.sessionId;
  await bekle(4000);
  try { console.log('BILGI uygulama durumu ' + (await wd('POST', '/execute/sync', { script: 'mobile: queryAppState', args: [{ bundleId: PAKET }] }))); } catch (e) { }
  if (!(await webBul())) {
    await goruntu('kopru-yok');
    console.log('SAYFA KOPRUSU YOK · son yoklama ' + (sonYoklama ? Math.round((Date.now() - sonYoklama) / 1000) + ' sn önce' : 'hiç') +
      ' · sayfa hataları ' + JSON.stringify(sayfaHatalari.slice(0, 3)));
    process.exit(2);
  }
  /* CSS pikseli ↔ ekran noktası: WebView tam ekran olmalı */
  const pen = await wd('GET', '/window/rect');
  const ic = await js('({w:innerWidth,h:innerHeight})');
  olcek = pen.width / ic.w;
  console.log('BILGI bağlandı (sayfa köprüsü) · ekran ' + pen.width + 'x' + pen.height + ' · sayfa ' + ic.w + 'x' + ic.h + ' · adres ' + (await adres()));
  sonuc('WebView tam ekran (dokunuş koordinatı doğru)', Math.abs(olcek - 1) < 0.02 && Math.abs(pen.height - ic.h * olcek) < 2, 'ölçek ' + olcek.toFixed(3));
  await js(hataToplayici);
  IOS_SATIS_ACIK = !!(await js('!!(window.TT_KATALOG&&TT_KATALOG.iosSatis===true)'));
  if (IOS_SATIS_ACIK) sonuc('uygulama iOS kipinde, App Store satışı açık (yalnız-ücretsiz kip kapalı)', !(await js('!!(window.TT&&TT.yalnizUcretsiz&&TT.yalnizUcretsiz())')) && !!(await js('!!(window.TT&&TT.satisGizli&&!TT.satisGizli())')));
  else sonuc('uygulama iOS kipinde (yalnız ücretsiz)', !!(await js('!!(window.TT&&TT.yalnizUcretsiz&&TT.yalnizUcretsiz())')));

  // 1) tanıtım
  if (await bas('tanıtım Başla', '.kAlt .ana', /^Başla$/, 30)) {
    await goruntu('tanitim-1');
    if (await bas('tanıtım SGS kartı', '.sinavKart[data-v="sgs"]', null, 10)) {
      await goruntu('tanitim-2');
      if (await bas('tanıtım tempo 20', '.tKart[data-v="20"]', null, 10)) {
        await goruntu('tanitim-3');
        const hic = await bekleBul('.hic', null, 5); if (hic) { await dokun(hic); await bekle(1500); }
      }
    }
  }
  await bekle(2000); await goruntu('tanitim-bitti');
  sonuc('tanıtımdan sonra alt menü görünür', !!(await bekleBul('#sekmeCubugu button', /^Sınavlar$/, 15)));
  await donma('ana ekran');

  // 2) sekmeler
  for (const s2 of ['Sınavlar', 'Karnem', 'Hesap', 'Bugün']) {
    await sekme(s2); await goruntu('sekme-' + s2.normalize('NFD').replace(/[^\w]/g, '')); await satisYok('sekme ' + s2);
  }
  await xler('ana ekran');
  /* 28.10: sürüm şeridi gerçek telefonda eski sürümde çıkar, provada hiç görünmüyordu → eski sürüm taklidiyle zorla aç + ✕ */
  await anaSayfa(); await KT.surumSeridi(A);

  // 3) örnek sorular → şık seç
  await sekme('Sınavlar');
  const d = await kartDugmesi('/Örnek sorular/', '/^(Başla|Devam et)/');
  let girdi = false;
  if (!d) sonuc('örnek sorular kartı bulundu', false);
  else if (!d.ustte) sonuc('örnek sorular düğmesi dokunulabilir', false);
  else { await dokun(d); girdi = true; }
  if (girdi) {
    const sik = await bekleBul('.sik', null, 45);
    await goruntu('ornek-soru');
    sonuc('örnek soru 45 sn içinde yüklendi', !!sik, 'adres ' + (await adres()));
    if (sik) {
      await donma('örnek soru');
      /* 31.12 (Cem "iPhone'da kalemle not alma hâlâ sıkıntılı"): HESAP KÂĞIDI - iki GERÇEK dokunuş: önce el dayanır, sonra kalem yazar.
         21.12'deki iPad yamasında el önce değince kalem hiç çizmiyordu ve iPhone'da ölçülmemişti.
         GÖRMEZ: kalem ucunun kapasitesi, iOS'un kendi avuç süzmesi, gerçek iPad kalemi ("pen"). */
      if (await bas('hesap kâğıdı düğmesi', '.kagitAc', null, 5)) {
        await bekle(900); await bas('hesap kâğıdı Çiz', '.kagit.acik .kagitSekCiz', null, 5); await bekle(900);
        const kutu = await js('(function(){var c=document.querySelector(".kagit.acik .kagitCiz");if(!c)return null;var r=c.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};})()');
        if (!kutu) sonuc('hesap kâğıdı çizim alanı açıldı', false);
        else {
          /* İlk koşuda (52984472576) "geçti" yazdı ama ekran görüntüsünde kalem (0,0)'a gitmişti: WebDriverAgent bekleme (pause) adımlarında
             konumu yitiriyor. Artık her adım açık koordinatlı pointerMove; geçme şartı çizginin SONUNA varması + tam boyu. */
          const nok = (x, y, ms) => ({ type: 'pointerMove', duration: ms || 0, origin: 'viewport', x: Math.round((kutu.x + x) * olcek), y: Math.round((kutu.y + y) * olcek) });
          const parmak = (id, actions) => ({ type: 'pointer', id, parameters: { pointerType: 'touch' }, actions });
          const in_ = { type: 'pointerDown', button: 0 }, kalk = { type: 'pointerUp', button: 0 };
          const olayKur = () => js('(function(){var c=document.querySelector(".kagit.acik .kagitCiz"),r=c.getBoundingClientRect();window.__kagOlay=[];if(!c.__izli){c.__izli=1;["pointerdown","pointermove","pointerup","pointercancel"].forEach(function(t){c.addEventListener(t,function(e){window.__kagOlay.push(t.slice(7)+"#"+e.pointerId+"("+Math.round(e.clientX-r.left)+","+Math.round(e.clientY-r.top)+")");});});}return 1;})()');
          const olayOku = async (ad) => console.log('BILGI ' + ad + ' olayları: ' + (await js('(function(){var o=window.__kagOlay;return o.length+" · "+o.filter(function(x,i){return i<6||i>o.length-7||!/^move/.test(x)||i%8===0;}).slice(0,60).join(" ");})()')));
          const say = (x0, y0, x1, y1) => js('(function(){var c=document.querySelector(".kagit.acik .kagitCiz"),q=c.width/c.getBoundingClientRect().width,d=c.getContext("2d").getImageData(' + Math.round(x0) + '*q,' + Math.round(y0) + '*q,' + Math.round(x1 - x0) + '*q,' + Math.round(y1 - y0) + '*q).data,n=0;for(var i=3;i<d.length;i+=4)if(d[i])n++;return Math.round(n/q/q);})()');
          // a) yalnız kalem: tek dokunuşla düz çizgi
          await olayKur();
          await wd('POST', '/actions', { actions: [parmak('kalem', [nok(50, 60), in_, nok(110, 100, 400), nok(170, 60, 400), kalk])] });
          await bekle(900); await olayOku('yalnız kalem'); await goruntu('hesap-kagidi-yalniz-kalem');
          const tek = await say(40, 40, 180, 115), tekSon = await say(150, 50, 180, 80);
          sonuc('hesap kâğıdı: kalem tek başına çizgiyi sonuna kadar çiziyor', tek > 220 && tekSon > 20, 'boya ' + tek + ' css px², sonunda ' + tekSon);
          await bas('hesap kâğıdı Temizle', '.kagit.acik .kagitTemizle', null, 5);
          // b) el dayalı + kalem yazar: iki GERÇEK dokunuş
          const elX = kutu.w - 60, elY = kutu.h - 60; await olayKur();
          await wd('POST', '/actions', { actions: [
            /* 52987380315: parmaklar AYRI anda basılınca WebDriverAgent kalemin yolunu EL parmağına yürüttü (olay kaydı) → ikisi aynı anda basar, aynı anda kalkar. */
            parmak('el', [nok(elX, elY), in_, nok(elX + 1, elY, 400), nok(elX, elY, 400), kalk]),
            parmak('kalem', [nok(50, 60), in_, nok(110, 100, 400), nok(170, 60, 400), kalk])] });
          await bekle(900); await olayOku('el + kalem'); await goruntu('hesap-kagidi-el-dayali');
          const ust = await say(40, 40, 180, 115), son = await say(150, 50, 180, 80), alt = await say(elX - 40, elY - 40, elX + 40, elY + 40);
          sonuc('hesap kâğıdı: el dayalıyken kalem çizgiyi sonuna kadar çiziyor, el leke bırakmıyor', ust > 220 && son > 20 && alt === 0, 'boya ' + ust + ' css px², sonunda ' + son + ', el ' + alt);
          // c) sıra: ÖNCE el, 0,3 sn sonra kalem, kalem kalkar, ikinci satır, en son el kalkar. Araç bunu gerçek dokunuşla yapamıyor → olaylar sayfada (WebKit) üretilir.
          await bas('hesap kâğıdı Temizle 2', '.kagit.acik .kagitTemizle', null, 5);
          await js('(function(){var c=document.querySelector(".kagit.acik .kagitCiz"),r=c.getBoundingClientRect(),b=function(ms){return new Promise(function(z){setTimeout(z,ms);});};function e(t,i,x,y){c.dispatchEvent(new PointerEvent(t,{pointerId:i,pointerType:"touch",bubbles:true,cancelable:true,clientX:r.left+x,clientY:r.top+y}));}' +
            'async function s(y){e("pointerdown",902,50,y);for(var i=1;i<=24;i++){e("pointermove",902,50+i*5,y);e("pointermove",901,r.width-60+i%2,r.height-60);await b(8);}e("pointerup",902,170,y);}' +
            'return (async function(){e("pointerdown",901,r.width-60,r.height-60);await b(300);await s(60);await b(80);await s(110);e("pointerup",901,r.width-60,r.height-60);return 1;})();})()');
          await bekle(900); await goruntu('hesap-kagidi-once-el');
          const s1 = await say(40, 50, 180, 70), s2 = await say(40, 100, 180, 120), ara = await say(40, 72, 180, 98), el2 = await say(elX - 40, elY - 40, elX + 40, elY + 40);
          sonuc('hesap kâğıdı: önce el değse de iki satır ayrı ayrı yazılıyor', s1 > 200 && s2 > 200 && ara === 0 && el2 === 0, 'satır ' + s1 + ' + ' + s2 + ', arası ' + ara + ', el ' + el2);
          console.log('BILGI kâğıt kaydı ' + (await js('(localStorage.getItem("kc_kagit")||"").length')) + ' karakter');
        }
        await bas('hesap kâğıdı kapat', '.kagit.acik .kagitKapat', null, 5); await bekle(700);
      } else sonuc('hesap kâğıdı düğmesi bulundu', false);
      const durum = '(function(){var s=document.querySelector(".sik");return s.parentElement.innerHTML.length+"|"+document.querySelectorAll(".dogru,.yanlis,.secildi,.acik").length;})()';
      const once = await js(durum);
      const ok = await bas('şık A', '.sik[data-h="A"]', null, 5);
      await bekle(1500); await goruntu('ornek-sik-secildi');
      const sonra = await js(durum);
      sonuc('şıkka dokununca cevap işlendi (ekran değişti)', ok && sonra !== once, once + ' → ' + sonra);
      await donma('örnek soru cevap sonrası');
      await satisYok('örnek soru');
      await altDugmeler('örnek soru cevap sonrası');
      await xler('örnek soru');
      /* 16.10: soru akışı sonuna kaydırılınca açık bir ✕ çıktı ve dokununca kapanmadı (iOS 18 + 26, 1 → 1). Kullanıcı da
         akışı sonuna kaydırabilir → ayrı adım: hangi ✕ (seçici) + kapanıyor mu. */
      const sonKart = await js(`(function(){var a=document.getElementById('akis');if(!a)return null;a.style.scrollBehavior='auto';a.scrollTop=a.scrollHeight;
        var x=[].slice.call(document.querySelectorAll(${JSON.stringify(X)})).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0;})
        .map(function(e){var k=e.closest('[class]');return (e.id?'#'+e.id:'')+'.'+(e.className||'').toString().split(' ').join('.')+' in '+(e.parentElement&&e.parentElement.className||'');});return x.join(' | ')||'yok';})()`);
      await bekle(1200); await goruntu('akis-sonu');
      console.log('BILGI örnek soru akış sonu: görünür ✕ ' + sonKart);
      await xler('örnek soru akış sonu');
    }
  }

  // 4) seviye testi (girişsiz ilk sorular)
  await anaSayfa(); await sekme('Sınavlar');
  const sv = await kartDugmesi('/seviyeni ölç/i', '/^Başla/');
  /* 28.10: 30 soruluk seviye testi kartı 27.10'da bilerek kapandı (246eeb30; Cem 17.10 "5 örnek soru") → yokluğu beklenen durum */
  if (!sv) sonuc('30 soruluk seviye testi kartı yok (17.10 kararı; giriş 5 örnek soru)', true);
  else if (!sv.ustte) sonuc('seviye testi düğmesi dokunulabilir', false);
  else {
    await dokun(sv); await bekle(4000);
    const bas1 = await bekleBul('button', /^(Başla|Teste başla|Hadi başla|Başlat)/, 8); if (bas1 && bas1.ustte) { await dokun(bas1); await bekle(3000); }
    await goruntu('seviye-acildi');
    const no = async () => +(await js('(document.getElementById("svNo")||{}).textContent||0'));
    const ilk = await no(); let son = ilk;
    for (let i = 0; i < 3; i++) {
      const once = await no();
      if (!(await bas('seviye şık A (soru ' + once + ')', '.sv-sik[data-h="A"]', null, 30))) break;
      if (!(await bas('seviye Cevapla', '#svCevapla', null, 5))) break;
      for (let j = 0; j < 10 && (await no()) === once; j++) {
        const ileri = await bul('button', /^(Sonraki|Devam|İleri)/); if (ileri && ileri.ustte) await dokun(ileri);
        await bekle(1000);
      }
      son = await no(); if (son === once) break;
    }
    await goruntu('seviye-3-soru');
    sonuc('seviye testinde sayaç 3 soru ilerledi', son - ilk === 3, ilk + ' → ' + son + ' · adres ' + (await adres()));
    await donma('seviye testi');
    await satisYok('seviye testi');
    await xler('seviye testi');
  }

  // 4c) 27.12 1.9.4 konu dersi: Sınavlar → "Sesli konu dersleri" → ücretsiz konu → ders tahtası açılır, ✕ ile kapanır
  await anaSayfa(); await sekme('Sınavlar');
  if (await bas('Sesli konu dersleri kartı', 'a', /Sesli konu dersleri/, 10)) {
    const ilk = await bekleBul('#kListe .konu .ad', null, 30); await goruntu('konu-listesi');
    const l = await js('({a:location.pathname.replace(/^.*\\//,""),n:document.querySelectorAll("#kListe .konu").length,u:document.querySelectorAll("#kListe .ucr").length})');
    sonuc('konu listesi açıldı, konular siteden geldi', !!ilk && l.a === 'konular.html' && l.n > 10 && l.u === 1, JSON.stringify(l));
    await js('(function(){var u=document.querySelector("#kListe .ucr");if(u)location.href=u.closest(".konu").querySelector(".ad").href;})()'); await bekle(4000);
    if (await bas('konuyu öğren düğmesi', '#kCalis', null, 30)) {
      await bekle(9000); await goruntu('konu-dersi');
      const p = await js('({p:!!document.querySelector(".ctPerde"),y:((document.querySelector(".ctPerde")||{}).innerText||"").length,g:getComputedStyle(document.getElementById("ttGeri")).display})');
      sonuc('ücretsiz konu dersi tahtada açıldı', p.p && p.y > 20 && p.g === 'none', JSON.stringify(p));
      const y0 = yedekSay; await bas('ders ✕', '.ctPerde button', /✕|×|Kapat/, 10);
      sonuc('konu dersi ✕ GERÇEK dokunuşla kapandı', yedekSay === y0 && !(await js('!!document.querySelector(".ctPerde")')), 'yedek tıklama ' + (yedekSay - y0));
      const y1 = yedekSay; await bas('konu sayfası ‹', '#ttGeri', null, 10); await bekle(2500);
      sonuc('konu sayfasında ‹ GERÇEK dokunuşla çalıştı', yedekSay === y1 && !/konu\.html/.test(await adres()), 'yedek tıklama ' + (yedekSay - y1) + ' · adres ' + (await adres()));
    }
    await donma('konu dersi'); await xler('konu dersi');
  }

  // 5) Ders ders çöz (iPhone'da kilitli dersler gizli olabilir → yoksa bilgi)
  await anaSayfa(); await sekme('Sınavlar');
  if (await bekleBul('button,a', /Ders ders çöz/, 6)) {
    if (await bas('Ders ders çöz', 'button,a', /Ders ders çöz/, 5)) {
      await goruntu('ders-listesi'); await satisYok('ders listesi');
      if (await bekleBul('button,a,li', /^Denetim\b/, 8) && await bas('ders Denetim', 'button,a,li', /^Denetim\b/, 5)) {
        await bekle(8000); await goruntu('denetim');
        await donma('Denetim ders sayfası'); await satisYok('Denetim ders sayfası'); await xler('Denetim ders sayfası');
      }
    }
  } else console.log('BILGI iPhone\'da "Ders ders çöz" görünmüyor (yalnız ücretsiz kip)');

  // 5b) 30.10 (Cem "benim iPhone yok, sen şimdiden ölç"): PAKETLİ GİRİŞ — yalnız PROVA_OTURUM_DOSYA verilince
  //     (mobil/prova-oturum.js üretir; şifresiz, e-postasız). Siteden alınan paket iPhone'da açılıyor mu, ders sorusu kasadan geliyor mu.
  //     GÖRMEZ: giriş formu / Google-Apple girişi (oturum doğrudan kurulur), App Store satın alma (simülatör ödeme yapamaz).
  const OTURUM_DOSYA = process.env.PROVA_OTURUM_DOSYA;
  if (OTURUM_DOSYA && fs.existsSync(OTURUM_DOSYA)) {
    const oturum = fs.readFileSync(OTURUM_DOSYA, 'utf8'); try { fs.unlinkSync(OTURUM_DOSYA); } catch (e) { }
    await js(`(localStorage.setItem('sb-'+new URL(TT.SB_URL).host.split('.')[0]+'-auth-token', ${JSON.stringify(oturum)}),1)`);
    await anaSayfa();
    let durum = null;
    for (let i = 0; i < 30; i++) {
      durum = await js('window.TT_DURUM?{girisli:!!TT_DURUM.girisli,acik:TT_DURUM.acik}:null');
      if (durum && durum.girisli && durum.acik !== undefined) break;
      await bekle(1000);
    }
    const acik = durum && Array.isArray(durum.acik) ? durum.acik : [];
    sonuc('paketli giriş: oturum kuruldu', !!(durum && durum.girisli));
    sonuc('paketli giriş: iPhone\'da paket AÇIK ("Paket yok" değil)', acik.length > 0, 'açık ders ' + acik.length);
    sonuc('paketli giriş: yalnız-ücretsiz kip kapalı', !(await js('!!(TT.yalnizUcretsiz&&TT.yalnizUcretsiz())')));
    await sekme('Hesap'); await bekle(1500); await goruntu('paketli-hesap');
    const profil = await js(`(document.querySelector('#profilKart small')||{}).innerText||''`);
    sonuc('paketli giriş: Hesap kartı ders sayısını gösteriyor', /ders açık/.test(profil) && !/Paket yok/.test(profil), profil);
    await sekme('Sınavlar'); await bekle(1500); await goruntu('paketli-sinavlar');
    const kart = await bekleBul('#liste a.ders', null, 10);
    if (!kart) sonuc('paketli giriş: ders kartı listede', false);
    else {
      await dokun(kart);
      const sik = await bekleBul('.sik', null, 45);
      await goruntu('paketli-ders');
      sonuc('paketli ders: soru kasadan 45 sn içinde geldi', !!sik, 'adres ' + (await adres()));
      if (sik) { await donma('paketli ders sayfası'); await satisYok('paketli ders sayfası'); await xler('paketli ders sayfası'); }
    }
    // 27.12 (Cem "bunların hepsini sen denetleyeceksin"): ÜYE KONU DERSİ — iki sınavda da pakete bağlı (Ücretsiz etiketsiz) ders açılır, sesi gelir
    for (const [sinavAd, yol] of [['Yeterlilik', 'konular.html?ders=finansal-muhasebe'], ['SGS', 'konular.html?sinav=sgs']]) {
      await anaSayfa(); await js('(location.href=' + JSON.stringify(yol) + ',1)'); await bekle(3000);
      if (!(await bekleBul('#kListe .konu .ad', null, 30))) { sonuc('üye konu dersi ' + sinavAd + ': liste açıldı', false); continue; }
      const secim = await js('(function(){var l=[].slice.call(document.querySelectorAll("#kListe .konu")).filter(function(k){return k.querySelector(".sure")&&!/^Amortisman$|^Gelecek aylara/.test(k.querySelector(".ad").innerText.trim());});var k=l[l.length>2?2:0];if(!k)return null;var a=k.querySelector(".ad").innerText.trim(),h=k.querySelector("a.kapak").href;location.href=h;return a+" ("+l.length+" sesli konu)";})()');
      if (!secim) { sonuc('üye konu dersi ' + sinavAd + ': sesli konu var', false); continue; }
      await bekle(4000);
      if (!(await bas('üye konu dersi ' + sinavAd + ' düğmesi', '#kCalis', null, 30))) continue;
      await bekle(10000); await goruntu('uye-konu-' + sinavAd);
      const u = await js('({p:!!document.querySelector(".ctPerde"),y:((document.querySelector(".ctPerde")||{}).innerText||"").length,k:((document.getElementById("kKilit")||{}).innerText||"").slice(0,40),s:performance.getEntriesByType("resource").filter(function(r){return /\\.mp3/.test(r.name)}).length})');
      sonuc('üye konu dersi ' + sinavAd + ': pakete bağlı ders tahtada açıldı, kilit yok', u.p && u.y > 20 && !u.k, secim + ' ' + JSON.stringify(u));
      sonuc('üye konu dersi ' + sinavAd + ': ses dosyası istendi', u.s > 0, u.s + ' dosya');
      await xler('üye konu dersi ' + sinavAd);
    }
    // temizlik: yalnız BU cihazın oturumu kapanır (scope local); hesabın başka cihazlardaki oturumları kalır
    await anaSayfa();
    await js(`(async function(){try{await TT.istemci().auth.signOut({scope:'local'})}catch(e){}try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k))localStorage.removeItem(k)}}catch(e){}})(),1`);
    await bekle(2000);
  } else console.log('BILGI paketli giriş aşaması atlandı (PROVA_OTURUM_DOSYA yok)');

  // 6) çökme / JS hataları
  const st = await wd('POST', '/execute/sync', { script: 'mobile: queryAppState', args: [{ bundleId: PAKET }] });
  sonuc('uygulama hâlâ ön planda (çökme yok)', st === 4, 'durum ' + st);
  console.log('BILGI dokunuş: ' + dokunusSay + ' gerçek · ' + dokunusKayip + ' sayfaya ulaşmadı (yedek sayfa içi tıklama ' + yedekSay + ')');
  if (yedekSay) console.log('UYARI bu koşuda ' + yedekSay + ' dokunuş YEDEK yoldan gitti: akış sınandı ama o adımlarda gerçek parmak dokunuşu ÖLÇÜLMEDİ');
  const tekil = [...new Set(sayfaHatalari)];
  for (const h of tekil.slice(0, 12)) console.log('JSHATA ' + h);
  sonuc('yakalanmamış JS hatası yok', tekil.length === 0, tekil.length + ' farklı hata');

  const dus = sonuclar.filter((x) => !x.tamam).length;
  console.log('CIHAZ-AKIS-IOS: ' + (dus ? 'KIRMIZI' : 'YESIL') + ' — ' + (sonuclar.length - dus) + '/' + sonuclar.length);
  try { await wd('DELETE', ''); } catch (e) { }
  process.exit(dus ? 1 : 0);
})().catch((e) => { console.log('BETIK HATASI ' + String(e && e.message || e).slice(0, 300)); process.exit(1); });
