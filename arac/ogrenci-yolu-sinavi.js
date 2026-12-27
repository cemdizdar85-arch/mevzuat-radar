// arac/ogrenci-yolu-sinavi.js — 26.12.2026 (dış rapor, Cem "ikisini de yap"): karne toplamı · yarım set raporu · öneri bağlantısı · güçlü ders eşiği · konu sayısı · süreler.
// Çalıştır: node arac/ogrenci-yolu-sinavi.js [depo kökü] [ekran görüntüsü klasörü]   (Playwright; dış ağ yok, kasa taklit)
// 🚫 GÖRMEZ: gerçek kasa cevabı · gerçek üyenin geçmiş kaydı · ogrenci_sonuc tablosuna yazım (oturum taklit edilmez).
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('C:/Users/cemdi/.claude/araclar/kayit/node_modules/playwright');
const kok = path.resolve(process.argv[2] || path.join(__dirname, '..')), cikti = process.argv[3] || require('os').tmpdir();
const json = f => JSON.parse(fs.readFileSync(path.join(kok, f), 'utf8').replace(/^\ufeff/, ''));
const satir = fs.readFileSync(path.join(kok, 'kaydir/vitrin/ornek-smmm.html'), 'utf8').split('\n').find(l => l.startsWith('const SORULAR='));
const K = JSON.parse(satir.slice('const SORULAR='.length).replace(/;\s*$/, '')).filter(s => s.siklar && s.dogru);
const sira = []; for (let n = 0; n < 40; n++) sira.push(Object.assign(JSON.parse(JSON.stringify(K[n % K.length])), { id: 'smmm-d' + n + (n === 17 ? '-kolay' : '-orta') + '/x', konu: 'Amortisman', ders: 'Finansal Muhasebe' }));
const fih = sira.map((s, i) => ({ id: s.id, sira: i + 1, ders: s.ders, konu: s.konu, donem: '3', zorluk: null, toplam: sira.length }));
const V = {}; sira.forEach(s => { V[s.id] = s; });
const DZ = json('veri/deneme/smmm-sik-dizin.json'), SB = DZ.setler.find(s => (s.toplam || 20) === 20), SD = json(SB.dosya), DUSEN = SD.sorular[3].id;
const HV = {}; SD.sorular.forEach(q => { HV[q.id] = { soru: 'Deneme sorusu', siklar: { A: '1', B: '2', C: '3', D: '4', E: '5' }, dogru: 'A' }; });
const stub = `(function(){var F=${JSON.stringify(fih)},V=${JSON.stringify(V)},H=${JSON.stringify(HV)},DUS=${JSON.stringify(DUSEN)};
window.__pkKapi=Promise.resolve({acik:true,tur:'uye',sb:{rpc:function(ad,p){var d=null;
 if(ad==='kasa_ders_fihrist')d=F; if(ad==='kasa_soru_parca')d=p.p_ids.map(function(i){return{id:i,veri:V[i]}});
 if(ad==='kasa_soru_idler')d=p.p_ids.filter(function(i){return i!==DUS&&H[i]}).map(function(i){return{id:i,veri:H[i]}});
 return Promise.resolve({data:d,error:null})},from:function(){return{select:function(){return this},eq:function(){return this},then:function(r){r({data:[],error:null})}}}}});})();`;
const srv = http.createServer((q, r) => { const d = path.join(kok, decodeURIComponent(q.url.split('?')[0]));
  if (!d.startsWith(kok) || !fs.existsSync(d) || fs.statSync(d).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(d)] || 'application/octet-stream') + '; charset=utf-8' }); fs.createReadStream(d).pipe(r); }).listen(0);
const A = 'http://127.0.0.1:' + srv.address().port + '/'; let hata = 0;
const kontrol = (ad, ok, ek) => { console.log((ok ? 'GEÇTİ ' : 'KALDI ') + ad + (ek !== undefined ? ' :: ' + ek : '')); if (!ok) hata++; };
async function ac(tar, tel, depo) { const c = await tar.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1363, height: 936 }, isMobile: tel, hasTouch: tel }), s = await c.newPage(); s.hatalar = [];
  s.on('pageerror', e => s.hatalar.push(e.message)); s.on('dialog', d => d.accept());
  await s.route('**/*', rt => { const u = rt.request().url(); if (/\/paket-kapisi\.js/.test(u)) return rt.fulfill({ contentType: 'text/javascript', body: stub }); return u.startsWith(A) ? rt.continue() : rt.fulfill({ status: 204, body: '' }); });
  await s.addInitScript(o => { try { if (!sessionStorage.getItem('dnm')) { sessionStorage.setItem('dnm', '1'); Object.keys(o).forEach(k => localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k]))); } } catch (e) {} }, depo || {}); return s; }
