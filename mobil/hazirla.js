#!/usr/bin/env node
/* hazirla.js — MAĞAZA UYGULAMASININ İÇERİĞİNİ DERLER + ÜÇ KAPI (25.09.2026)
 *
 * Cem 25.09 ("1.2.3 üçünü de yap"): uygulamada satış yok, giriş var · paket içeriği uygulamaya
 * GÖMÜLMEZ. Mağaza paketi (AAB/IPA) herkesin indirebildiği bir dosyadır; içine giren soru
 * açık depodakiyle aynı şekilde dağılır. Bu yüzden:
 *
 *   www/ = uygulama ekranı (mobil/uygulama/) + YALNIZ KASA MODUNDAKİ Kaydır-Çöz kabukları
 *          (arac/kasa-modu.json) + ücretsiz vitrin (bilinçli açık, Cem 31.07) + ortak betikler.
 *   Kasa modunda olmayan ders sayfası uygulamaya GİRMEZ; "Hazırlanıyor" listesine yazılır.
 *
 * KAPILAR (biri düşerse www silinir, çıkış 1 — derleme durur):
 *   KAPI-KASA   paket sayfası sorusuz kabuk olmalı: data-kasa-sayfa=<yol>,
 *               `const SORULAR=window.__KASA_SORULAR||[]`, gömülü SORULAR dizisi yok.
 *   KAPI-SIZINTI vitrin dışındaki HER dosyada `"dogru":` ve `const SORULAR=[` sıfır.
 *   KAPI-SATIS  hiçbir dosyada SİTENİN satış sayfasına bağ yok (satin-al/fiyat/radar-fiyat/mesafeli-satis .html)
 *               ve vitrin dışında sitenin satış düğmesi metni yok ("Paketi al", "Paketleri gör", "Paketi güncelle").
 *               Uygulama içi satın alma (magaza.js, Google Play ödemesi) bu kapının konusu DEĞİL.
 *   KAPI-UCRETSIZ (25.09, Cem "sınav başına 30 soru ücretsiz") vitrin sayfası uygulamaya en çok
 *               UCRETSIZ_SORU soruyla girer; ders dağılımı korunarak kesilir, kesilemezse derleme durur.
 *
 * BU KAPILAR ŞUNU GÖRMEZ (yazılı körlük):
 *   - Kasa satırlarının kendisini (paket_soru RLS'i sunucuda; burada yalnız dosyaya bakılır).
 *   - Vitrin sayfalarının içeriğini: vitrin bilerek açık, yalnız soru SAYISI raporlanır.
 *   - Satış çağrısının bağlantısız, başka kelimelerle yazılmış hâlini ("ödeme yap" vb.).
 *   - Sayfaların çalışma anında uzaktan yüklediği içerik (yalnız paket_soru; o da RLS'li).
 *
 * Kullanım:  node mobil/hazirla.js [--kok <depo>] [--cikti <klasör>]
 * Öz-sınav:  node mobil/hazirla-sinavi.js   (dogrula.yml; mutasyon: HZ_MUTASYON=kasa|sizinti|satis|yama|ucretsiz)
 */
'use strict';
const fs = require('fs');
const path = require('path');

const arg = (ad, varsayilan) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : varsayilan; };
const KOK = path.resolve(arg('--kok', path.join(__dirname, '..')));
const MOBIL = path.join(KOK, 'mobil');
const CIKTI = path.resolve(arg('--cikti', path.join(MOBIL, 'www')));
const MUTASYON = process.env.HZ_MUTASYON || '';

/* 09.10 (Cem "siteye aynıları olsun"): sitenin ana sayfası artık "5 örnek soru çöz" (ornek-*.html) veriyor; eski 10'luk vitrin uygulamadan çıktı */
const VITRIN = ['kaydir/vitrin/ornek-sgs.html', 'kaydir/vitrin/ornek-smmm.html'];
const KAPI_ETIKETI = '<script src="../../paket-kapisi.js"></script>';
const KASA_ISARETI = 'const SORULAR=window.__KASA_SORULAR||[]';
const SATIS_BAG = /(satin-al|fiyat|radar-fiyat|mesafeli-satis)\.html/i;
const SATIS_METNI = /Paketi al|Paketleri gör|Paketi güncelle/;
const KASA_YAMA_ESKI = "dugme('../../satin-al.html', 'Paketi güncelle')";
const KASA_YAMA_YENI = "''";
/* 26.09 kısa sınav / en çok çıkanlar: kabuk sayfa ?karma= ile açılınca sorular uygulama-karma.js'ten gelir */
const KARMA_YAMA_ESKI = 'async function cek(sb) {';
const KARMA_YAMA_YENI = 'async function cek(sb) {\n    if (window.TTKarma) return window.TTKarma.cek(sb);   /* mobil/hazirla.js yaması: uygulama-karma.js */';
const SINAV_AD = { sgs: 'SGS', yeterlilik: 'SMMM Yeterlilik' };
/* 09.10 (Cem "1.8 seviyesini koy · siteye aynıları olsun"): Kaydır-Çöz dışı site sayfaları. Soru TAŞIMAZLAR (sunucudan
   çekerler); derleme siteye özgü parçaları söker (KAPI-SAYFA: her işaret tam 1 kez, yoksa sayfa değişmiştir, derleme durur).
   Yardımcı betikler aynen kopyalanır; satış bağı taşıyanı (uye-durumu.js, fiyat-motoru.js) kopyalanmaz — uygulama-sayfa.js karşılar. */
