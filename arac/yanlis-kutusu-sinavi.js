// arac/yanlis-kutusu-sinavi.js — 26.12.2026: Yanlışlarım'da soru soru kutu (SGS + Yeterlilik) + ders sayfasından geçiş.
// Çalıştır: node arac/yanlis-kutusu-sinavi.js [depo kökü] [görüntü klasörü]   (Playwright; ağ dışarı çıkmaz, hesap ve kasa taklit)
// 🚫 GÖRMEZ: gerçek hesap/kasa cevabı · uye-durumu.js'in paket hesabı (taklit) · bankadaki açıklama eksikliği (göç günlüğünde oran var).
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('C:/Users/cemdi/.claude/araclar/kayit/node_modules/playwright');
const kok = path.resolve(process.argv[2] || path.join(__dirname, '..')), cikti = process.argv[3] || require('os').tmpdir();
let kirmizi = 0; const T = (ad, ok, ek) => { if (!ok) kirmizi++; console.log((ok ? 'GEÇTİ ' : 'KALDI ') + ad + (ek == null ? '' : ' :: ' + ek)); };
const al = f => JSON.parse(fs.readFileSync(path.join(kok, 'kaydir/vitrin/' + f + '.html'), 'utf8').split('\n').find(l => l.startsWith('const SORULAR=')).slice(14).replace(/;\s*$/, '')).filter(s => s.siklar && s.dogru);
const GUN = 864e5, simdi = Date.now();
function veri(sinav) {
  const on = { yeterlilik: 'smmm-', sgs: 'sgs-', kgk: 'kgk-' }[sinav], k = al(sinav === 'sgs' ? 'ornek-sgs' : 'ornek-smmm'), S = {}, kutu = [], cev = [];
  for (let n = 0; n < 14; n++) { const s = JSON.parse(JSON.stringify(k[n % k.length])); s.id = on + 't' + n + '/kp-1'; S[s.id] = s;
    const yanlis = Object.keys(s.siklar).find(h => h !== s.dogru);
    kutu.push({ id: s.id, konu: s.konu, ders: s.ders, donem: 1, tur: n === 1 ? 4 : 1, due: simdi + (n < 3 ? -GUN : n === 13 ? 3 * GUN : GUN), yanlis: 1 });
    if (n !== 4) cev.push(Object.assign({ i: s.id, s: sinav, d: s.ders, k: s.konu, o: false, t: simdi - 2 * GUN }, n === 5 ? {} : { c: n === 3 ? '?' : yanlis })); }
  S[on + 't6/kp-1'].sade = null; S[on + 't6/kp-1'].teshis = null;                 // açıklamasız soru
  S[on + 't7/kp-1'].soru = 'Fiyat <img src=x onerror="window.__xss=1"> kaç liradır? ' + S[on + 't7/kp-1'].soru;
  delete S[on + 't8/kp-1'];                                                       // kasada artık yok
  return { on, S, kutu, cev };
}
const stub = (v, sinav, mod) => `window.__yaz=[];
 localStorage.setItem('sb-x-auth-token',JSON.stringify({user:{id:'u1'}}));
 if(!localStorage.getItem('__kur')){ localStorage.setItem('__kur','1'); localStorage.setItem('kc_kutu',${JSON.stringify(JSON.stringify(v.kutu))}); localStorage.setItem('tt_uye_son',JSON.stringify({sinavlar:{${sinav}:{durum:'aktif'}}})); }
 (function(){ var S=${JSON.stringify(v.S).replace(/</g, '\\u003c')}, C=${JSON.stringify(v.cev)};
 window.__pkSb={auth:{getSession:function(){return Promise.resolve({data:{session:null}})}},rpc:function(ad,p){ window.__yaz.push([ad,p]);
  if(ad==='uye_cevaplarim') return new Promise(function(ok){ setTimeout(function(){ ok({data:C,error:null}); },${mod === 'gec' ? 9000 : 0}); });
  if(ad==='kasa_soru_idler') return ${mod === 'ag' ? "Promise.reject(new Error('ag'))" : mod === 'paketsiz' ? 'Promise.resolve({data:[],error:null})' : 'Promise.resolve({data:p.p_ids.filter(function(i){return S[i]}).map(function(i){return {id:i,veri:S[i]}}),error:null})'};
  return Promise.resolve({data:null,error:null}); }};
 window.TetikteUye={SIRA:['sgs','yeterlilik','kgk'],SINAVLAR:{},seciliSinav:function(){return '${sinav}'},hazir:Promise.resolve({oturum:{},sinavlar:{${sinav}:{durum:'aktif'}}})}; })();`;
