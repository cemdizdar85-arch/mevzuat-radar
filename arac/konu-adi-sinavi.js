/* konu-adi-sinavi.js — konu-adi.js öz-sınavı (26.12.2026). --mutasyon: düzeltme listesi boşaltılınca KIRMIZI olmalı. */
const fs = require('fs'), path = require('path');
let k = fs.readFileSync(path.join(__dirname, '..', 'konu-adi.js'), 'utf8');
if (process.argv.includes('--mutasyon')) k = k.replace('K[harfsiz(k)] = k;', '');
const w = {}; new Function('window', k)(w);
const V = [['denklem cozme', 'Denklem çözme'], ['kumeler ve sayma', 'Kümeler ve sayma'], ['maliyet yontemleri', 'Maliyet yöntemleri'],
  ['cümle ogeleri', 'Cümle ögeleri'], ['is-lm açık ekonomi', 'IS-LM açık ekonomi'], ['is kazası sigortası', 'İş kazası sigortası'],
  ['tsrs is modeli tanımı', 'TSRS iş modeli tanımı'], ['ic kontrol unsurlari', 'İç kontrol unsurları'], ['bobi frs stok', 'BOBİ FRS stok'],
  ['i. dünya savaşı', 'I. dünya savaşı'], ['ii. abdülhamit dönemi', 'II. abdülhamit dönemi'], ['İş sözleşmesi türleri', 'İş sözleşmesi türleri'],
  ['Du Pont analizi', 'Du Pont analizi'], ['brüt satış kâri', 'Brüt satış kârı'], ['relative clause', 'Relative clause'], ['tms 38 ar-ge', 'TMS 38 ar-ge'], ['', '']];
let hata = 0;
V.forEach(([a, b]) => { const c = w.ttKonuAdi(a); if (c !== b) { hata++; console.log('KIRMIZI', JSON.stringify(a), '→', c, '(beklenen', b + ')'); } });
console.log(hata ? 'KIRMIZI ' + hata : 'YEŞİL ' + V.length + '/' + V.length); process.exit(hata ? 1 : 0);