/* 09.10 1.8.1 (Cem "hepsi gelsin, 1.8.1 olsun"): + Yanlışlarım · canlı deneme · konu listeleri · Sınav gibi / 20 konu denemesi.
   sok: o sayfada TAM 1 kez bulunması gereken site parçaları (bulunmazsa KAPI-SAYFA, derleme durur).
   paket: sayfa paket-kapisi.js taşıyor → uygulama-kapisi.js'e çevrilir (kilit uygulamada), uygulama-sayfa.js girmez.
   iosGizle: iPhone'da satış kapalıyken gizlenecek öğe kimlikleri (Apple 2.1/3.1.1: kilitli ya da satışa çağıran şey çizilmez). */
const SITE_SAYFALARI = [
  { yol: 'seviye-testi.html', sok: ['canonical', 'sayac', 'menu', 'komutcss', 'komut', 'fiyat', 'uye'], iosGizle: ['svTeklif'] },
  { yol: 'yanlislarim.html', sok: ['sayac', 'menu', 'komutcss', 'komut', 'uye'] },
  { yol: 'canli-deneme.html', sok: ['menu', 'komutcss', 'komut'] },
  { yol: 'en-cok-cikan-konular-sgs.html', sok: ['canonical', 'sayac', 'menu', 'komutcss', 'komut'] },
  { yol: 'en-cok-cikan-konular-yeterlilik.html', sok: ['canonical', 'sayac', 'menu', 'komutcss', 'komut'] },
  /* 27.12 1.9.4 (Cem "konu derslerini de koyalım"): konu listesi + konu dersi. Oturum uygulamanın istemcisinden (ayrı istemci girişi görmez);
     ücretsiz dersin sesi siteden (media-src), üye dersininki sitedekiyle aynı kapıdan (konu_dersi_getir + imzalı adres). */
  { yol: 'konular.html', sok: ['sayac', 'menu', 'komutcss', 'komut'], degis: [
    [/try\{ sb=window\.supabase\.createClient\('[^']*','[^']*'\); \}catch\(e\)\{\}/g, 'try{ sb=window.TT?TT.istemci():null; }catch(e){}', 1],
    [/ogrenci\.html\?sonra=konular\.html%3F'\+\(SN==='sgs'\?'sinav%3Dsgs%26':''\)\+'ders%3D'\+esc\(D\.kod\)\+'/g, 'index.html#giris', 1],
    [/'sorular\.html#'\+SN/g, "'index.html'", 1],
    [/<script src="kutuphane\/supabase-[0-9.]+\.js"><\/script>\n?/g, '', 1]
  ] },
  { yol: 'konu.html', sok: ['sayac', 'menu', 'komutcss', 'komut'], degis: [
    [/try\{ sb=window\.supabase\.createClient\('[^']*','[^']*'\); \}catch\(e\)\{\}/g, 'try{ sb=window.TT?TT.istemci():null; }catch(e){}', 1],
    [/'ogrenci\.html\?sonra='\+encodeURIComponent\('konu\.html'\+location\.search\)/g, "'index.html#giris'", 1],
    [/'sorular\.html#'\+SN/g, "'index.html'", 2],
    [/>Paketleri gör</g, '>Paketler<', 2],
    [/'canli-tahta\.js\?v=[^']*'/g, "'canli-tahta.js'", 1],
    [/media-src 'self' blob:/g, "media-src 'self' blob: https://tetikte.com", 1],
    [/<script src="kutuphane\/supabase-[0-9.]+\.js"><\/script>\n?/g, '', 1]
  ] },
  { yol: 'sinav-gibi.html', sok: ['sayac', 'menu', 'komutcss', 'komut'], paket: true },
  /* 27.12: en-cok-cikan-sorular.html paketten çıktı (Cem 02.11 "evet, sonraki sürümde"): betikleri pakette yoktu, sayfa "yükleniyor"da kalıyordu, bağ da yoktu */
  /* 31.10 1.9.1 (Cem "play store onaya gönder"): Son 20 Gün 7 deneme (s20_* RPC'leri; istemci __pkSb = uygulama oturumu).
     degis: [desen, yeni, adet] — sayfaya özgü satış/giriş bağı; her desen TAM adet kez bulunmalı (yoksa KAPI-SAYFA).
     Site ürünleri (son20-sgs/son20-yet) mağazada yok → düğmeler uygulamanın Paketler bölümüne; "Paketleri gör" sitenin satış
     sayfasına gidiyordu. Giriş bağı ?sonra='+encodeURIComponent(...)+' biçiminde: genel ogrenci.html çevirisi "#giris" ekini bozar. */
  { yol: 'son-20-gun.html', sok: ['canonical'], degis: [
    /* 24.11 Cem ("Kapat, sonuçlar kalsın"): SGS Son 20 Gün kapandı; satış düğmeleri yerine iki "SGS 2027'ye hazırlan" bağı
       (sitede SGS tanıtım sayfası, uygulamada yok) → uygulamanın ana ekranı */
    [/<a class="(dg(?: iki)?)" href="smmm-staja-giris-sorulari\.html">[^<]*<\/a>/g, '<a class="$1" href="index.html">SGS 2027\'ye hazırlan →</a>', 2],
    /* 09.11: 08.11 Yeterlilik ders ders ekranı ikinci "Sadece Denemeler" düğmesini ekledi (girişsiz + paketsiz) → 2 */
    [/<a class="dg" href="satin-al\.html\?paket=son20-yet">[^<]*<\/a>/g, '<a class="dg" href="index.html#paketler">Paketler</a>', 2],
    [/ogrenci\.html\?sonra='\+encodeURIComponent\('[^']*'\)\+'/g, 'index.html#giris', 2]
  ] }
];
const SITE_EK = ['stil.css', 'stil-acik.css', 'tema-bas.js', 'seviye-model.js', 'seviye-model-yet.js', 'nobetci-oynatici.js', 'kutu-esitle.js',
  'sinav-sonucu.js', 'calisma-ozet.js', 'ayrinti.js', 'tema.js', 'nobetci-sor.js',
  'nobetci-notu.js',   /* 12.10 Nöbetçi notu: ders sayfası (uygulama-kaydir.js) her 10 cevapta */
  'ders-ilerleme.js',  /* 27.12: sinav-gibi.html ister (dersin ilerleme satırı, sana özel deneme); pakette yoktu, 404 */
  'acik-dersler.js', 'konu-kapak.js',   /* 27.12 konu.html + konular.html */
  'ilerleme-web.js'];  /* 09.11 yanlış kutusu hesaba: uygulama-kapisi.js ders sayfasında yalnızKutu kipinde yükler */
const SAYFA_SOK = {   // ad → desen
  canonical: /<link rel="canonical"[^>]*>\n?/,
  sayac: /<script data-goatcounter=[^>]*><\/script>\n?/,
  menu: /<script src="menu\.js" defer><\/script>\n?/,
  komutcss: /<link rel="stylesheet" href="komut\.css">\n?/,
  komut: /<script src="komut\.js" defer><\/script>\n?/,
  fiyat: /<script src="fiyat-motoru\.js[^"]*"><\/script>\n?/,
  uye: /<script src="uye-durumu\.js[^"]*"><\/script>\n?/
};
const SAYFA_KANCA = '<link rel="stylesheet" href="stil.css">';   // uygulama betikleri bunun hemen ardına girer (tam 1 kez)
const KOK_KAPI = /<script src="paket-kapisi\.js(\?v=[^"]*)?"><\/script>/g;   // kökteki paket sayfasının kapı etiketi (sinav-gibi.html); 15.10 site ?v= sürüm eki koydu
const UCRETSIZ_SORU = 30;   // Cem 25.09: sınav başına 30 ücretsiz soru

