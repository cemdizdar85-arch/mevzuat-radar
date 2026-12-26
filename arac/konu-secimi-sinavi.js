// arac/konu-secimi-sinavi.js — 26.12.2026 (Cem "tüm siteyi baştan tara, böyle hata istemiyorum"): seçilen konu ile gelen soru AYNI mı,
// sorusu olmayan konu anlatıma gidiyor mu, geri tuşu aynı ders + konuya dönüyor mu.  Çalıştır: node arac/konu-secimi-sinavi.js
// Ağ dışarı çıkmaz; kasa taklit (kimlikler veri/deneme/*-ders-havuz.json, soru gövdesi vitrin örneği).
// 🚫 GÖRMEZ: sorunun gerçekten o konuya ait olup olmadığı (o okuma işidir) · canlı kasa cevabı · üyelik.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('C:/Users/cemdi/.claude/araclar/kayit/node_modules/playwright');
const kok = path.join(__dirname, '..');
const satir = fs.readFileSync(path.join(kok, 'kaydir/vitrin/ornek-sgs.html'), 'utf8').split('\n').find(l => l.startsWith('const SORULAR='));
const K = JSON.parse(satir.slice('const SORULAR='.length).replace(/;\s*$/, '')).filter(s => s.siklar && s.dogru)[0];
const HV = sn => JSON.parse(fs.readFileSync(path.join(kok, 'veri/deneme/' + sn + '-ders-havuz.json'), 'utf8')).dersler;
const stub = (D, ad, eksik) => { const F = D.sorular.filter(s => s[1] !== eksik).map((s, i) => ({ id: s[0], sira: i + 1, ders: ad, konu: 'kasa adı ' + i, donem: '', zorluk: null }));
  return `window.__pkKapi=Promise.resolve({acik:true,tur:'uye',sb:{rpc:function(ad,p){ if(ad==='kasa_ders_fihrist') return Promise.resolve({data:${JSON.stringify(F)},error:null});
  if(ad==='kasa_soru_parca') return Promise.resolve({data:p.p_ids.map(function(id){var v=${JSON.stringify(K)};v=JSON.parse(JSON.stringify(v));v.id=id;return {id:id,veri:v};}),error:null}); return Promise.resolve({data:null,error:null}); },
  from:function(){ return {select:function(){return this;},eq:function(){return this;},then:function(r){r({data:[],error:null});}}; } }});`; };
const sunucu = http.createServer((q, r) => { const d = path.join(kok, decodeURIComponent(q.url.split('?')[0]));
  if (!d.startsWith(kok) || !fs.existsSync(d) || fs.statSync(d).isDirectory()) { r.writeHead(404); return r.end(); }
  const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(d)] || 'application/octet-stream';
  r.writeHead(200, { 'content-type': t + '; charset=utf-8' }); fs.createReadStream(d).pipe(r); }).listen(0);
