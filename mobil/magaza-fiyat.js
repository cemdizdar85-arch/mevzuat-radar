#!/usr/bin/env node
/* magaza-fiyat.js — MAĞAZA FİYATINI SİTE FİYATINA EŞİTLER (27.12.2026, Cem: "1 Şubat'ta site fiyatı artınca mağaza da aynı gün artsın")
 *
 * Neden: site fiyatı fiyat-motoru.js'teki gecis anında kendiliğinden değişir, mağaza fiyatı değişmez. 23.11 zammı mağazaya bir ay
 * yansımadı. Bu betik hedefi ELLE YAZMAZ: fiyat-motoru.js'i çalıştırır, verilen anda geçerli tutarı (KDV dahil) oradan alır.
 *   Google Play : Türkiye fiyatı = site tutarı (öteki ülkelere dokunulmaz)
 *   App Store   : site tutarına EN YAKIN Apple basamağı (Apple serbest tutar kabul etmez)
 * Kullanım: node mobil/magaza-fiyat.js [--an 2027-02-01T00:05:00+03:00] [--yaz] [--yalniz play|apple] [--hedef]
 *   --hedef: yalnız hedefleri yazar, ağa çıkmaz · --yaz yoksa yalnız okur ve farkı gösterir
 * Anahtarlar ortamdan: SERVIS_JSON · ASC_ANAHTAR_ID · ASC_YAYINCI_ID · ASC_P8
 * Fren: hedef bugünkü mağaza fiyatının 4 katından çok ya da yarısından azsa yazmaz, durur.
 * 🚫 GÖRMEZ: mağazanın fiyatı ekrana kaç dakikada yansıttığını · satışın gerçekten o tutardan geçtiğini.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const PAKET = 'com.tetikte.app', ASC_UYG = '6816072026';
const var_ = (a) => process.argv.includes(a), deger = (a) => { const i = process.argv.indexOf(a); return i > 0 ? process.argv[i + 1] : null; };
const b64 = (x) => Buffer.from(x).toString('base64url');

function hedefler(an) {
  const c = { window: {}, document: { addEventListener() {}, querySelectorAll: () => [], readyState: 'loading' }, location: { search: '', pathname: '/' },
    localStorage: { getItem: () => null, setItem() {} }, console, URLSearchParams, setTimeout: () => 0, Date };
  vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'fiyat-motoru.js'), 'utf8'), c);
  const s = c.FIYAT.sgs2027, y = c.FIYAT.yet2027;
  if (!s || !y || !s.gecis || !y.gecis) throw new Error('fiyat-motoru.js: sgs2027 / yet2027 / gecis okunamadı');
  const m = an >= y.gecis ? y.son : y.acilis;
  const H = { sgs: an >= s.gecis ? s.liste : s.kurulus, yeterlilik_1: m[1], yeterlilik_2: m[2], yeterlilik_3: m[3], yeterlilik_4: m[4], yeterlilik_tum: an >= y.gecis ? y.sonTum : y.acilisTum };
  for (const k of Object.keys(H)) if (!(H[k] > 500 && H[k] < 20000)) throw new Error('hedef mantıksız: ' + k + ' = ' + H[k]);
  return H;
}
function fren(id, eski, yeni) { if (!(eski > 0) || yeni > eski * 4 || yeni < eski / 2) throw new Error('FREN: ' + id + ' ' + eski + ' → ' + yeni); }
async function iste(ad, u, o) { const r = await fetch(u, o); const t = await r.text(); if (!r.ok) throw new Error(ad + ' ' + r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 300)); return t ? JSON.parse(t) : {}; }

async function play(H, yaz) {
  const sa = JSON.parse(process.env.SERVIS_JSON), n = Math.floor(Date.now() / 1000);
  const g = b64('{"alg":"RS256","typ":"JWT"}') + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: n, exp: n + 3000 }));
  const jt = g + '.' + crypto.createSign('RSA-SHA256').update(g).sign(sa.private_key).toString('base64url');
  const tok = (await iste('google giris', 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jt })).access_token;
  const kok = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PAKET + '/', bas = { authorization: 'Bearer ' + tok, 'content-type': 'application/json' };
  const tr = (p) => { const L = p.purchaseOptions.flatMap((o) => o.regionalPricingAndAvailabilityConfigs || []).filter((q) => q.regionCode === 'TR'); if (L.length !== 1) throw new Error(p.productId + ': TR kaydı ' + L.length); return L[0]; };
  const tutar = (q) => +q.price.units + (q.price.nanos || 0) / 1e9;
  const oku = async () => (await iste('play oku', kok + 'oneTimeProducts', { headers: bas })).oneTimeProducts.filter((p) => H[p.productId]);
  let L = await oku(); if (L.length !== 6) throw new Error('Play ürün sayısı ' + L.length);
  for (const p of L) fren(p.productId, tutar(tr(p)), H[p.productId]);
  if (yaz) {
    for (const p of L) { const q = tr(p), h = Math.round(H[p.productId] * 100); if (Math.round(tutar(q) * 100) === h) continue;
      q.price = { currencyCode: q.price.currencyCode, units: String(Math.floor(h / 100)), nanos: (h % 100) * 1e7 };
      await iste('play yaz ' + p.productId, kok + 'onetimeproducts/' + p.productId + '?updateMask=purchaseOptions&regionsVersion.version=2026/01', { method: 'PATCH', headers: bas, body: JSON.stringify(p) }); }
    L = await oku();
  }
  let esit = 0; for (const p of L) { const f = tutar(tr(p)), e = Math.abs(f - H[p.productId]) < 0.005; esit += e; console.log('PLAY  ' + p.productId.padEnd(15) + ' mağaza ' + f + ' · site ' + H[p.productId] + (e ? ' ✓' : ' FARKLI')); }
  return esit;
}
async function apple(H, yaz) {
  const api = async (y, m, g) => { const n = Math.floor(Date.now() / 1000), t = b64(JSON.stringify({ alg: 'ES256', kid: process.env.ASC_ANAHTAR_ID, typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: process.env.ASC_YAYINCI_ID, iat: n, exp: n + 900, aud: 'appstoreconnect-v1' }));
    const j = t + '.' + crypto.sign('sha256', Buffer.from(t), { key: process.env.ASC_P8, dsaEncoding: 'ieee-p1363' }).toString('base64url');
    return iste('apple ' + y.slice(0, 60), y.startsWith('http') ? y : 'https://api.appstoreconnect.apple.com' + y, { method: m || 'GET', headers: { authorization: 'Bearer ' + j, 'content-type': 'application/json' }, body: g ? JSON.stringify(g) : undefined }); };
  const L = (await api('/v1/apps/' + ASC_UYG + '/inAppPurchasesV2?limit=50')).data.filter((p) => H[p.attributes.productId]); if (L.length !== 6) throw new Error('App Store ürün sayısı ' + L.length);
  const simdiki = async (id) => { const m = await api('/v1/inAppPurchasePriceSchedules/' + id + '/manualPrices?include=inAppPurchasePricePoint&filter[territory]=TUR&limit=50'); const p = m.data.filter((x) => !x.attributes.endDate).pop(); const q = p && (m.included || []).find((x) => x.id === p.relationships.inAppPurchasePricePoint.data.id); return q ? +q.attributes.customerPrice : 0; };
  const isler = await Promise.all(L.map(async (p) => { const h = H[p.attributes.productId]; let en = null, u = '/v2/inAppPurchases/' + p.id + '/pricePoints?filter[territory]=TUR&limit=8000';
    while (u) { const r = await api(u); for (const q of r.data) { const f = +q.attributes.customerPrice; if (!en || Math.abs(f - h) < Math.abs(en.f - h)) en = { id: q.id, f }; } u = r.links && r.links.next; }
    const eski = await simdiki(p.id); fren(p.attributes.productId, eski, en.f); if (Math.abs(en.f - h) > h * 0.02) throw new Error(p.attributes.productId + ': en yakın basamak ' + en.f + ', site ' + h + ' (fark %2 üstü)');
    return { id: p.id, ad: p.attributes.productId, h, en, eski }; }));   /* önce HEPSİ hesaplanır; biri frene takılırsa hiçbiri yazılmaz */
  let esit = 0;
  for (const i of isler) {
    if (yaz && i.eski !== i.en.f) await api('/v1/inAppPurchasePriceSchedules', 'POST', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: i.id } }, baseTerritory: { data: { type: 'territories', id: 'TUR' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p1}' }] } } },
      included: [{ type: 'inAppPurchasePrices', id: '${p1}', attributes: { startDate: null }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: i.id } }, inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: i.en.id } } } }] });
    const f = yaz ? await simdiki(i.id) : i.eski, e = f === i.en.f; esit += e; console.log('APPLE ' + i.ad.padEnd(15) + ' mağaza ' + f + ' · en yakın basamak ' + i.en.f + ' · site ' + i.h + (e ? ' ✓' : ' FARKLI'));
  }
  return esit;
}
(async () => {
  const an = deger('--an') ? Date.parse(deger('--an')) : Date.now(); if (!an) throw new Error('--an okunamadı');
  const H = hedefler(an), yaz = var_('--yaz'), yalniz = deger('--yalniz');
  console.log('AN ' + new Date(an).toISOString() + ' · hedef ' + JSON.stringify(H)); if (var_('--hedef')) return;
  if (yaz && deger('--an') && Math.abs(an - Date.now()) > 36e5) throw new Error('--yaz ileri/geri tarihle kullanılamaz');
  let t = 0, g = 0, hata = 0;
  for (const [ad, f] of [['play', play], ['apple', apple]]) { if (yalniz && yalniz !== ad) continue; t += 6; try { g += await f(H, yaz); } catch (e) { hata++; console.log('HATA ' + ad + ': ' + e.message); } }
  console.log('MAGAZA-FIYAT: ' + (g === t && !hata ? 'ESIT' : 'FARK VAR') + ' — ' + g + '/' + t + (yaz ? ' · yazıldı' : ' · yalnız okundu'));
  process.exitCode = hata || (yaz && g !== t) ? 1 : 0;
})().catch((e) => { console.log('HATA ' + e.message); process.exitCode = 1; });