/* Sayfadaki `const SORULAR=[...]` dizisinin başını/sonunu dize kaçışlarına dikkat ederek bulur. */
function soruDizisiBul(html) {
  const bas = html.indexOf('const SORULAR=[');
  if (bas < 0) return null;
  const i = bas + 'const SORULAR='.length;
  let d = 0, q = false, e = false, j = i;
  for (; j < html.length; j++) {
    const c = html[j];
    if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === '"') q = false; continue; }
    if (c === '"') q = true; else if (c === '[') d++; else if (c === ']') { d--; if (d === 0) break; }
  }
  try { return { bas: i, son: j + 1, dizi: JSON.parse(html.slice(i, j + 1)) }; } catch (hata) { return null; }
}
/* Ders dağılımını koruyarak ilk n soruyu seçer: dersler sayfadaki ilk görülme sırasıyla, sırayla birer soru. */
function dengeliSec(dizi, n) {
  const gruplar = new Map();
  for (const s of dizi) { const k = String(s.ders || ''); if (!gruplar.has(k)) gruplar.set(k, []); gruplar.get(k).push(s); }
  const secilen = new Set();
  const kuyruk = [...gruplar.values()];
  while (secilen.size < Math.min(n, dizi.length)) {
    for (const g of kuyruk) { if (g.length && secilen.size < n) secilen.add(g.shift()); }
  }
  return dizi.filter((s) => secilen.has(s));   // sayfadaki özgün sıra korunur
}