async function set(tar, tel, ad) { const s = await ac(tar, tel); await s.goto(A + 'kaydir/smmm/finansal-muhasebe.html?adet=10'); await s.waitForSelector('#akis > .kart', { timeout: 20000 }); await s.waitForTimeout(500);
  const yer = () => s.evaluate(() => { const a = document.getElementById('akis'); return Math.round(a.scrollTop / a.clientHeight); });
  const git = async i => { await s.evaluate(i => { const a = document.getElementById('akis'); a.scrollTo({ top: a.clientHeight * i, behavior: 'instant' }); a.dispatchEvent(new Event('scroll')); }, i); await s.waitForTimeout(150); };
  const cvp = (i, dogru) => s.evaluate(([i, h]) => document.querySelectorAll('#akis > .kart')[i].querySelector('.sik[data-h="' + h + '"]').click(), [i, dogru ? sira[i].dogru : Object.keys(sira[i].siklar).find(h => h !== sira[i].dogru)]);
  const kayit = () => s.evaluate(() => JSON.parse(localStorage.getItem('kc_set_rapor') || '[]')), rapor = () => s.evaluate(() => !!document.querySelector('.setOzet'));
  const bekle = async (h) => { for (let t = 0; t < 40 && await yer() !== h; t++) await s.waitForTimeout(100); await s.waitForTimeout(400); };
  await cvp(0, true); await git(1); await cvp(1, false); await s.evaluate(() => document.querySelectorAll('#akis > .kart')[1].querySelector('.moralB').click()); await bekle(17);
  kontrol(ad + 'kolay soru öbür sette açıldı', await yer() === 17, await yer()); kontrol(ad + 'kolay soruya geçince rapor YOK, kayıt YOK', !await rapor() && !(await kayit()).length, JSON.stringify(await kayit()));
  await s.evaluate(() => document.querySelectorAll('.setOzet').forEach(x => x.remove()));
  await cvp(17, true); await s.waitForTimeout(200); await s.evaluate(() => document.querySelectorAll('#akis > .kart')[17].querySelector('.bSonraki').click()); await bekle(2); await s.waitForTimeout(1000);
  kontrol(ad + 'kaldığın yere dön → 3. soru, rapor yok', await yer() === 2 && !await rapor(), await yer());
  for (let i = 2; i < 9; i++) { await git(i); await cvp(i, true); } await git(10); await s.waitForTimeout(1200);
  const n = await s.evaluate(() => (document.querySelector('.setBekler') || {}).innerText || ''); kontrol(ad + 'eksik soruda rapor yerine hatırlatma', !await rapor() && /1 soru cevap bekliyor/.test(n), n.replace(/\s+/g, ' '));
  await s.screenshot({ path: path.join(cikti, 'set-bekler-' + (tel ? 'tel' : 'bil') + '.png') });
  await s.evaluate(() => { const b = document.querySelector('.setDon'); if (b) b.click(); }); await bekle(9); kontrol(ad + 'düğme 10. soruya döndürür', await yer() === 9, await yer());
  await cvp(9, true); await git(10); await s.waitForTimeout(300); const k = await kayit(); kontrol(ad + 'set bitince rapor + tek kayıt 9/1/0', await rapor() && k.length === 1 && k[0].dogru === 9 && k[0].yanlis === 1 && k[0].bos === 0, JSON.stringify(k.map(x => [x.dogru, x.yanlis, x.bos])));
  await s.screenshot({ path: path.join(cikti, 'set-rapor-' + (tel ? 'tel' : 'bil') + '.png') }); kontrol(ad + 'set: sayfa hatası yok', !s.hatalar.length, s.hatalar.join(' | ')); }
