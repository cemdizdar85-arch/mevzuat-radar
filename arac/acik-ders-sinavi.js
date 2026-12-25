/* acik-ders-sinavi.js — acik-dersler.js'teki ücretsiz dersler gerçekten açılır mı (25.12.2026)
 * Bakar: herkese açık ders + hizalama + ses dosyası var mı · yazılan süre hizalamayla ±15 sn tutuyor mu · konu adı ders
 * havuzunda ve sorusu var mı · Yeterlilik ders kimliği konu listesinde mi · SGS rafındaki sorular örnek sayfada ve listede mi.
 * 🚫 GÖRMEZ: sesin içeriği, tarayıcıda çalması. Kullanım: node arac/acik-ders-sinavi.js   (hata varsa çıkış 1) */
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '..'), T = path.join(K, 'kaydir/vitrin/tahta/');
const oku = f => JSON.parse(fs.readFileSync(path.join(K, f), 'utf8').replace(/^\uFEFF/, ''));
global.window = {}; eval(fs.readFileSync(path.join(K, 'acik-dersler.js'), 'utf8'));
const A = window.TT_ACIK_DERS;
function denetle(A) {
  const h = [], L = oku('kaydir/vitrin/konu/liste.json'), ornek = fs.readFileSync(path.join(K, 'kaydir/vitrin/ornek-sgs.html'), 'utf8');
  for (const s of ['smmm', 'sgs']) {
    const d = oku('veri/deneme/' + s + '-ders-havuz.json').dersler[A[s].dersAd], i = d ? d.konular.indexOf(A[s].konu) : -1;
    if (i < 0 || !d.sorular.some(x => x[1] === i)) h.push(s + ': konu havuzda yok: ' + A[s].konu);
    else if (d.sayfa.split('/').pop() !== A[s].ders + '.html') h.push(s + ': ders kodu tutmuyor');
    for (const x of A[s].dersler) {
      if (!fs.existsSync(T + x.tahta + '.json')) { h.push('ders dosyası yok: ' + x.tahta); continue; }
      let sn = 0;
      for (const b of ['oku', 'coz', 'kapx']) {
        const f = T + x.tahta + '__' + b; if (!fs.existsSync(f + '-hizalama.json')) continue;
        if (!fs.existsSync(f + '.mp3')) h.push('ses yok: ' + x.tahta + ' ' + b);
        const e = JSON.parse(fs.readFileSync(f + '-hizalama.json', 'utf8')).alignment.character_end_times_seconds; sn += e[e.length - 1];
      }
      if (Math.abs(sn - x.sn) > 15) h.push('süre tutmuyor: ' + x.tahta + ' yazan ' + x.sn + ' ölçülen ' + Math.round(sn));
    }
  }
  const kd = JSON.stringify(oku('veri/deneme/smmm-konu-dersi.json'));
  A.smmm.dersler.forEach(x => { if (!kd.includes('"' + x.id + '"')) h.push('ders kimliği listede yok: ' + x.id); });
  A.sgsOrnek.forEach(x => { if (!L[x.soru] || !ornek.includes(x.soru)) h.push('örnek soru yok: ' + x.soru);
    else { const dk = Math.round(L[x.soru].bolumler.reduce((t, b) => t + b.sn, 0) / 60); if (Math.abs(dk - x.dk) > 1) h.push('dakika tutmuyor: ' + x.ad + ' yazan ' + x.dk + ' ölçülen ' + dk); } });
  return h;
}
const h = denetle(A);
/* konuya özel kapaklar (konu-kapak.js): resim dosyası var mı, konu adı havuzda mı */
eval(fs.readFileSync(path.join(K, 'konu-kapak.js'), 'utf8'));
function kapakDenetle(M) {
  const c = [];
  for (const s of ['smmm', 'sgs']) {
    const D = oku('veri/deneme/' + s + '-ders-havuz.json').dersler, ad = new Set(Object.values(D).flatMap(d => d.konular)), raf = s === 'sgs' ? A.sgsOrnek.map(x => x.ad).concat(A.sgs.kisa) : [];
    for (const [k, r] of Object.entries(M[s])) {
      if (!ad.has(k) && !raf.includes(k)) c.push('kapak konusu yok: ' + k);
      for (const f of [r, r + '-kucuk']) if (!fs.existsSync(path.join(K, 'gorsel/konu', f + '.webp'))) c.push('kapak resmi yok: ' + f);
    }
  }
  return c;
}
h.push(...kapakDenetle(window.TT_KONU_KAPAK));
/* ders kapakları: nesneli + sade (yazıyı sayfa yazar) + paylaşım resmi */
function dersKapakDenetle(L) { return L.flatMap(b => ['gorsel/ders/' + b + '.webp', 'gorsel/ders/' + b + '-sade.webp', 'gorsel/ders/og/' + b + '.jpg'].filter(f => !fs.existsSync(path.join(K, f))).map(f => 'ders kapağı yok: ' + f)); }
const DK = JSON.parse(fs.readFileSync(path.join(K, 'index.html'), 'utf8').match(/var KAPAK=(\[[^\]]+\])/)[1].replace(/'/g, '"'));
h.push(...dersKapakDenetle(DK)); if (DK.length < 17) h.push('ders kapak listesi eksik: ' + DK.length);
if (dersKapakDenetle(['yok']).length !== 3) h.push('ÖZ-SINAV: ders kapağı bozukluğu yakalanmadı');
if (kapakDenetle({ smmm: { yok: 'amortisman' }, sgs: {} }).length !== 1 || kapakDenetle({ smmm: { Amortisman: 'yok' }, sgs: {} }).length !== 2) h.push('ÖZ-SINAV: kapak bozukluğu yakalanmadı');
/* bozarak sınama: her bozukluk yakalanmalı */
const boz = f => { const k = JSON.parse(JSON.stringify(A)); f(k); return denetle(k).length > h.length; };
const kacan = [['konu adı', k => { k.sgs.konu += 'x'; }], ['ders dosyası', k => { k.smmm.dersler[0].tahta = 'yok'; }], ['süre', k => { k.sgs.dersler[0].sn += 60; }],
  ['ders kimliği', k => { k.smmm.dersler[0].id = 'konu/yok'; }], ['örnek soru', k => { k.sgsOrnek[0].soru = 'yok/1'; }]].filter(([, f]) => !boz(f)).map(x => x[0]);
if (kacan.length) h.push('ÖZ-SINAV: yakalanmayan bozukluk: ' + kacan.join(', '));
console.log(h.length ? 'KIRMIZI\n - ' + h.join('\n - ') : 'YEŞİL: ücretsiz ders kayıtları tutuyor; konu kapakları yerinde; 5 bozma denemesi yakalandı'); process.exit(h.length ? 1 : 0);
