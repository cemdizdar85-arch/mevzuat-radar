#!/usr/bin/env node
/* arac/konu-esleme-denetimi.js — 26.12.2026 · Cem: "nakit akış tablosu seçtim nakit oranı geldi … böyle hata istemiyorum"
 * Konu listesindeki her sorunun yeri OKUNMUŞ eşlemeyle aynı mı?  SGS: veri/sinav/sgs-soru-konu.json · Yeterlilik: smmm-banka-esleme.json konular[0].
 *   KIRMIZI: listedeki yer okunmuş yerden farklı · okunmamış soru bir konuda duruyor.   SARI: sitede okunmamış soru (konusuz bekler).
 * Kullanım: node arac/konu-esleme-denetimi.js [--duzelt]   (--duzelt: smmm-ders-havuz.json konu sıraları okunmuş eşlemeden yeniden yazılır; soru sırası değişmez.
 *   SGS dosyası arac/sgs-konu-havuz.js ile üretilir.)
 * 🚫 GÖRMEZ: okumanın kendi hatası · iki konuya da uyan sorunun öteki konusu. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const KOK = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8').replace(/^\ufeff/, ''));
const HF = 'veri/deneme/smmm-ders-havuz.json', HB = J(HF), es = J('veri/sinav/smmm-banka-esleme.json').sorular;
const konu = id => (es[id] && es[id].konular && es[id].konular[0]) || '';
if (process.argv.includes('--duzelt')) {
  for (const d in HB.dersler) { const H = HB.dersler[d], ad = H.sorular.map(s => konu(s[0])), L = [...new Set(ad)]; H.konular = L; H.sorular.forEach((s, i) => { s[1] = L.indexOf(ad[i]); }); }
  HB.surum = crypto.createHash('sha1').update(JSON.stringify(HB.dersler)).digest('hex').slice(0, 10);
  fs.writeFileSync(path.join(KOK, HF), JSON.stringify(HB) + '\n'); console.log('smmm-ders-havuz.json konu sıraları yazıldı');
}
let kirmizi = 0, sari = 0; const yaz = (r, t) => { if (r) { kirmizi++; if (kirmizi <= 20) console.log('KIRMIZI ' + t); } };
for (const d in HB.dersler) { const H = HB.dersler[d]; H.sorular.forEach(s => { const a = H.konular[s[1]] || ''; yaz(a !== konu(s[0]), 'Yeterlilik ' + d + ' ' + s[0] + ': listede "' + a + '", okunan "' + konu(s[0]) + '"'); if (!es[s[0]]) sari++; }); }
const HS = J('veri/deneme/sgs-ders-havuz.json').dersler, OK = J('veri/sinav/sgs-soru-konu.json').sorular, grup = {};
for (const d in HS) HS[d].sorular.forEach(s => { const a = OK[s[0]], g = d + '|' + s[1]; yaz(!a, 'SGS ' + d + ' ' + s[0] + ': okunmamış soru "' + HS[d].konular[s[1]] + '" konusunda'); if (a) { grup[g] = grup[g] || a; yaz(grup[g] !== a, 'SGS ' + d + ' ' + s[0] + ': okunan ' + a + ', konunun öbür soruları ' + grup[g]); } });
console.log((kirmizi ? 'KIRMIZI ' + kirmizi : 'TEMİZ') + ' · Yeterlilikte okunmamış (konusuz) soru ' + sari); process.exit(kirmizi ? 1 : 0);