async function karne(tar, tel, ad) { const cevap = {}; SD.sorular.forEach((q, i) => { cevap[q.id] = i < 3 || (i > 3 && i < 6) ? 'A' : 'B'; });
  const an = 'sg_smmm_sik_' + SB.no + '_' + DZ.surum, kay = { cevap, bayrak: {}, kalanSn: 60, aktif: 0, bitti: true, bitis: '2026-12-01T10:00:00Z', hesapCevap: true, sonuc: { dogru: 5, yanlis: 15, bos: 0 } };
  const s = await ac(tar, tel, { [an]: kay, ['sg_smmm_sik_' + SB.no]: kay }); let ilk = ''; await s.route('**/smmm-sik-dizin.json*', async rt => { ilk = await s.evaluate(() => document.getElementById('sgKural').innerText + document.getElementById('sgSayac').textContent); rt.continue(); });
  await s.goto(A + 'sinav-gibi.html?tur=sik&sinav=smmm'); await s.waitForSelector('.sg-set[data-no="' + SB.no + '"]', { timeout: 15000 }); kontrol(ad + 'yüklenirken 130/165 görünmez', !/130|165/.test(ilk), ilk);
  await s.click('.sg-set[data-no="' + SB.no + '"]'); await s.waitForSelector('#sgSonuc:not(.sg-gizli)', { timeout: 15000 }); await s.waitForTimeout(600);
  const o = await s.evaluate(() => ({ skor: document.getElementById('sgSkor').innerText.replace(/\s+/g, ' '), satir: [...document.querySelectorAll('#sgTablo tbody tr')].map(t => [...t.children].map(x => x.textContent)), tasma: document.documentElement.scrollWidth - innerWidth }));
  const top = i => o.satir.reduce((a, r) => a + (+r[i] || 0), 0); kontrol(ad + 'puan 6,25 · 5/20', /^6,25 /.test(o.skor) && /doğru \/ 20/.test(o.skor), o.skor);
  kontrol(ad + 'tablo toplamı üstle aynı (20/5/15/0)', [1, 2, 3, 4].map(top).join('/') === '20/5/15/0', [1, 2, 3, 4].map(top).join('/')); kontrol(ad + 'çekilen soru ayrı satır', o.satir.some(r => /çıkarılan soru/.test(r[0]) && r[1] === '1')); kontrol(ad + 'karne taşmıyor, hata yok', o.tasma <= 1 && !s.hatalar.length, o.tasma + ' ' + s.hatalar.join('|'));
  await s.screenshot({ path: path.join(cikti, 'karne-' + (tel ? 'tel' : 'bil') + '.png'), fullPage: true }); }
async function oneri(tar) { const t = Date.now(), k = []; const ekle = (ders, konu, n, d) => { for (let i = 0; i < n; i++) k.push({ id: 'smmm-' + ders + konu + i, ders, konu, dogru: i < d, t }); };
  ekle('Finansal Muhasebe', 'Bilanço ve gelir tablosu', 20, 4); ekle('Sermaye Piyasası Mevzuatı', 'Halka arz', 3, 2); const s = await ac(tar, false, { kc_kayit: k, tt_sinav: 'yeterlilik' });
  await s.goto(A + 'yanlislarim.html'); await s.waitForFunction(() => !document.getElementById('ylSimdi').hidden, null, { timeout: 15000 });
  const o = await s.evaluate(() => ({ h: decodeURIComponent(document.getElementById('ylSimdiBtn').getAttribute('href')), m: document.getElementById('ylSimdiMetin').textContent, g: document.getElementById('ylGuclu').textContent, z: decodeURIComponent((document.querySelector('#ylZor a') || { getAttribute: () => '' }).getAttribute('href')) }));
  kontrol('öneri konuya gider, soru sayısı sözü vermez', /finansal-muhasebe\.html\?konu=Bilanço ve gelir tablosu&adet=10$/.test(o.h) && /bu konunun sorularını çöz/.test(o.m) && !/10 soru/.test(o.m), o.h); kontrol('"Çalış" da konuya gider', /\?konu=Bilanço/.test(o.z), o.z); kontrol('3 cevaplı ders "en güçlü" olmaz, tek ders de olmaz', !/güçlü/.test(o.g), o.g); }
(async () => { const tar = await chromium.launch();
  await Promise.all([set(tar, true, 'telefon: '), set(tar, false, 'bilgisayar: '), karne(tar, true, 'telefon: '), karne(tar, false, 'bilgisayar: '), oneri(tar)].map(p => p.catch(e => kontrol('ÇÖKTÜ', false, e.message.slice(0, 200)))));
  await tar.close(); srv.close(); console.log(hata ? 'SONUÇ: KIRMIZI (' + hata + ')' : 'SONUÇ: YEŞİL'); process.exit(hata ? 1 : 0); })();