const srv = http.createServer((q, r) => { const d = path.join(kok, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(d) || fs.statSync(d).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(d)] || 'application/octet-stream') }); fs.createReadStream(d).pipe(r); });
async function ac(b, sinav, w, mod, ek) {
  const v = veri(sinav), c = await b.newContext({ viewport: { width: w, height: 850 } }), p = await c.newPage(), h = []; p.on('pageerror', e => h.push(e.message));
  const A = 'http://127.0.0.1:' + srv.address().port + '/';
  await p.route('**/*', rt => { const u = rt.request().url(); if (/uye-durumu\.js/.test(u)) return rt.fulfill({ contentType: 'text/javascript', body: stub(v, sinav, mod) }); return u.startsWith(A) ? rt.continue() : rt.fulfill({ status: 204, body: '' }); });
  await p.goto(A + 'yanlislarim.html' + (ek || '')); return { p, v, h, c };
}
const kutuda = (p, id) => p.evaluate(i => JSON.parse(localStorage.getItem('kc_kutu')).find(x => x.id === i) || null, id);
const K = id => '.yk[data-id="' + id + '"] ';
// 26.12: cevap kaydı geç gelince boş bırakılan soru "Yanlış"ta sayılmaz; gelince sayılar oturur
async function gec(b, sinav, w) {
  const ad = sinav + ' ' + w + ' geç kayıt', { p, v, h, c } = await ac(b, sinav, w, 'gec'), say = async () => (await p.innerText('#ykSuz')).replace(/\s+/g, ' ');
  await p.waitForSelector('.yk .btn', { timeout: 15000 }); const o = await say(); T(ad + ': beklerken sayı yazılmaz', /Yanlış …/.test(o) && /Boş bıraktıklarım …/.test(o), o.split('Bütün')[0]);
  await p.waitForFunction(() => !/…/.test(document.getElementById('ykSuz').innerText), null, { timeout: 15000 }); const s = await say(); T(ad + ': gelince boş soru boşta', /Yanlış 1\d /.test(s) && /Boş bıraktıklarım 1 /.test(s) && /Şıkkı bilinmeyen 2/.test(s), s.split('Bütün')[0]);
  await p.click('[data-f=bos]'); T(ad + ': süzgeç yalnız boşu gösterir', await p.locator('.yk').count() === 1 && /incele=bos/.test(await (async () => { await p.click('.yk [data-is=ac]'); return p.getAttribute('.yk .ykDug a', 'href'); })()));
  T(ad + ': sayfa hatası yok', !h.length, h.join(' | ')); await c.close();
}
async function ana(b, sinav, w) {
  const ad = sinav + ' ' + w, { p, v, h, c } = await ac(b, sinav, w), id = n => v.on + 't' + n + '/kp-1';
  await p.waitForSelector('.yk .ykKiyas, .yk .btn', { timeout: 15000 });
  T(ad + ': eski ders kartları gizli, tek tekrar düğmesi', await p.evaluate(() => document.getElementById('ylEski').hidden && document.getElementById('ylSimdi').hidden && !document.getElementById('ykKap').hidden));
  T(ad + ': sayılar', /3 sorunun/.test(await p.innerText('#ykSimdi')), (await p.innerText('#ykSuz')).split('Bütün')[0].replace(/\s+/g, ' '));
  T(ad + ': ilk 10 soru + daha', await p.locator('.yk').count() === 10 && await p.isVisible('#ykDaha'));
  T(ad + ': sırası gelen soruda doğrusu yazmıyor', !(await p.innerText(K(id(0)))).includes('Doğrusu'));
  await p.screenshot({ path: cikti + '/yk-' + sinav + w + '-ilk.png', fullPage: true });
  await p.click('#ykDaha'); await p.waitForFunction(() => !/Soru açılıyor/.test(document.getElementById('ykListe').innerText));
  T(ad + ': kasada olmayan soru söyleniyor', await p.locator('.yk').count() === 13 && /1 soru şu an/.test(await p.innerText('#ykListe')));
  T(ad + ': boş bırakılan', /Boş bıraktın/.test(await p.innerText(K(id(3)))));
  T(ad + ': şıkkı bilinmeyende uydurma yok', !/Senin cevabın/.test(await p.innerText(K(id(4)))) && !/Senin cevabın/.test(await p.innerText(K(id(5)))) && /Doğrusu/.test(await p.innerText(K(id(5)))));
  await p.click(K(id(9)) + '[data-is=ac]'); const a9 = await p.innerText(K(id(9)));
  T(ad + ': nerede yanıldın + ders bağlantısı', /Senin cevabın/.test(a9) && /Nerede yanıldın\?\n?.{10,}/s.test(a9) && /#q=/.test(await p.getAttribute(K(id(9)) + '.ykDug a', 'href')), await p.getAttribute(K(id(9)) + '.ykDug a', 'href'));
  await p.click(K(id(6)) + '[data-is=ac]'); T(ad + ': açıklamasız soruda boş başlık yok', !/Nerede yanıldın\?/.test(await p.innerText(K(id(6)))));
  T(ad + ': kod çalışmıyor', !(await p.evaluate(() => window.__xss)));
  // erken doğru: gün değişmez
  const once = await kutuda(p, id(9)); await p.click(K(id(9)) + '[data-is=coz]'); await p.click(K(id(9)) + '[data-k="' + v.S[id(9)].dogru + '"]');
  T(ad + ': erken doğru günü değiştirmez', JSON.stringify(await kutuda(p, id(9))) === JSON.stringify(once) && /tekrar günü değişmedi/.test(await p.innerText(K(id(9)))));
  await p.click('#ykBasla'); const sira = async () => p.evaluate(() => document.querySelector('.yk .ykSik').closest('.yk').dataset.id);
  const gor = []; for (let i = 0; i < 3; i++) { const x = await sira(); gor.push(x); const n = +x.match(/t(\d+)\//)[1], d = v.S[x].dogru, y = Object.keys(v.S[x].siklar).find(z => z !== d);
    await p.click(K(x) + '[data-k="' + (n === 2 ? y : d) + '"]'); const m = await p.innerText(K(x) + '.ykSonuc'), k = await kutuda(p, x), g = k && Math.round((k.due - Date.now()) / GUN);
    if (n === 0) T(ad + ': sırasında doğru → 3 gün', k.tur === 2 && g === 3 && /3 gün sonra/.test(m), m.replace(/\s+/g, ' '));
    if (n === 1) T(ad + ': 4. tekrar doğru → kutudan çıkar', k === null && /kutudan çıktı/.test(m), m.replace(/\s+/g, ' '));
    if (n === 2) { T(ad + ': yanlış → yarın', k.tur === 1 && g === 1 && /Yarın/.test(m), m.replace(/\s+/g, ' ')); await p.screenshot({ path: cikti + '/yk-' + sinav + w + '-coz.png', fullPage: true }); }
    const s = p.locator(K(x) + '[data-is=sira]'); if (i < 2) await s.click(); else T(ad + ': sıra bitince düğme kalkar', await s.count() === 0); }
  T(ad + ': üç ayrı soru geldi', new Set(gor).size === 3);
  const yz = (await p.evaluate(() => window.__yaz)).filter(x => x[0] === 'kasa_cevap_yaz').map(x => x[1]);
  T(ad + ': 4 cevap doğru adrese yazıldı', yz.length === 4 && yz.every(x => new RegExp('^kaydir/' + (sinav === 'sgs' ? 'sgs' : 'smmm') + '/[a-z-]+\\.html$').test(x.p_sayfa) && /^[A-E?]$/.test(x.p_secim)), yz.length + ' ' + (yz[0] || {}).p_sayfa);
  T(ad + ': sıra bitince üst kutu kalkar', !(await p.isVisible('#ykSimdi')));
  const o = await p.evaluate(() => ({ t: document.documentElement.scrollWidth - innerWidth, k: [...document.querySelectorAll('#ykKap button, #ykKap select, .ykDug a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).length }));
  T(ad + ': taşma yok, düğmeler 44 px', o.t <= 0 && !o.k, JSON.stringify(o)); T(ad + ': sayfa hatası yok', !h.length, h.join(' | ')); await c.close();
}
async function eski(b, sinav, mod) { const { p, c } = await ac(b, sinav, 390, mod); await p.waitForTimeout(3500);
  T(sinav + ' ' + (mod || '') + ': eski ders kartları kalır', await p.evaluate(() => document.getElementById('ykKap').hidden && !document.getElementById('ylEski').hidden && document.querySelectorAll('#ylKutu .satir').length > 0)); await c.close(); }
async function dersten(b) { const d = veri('sgs').S['sgs-t0/kp-1'].ders, { p, c } = await ac(b, 'sgs', 390, '', '?sinav=sgs&ders=' + encodeURIComponent(d) + '#basla'); await p.waitForSelector('.ykSik', { timeout: 15000 });
  T('dersten gelince o dersin sorusu çözmeye açılır', await p.inputValue('#ykDers') === d && (await p.locator('#ykListe h2').allInnerTexts()).every(x => x === d), d); await c.close(); }
async function dersSayfasi(b, yol, beklenen) { const c = await b.newContext({ viewport: { width: 390, height: 850 } }), p = await c.newPage(), h = [], A = 'http://127.0.0.1:' + srv.address().port + '/'; p.on('pageerror', e => h.push(e.message));
  const S = al(/sgs/.test(yol) ? 'ornek-sgs' : 'ornek-smmm'), fih = S.map((s, i) => ({ id: s.id, sira: i + 1, ders: s.ders, konu: s.konu, donem: '1', toplam: S.length }));
  const kap = `(function(){var F=${JSON.stringify(fih)},V=${JSON.stringify(S).replace(/</g, '\\u003c')};localStorage.setItem('kc_kutu',JSON.stringify([{id:V[0].id,konu:V[0].konu,ders:V[0].ders,tur:1,due:1,yanlis:1}]));window.__pkKapi=Promise.resolve({acik:true,tur:'uye',sb:{rpc:function(a,p){return Promise.resolve({data:a==='kasa_ders_fihrist'?F:a==='kasa_soru_parca'?V.filter(function(s){return p.p_ids.indexOf(s.id)>-1}).map(function(s){return {id:s.id,veri:s}}):a==='kasa_soru_getir'?V.map(function(s,i){return {id:s.id,sira:i+1,toplam:V.length,veri:s}}):null,error:null})}}});})();`;
  await p.route('**/*', rt => { const u = rt.request().url(); if (/paket-kapisi\.js/.test(u)) return rt.fulfill({ contentType: 'text/javascript', body: kap }); return u.startsWith(A) ? rt.continue() : rt.fulfill({ status: 204, body: '' }); });
  await p.goto(A + yol); await p.waitForSelector('#akis > .kart', { timeout: 20000 }); await p.evaluate(() => kutuEkraniAc()); const a = await p.locator('.kutuIc a[href*="yanlislarim.html?sinav"]').getAttribute('href').catch(() => null, { timeout: 2000 });
  T(yol + ': kutu Yanlışlarım\'a götürür', !!a && a.includes('sinav=' + beklenen) && /#basla$/.test(a) && await p.locator('.kutuBak,.kutuCoz').count() === 0, a);
  await p.screenshot({ path: cikti + '/yk-ders-' + beklenen + '.png' }); T(yol + ': sayfa hatası yok', !h.length, h.join(' | ')); await c.close(); }
srv.listen(0, async () => { const b = await chromium.launch(); const is = [gec(b, 'yeterlilik', 390), gec(b, 'sgs', 1363), ana(b, 'yeterlilik', 390), ana(b, 'sgs', 390), ana(b, 'yeterlilik', 1363), ana(b, 'sgs', 1363), eski(b, 'kgk'), eski(b, 'sgs', 'paketsiz'), eski(b, 'yeterlilik', 'ag'), dersten(b), dersSayfasi(b, 'kaydir/sgs/turkce.html', 'sgs'), dersSayfasi(b, 'kaydir/smmm/vergi.html', 'yeterlilik')];
  (await Promise.allSettled(is)).forEach(r => { if (r.status === 'rejected') T('çöktü', false, String(r.reason && r.reason.message).split('\n').slice(0, 3).join(' ')); });
  await b.close(); srv.close(); console.log(kirmizi ? 'SONUÇ: KIRMIZI (' + kirmizi + ')' : 'SONUÇ: YEŞİL'); process.exit(kirmizi ? 1 : 0); });