const hatalar = [];
function kapi(ad, kosul, mesaj) {
  if (MUTASYON && ad.toLowerCase().indexOf(MUTASYON) >= 0) return;   // öz-sınav: kapı bilerek kör
  if (!kosul) hatalar.push(ad + ': ' + mesaj);
}
const oku = (g) => fs.readFileSync(path.join(KOK, g), 'utf8');
const var_ = (g) => fs.existsSync(path.join(KOK, g));
function yaz(goreli, icerik) {
  const hedef = path.join(CIKTI, goreli);
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  fs.writeFileSync(hedef, icerik);
}
function kopyala(kaynak, hedefGoreli) {
  const hedef = path.join(CIKTI, hedefGoreli || kaynak);
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  fs.copyFileSync(path.join(KOK, kaynak), hedef);
}
function sinaviBul(yol) { return /^kaydir\/sgs\//.test(yol) ? 'sgs' : (/^kaydir\/smmm\//.test(yol) ? 'yeterlilik' : null); }
/* Ders adı: sayfa başlıkları hep "Tetikte · Kaydır-Çöz" olduğu için klasörün dizin sayfasındaki kart adından
   okunur (kaydir/<sınav>/index.html: <a class="kart" href="x.html"><div class="ad">Ad</div><div class="sayi">N soru</div>). */
const dizinOnbellek = {};
/* Ders kartındaki "N soru" (sitenin dizin sayfası — site sayısının TEK kaynağı); ana ekranda kilitli derste gösterilir. */
const sayiOnbellek = {};
function sayiBul(yol) { baslikBul(yol); return sayiOnbellek[yol] || null; }
function cozHtml(t) {
  return t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
function baslikBul(yol) {
  const klasor = path.posix.dirname(yol), ad = path.posix.basename(yol);
  if (!dizinOnbellek[klasor]) {
    dizinOnbellek[klasor] = {};
    if (var_(klasor + '/index.html')) {
      const re = /<a[^>]*href="([a-z0-9-]+\.html)"[^>]*>\s*<div class="ad">([^<]*)<\/div>(?:\s*<div class="sayi">\s*([\d.]+)\s*soru)?/g;
      let m; const html = oku(klasor + '/index.html');
      while ((m = re.exec(html))) {
        dizinOnbellek[klasor][m[1]] = cozHtml(m[2]).trim();
        if (m[3]) sayiOnbellek[klasor + '/' + m[1]] = +m[3].replace(/\./g, '');
      }
    }
  }
  return dizinOnbellek[klasor][ad] || ad.replace(/\.html$/, '').split('-').map((s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1)).join(' ');
}
function say(metin, desen) { return (metin.match(desen) || []).length; }

/* ---------- 0. temiz başlangıç ---------- */
fs.rmSync(CIKTI, { recursive: true, force: true });
fs.mkdirSync(CIKTI, { recursive: true });

/* ---------- 1. kasa listesi ---------- */
const kasa = JSON.parse(oku('arac/kasa-modu.json'));
const kasaSayfalari = (kasa.sayfalar || []).filter((y) => /^kaydir\/(sgs|smmm)\/[a-z0-9-]+\.html$/.test(y));
/* 27.09: KGK kasası (kaydir/kgk/) siteye açıldı; uygulamada KGK "hazırlanıyor" → tanınır ama uygulamaya ALINMAZ. Başka her yol yine kapıyı düşürür. */
const kasaKgk = (kasa.sayfalar || []).filter((y) => /^kaydir\/kgk\/[a-z0-9-]+\.html$/.test(y));
kapi('KAPI-KASA', kasaSayfalari.length + kasaKgk.length === (kasa.sayfalar || []).length,
  'kasa-modu.json beklenmeyen yol içeriyor: ' + (kasa.sayfalar || []).filter((y) => kasaSayfalari.indexOf(y) < 0 && kasaKgk.indexOf(y) < 0).join(', '));

/* supabase kütüphanesinin adı paket-kapisi.js'ten okunur (sürüm yükselirse kendiliğinden izler). */
const kutuphane = (oku('paket-kapisi.js').match(/kutuphane\/supabase-[0-9.]+\.js/) || [])[0];
kapi('KAPI-KASA', !!kutuphane && var_(kutuphane), 'supabase kütüphanesi paket-kapisi.js içinde bulunamadı');

const UC_ETIKET = '<script src="../../' + kutuphane + '"></script><script src="../../ortak.js"></script><script src="../../uygulama-kapisi.js"></script><script src="../../ilerleme.js"></script><script src="../../uygulama-kaydir.js"></script><script src="../../uygulama-karma.js"></script>';
const katalog = { surum: '', derleme: '', paket: [], ucretsiz: [], yakinda: [], onizleme: {} };

/* ---------- 2. paket sayfaları (yalnız kasa modu) ---------- */
for (const yol of kasaSayfalari) {
  if (!var_(yol)) { kapi('KAPI-KASA', false, yol + ' yok'); continue; }
  let html = oku(yol);
  kapi('KAPI-KASA', html.indexOf('data-kasa-sayfa="' + yol + '"') >= 0, yol + ': data-kasa-sayfa işareti yok (kabuk değil)');
  kapi('KAPI-KASA', html.indexOf(KASA_ISARETI) >= 0, yol + ': kasa betiği işareti yok');
  kapi('KAPI-KASA', say(html, /const SORULAR=\[/g) === 0, yol + ': gömülü SORULAR dizisi var');
  kapi('KAPI-KASA', say(html, new RegExp(KAPI_ETIKETI.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) === 1, yol + ': paket-kapisi etiketi tam 1 kez olmalı');
  html = html.split(KAPI_ETIKETI).join(UC_ETIKET);
  yaz(yol, html);
  const sinav = sinaviBul(yol);
  katalog.paket.push({ yol, baslik: baslikBul(yol), sinav, sinavAd: SINAV_AD[sinav] || '', adet: sayiBul(yol) });
}

/* ---------- 2b. site sayfaları (sorusuz: seviye testi, yanlışlarım, canlı deneme, konu listeleri, sınav gibi) ---------- */
const SAYFA_ETIKET = '<script src="' + kutuphane + '"></script><script src="ortak.js"></script><script src="uygulama-sayfa.js"></script>';
const KOK_KAPI_YENI = '<script src="' + kutuphane + '"></script><script src="ortak.js"></script><script src="uygulama-kapisi.js"></script>';
const kac = (metin, duz) => metin.split(duz).length - 1;
const UYG_SAYFA = ['index.html'].concat(SITE_SAYFALARI.map((s) => s.yol));
for (const sy of SITE_SAYFALARI) {
  const yol = sy.yol;
  if (!var_(yol)) { kapi('KAPI-SAYFA', false, yol + ' yok'); continue; }
  let html = oku(yol);
  for (const ad of sy.sok) {
    const desen = SAYFA_SOK[ad];
    const n = say(html, new RegExp(desen.source, 'g'));
    kapi('KAPI-SAYFA', n === 1, yol + ': "' + ad + '" işareti tam 1 kez olmalı (bulunan ' + n + ') — sayfa değişmiş, hazirla.js güncellenmeli');
    html = html.replace(new RegExp(desen.source, 'g'), '');
  }
  for (const [desen, yeni, adet] of sy.degis || []) {
    const n = say(html, desen);
    kapi('KAPI-SAYFA', n === adet, yol + ': değişim deseni ' + desen.source.slice(0, 50) + '… tam ' + adet + ' kez olmalı (bulunan ' + n + ') — sayfa değişmiş, hazirla.js güncellenmeli');
    html = html.replace(desen, yeni);
  }
  /* 27.12: iPhone'da sayfa saat/pil çubuğunun altına uzanıyor; viewport-fit=cover yoksa env(safe-area-inset-top)=0 olur →
     konu dersinin ✕'i ve ‹ düğmesi çubuğun altında kaldı, gerçek dokunuş ulaşmadı (koşu 52111996959). */
  const vp = /<meta name="viewport" content="width=device-width, ?initial-scale=1">/g, vn = say(html, vp);
  kapi('KAPI-SAYFA', vn === 1, yol + ': viewport etiketi bilinen biçimde tam 1 kez olmalı (bulunan ' + vn + ') — çentik payı eklenemez');
  html = html.replace(vp, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
  if (sy.paket) {
    const n = say(html, KOK_KAPI);
    kapi('KAPI-SAYFA', n === 1, yol + ': paket-kapisi.js etiketi tam 1 kez olmalı (bulunan ' + n + ')');
    html = html.replace(KOK_KAPI, () => KOK_KAPI_YENI);
  } else {
    const n = kac(html, SAYFA_KANCA);
    kapi('KAPI-SAYFA', n === 1, yol + ': stil.css bağı tam 1 kez olmalı (bulunan ' + n + ')');
    html = html.split(SAYFA_KANCA).join(SAYFA_KANCA + SAYFA_ETIKET);
  }
  /* sayfanın kendi güvenlik politikası (CSP) varsa veri köprüsünün gideceği site eklenir (yanlislarim.html: connect-src 'self' → sitede veri/ 'self'ti) */
  const csp = kac(html, "connect-src 'self'");
  kapi('KAPI-SAYFA', csp <= 1, yol + ": connect-src 'self' en çok 1 kez olmalı (bulunan " + csp + ')');
  html = html.split("connect-src 'self'").join("connect-src 'self' https://tetikte.com");
  for (const id of sy.iosGizle || []) {
    const n = kac(html, 'id="' + id + '"');
    kapi('KAPI-SAYFA', n === 1, yol + ': iPhone gizleme kimliği "' + id + '" tam 1 kez olmalı (bulunan ' + n + ')');
    html = html.split('id="' + id + '"').join('id="' + id + '" data-tt-satis');
  }
  /* satış → uygulamanın Paketler bölümü · hesap → uygulama girişi · soru listesi → uygulama sınav ekranı ·
     uygulamada olmayan site sayfası → siteye (mutlak) · yerel dosyada ?v= sürüm eki atılır (dosya pakette, önbellek kırıcı gereksiz).
     veri/ çekimleri ortak.js'teki fetch köprüsüyle siteden gelir (havuz/deneme/canlı paket taze kalır). */
  html = html.replace(/(satin-al|fiyat)\.html(\?[^"'#\s]*)?/g, 'index.html#paketler')
    .replace(/ogrenci\.html(\?[^"'#\s]*)?(#[a-z-]+)?/g, 'index.html#giris')
    .replace(/sorular\.html(#[a-z]+)?/g, 'index.html')
    .replace(/((?:src|href)=")([a-z0-9-]+\.(?:js|css))\?v=[^"]*"/g, '$1$2"')
    .replace(/href="([a-z0-9-]+\.html)([^"]*)"/g, (m, ad, kuyruk) =>
      UYG_SAYFA.indexOf(ad) >= 0 ? m : 'href="https://tetikte.com/' + ad + kuyruk + '"');
  yaz(yol, html);
  katalog.sayfalar = (katalog.sayfalar || []).concat([yol]);
}
if (SITE_SAYFALARI.length) for (const ek of SITE_EK) { if (var_(ek)) kopyala(ek); else kapi('KAPI-SAYFA', false, ek + ' yok (site sayfası yardımcısı)'); }

/* ---------- 3. ücretsiz vitrin (bilinçli açık) ---------- */
let ucretsizSoru = 0;
for (const yol of VITRIN) {
  if (!var_(yol)) continue;
  let html = oku(yol);
  const bulunan = soruDizisiBul(html);
  kapi('KAPI-UCRETSIZ', !!bulunan, yol + ': SORULAR dizisi okunamadı (kesilemedi)');
  if (bulunan && MUTASYON !== 'ucretsiz') {
    const secilen = dengeliSec(bulunan.dizi, UCRETSIZ_SORU);
    /* JSON içinde "</" kalırsa <script> erken kapanır; "<\/" aynı JSON değerini verir. */
    html = html.slice(0, bulunan.bas) + JSON.stringify(secilen).replace(/<\//g, '<\\/') + html.slice(bulunan.son);
  }
  const sonra = soruDizisiBul(html);
  const adet = sonra ? sonra.dizi.length : -1;
  kapi('KAPI-UCRETSIZ', adet >= 0 && adet <= UCRETSIZ_SORU, yol + ': ücretsiz soru ' + adet + ' > ' + UCRETSIZ_SORU);
  ucretsizSoru += Math.max(adet, 0);
  html = html.split(KAPI_ETIKETI).join('<script src="../../uygulama-kapisi.js"></script><script src="../../ilerleme.js"></script><script src="../../uygulama-kaydir.js"></script>');
  yaz(yol, html);
  const smmm = yol.indexOf('smmm') >= 0;
  /* 26.09 karşılama ekranı: "nasıl öğrettiğimizi" gösteren TEK örnek — bir YANLIŞ şık + tuzağının adı + kural cümlesi.
     Doğru şık harfi konmaz (KAPI-SIZINTI "dogru": arar). Yalnız vitrin (zaten açık) sorusu. */
  if (sonra && !smmm && !katalog.tanitim) {
    const q = sonra.dizi.find((s) => s.tuzak && s.kural && String(s.soru || '').length < 300 &&
      Object.keys(s.tuzak).some((h) => s.tuzak[h] && s.tuzak[h].ad && s.siklar && s.siklar[h]));
    if (q) {
      const h = Object.keys(q.tuzak).find((x) => q.tuzak[x] && q.tuzak[x].ad && q.siklar[x]);
      katalog.tanitim = { d: String(q.ders || ''), s: String(q.soru).replace(/\s+/g, ' ').trim(), h,
        k: String(q.siklar[h]).replace(/\s+/g, ' ').trim().slice(0, 140), tz: String(q.tuzak[h].ad), kural: String(q.kural).replace(/\s+/g, ' ').trim().slice(0, 220) };
    }
  }
  /* 26.09 Cem "ekran kapkara, yalnız yazı": ana ekranda günün sorusunun GERÇEK önizlemesi (kök + şıklar).
     Yalnız vitrin (zaten açık) · DOĞRU ŞIK ve açıklama KONMAZ (KAPI-SIZINTI "dogru": arar). */
  if (sonra) katalog.onizleme[smmm ? 'yeterlilik' : 'sgs'] = sonra.dizi.map((s) => {
    const k = {}; const sk = s.siklar || {};
    ['A', 'B', 'C', 'D', 'E'].forEach((h) => { if (sk[h] != null) k[h] = String(sk[h]).replace(/\s+/g, ' ').trim().slice(0, 120); });
    return { d: String(s.ders || ''), s: String(s.soru || '').replace(/\s+/g, ' ').trim().slice(0, 320), k, p: +s.donem || 0 };
  });
  katalog.ucretsiz.push({ yol, baslik: smmm ? 'SMMM Yeterlilik örnek soruları' : 'SGS örnek soruları',
    sinav: smmm ? 'yeterlilik' : 'sgs', sinavAd: 'ücretsiz', adet: Math.max(adet, 0) });
}

/* ---------- 4. hazırlanıyor: kasaya taşınmamış ders sayfaları (yalnız ad) ---------- */
for (const klasor of ['kaydir/sgs', 'kaydir/smmm']) {
  if (!var_(klasor)) continue;
  for (const ad of fs.readdirSync(path.join(KOK, klasor)).sort()) {
    const yol = klasor + '/' + ad;
    if (!/\.html$/.test(ad) || ad === 'index.html' || kasaSayfalari.indexOf(yol) >= 0) continue;
    if (/^(muhur|kapituru)-/.test(ad)) continue;   // tekrar/tur sayfaları ders değil
    const sinav = sinaviBul(yol);
    katalog.yakinda.push({ baslik: baslikBul(yol), sinav, sinavAd: SINAV_AD[sinav] || '', adet: sayiBul(yol) });
  }
}

/* ---------- 5. ortak betikler + uygulama ekranı ---------- */
let kasaYukle = oku('kasa-yukle.js');
/* 27.12: tek parçalı yama; metin tam 1 kez bulunmazsa site dosyası değişmiştir → KAPI-SESLI, derleme durur */
function tekYama(ad, metin, eski, yeni) {
  const n = metin.split(eski).length - 1;
  kapi('KAPI-SESLI', n === 1, ad + ' yaması tutmadı (' + eski.slice(0, 50) + '…: beklenen 1, bulunan ' + n + ') — dosya değişmiş, hazirla.js güncellenmeli');
  return metin.split(eski).join(yeni);
}
function yamala(ad, eski, yeni) { kasaYukle = tekYama(ad, kasaYukle, eski, yeni); }
const yamaSayisi = kasaYukle.split(KASA_YAMA_ESKI).length - 1;
if (MUTASYON !== 'yama') kasaYukle = kasaYukle.split(KASA_YAMA_ESKI).join(KASA_YAMA_YENI);
/* 09.10: site aynı düğmeyi birden çok yerde kullanabilir (88f4f4bb: "Bu ders paketinde yok" + "paketini güncelle"); yama hepsini
   siler (split/join), kapı yalnız HİÇ bulunmadıysa düşer. Kalıntı metni 5. bölümdeki SATIS_METNI taraması ayrıca yakalar. */
kapi('KAPI-SATIS', yamaSayisi >= 1, 'kasa-yukle.js satın alma düğmesi yaması tutmadı (beklenen ≥1, bulunan ' + yamaSayisi + ') — dosya değişmiş, hazirla.js güncellenmeli');
/* 24.11: 23.11 ders önizlemesi (onizlemeAc) siteye "Paketi al" düğmesi + satin-al bağı ekledi; uygulamada önizleme açılmaz (paket-kapisi
   yerine uygulama-kapisi) ama metin pakette durur → mağaza kuralı için her parça tam 1 kez değiştirilir, tutmazsa KAPI-SATIS. */
[[`KOK + 'satin-al.html?paket=' + (yet ? 'yeterlilik-1' : 'sgs-2027')`, `KOK + 'index.html#paketler'`],
 [`'Paketi al, bütün soruları aç'`, `'Paketler'`],
 [`"Paketi al" o dersi`, `ana düğme o dersi`],
 [`(satin-al ?dersler=`, `(satış sayfası ?dersler=`],
 [`Paketi aldığın anda`, `Paketin açıldığı anda`]].forEach(function (y) {
  const n = kasaYukle.split(y[0]).length - 1;
  kapi('KAPI-SATIS', n === 1, 'kasa-yukle.js önizleme yaması tutmadı (' + y[0].slice(0, 40) + ': beklenen 1, bulunan ' + n + ')');
  kasaYukle = kasaYukle.split(y[0]).join(y[1]);
});
const karmaSayisi = kasaYukle.split(KARMA_YAMA_ESKI).length - 1;
kasaYukle = kasaYukle.split(KARMA_YAMA_ESKI).join(KARMA_YAMA_YENI);
kapi('KAPI-KASA', karmaSayisi === 1, 'kasa-yukle.js karma kancası tutmadı (beklenen 1, bulunan ' + karmaSayisi + ') — cek() imzası değişmiş');
yaz('kasa-yukle.js', kasaYukle);
kopyala('cihaz-kapisi.js');
kopyala('icerik-koruma.js');   /* 09.10 kopya/yazdırma kilidi + telif şeridi; kasa-yukle.js kapı açılınca yükler */
/* bot koruması (Turnstile): sitedekiyle AYNI dosya ve aynı anahtar — sitede açılınca uygulamada da açık olur (26.09) */
kopyala('captcha.js');
kopyala(kutuphane);
/* 27.10 (Cem "önerilerini yap"): Nöbetçi çizerek/sesli çözsün uygulamada da. Ders ve örnek sayfaları ../../cizerek-coz.js ister;
   kopyalanmayınca betik 404 olur, düğme hiç çıkmazdı. Kalem yazısı + herkese açık sesler (ses/cizim, ~2,7 MB) pakete girer.
   Kasa sesleri (KGK, imzalı adres) uygulamada yok: KGK uygulamaya alınmıyor (yukarıda 27.09 notu). */
kopyala('cizerek-coz.js');
/* 27.12 SESLİ DERS (canlı tahta): sitede 17.12'den beri var, uygulamada yoktu. Örnek sorularda ders dosyaları (153 MB) pakete GİRMEZ,
   siteden okunur (CORS açık). Üye dersinde veri soru_dersi_getir'den, ses imzalı adresten gelir (sitedekiyle aynı kapı).
   Uygulamada olmayan iki parça kapatılır: eski biçim ders oynatıcısı (ayrı sayfa) ve örnek sorudaki konu-ogren.js. */
const TAHTA_KOK = 'https://tetikte.com/kaydir/vitrin/tahta/';
let tahta = oku('canli-tahta.js');
tahta = tekYama('canli-tahta.js', tahta, "var KOK = 'tahta/';", "var KOK = '" + TAHTA_KOK + "';");
tahta = tekYama('canli-tahta.js', tahta, "return new URL('kaydir/vitrin/tahta/', document.currentScript ? document.currentScript.src : location.href).href;", "return '" + TAHTA_KOK + "';");
tahta = tekYama('canli-tahta.js', tahta, "if (/\\/vitrin\\/ornek-sgs/.test(location.pathname)) { var ko", "if (false) { var ko");
yaz('canli-tahta.js', tahta);
let soruDersi = oku('soru-dersi.js');
soruDersi = tekYama('soru-dersi.js', soruDersi, 'dugme.__eski = true; dersAc(k, q, dugme, not, sessiz); return;', "dugme.disabled = false; not.textContent = 'Bu dersi şimdilik tetikte.com üzerinden izleyebilirsin.'; return;");
yaz('soru-dersi.js', soruDersi);
/* 27.12 konu sayfalarının kapakları (küçük boy + ders kapakları, ~2,3 MB): sayfa politikası img-src 'self' olduğu için pakette */
let kapakSay = 0;
for (const [klasor, desen] of [['gorsel/konu', /-kucuk\.webp$/], ['gorsel/ders', /\.webp$/]]) {
  if (var_(klasor)) for (const f of fs.readdirSync(path.join(KOK, klasor))) if (desen.test(f)) { kopyala(klasor + '/' + f); kapakSay++; }
}
kapi('KAPI-SAYFA', kapakSay > 0, 'gorsel/konu ve gorsel/ders altında kapak yok — konu sayfaları resimsiz kalır');
kopyala('konu-adi.js');   /* 26.12 konu adının ekranda görünen hâli (ders sayfaları) */
for (const f of ['caveat-600-latin.woff2', 'caveat-600-latin-ext.woff2']) kopyala('kutuphane/' + f);
let sesSay = 0;
if (var_('ses/cizim')) for (const d of fs.readdirSync(path.join(KOK, 'ses', 'cizim'))) {
  for (const f of fs.readdirSync(path.join(KOK, 'ses', 'cizim', d))) { if (/\.mp3$/.test(f)) { kopyala(path.join('ses', 'cizim', d, f)); sesSay++; } }
}
kapi('KAPI-CIZIM', sesSay > 0, 'ses/cizim altında mp3 yok — sesli çizim uygulamada sessiz kalır');
for (const ad of fs.readdirSync(path.join(MOBIL, 'uygulama'))) kopyala(path.join('mobil', 'uygulama', ad), ad);

const paket = JSON.parse(fs.readFileSync(path.join(MOBIL, 'package.json'), 'utf8'));
katalog.surum = paket.version;
/* Mağaza ürünleri: fiyat GÖMÜLMEZ (uygulama mağazadan okur); yalnız kimlik, ad, sınav, ders sayısı. */
const magazaYolu = path.join(MOBIL, 'magaza-urunleri.json');
if (fs.existsSync(magazaYolu)) {
  const m = JSON.parse(fs.readFileSync(magazaYolu, 'utf8'));
  katalog.urunler = (m.urunler || []).map((u) => ({ id: u.id, ad: u.ad, sinav: u.sinav, ders: u.ders }));
  katalog.dersler = m.dersler || {};
  katalog.iosSatis = m.ios_satis === true;   // App Store satış anahtarı (magaza-urunleri.json)
}
/* 02.10 B1: iPhone'da satış kapalıyken web paketi açılmaz — ortak.js'teki değer magaza-urunleri.json'dan yazılır */
const IOS_ISARET = 'var IOS_SATIS = false; /*HAZIRLA:IOS_SATIS*/';
const ortakKaynak = fs.readFileSync(path.join(MOBIL, 'uygulama', 'ortak.js'), 'utf8');
kapi('KAPI-SATIS', ortakKaynak.split(IOS_ISARET).length - 1 === 1, 'ortak.js IOS_SATIS işareti tam 1 kez bulunmalı');
yaz('ortak.js', ortakKaynak.split(IOS_ISARET).join('var IOS_SATIS = ' + (katalog.iosSatis === true) + '; /*HAZIRLA:IOS_SATIS*/'));
katalog.derleme = process.env.TT_DERLEME || new Date().toISOString().slice(0, 10);
yaz('katalog.js', '/* hazirla.js üretir, elle düzenlenmez */\nwindow.TT_KATALOG=' + JSON.stringify(katalog) + ';\n');

/* ---------- 6. tüm çıktı taraması: sızıntı + satış ---------- */
function dolas(k) {
  return fs.readdirSync(k, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? dolas(path.join(k, d.name)) : [path.join(k, d.name)]);
}
let taranan = 0, bayt = 0;
for (const tam of dolas(CIKTI)) {
  const goreli = path.relative(CIKTI, tam).split(path.sep).join('/');
  bayt += fs.statSync(tam).size;
  if (!/\.(html|js|css|json)$/.test(goreli)) continue;
  taranan++;
  const metin = fs.readFileSync(tam, 'utf8');
  const vitrin = VITRIN.indexOf(goreli) >= 0;
  if (!vitrin) {
    kapi('KAPI-SIZINTI', say(metin, /"dogru":/g) === 0, goreli + ': "dogru": alanı var (soru cevabı sızıyor)');
    kapi('KAPI-SIZINTI', say(metin, /const SORULAR=\[/g) === 0, goreli + ': gömülü SORULAR dizisi var');
    kapi('KAPI-SATIS', !SATIS_METNI.test(metin), goreli + ': satış düğmesi metni var (' + (metin.match(SATIS_METNI) || [''])[0] + ')');
  }
  if (/\.(html|js)$/.test(goreli)) {
    const eslesen = (metin.match(new RegExp('["\'/]' + SATIS_BAG.source, 'gi')) || []);
    kapi('KAPI-SATIS', eslesen.length === 0, goreli + ': satış sayfasına bağ (' + eslesen.slice(0, 3).join(', ') + ')');
  }
}

/* ---------- 7. sonuç ---------- */
const ozet = 'paket sayfası ' + katalog.paket.length + ' · ücretsiz ' + katalog.ucretsiz.length + ' sayfa/' + ucretsizSoru +
  ' soru · hazırlanıyor ' + katalog.yakinda.length + ' · taranan ' + taranan + ' dosya · ' + (bayt / 1048576).toFixed(1) + ' MB';
if (hatalar.length) {
  fs.rmSync(CIKTI, { recursive: true, force: true });
  console.log('HAZIRLA: KIRMIZI — ' + hatalar.length + ' ihlal, www silindi');
  hatalar.forEach((h) => console.log('  - ' + h));
  process.exit(1);
}
console.log('HAZIRLA: YESIL — ' + ozet + (MUTASYON ? ' · MUTASYON=' + MUTASYON : ''));
