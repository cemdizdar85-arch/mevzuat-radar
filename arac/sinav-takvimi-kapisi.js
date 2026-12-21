#!/usr/bin/env node
/* KAPI-ST SINAV TAKVİMİ (21.12.2026, site kolu; Cem "Sunucu tabanını sınav tarihine bağlamak. bunu yapalım").
 *
 * Sınav günü dört yerde yazılı: fiyat-motoru.js SINAVLAR (site sözü, satın alma ekranı) · veritabanı public.sinav_takvimi
 * (radar-app/sql/*.sql göçleriyle; ödeme anında erişim tabanı) · yonetim.html SINAV_GUNU (havale onayının önerdiği bitiş) ·
 * seviye-testi.html SINAV_GUNU. 21.12'de site 2027'ye geçerken sunucu 28.11.2026'da kalmıştı → 12 üyenin erişimi sınavdan
 * önce bitiyordu. Bu kapı: SINAVLAR'daki her GELECEK sınav günü göçlerde sinav_takvimi'ne yazılmış mı, iki sayfa kopyası
 * SINAVLAR ile aynı mı. Biri değilse KIRMIZI.
 *
 * Kullanım: node arac/sinav-takvimi-kapisi.js            (gerçek depo)
 *           node arac/sinav-takvimi-kapisi.js --sinav    (öz-sınav)
 *           node arac/sinav-takvimi-kapisi.js --mutasyon (her kural bozulunca öz-sınav KIRMIZI mı)
 * 🚫 GÖRMEZ: göçün canlıda uygulanıp uygulanmadığı (sql-uygula.yml + _goc_kutugu) · göçle sonradan SİLİNEN satır ·
 *    tarihin resmî takvimle doğruluğu (kaynak elle okunur) · mobil magaza-dogrula.ts (mobil/magaza-sinavi.js C2 ölçer) ·
 *    KGK (SINAVLAR'da yok).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const DEPO = path.resolve(__dirname, '..');
const MUT = process.env.ST_MUTASYON || '';

/* sql metinlerinden sinav_takvimi'ne eklenen (sinav, tarih) çiftleri */
function sqlTarihleri(metinler) {
  const set = new Set();
  for (const m of metinler) {
    const re = /insert\s+into\s+public\.sinav_takvimi[\s\S]*?;/gi;
    let blok;
    while ((blok = re.exec(m))) {
      const sat = /\(\s*'(sgs|yeterlilik|kgk)'\s*,\s*date\s+'(\d{4}-\d{2}-\d{2})'/g;
      let x;
      while ((x = sat.exec(blok[0]))) set.add(x[1] + '|' + x[2]);
    }
  }
  return set;
}

/* sayfadaki SINAV_GUNU kopyası: {sgs:'..', yeterlilik:'..'} ya da YET?'..':'..' biçimi */
function sayfaKopyasi(metin) {
  let m = /SINAV_GUNU\s*=\s*\{\s*sgs\s*:\s*'(\d{4}-\d{2}-\d{2})'\s*,\s*yeterlilik\s*:\s*'(\d{4}-\d{2}-\d{2})'/.exec(metin);
  if (m) return { sgs: m[1], yeterlilik: m[2] };
  m = /SINAV_GUNU\s*=\s*YET\s*\?\s*'(\d{4}-\d{2}-\d{2})'\s*:\s*'(\d{4}-\d{2}-\d{2})'/.exec(metin);
  if (m) return { yeterlilik: m[1], sgs: m[2] };
  return null;
}

function denetle(sinavlar, sqlSet, kopyalar, bugun) {
  const bulgu = [];
  if (!Array.isArray(sinavlar) || !sinavlar.length) { bulgu.push('KOR: SINAVLAR okunamadı'); return bulgu; }
  for (const s of sinavlar) {
    if (!s.tarih) continue;
    if (MUT !== 'gecmis' && s.tarih < bugun) continue;            /* geçmiş sınav: sunucu tabanı için anlamsız */
    if (MUT !== 'sql' && !sqlSet.has(s.anahtar + '|' + s.tarih))
      bulgu.push('SQL-YOK: ' + s.anahtar + ' ' + s.tarih + ' fiyat-motoru.js SINAVLAR\'da var, hiçbir göç sinav_takvimi\'ne yazmıyor');
  }
  for (const [ad, k] of Object.entries(kopyalar)) {
    if (!k) { if (MUT !== 'kor') bulgu.push('KOR: ' + ad + ' SINAV_GUNU okunamadı'); continue; }
    for (const s of sinavlar) {
      if (MUT !== 'kopya' && k[s.anahtar] !== undefined && k[s.anahtar] !== s.tarih)
        bulgu.push('KOPYA: ' + ad + ' ' + s.anahtar + ' = ' + k[s.anahtar] + ', SINAVLAR = ' + s.tarih);
    }
  }
  return bulgu;
}

function gercekDepo() {
  const fm = fs.readFileSync(path.join(DEPO, 'fiyat-motoru.js'), 'utf8');
  const E = { window: {}, document: undefined, console };
  vm.createContext(E);
  vm.runInContext(fm + '\n;this.__S = SINAVLAR;', E);
  const sqlDir = path.join(DEPO, 'radar-app', 'sql');
  const metinler = fs.readdirSync(sqlDir).filter((f) => /\.sql$/.test(f) && !/^TASLAK-/.test(f))
    .map((f) => fs.readFileSync(path.join(sqlDir, f), 'utf8'));
  const kopyalar = {};
  for (const f of ['yonetim.html', 'seviye-testi.html'])
    kopyalar[f] = sayfaKopyasi(fs.readFileSync(path.join(DEPO, f), 'utf8'));
  const bugun = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  const sinavlar = E.__S.map((s) => ({ anahtar: s.anahtar, tarih: s.tarih }));
  const bulgu = denetle(sinavlar, sqlTarihleri(metinler), kopyalar, bugun);
  console.log('KAPI-ST: SINAVLAR ' + sinavlar.map((s) => s.anahtar + ' ' + s.tarih).join(' · ') +
    ' · göçlerde ' + sqlTarihleri(metinler).size + ' satır · kopya ' + Object.keys(kopyalar).length);
  bulgu.forEach((b) => console.log('  ✗ ' + b));
  console.log(bulgu.length ? 'KAPI-ST KIRMIZI: ' + bulgu.length + ' bulgu' : 'KAPI-ST YEŞİL');
  process.exit(bulgu.length ? 1 : 0);
}

function ozSinav() {
  let gecen = 0, toplam = 0;
  const t = (ad, kosul) => { toplam++; if (kosul) gecen++; console.log((kosul ? '  ✓ ' : '  ✗ ') + ad); };
  const S = [{ anahtar: 'sgs', tarih: '2027-04-03' }, { anahtar: 'yeterlilik', tarih: '2027-03-20' }];
  const sql = sqlTarihleri([
    "insert into public.sinav_takvimi (sinav, tarih, kaynak) values\n ('yeterlilik', date '2027-03-20', 'x'),\n ('sgs', date '2027-04-03', 'y')\non conflict do nothing;",
    "insert into public.baska_tablo values ('sgs', date '2027-07-17');"]);
  const iyi = { 'yonetim.html': { sgs: '2027-04-03', yeterlilik: '2027-03-20' }, 'seviye-testi.html': { yeterlilik: '2027-03-20', sgs: '2027-04-03' } };
  const B = '2026-12-21';
  t('1 her şey aynı → bulgu yok', denetle(S, sql, iyi, B).length === 0);
  t('2 göçte olmayan sınav günü → SQL-YOK',
    denetle([{ anahtar: 'sgs', tarih: '2027-07-17' }, S[1]], sql, { 'yonetim.html': { sgs: '2027-07-17', yeterlilik: '2027-03-20' } }, B).some((b) => /^SQL-YOK: sgs 2027-07-17/.test(b)));
  t('3 başka tabloya yazılan tarih sayılmaz', !sql.has('sgs|2027-07-17'));
  t('4 yönetim kopyası farklı → KOPYA',
    denetle(S, sql, { 'yonetim.html': { sgs: '2026-11-21', yeterlilik: '2027-03-20' } }, B).some((b) => /^KOPYA: yonetim\.html sgs/.test(b)));
  t('5 kopya okunamadı → KOR', denetle(S, sql, { 'seviye-testi.html': null }, B).some((b) => /^KOR: seviye/.test(b)));
  t('6 geçmiş sınav göçte yoksa sorun değil',
    denetle([{ anahtar: 'yeterlilik', tarih: '2026-11-28' }], new Set(), {}, B).length === 0);
  t('7 SINAVLAR boş → KOR', denetle([], sql, iyi, B).some((b) => /^KOR: SINAVLAR/.test(b)));
  t('8 sayfa biçimleri okunuyor',
    JSON.stringify(sayfaKopyasi("var SINAV_GUNU={ sgs:'2027-04-03', yeterlilik:'2027-03-20' };")) === '{"sgs":"2027-04-03","yeterlilik":"2027-03-20"}' &&
    JSON.stringify(sayfaKopyasi("SINAV_GUNU=YET?'2027-03-20':'2027-04-03'")) === '{"yeterlilik":"2027-03-20","sgs":"2027-04-03"}');
  console.log('KAPI-ST öz-sınav: ' + gecen + '/' + toplam);
  process.exit(gecen === toplam ? 0 : 1);
}

if (process.argv.includes('--mutasyon')) {
  const M = ['sql', 'kopya', 'kor', 'gecmis'];
  let tutan = 0;
  for (const ad of M) {
    const r = spawnSync(process.execPath, [__filename, '--sinav'], { env: Object.assign({}, process.env, { ST_MUTASYON: ad }), encoding: 'utf8' });
    const dustu = r.status !== 0; if (dustu) tutan++;
    console.log('  mutasyon ' + ad.padEnd(7) + (dustu ? 'KIRMIZI (doğru)' : 'YEŞİL (YANLIŞ — sınav bu kuralı ölçmüyor)'));
  }
  console.log('MUTASYON: ' + tutan + '/' + M.length + ' → KIRMIZI');
  process.exit(tutan === M.length ? 0 : 1);
} else if (process.argv.includes('--sinav')) ozSinav();
else gercekDepo();
