'use strict';
// SGS KONU DERSİ ↔ SİTE KONUSU (26.12.2026) — Yeterlilik'teki arac/konu-dersi-esle.js'in Staja Giriş karşılığı.
//
//   node arac/sgs-konu-dersi-esle.js        (SUPABASE_SERVICE_KEY ortamda; yalnız OKUR)
//     → <kasa>/konu-dersi/yazili/_tahta/konu2512/site-esle-sgs.json          konu kodu → { sayfalar, konular, bolumler } (yükleyici okur)
//     → <kasa>/konu-dersi/yazili/_tahta/konu2512/site-esle-sgs-olcum.json    ölçüm + belirsizler
//     → veri/deneme/sgs-konu-dersi.json   herkese açık liste: YALNIZ bugün yayında olan dersler (kimlik, ad, süre; ders metni YOK)
//
// Nasıl eşlenir: ad ile değil, soru kimliğiyle. Sitedeki konunun (sgs-ders-havuz) soruları hangi konu kartına bağlıysa (site-kart-kiyas:
// karsilastirma-fm-*, karsilastirma-borclar, SITE-KONU-ESLE-1812 — havuzu kuran bağ) oy oraya gider; en çok oyu alan kartın dersi konunun
// dersidir. İkinci, ayrı ölçü: hakemin aynı soruyu denetlerken açtığı kart (DURUM-2512.json). İkisi ayrışırsa konu "belirsiz" listesine yazılır,
// ders yine birinci bağdan gelir (konunun sayfadaki adı ve sınav sayısı da o karttan geliyor).
// Yayında sayılma: konunun BÜTÜN bölümleri konu_dersi tablosunda (id 'konu/sgs-<bölüm>') duruyorsa. Eksikse konu listeye hiç girmez → düğme çıkmaz.
// ek: dersi yayında olan ama sitede sorusu bulunmayan konu; sayfada soru düğmesi olmadan görünür (acik-dersler.js TT_SGS_EK).
// 🚫 GÖRMEZ: sesin içeriği · kart bağı yanlışsa ders de yanlış konuya düşer (belirsiz listesi bunun için).
const fs = require('fs'), path = require('path');
const DEPO = path.join(__dirname, '..');
const KASA = process.env.TT_KASA || 'C:/Users/cemdi/OneDrive/Masaüstü/mevzuat işi/_yerel-veri-kasasi';
const T = path.join(KASA, 'konu-dersi/yazili/_tahta'), KIY = path.join(KASA, 'site-kart-kiyas/sgs'), DIL = path.join(KASA, 'kart-kaynak/sgs-defter');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const K = process.env.SUPABASE_SERVICE_KEY, U = (process.env.SUPABASE_URL || 'https://bjrleanjpyujtajmazxn.supabase.co') + '/rest/v1/';
// önceden yazılmış beşer bölümlük dersler: konunun yerine geçer (tam) ya da araya girer (kod → [kaçıncı bölümden sonra, ad])
const TAM = { fm07: 'gelir', maliyet01: 'maliyet' }, ARA = { borclar01: [1, 'duvar'], vergi01: [10, 'zarar'] };
const PENCERE = 2016;

function say(ad) { let n = 0; while (fs.existsSync(path.join(T, 'k-' + ad + '-' + (n + 1) + '.js'))) n++; return Array.from({ length: n }, (_, i) => ad + '-' + (i + 1)); }
function bolumler(kod) {
  if (TAM[kod]) return say(TAM[kod]);
  const L = say(kod), a = ARA[kod]; if (!a || !L.length) return L;
  return L.slice(0, a[0]).concat(say(a[1]), L.slice(a[0]));
}
async function oku(yol) {
  let all = [];
  for (let o = 0; ; o += 1000) {
    const r = await fetch(U + yol + '&offset=' + o + '&limit=1000', { headers: { apikey: K, Authorization: 'Bearer ' + K } });
    if (!r.ok) throw new Error(yol.split('?')[0] + ' okunamadı: ' + r.status);
    const x = await r.json(); all = all.concat(x); if (x.length < 1000) return all;
  }
}
module.exports = { bolumler };
if (require.main !== module) return;