const KOK = 'http://127.0.0.1:' + sunucu.address().port + '/';
(async () => {
  const tar = await chromium.launch(); let hata = 0, SB = '';
  const kontrol = (ad, k, ek) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + ad + (ek ? ' :: ' + ek : '')); if (!k) hata++; };
  for (const [cihaz, vp] of [['telefon', { width: 390, height: 844 }], ['bilgisayar', { width: 1366, height: 860 }]]) {
    const ctx = await tar.newContext({ viewport: vp, isMobile: cihaz === 'telefon', hasTouch: cihaz === 'telefon' }), s = await ctx.newPage();
    await s.route('**/*', rt => { const u = rt.request().url(); if (/\/paket-kapisi\.js/.test(u)) return rt.fulfill({ contentType: 'text/javascript', body: SB }); if (!u.startsWith(KOK)) return rt.fulfill({ status: 204, body: '' }); return rt.continue(); });
    for (const [sn, ders] of [['sgs', 'Denetim'], ['smmm', 'Muhasebe Denetimi']]) {
      const D = HV(sn)[ders], say = {}; D.sorular.forEach(x => { say[x[1]] = (say[x[1]] || 0) + 1; });
      const ix = +Object.keys(say).sort((a, b) => say[b] - say[a])[0], kum = new Set(D.sorular.filter(x => x[1] === ix).map(x => x[0])), q = encodeURIComponent(D.konular[ix]);
      SB = stub(D, ders, -1); await s.goto(KOK + D.sayfa + '?konu=' + q + '&adet=10'); await s.waitForSelector('#akis > .kart', { timeout: 15000 });
      const g = await s.evaluate(() => ({ ids: (window.__KASA_SORULAR || []).map(x => x.id), konu: window.__KASA_KONU, ev: document.getElementById('evB').getAttribute('href') }));
      kontrol(cihaz + ' ' + sn + ' konunun yalnız kendi soruları', g.ids.length > 0 && g.ids.every(i => kum.has(i)), g.konu + ' · ' + g.ids.length + ' soru');
      kontrol(cihaz + ' ' + sn + ' soru sayfasındaki dönüş konuya', /konu\.html\?/.test(g.ev || '') && (g.ev || '').includes(q), g.ev);
      SB = stub(D, ders, ix); await s.goto(KOK + D.sayfa + '?konu=' + q + '&adet=10'); await s.waitForURL(/konu\.html/, { timeout: 15000 }).catch(() => {}); await s.waitForTimeout(900);
      const b = await s.evaluate(() => ({ u: location.pathname, bas: (document.getElementById('kBas') || {}).textContent, coz: (document.getElementById('kCoz') || { style: {} }).style.display }));
      kontrol(cihaz + ' ' + sn + ' sorusu olmayan konu anlatıma gider', b.u === '/konu.html' && b.bas.toLocaleLowerCase('tr') === D.konular[ix].toLocaleLowerCase('tr') && b.coz === 'none', JSON.stringify(b));
      await s.goto(KOK + 'konu.html?' + (sn === 'sgs' ? 'sinav=sgs&' : '') + 'ders=' + D.sayfa.split('/').pop().replace('.html', '') + '&konu=olmayan%20konu%20ad%C4%B1'); await s.waitForURL(/konular\.html/, { timeout: 8000 }).catch(() => {});
      kontrol(cihaz + ' ' + sn + ' bilinmeyen konu dersin listesine gider', /\/konular\.html/.test(s.url()), s.url().replace(KOK, ''));
    }
    /* geri tuşu: panoda ikinci ders + üçüncü konu seç → konu sayfası → geri */
    for (const sn of ['sgs', 'yeterlilik']) {
      await s.goto(KOK + 'index.html?sahte=1&ana=1'); await s.waitForTimeout(800);
      await s.evaluate(x => { const b = document.querySelector('.sinav[data-sinav="' + x + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }, sn); await s.waitForSelector('#upSec [data-sd]', { timeout: 15000 }).catch(() => {}); await s.waitForTimeout(600);
      const sec = await s.evaluate(async () => { const d = document.querySelectorAll('#upSec [data-sd]')[2]; if (!d) return null; d.click(); await new Promise(r => setTimeout(r, 200)); const k = document.querySelectorAll('#upSec [data-sk]')[3]; k.click(); await new Promise(r => setTimeout(r, 200)); return document.querySelector('#upSec .up-hero h2').textContent; });
      const a = await s.evaluate(() => { const x = document.querySelector('#upSec .up-hero .up-dug a'); return x && x.href; });
      if (!sec || !a) { kontrol(cihaz + ' ' + sn + ' geri tuşu', false, 'pano açılmadı'); continue; }
      SB = 'window.__pkKapi=Promise.resolve({acik:false});'; await s.goto(a); await s.waitForTimeout(500); await s.goBack(); await s.waitForSelector('#upSec .up-hero h2', { timeout: 15000 }).catch(() => {}); await s.waitForTimeout(700);
      const son = await s.evaluate(() => { const h = document.querySelector('#upSec .up-hero h2'); return h && h.textContent; });
      kontrol(cihaz + ' ' + sn + ' geri tuşu aynı konuya', son === sec, sec + ' → ' + son);
    }
    await ctx.close();
  }
  await tar.close(); sunucu.close(); console.log(hata ? 'KALAN ' + hata : 'HEPSİ GEÇTİ'); process.exit(hata ? 1 : 0);
})().catch(e => { console.log('DÜŞTÜ', e.message.slice(0, 400)); process.exit(1); });
