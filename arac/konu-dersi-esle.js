'use strict';
// KONU DERSİ ↔ SİTE KONUSU EŞLEMESİ (Cem 18.12 "Evet, başla": Yeterlilik'te ders → konu → "Konuyu çalış / Soru çöz";
// yalnız kuşkusuz konu dersleri açılır).
//
//   node arac/konu-dersi-esle.js            → veri/deneme/smmm-konu-dersi.json (herkese açık liste) +
//                                             <kasa>/_konu-tum/_site-esle.json (kid → sayfa[], yükleme betiği okur)
//
// Eşleme ölçülerek kurulur, adla değil: sitedeki her konunun soruları (veri/deneme/smmm-ders-havuz.json, [id, konu sırası, sayfa
// sırası]) çözüm kasasında hangi konu dersine bağlıysa (konu-dersi/cozum/*.json, id → kid) o dersler oy alır. Konu adı dersin adıyla
// birebir aynıysa o ders öne geçer. Konu başına en çok 3 ders (oy ≥ 2 ya da tek aday ya da ad eşleşmesi).
// Yayına uygun (kuşkusuz) ders: _konu-tum/_ses'te oku/coz/kapx sesi + aynı metinli hizalama + döküm var ve _kuskulu.json'da açık
// kayıt yok (soru-yayin.js'in kuralıyla aynı).
// Açık listede ders METNİ YOK: yalnız kimlik, ad, süre (dk) ve dersin açılış cümlesinin başlık listesi ("Bu derste" satırı).
// 🚫 GÖRMEZ: dersi hiç çözüm kaydına bağlanmamış konu (yalnız ad eşleşmesiyle gelir) · oyların konu içindeki ağırlığı yanlışsa
// sıra da yanlış olur (ölçüm 18.12: 267/276 konuda ders bulundu, oy oranı medyanı 0,91, 27 konuda < 0,5).
const fs = require('fs'), path = require('path');
const DEPO = path.join(__dirname, '..');
const KASA = process.env.KONU_KASA || 'C:/Users/cemdi/OneDrive/Masaüstü/mevzuat işi/_yerel-veri-kasasi/konu-dersi';
const KT = path.join(KASA, 'canli-tahta', '_konu-tum'), SES = path.join(KT, '_ses'), COZ = path.join(KASA, 'cozum');
const CIKTI = path.join(DEPO, 'veri', 'deneme', 'smmm-konu-dersi.json');
const kucuk = s => String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
// ad karşılaştırması: "GVK › Yıllık beyan …" gibi kanun öneki atılır; biri öbürünü (≥ 8 harf) içeriyorsa da eşleşir (18.12 ölçüm: önekli 1 konu kaçıyordu)
const yalin = s => kucuk(s).replace(/^[^›]*›\s*/, '');
const adEs = (a, b) => { a = yalin(a); b = yalin(b); return a === b || (Math.min(a.length, b.length) >= 8 && (a.includes(b) || b.includes(a))); };

// 1) yayına uygun konu dersleri
const KUS = JSON.parse(fs.readFileSync(path.join(SES, '_kuskulu.json'), 'utf8'));
const ONR = JSON.parse(fs.readFileSync(path.join(SES, '_onarim.json'), 'utf8'));
const acik = new Set(KUS.filter(k => { const r = ONR[k.ad + '|' + k.b]; return !(r && r.kalici.includes(k.metin + '→' + k.duyulan)) && !(r && r.gecmis.includes(k.metin + '→' + k.duyulan)); }).map(k => k.ad + '|' + k.b));
const dersler = {};   // kid → { ad, dk, giris }
let toplam = 0; const kuskulu = [];
for (const f of fs.readdirSync(KT).filter(x => /^konu-.*\.json$/.test(x))) {
  toplam++;
  const ad = f.slice(0, -5), j = JSON.parse(fs.readFileSync(path.join(KT, f), 'utf8'));
  let sn = 0, tamam = true;
  for (const b of ['oku', 'coz', 'kapx']) {
    const m = String(j[b] || '').trim(); if (!m) continue;
    const hz = path.join(SES, ad, b + '-hizalama.json');
    if (!fs.existsSync(hz) || !fs.existsSync(path.join(SES, ad, b + '.mp3')) || !fs.existsSync(path.join(SES, ad, b + '.dokum.json'))) { tamam = false; break; }
    const h = JSON.parse(fs.readFileSync(hz, 'utf8'));
    if (h.metin !== m || h.alignment.characters.join('') !== h.metin || acik.has(ad + '|' + b)) { tamam = false; break; }
    const e = h.alignment.character_end_times_seconds; sn += e[e.length - 1] || 0;
  }
  if (!tamam) { kuskulu.push(j.kid); continue; }
  // "Bu derste X anlatacağım. Dört başlık var. Bir: …. İki: …." → başlık listesi
  const bas = []; String(j.oku || '').replace(/(?:^|\.\s)(Bir|İki|Üç|Dört|Beş|Altı|Yedi|Sekiz|Dokuz|On):\s*([^.]+)/g, (_, n, t) => { bas.push(t.trim()); return ''; });
  dersler[j.kid] = { ad: j.ad, dk: Math.max(1, Math.round(sn / 60)), basliklar: bas.slice(0, 10) };
}