(async () => {
  if (!K) throw new Error('SUPABASE_SERVICE_KEY yok');
  const KONU = J(path.join(T, 'konu2512/KONULAR.json')), S = {}; KONU.forEach(k => { S[k.s] = k; });
  const HAVUZ = J(path.join(DEPO, 'veri/deneme/sgs-ders-havuz.json')).dersler, ADLAR = J(path.join(__dirname, 'sgs-konu-adlari.json'));
  // birinci bağ: soru → kart
  const A = {}, bag = (id, s) => { if (!A[id]) A[id] = s; };
  fs.readdirSync(KIY).filter(f => /^karsilastirma-fm-.*\.json$/.test(f)).forEach(f => (J(path.join(KIY, f)).sorular || []).forEach(s => bag(s.id, 'fm-' + f.replace(/^karsilastirma-fm-|\.json$/g, ''))));
  const by = {}; ((J(path.join(KIY, 'SONUC-borclar-site-kart.json')).liste || {}).baska || []).forEach(t => { const m = String(t).match(/^(\S+)\s*→\s*([a-z0-9-]+)/); if (m) by[m[1]] = m[2]; });
  (J(path.join(KIY, 'karsilastirma-borclar.json')).sorular || []).forEach(s => bag(s.id, 'borclar-' + (by[s.id] || s.aile)));
  const es = J(path.join(KIY, 'SITE-KONU-ESLE-1812.json')).esle;
  Object.keys(es).forEach(d => Object.values(es[d]).forEach(x => { if (x.durum === 'EŞLEŞTİ') (x.ids || []).forEach(id => bag(id, d + '-' + x.aile)); }));
  // ikinci, ayrı bağ: hakemin açtığı kart
  const B = {}; J(path.join(KIY, 'DURUM-2512.json')).forEach(x => { if (x.kart) B[x.id] = x.kart; });
  const oyla = (ids, M) => { const o = {}; let n = 0; ids.forEach(id => { const s = M[id]; if (s && S[s]) { n++; o[s] = (o[s] || 0) + 1; } }); return { n, L: Object.entries(o).sort((a, b) => b[1] - a[1]) }; };

  const esle = {}, belirsiz = [], derssiz = [], sayfaD = {}, adD = {}; let konuN = 0, ayni = 0, olculmedi = 0;
  const koy = (kod, sayfa, konu) => { const e = esle[kod] = esle[kod] || { sayfalar: [], konular: [], bolumler: bolumler(kod) }; if (!e.sayfalar.includes(sayfa)) e.sayfalar.push(sayfa); if (konu) e.konular.push(konu); };
  for (const [ders, v] of Object.entries(HAVUZ)) v.konular.forEach((konu, i) => {
    const ids = v.sorular.filter(s => s[1] === i).map(s => s[0]); if (!konu || !ids.length) return; konuN++;
    const a = oyla(ids, A), b = oyla(ids, B), sec = a.L[0];
    if (!sec) { derssiz.push(ders + ' › ' + konu); return; }
    const k = S[sec[0]]; sayfaD[k.d] = v.sayfa; adD[k.d] = ders; koy(k.kod, v.sayfa, konu);
    if (b.n < 3) olculmedi++;
    else if (b.L[0][0] === sec[0]) ayni++;
    else belirsiz.push({ ders, konu, soru: ids.length, dersi: k.kod + ' ' + k.s, oy: sec[1] + '/' + a.n, hakem_karti: b.L.slice(0, 3).map(x => S[x[0]].kod + ' ' + x[0] + ' ' + x[1] + '/' + b.n) });
  });
  // sitede sorusu olmayan konu: ders sayfasına bağlanır (üye dersi açabilsin)
  const ek = {}; for (const k of KONU) if (!esle[k.kod]) { koy(k.kod, sayfaD[k.d], null);
    const an = k.d + '|' + k.s.slice(k.d.length + 1); let ad = ADLAR[an] || String(k.ad || '').split(/ — | \(|: /)[0].trim();
    if (HAVUZ[adD[k.d]].konular.includes(ad)) ad += ' (konu dersi)';
    const kanit = [], gor = {}, df = path.join(DIL, 'dilim-' + k.d + '-' + k.s.slice(k.d.length + 1) + '.txt');
    if (fs.existsSync(df)) for (const x of fs.readFileSync(df, 'utf8').matchAll(/^### (\d{4})\/(\d) S ?(\d+)/gm)) { const g = x[1] + '/' + x[2] + ' ' + x[3]; if (+x[1] < PENCERE || gor[g]) continue; gor[g] = 1; kanit.push([x[1] + '/' + x[2], x[3]]); }
    kanit.sort((a, b) => b[0].localeCompare(a[0], 'tr', { numeric: true }) || (+a[1] - +b[1]));
    ek[k.kod] = { ders: adD[k.d], ad, kanit, soru: k.soru }; esle[k.kod].ek = ad; }

  // yayındaki dersler: konu_dersi'ndeki satırlar (yalnız ad ve süre alanları okunur, metin inmez)
  const P = b => b + ':veri->tahta->hiz->' + b + '->>e';
  const canli = {}; (await oku('konu_dersi?select=id,sayfalar,ad:veri->tahta->ders->>ad,kisa:veri->tahta->ders->>kisa,' + ['oku', 'coz', 'kapx'].map(P).join(',') + '&id=like.konu/sgs-*&order=id')).forEach(x => { canli[x.id] = x; });
  const D = {}, EK = {}, eksik = [], erisimsiz = []; let yayinKonu = 0, yayinBolum = 0;
  for (const [kod, e] of Object.entries(esle)) {
    const R = e.bolumler.map(b => canli['konu/sgs-' + b]), var_ = R.filter(Boolean).length;
    if (!var_) continue;
    if (var_ < R.length) { eksik.push(kod + ' ' + var_ + '/' + R.length); continue; }
    if (R.some(x => !e.sayfalar.every(s => x.sayfalar.includes(s)))) { erisimsiz.push(kod); continue; }
    yayinKonu++; yayinBolum += R.length;
    const L = R.map(x => ({ id: x.id, ad: x.ad, kisa: x.kisa || undefined, dk: Math.max(1, Math.round((+x.oku + +x.coz + +x.kapx) / 6e4)) }));
    for (const [ders, v] of Object.entries(HAVUZ)) for (const konu of e.konular) if (v.sayfa === e.sayfalar[0] && v.konular.includes(konu)) (D[ders] = D[ders] || {})[konu] = L;
    if (ek[kod]) { (D[ek[kod].ders] = D[ek[kod].ders] || {})[ek[kod].ad] = L; (EK[ek[kod].ders] = EK[ek[kod].ders] || {})[ek[kod].ad] = ek[kod].kanit; }
  }

  // sorudan bakınca: sitedeki soruların ve kasa konu adlarının kaçının dersi var
  const soru = await oku('paket_soru?select=id,ders,konu:veri->>konu&sinav=eq.sgs&order=id'), HK = {};
  Object.values(HAVUZ).forEach(v => v.sorular.forEach(s => { HK[s[0]] = 1; }));
  const kartli = soru.filter(x => HAVUZ[x.ders]), kasaKonu = {};
  kartli.forEach(x => { const k = x.ders + '|' + x.konu; (kasaKonu[k] = kasaKonu[k] || []).push(x.id); });
  const kv = Object.values(kasaKonu).filter(ids => oyla(ids, A).n || oyla(ids, B).n).length;
  const olcum = { site_konusu: konuN, dersi_olan: konuN - derssiz.length, dersi_olmayan: derssiz, ders_sayisi: KONU.length, sitede_sorusu_olmayan_ders: Object.keys(ek).length,
    ikinci_olcu: { ayni, belirsiz: belirsiz.length, olculmedi }, sgs_sorusu: soru.length, kartli_ders_sorusu: kartli.length, konu_sayfasinda_gorunen_soru: kartli.filter(x => HK[x.id]).length,
    kasa_konu_adi: Object.keys(kasaKonu).length, kasa_konu_adi_dersli: kv, yayinda_konu: yayinKonu, yayinda_bolum: yayinBolum, yarim_yayin: eksik, erisim_sayfasi_eksik: erisimsiz };
  fs.writeFileSync(path.join(T, 'konu2512/site-esle-sgs.json'), JSON.stringify(esle, null, 1));
  fs.writeFileSync(path.join(T, 'konu2512/site-esle-sgs-olcum.json'), JSON.stringify({ olcum, belirsiz, sitede_sorusu_olmayan: Object.entries(ek).map(([kod, x]) => ({ kod, ders: x.ders, ad: x.ad, cikmis_soru: x.soru })) }, null, 1));
  const cf = path.join(DEPO, 'veri/deneme/sgs-konu-dersi.json');
  fs.writeFileSync(cf, JSON.stringify({ uretici: 'arac/sgs-konu-dersi-esle.js', not: 'Staja Giriş: sitedeki konu → yayındaki sesli konu dersinin bölümleri (sırayla). Ders metni YOK; ders verisi ve ses paket kapılı (konu_dersi_getir, cizim-ses-paket). ek = sorusu olmayan konu, yanında sınav kanıtı.', olcum: { yayinda_konu: yayinKonu, yayinda_bolum: yayinBolum }, dersler: D, ek: EK }, null, 1) + '\n');
  console.log(JSON.stringify(olcum, null, 1)); belirsiz.forEach(b => console.log('BELİRSİZ', b.ders, '›', b.konu, '|', b.dersi, b.oy, '| hakem:', b.hakem_karti.join(', ')));
})().catch(e => { console.error('DUR', e.message); process.exit(1); });
