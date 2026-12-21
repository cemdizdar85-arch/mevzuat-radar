#!/usr/bin/env node
/* ============================================================================
 *  SGS KONU HAVUZU — Staja Giriş için ders → konu → soru (konu.html / konular.html ?sinav=sgs)   20.12.2026
 *  Cem 20.12: "bitirme sınavı gibi sgs aynı şekilde konu konu ders ders ayırıp yapar mıyız" → "Evet, başla" (1. adım:
 *  kartlı 11 ders). Model yok, bedel 0. Yerel veri kasası gerekir (git'e girmeyen kart dosyaları).
 *
 *  KONU  = SGS konu kartı ailesi (241 kart, _yerel-veri-kasasi/kart/sgs-<ders>-<aile>-kart.md). Ad: arac/sgs-konu-adlari.json,
 *          yoksa kart başlığının ilk parçası.
 *  SORU  → konu: Finansal Muhasebe = site-kart-kiyas/sgs/karsilastirma-fm-<aile>.json (Kasım kıyası) · Borçlar =
 *          karsilastirma-borclar.json + SONUC-borclar-site-kart.json "başka kart" düzeltmesi · öteki 9 ders =
 *          SITE-KONU-ESLE-1812.json yalnız durum "EŞLEŞTİ" (betik eşlemesi; BELİRSİZ / EŞLEŞMEDİ / KARTSIZ AİLE ALINMAZ).
 *          Yalnız bugün sitede (paket_soru sinav=sgs) duran soru alınır.
 *  KANIT = kartın çıkmış soru dilimi (kart-kaynak/sgs-defter/dilim-<ders>-<aile>.txt) "### YYYY/N S##" başlıkları,
 *          2016/1 ve sonrası (soru metniyle okunmuş defter; etiket sayımı değil).
 *  🚫 GÖRMEZ: betik eşlemesi okunarak doğrulanmadı (TAHMİN; kart ailesi düzeyinde) · BELİRSİZ 545 soru konu sayfasında yok ·
 *     kartsız 4 ders (Matematik, Yabancı Dil, Türkçe, Atatürk İlkeleri — Cem 19.12 kart istemedi) bu sürümde yok.
 *  ÇIKTI: veri/deneme/sgs-ders-havuz.json · veri/deneme/sgs-konu-kanit.json
 *  Kullanım: node arac/sgs-konu-havuz.js      (SUPABASE_SERVICE_KEY ortamda: canlı soru listesi; yoksa SITE-SGS-DIZIN-1812.json)
 * ==========================================================================*/
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..');
const KASA = process.env.TT_KASA || 'C:/Users/cemdi/OneDrive/Masaüstü/mevzuat işi/_yerel-veri-kasasi';
const KIY = path.join(KASA, 'site-kart-kiyas/sgs'), KART = path.join(KASA, 'kart'), DIL = path.join(KASA, 'kart-kaynak/sgs-defter');
const DERS = { fm: 'Finansal Muhasebe', borclar: 'Borçlar Hukuku', denetim: 'Denetim', ekonomi: 'Ekonomi', issg: 'İş ve Sosyal Güvenlik Hukuku',
  maliye: 'Maliye', maliyet: 'Maliyet Muhasebesi', meslek: 'Meslek Hukuku', mta: 'Mali Tablolar Analizi', ticaret: 'Ticaret Hukuku', vergi: 'Vergi Hukuku' };
const PENCERE = 2016;
const AD = JSON.parse(fs.readFileSync(path.join(__dirname, 'sgs-konu-adlari.json'), 'utf8'));

async function siteSorulari() {
  const K = process.env.SUPABASE_SERVICE_KEY, U = (process.env.SUPABASE_URL || 'https://bjrleanjpyujtajmazxn.supabase.co') + '/rest/v1/';
  if (K) {
    let all = [];
    for (let o = 0; ; o += 1000) {
      const r = await (await fetch(U + 'paket_soru?select=id,ders,sayfa&sinav=eq.sgs&order=id&offset=' + o + '&limit=1000', { headers: { apikey: K, Authorization: 'Bearer ' + K } })).json();
      if (!Array.isArray(r)) throw new Error('paket_soru okunamadı');
      all = all.concat(r); if (r.length < 1000) break;
    }
    return { kaynak: 'paket_soru (canlı)', liste: all };
  }
  const d = JSON.parse(fs.readFileSync(path.join(KIY, 'SITE-SGS-DIZIN-1812.json'), 'utf8'));
  return { kaynak: 'SITE-SGS-DIZIN-1812.json', liste: d.sorular || d };
}