// 2) soru → konu dersi (çözüm kasası)
const id2kid = {};
for (const f of fs.readdirSync(COZ).filter(x => /\.json$/.test(x) && !/once|yedek/.test(x))) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(COZ, f), 'utf8')); } catch (e) { continue; }
  for (const r of (Array.isArray(j) ? j : [j])) if (r && r.id && r.kid) id2kid[r.id] = r.kid;
}

// 3) site konusu → dersler (oy)
const HAVUZ = JSON.parse(fs.readFileSync(path.join(DEPO, 'veri', 'deneme', 'smmm-ders-havuz.json'), 'utf8')).dersler;
const adla = {}; for (const [kid, d] of Object.entries(dersler)) adla[kucuk(d.ad)] = kid;
const cikti = {}, sayfaKid = {};
let konuSay = 0, dersli = 0;
for (const [ders, v] of Object.entries(HAVUZ)) {
  const ek = {};
  v.konular.forEach((konu, i) => {
    if (!String(konu || '').trim()) return;
    konuSay++;
    const oy = {}; let n = 0;
    for (const s of v.sorular) if (s[1] === i) {
      n++; const kid = id2kid[s[0]];
      if (!kid) continue;
      (sayfaKid[kid] = sayfaKid[kid] || new Set()).add(v.sayfa);
      if (dersler[kid]) oy[kid] = (oy[kid] || 0) + 1;
    }
    for (const [kid, d] of Object.entries(dersler)) if (adEs(konu, d.ad) && (oy[kid] || adla[kucuk(konu)] === kid)) { oy[kid] = (oy[kid] || 0) + 1000; (sayfaKid[kid] = sayfaKid[kid] || new Set()).add(v.sayfa); }
    const ad = adla[kucuk(konu)];
    if (ad && oy[ad] < 1000) { oy[ad] = (oy[ad] || 0) + 1000; (sayfaKid[ad] = sayfaKid[ad] || new Set()).add(v.sayfa); }
    const sira = Object.entries(oy).sort((a, b) => b[1] - a[1]);
    // 18.12 ölçüm: oyla gelen ilk ders bazen başka konunun dersiydi (İYUK → haksız fiil, GSS → kısa vadeli kollar). Kural: ad eşleşmesi
    // yoksa ders, konunun sorularının en az %25'ini ve en az 2 soruyu (tek soruluk konuda 1) taşımalı; yoksa konu "ders hazırlanıyor" der.
    const esik = x => x[1] >= 1000 || (x[1] >= Math.min(2, n) && x[1] / Math.max(1, n) >= 0.25);
    const sec = sira.filter(esik).slice(0, 3).map(x => x[0]);
    if (!sec.length) return;
    dersli++;
    ek[konu] = sec.map(kid => ({ id: kid, ad: dersler[kid].ad, dk: dersler[kid].dk, basliklar: dersler[kid].basliklar }));
  });
  cikti[ders] = ek;
}

const nesne = {
  uretici: 'arac/konu-dersi-esle.js',
  not: 'Yeterlilik: sitedeki konu → sesli konu dersleri (yalnız kuşkusuz olanlar). Ders metni YOK; ders verisi ve ses paket kapılı (konu_dersi_getir, cizim-ses-paket).',
  olcum: { konu_dersi: toplam, yayina_uygun: Object.keys(dersler).length, kuskulu: kuskulu.length, site_konusu: konuSay, dersli_konu: dersli },
  dersler: cikti
};
fs.writeFileSync(CIKTI, JSON.stringify(nesne, null, 1) + '\n');
const es = {}; for (const [kid, s] of Object.entries(sayfaKid)) if (dersler[kid]) es[kid] = [...s].sort();
fs.writeFileSync(path.join(KT, '_site-esle.json'), JSON.stringify(es, null, 1));
console.log('konu dersi', toplam, '· yayına uygun', Object.keys(dersler).length, '· kuşkulu', kuskulu.length,
  '· site konusu', konuSay, '· dersli', dersli, '· sayfası bulunan ders', Object.keys(es).length);
const sayfasiz = Object.keys(dersler).filter(k => !es[k]); if (sayfasiz.length) console.log('sayfasız (soruya bağlanmamış, yayınlanmaz):', sayfasiz.length);
