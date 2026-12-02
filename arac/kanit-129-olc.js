#!/usr/bin/env node
/* KANIT SAYFASI ÖLÇÜMÜ (02.12.2026) — yeterlilik-28-kasim-2026-129.html'in düğmelerinin HEPSİ (örneklem değil) doğru soruyu açıyor mu.
 * arac/kanit-84-olc.js'in eşi. Anonim anahtarla (ziyaretçinin yolu) rpc/kanit_sorusu, liste 'smmm-2026-3', n = ders × 100 + soru no:
 * dönen id = kanit-129.json'daki id; soru + 5 şık + doğru şık + açıklama (sade ya da hap). Ayrıca: bizde olmayan 31 numara,
 * düzeltme bekleyen Meslek 13 (713) ve uydurma numaralar KAPALI · SGS listesi (54) hâlâ açık · anon paket_soru'yu okuyamıyor.
 * Bir koşu ≈170 çağrı; IP sınırı 3.000 / 10 dk.
 * Kullanım: node arac/kanit-129-olc.js [kanit-129.json]  (varsayılan ../_yerel-veri-kasasi/smmm-2026-3-eslesme/kanit-129.json)
 * Ekrana soru metni basılmaz; yalnız numara, kimlik, sonuç. */
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..');
const SB = 'https://bjrleanjpyujtajmazxn.supabase.co', KEY = 'sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg';
const L = JSON.parse(fs.readFileSync(process.argv[2] || path.join(KOK, '..', '_yerel-veri-kasasi', 'smmm-2026-3-eslesme', 'kanit-129.json'), 'utf8'));
const html = fs.readFileSync(path.join(KOK, 'yeterlilik-28-kasim-2026-129.html'), 'utf8');
const H = { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY };
const rpc = (n, liste) => fetch(SB + '/rest/v1/rpc/kanit_sorusu', { method: 'POST', headers: H, body: JSON.stringify({ p_liste: liste || 'smmm-2026-3', p_n: n }) }).then(r => r.json());
(async () => {
  const sayfaN = [...new Set([...html.matchAll(/data-n="(\d+)"/g)].map(m => +m[1]))].sort((a, b) => a - b);
  const bek = new Map(L.filter(x => x.id).map(x => [x.n, x.id]));
  let ok = 0; const hata = [];
  if (sayfaN.length !== bek.size) hata.push('sayfada ' + sayfaN.length + ' ayrı numara (' + bek.size + ' bekleniyordu)');
  for (const n of sayfaN) {
    const v = await rpc(n), sorun = [];
    if (!bek.has(n)) sorun.push('listede yok');
    if (v.hata) sorun.push('hata ' + v.hata);
    else {
      if (v.id !== bek.get(n)) sorun.push('id ' + v.id + ' ≠ ' + bek.get(n));
      if (!v.soru) sorun.push('soru boş');
      if (Object.keys(v.siklar || {}).length !== 5) sorun.push('şık ' + Object.keys(v.siklar || {}).length);
      if (!v.dogru || !(v.siklar || {})[v.dogru]) sorun.push('doğru şık yok');
      if (!v.aciklama && !v.hap) sorun.push('açıklama ve hap boş');
    }
    if (sorun.length) hata.push(Math.floor(n / 100) + '/' + (n % 100) + ': ' + sorun.join(', ')); else ok++;
  }
  const dis = []; for (let d = 1; d <= 8; d++) for (let i = 1; i <= 20; i++) { const n = d * 100 + i; if (!bek.has(n)) dis.push(n); }
  let kapali = 0; const acilan = [];
  for (const n of [...dis, 0, 1, 100, 821, 900]) { const v = await rpc(n); if (v.hata === 'listede yok') kapali++; else acilan.push(n + (v.hata ? '(' + v.hata + ')' : '')); }
  const sgs = await rpc(54, 'sgs-2026-3');
  const ps = await fetch(SB + '/rest/v1/paket_soru?select=id&limit=1', { headers: H }); const psG = ps.ok ? await ps.json() : [];
  console.log('KANIT 129 ÖLÇÜMÜ ' + new Date().toISOString());
  console.log('  sayfadaki düğme numarası: ' + sayfaN.length + ' · doğru soruyu açan: ' + ok + ' / ' + bek.size);
  console.log('  liste dışı numara kapalı: ' + kapali + ' / ' + (dis.length + 5) + ' (bizde olmayan 31 + düzeltme bekleyen 713 + 5 uydurma)' + (acilan.length ? ' · AÇILAN: ' + acilan.join(',') : ''));
  console.log('  SGS 84 listesi (54): ' + (sgs.id ? 'açık' : 'KAPALI ' + JSON.stringify(sgs)));
  console.log('  anon paket_soru okuması: HTTP ' + ps.status + ' · ' + (Array.isArray(psG) ? psG.length : '?') + ' satır');
  if ([...hata, ...acilan].some(x => /cok fazla istek/.test(x))) console.log('  ⚠ IP sınırına takıldı — 10 dakika sonra yeniden koş; bu koşu ÖLÇÜLEMEDİ sayılır');
  hata.forEach(h => console.log('  ✗ ' + h));
  const gecti = ok === bek.size && sayfaN.length === bek.size && !acilan.length && !!sgs.id && !(Array.isArray(psG) && psG.length);
  console.log(gecti ? 'SONUÇ: GEÇTİ' : 'SONUÇ: KALDI'); process.exit(gecti ? 0 : 1);
})();