(async () => {
  const site = await siteSorulari(), SITE = {};
  site.liste.forEach(x => { SITE[x.id] = x; });
  /* kartlar */
  const kartlar = fs.readdirSync(KART).map(f => f.match(/^sgs-([a-z]+)-(.*)-kart\.md$/)).filter(m => m && DERS[m[1]]);
  const KONU = {};   // ders|aile → {ad, kanit:[[dönem, no]]}
  kartlar.forEach(m => {
    const anah = m[1] + '|' + m[2];
    let ad = AD[anah];
    if (!ad) { ad = fs.readFileSync(path.join(KART, m[0]), 'utf8').split('\n')[0].replace(/^# KONU KARTI:\s*/, '').split(/ — | \(|: /)[0].trim(); }
    const kanit = [], gor = {}, df = path.join(DIL, 'dilim-' + m[1] + '-' + m[2] + '.txt');
    if (fs.existsSync(df)) for (const x of fs.readFileSync(df, 'utf8').matchAll(/^### (\d{4})\/(\d) S ?(\d+)/gm)) {
      const d = x[1] + '/' + x[2], k = d + ' ' + x[3]; if (+x[1] < PENCERE || gor[k]) continue; gor[k] = 1; kanit.push([d, x[3]]);
    }
    kanit.sort((a, b) => b[0].localeCompare(a[0], 'tr', { numeric: true }) || (+a[1] - +b[1]));
    KONU[anah] = { ders: m[1], aile: m[2], ad: ad, kanit: kanit, ids: new Set() };
  });
  /* soru → aile */
  const ata = (ders, aile, id, neden) => { const k = KONU[ders + '|' + aile]; if (!k) { SAY.kartyok++; return; } if (!SITE[id]) { SAY.sitedeyok++; return; } k.ids.add(id); };
  const SAY = { kartyok: 0, sitedeyok: 0 };
  fs.readdirSync(KIY).filter(f => /^karsilastirma-fm-.*\.json$/.test(f)).forEach(f => {
    const aile = f.replace(/^karsilastirma-fm-|\.json$/g, ''); (JSON.parse(fs.readFileSync(path.join(KIY, f), 'utf8')).sorular || []).forEach(s => ata('fm', aile, s.id));
  });
  const bor = JSON.parse(fs.readFileSync(path.join(KIY, 'karsilastirma-borclar.json'), 'utf8')).sorular || [], borYeni = {};
  ((JSON.parse(fs.readFileSync(path.join(KIY, 'SONUC-borclar-site-kart.json'), 'utf8')).liste || {}).baska || []).forEach(t => { const m = String(t).match(/^(\S+)\s*→\s*([a-z0-9-]+)/); if (m) borYeni[m[1]] = m[2]; });
  bor.forEach(s => ata('borclar', borYeni[s.id] || s.aile, s.id));
  const es = JSON.parse(fs.readFileSync(path.join(KIY, 'SITE-KONU-ESLE-1812.json'), 'utf8')).esle;
  Object.keys(es).forEach(d => Object.values(es[d]).forEach(x => { if (x.durum === 'EŞLEŞTİ') (x.ids || []).forEach(id => ata(d, x.aile, id)); }));
  /* aynı soru iki konuya düştüyse: ilk atama kalır */
  const goruldu = {}; let cift = 0;
  Object.values(KONU).forEach(k => { [...k.ids].forEach(id => { if (goruldu[id]) { k.ids.delete(id); cift++; } else goruldu[id] = 1; }); });
  /* çıktı */
  const havuz = { uretim: new Date().toISOString().slice(0, 16).replace('T', ' '), uretici: 'arac/sgs-konu-havuz.js',
    not: 'Staja Giriş konu havuzu: ders → konu (SGS konu kartı ailesi) → sorular [kimlik, konular[] sırası, 0]. Metin/cevap YOK. Eşleme betikle (kart ailesi), okunarak doğrulanmadı.', dersler: {} };
  const kanit = { uretim: havuz.uretim, uretici: havuz.uretici, not: 'Konu başına çıkmış soru: kartın çıkmış soru defterinden (dönem, soru no), ' + PENCERE + '/1 ve sonrası.', pencere: PENCERE + '/1', dersler: {} };
  const ozet = [];
  Object.keys(DERS).forEach(dk => {
    const ad = DERS[dk], L = Object.values(KONU).filter(k => k.ders === dk && k.ids.size);
    if (!L.length) return;
    L.sort((a, b) => new Set(b.kanit.map(x => x[0])).size - new Set(a.kanit.map(x => x[0])).size || b.ids.size - a.ids.size);
    const sayfa = (SITE[[...L[0].ids][0]] || {}).sayfa || '';
    const sorular = []; L.forEach((k, i) => [...k.ids].sort().forEach(id => sorular.push([id, i, 0])));
    havuz.dersler[ad] = { sayfa: String(sayfa).replace(/^\.?\//, ''), soru: sorular.length, konular: L.map(k => k.ad), sorular: sorular };
    kanit.dersler[ad] = {}; L.forEach(k => { kanit.dersler[ad][k.ad] = k.kanit; });
    ozet.push(ad + ': ' + L.length + ' konu · ' + sorular.length + ' soru');
  });
  fs.writeFileSync(path.join(KOK, 'veri/deneme/sgs-ders-havuz.json'), JSON.stringify(havuz));
  fs.writeFileSync(path.join(KOK, 'veri/deneme/sgs-konu-kanit.json'), JSON.stringify(kanit));
  console.log('site kaynağı:', site.kaynak, '·', site.liste.length, 'SGS sorusu');
  console.log(ozet.join('\n'));
  console.log('toplam soru', Object.values(havuz.dersler).reduce((t, d) => t + d.soru, 0), '· kartı bulunmayan atama', SAY.kartyok, '· sitede olmayan', SAY.sitedeyok, '· iki konuya düşen (ilki kaldı)', cift);
})().catch(e => { console.error(e.message); process.exit(1); });
