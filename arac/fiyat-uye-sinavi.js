// arac/fiyat-uye-sinavi.js — 31.12.2026: paketi açık üye fiyat kartında "Paketin açık" + "Derslere git" görür, öteki herkes "Satın al".
// Çalıştır: node arac/fiyat-uye-sinavi.js [depo kökü] [görüntü klasörü]   (Playwright; ağ dışarı çıkmaz)
// Gerçek uye-durumu.js + paket-kartlari.js koşar; yalnız Supabase kütüphanesi (oturum + paket_uyeler satırı) taklittir.
// 🚫 GÖRMEZ: gerçek hesap/sunucu cevabı · Safari · mobil uygulama.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('C:/Users/cemdi/.claude/araclar/kayit/node_modules/playwright');
const kok = path.resolve(process.argv[2] || path.join(__dirname, '..')), G = process.argv[3] || '';
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const d = path.join(kok, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(d) || fs.statSync(d).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(d)] || 'application/octet-stream' }); fs.createReadStream(d).pipe(r); });
const gun = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), IL = '2027-04-06' > gun(0) ? '2027-04-06' : gun(60);
const S = (paket, bitis, dersler) => ({ paket, bitis, dersler: dersler || null });
/* ad, satır (null = girişsiz, [] = paketsiz üye), sınav sekmesi, beklenen: kart -> tam | ders | al */
const VAKA = [
  ['girissiz', null, 'sgs', { 'sgs-2027': 'al' }],
  ['paketsiz-uye', [], 'sgs', { 'sgs-2027': 'al' }],
  ['sgs2027-uye', [S('sgs-2027', IL)], 'sgs', { 'sgs-2027': 'tam' }],
  ['sgs2027-uye-yet-sekmesi', [S('sgs-2027', IL)], 'yeterlilik', { 'yeterlilik-1': 'al', 'yeterlilik-tum': 'al' }],
  ['eski-sgs2026', [S('sgs', gun(20))], 'sgs', { 'sgs-2027': 'al' }],
  ['suresi-bitmis', [S('sgs-2027', gun(-2))], 'sgs', { 'sgs-2027': 'al' }],
  ['yet-tum', [S('yeterlilik-tum', IL)], 'yeterlilik', { 'yeterlilik-1': 'tam', 'yeterlilik-tum': 'tam' }],
  ['yet-ders', [S('yeterlilik-2', IL, ['Finansal Muhasebe', 'Vergi Mevzuatı ve Uygulaması'])], 'yeterlilik', { 'yeterlilik-1': 'ders', 'yeterlilik-tum': 'al' }]
];
const BOY = [[390, 844], [1363, 900]], oku = () => [...document.querySelectorAll('.pk-kart[data-paket]')].filter(k => k.offsetHeight).map(k => { const a = k.querySelector('.pk-al'), g = s => { const e = k.querySelector(s); return !!(e && e.offsetHeight); }, r = a.getBoundingClientRect();
  return { id: k.getAttribute('data-paket'), acik: (k.querySelector('.pk-acik') || {}).textContent || '', dugme: a.textContent, adres: a.getAttribute('href'), boy: r.height, fiyat: g('[data-fiyat]'), artis: g('[data-artis]'), guven: g('.pk-guven'), ekle: (k.querySelector('.pk-ekle') || { getAttribute() { return ''; } }).getAttribute('href') }; });
let kirmizi = 0, n = 0; const T = (ad, ok, ek) => { n++; if (!ok) kirmizi++; if (!ok) console.log('KALDI ' + ad + ' :: ' + ek); };
srv.listen(0, async () => {
  const A = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch();
  const kos = async (sayfa, [ad, sat, sek, bek], [w, h]) => {
    const et = sayfa + ' ' + ad + ' ' + w, c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(), hata = []; p.setDefaultTimeout(5000); p.on('pageerror', e => hata.push(e.message));
    try {
      await p.route('**/*', t => { const u = t.request().url(); if (/kutuphane\/supabase-/.test(u)) return t.fulfill({ contentType: 'text/javascript', body: 'window.supabase={createClient:function(){var z={data:' + JSON.stringify(sat || []) + ',error:null};function q(){var o={then:function(a,b){return Promise.resolve(z).then(a,b)}};["select","eq","is","order","limit","gte","in","not","maybeSingle","single"].forEach(function(k){o[k]=function(){return o}});return o}return{from:q,rpc:q,auth:{getSession:function(){return Promise.resolve({data:{session:{user:{id:"x",email:"deneme@ornek.invalid"}}}})},getUser:function(){return Promise.resolve({data:{user:{id:"x",email:"deneme@ornek.invalid"}}})},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}}}}}};' }); return u.startsWith(A) ? t.continue() : t.abort(); });
      await p.addInitScript(([g, s]) => { localStorage.setItem('tt_sinav', s); if (g) localStorage.setItem('sb-deneme-auth-token', '{}'); }, [!!sat, sek]);
      const adr = A + sayfa + '?sinav=' + sek + (sayfa === 'index.html' ? '&anasayfa=1' : '');
      const bak = async evre => { const k = await p.evaluate(oku), m = Object.fromEntries(k.map(x => [x.id, x]));
        for (const id in bek) { const x = m[id], y = bek[id], gir = 'sorular.html#' + (sek === 'sgs' ? 'sgs' : 'smmm'); T(et + ' ' + id + ' ' + evre, !!x && x.boy >= 44 && (y === 'al' ? !x.acik && x.dugme === 'Satın al' && x.adres === 'satin-al.html?paket=' + id && x.fiyat && !x.ekle
          : /^✓ Paketin açık/.test(x.acik) && x.acik.includes("6 Nisan 2027'ye kadar") && x.dugme === 'Derslere git' && x.adres === gir && (y === 'tam' ? !x.fiyat && !x.artis && !x.guven && !x.ekle : x.fiyat && x.acik.includes('Finansal Muhasebe') && x.ekle === 'satin-al.html?paket=' + id + '&ekle=1')), JSON.stringify(x || k)); } };
      await p.goto(adr, { waitUntil: 'load' }); await p.waitForTimeout(700); if (sayfa === 'index.html' && !new URL(p.url()).pathname.endsWith('index.html')) { T(et + ' yönlendi', false, p.url()); return; }
      if (sayfa === 'index.html') { T(et + ' ana sayfada kart gizli, sayfa hatası yok', !(await p.evaluate(oku)).length && !hata.length, hata.join(' | ') || 'kart görünür oldu: vakaları orada da ölç'); return; }   /* ana sayfa kartları gizli tutuyor (index.html 'SİLİNMEDİ, gizlendi') */
      await bak('ilk');
      if (ad === 'yet-ders') { await p.locator('.pk-ders button[data-n="3"]:visible').click(); const x = (await p.evaluate(oku))[0]; T(et + ' 3 ders seçince', x.dugme === 'Derslere git' && x.ekle === 'satin-al.html?paket=yeterlilik-3&ekle=1', JSON.stringify(x)); }
      T(et + ' yatay taşma yok', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'taşıyor'); T(et + ' sayfa hatası yok', !hata.length, hata.join(' | '));
      if (G) await p.locator('#paketler').screenshot({ path: path.join(G, 'fu-' + sayfa.replace('.html', '') + '-' + ad + '-' + w + '.png') });
      if (sayfa === 'fiyat.html' && ad === 'sgs2027-uye') { if (G) await p.screenshot({ path: path.join(G, 'fu-tam-' + w + '.png') }); await p.reload(); await p.waitForTimeout(500); await bak('yenileyince');
        await p.locator('.pk-al:visible').first().click(); await p.waitForLoadState(); T(et + ' tıklayınca dersler', /sorular\.html.*#sgs/.test(p.url()), p.url()); }
    } catch (e) { T(et, false, e.message.split('\n')[0]); } finally { await c.close(); } };
  const is = []; for (const s of ['fiyat.html', 'index.html']) for (const v of VAKA) for (const w of BOY) is.push([s, v, w]);
  await Promise.all([0, 1, 2, 3].map(async () => { while (is.length) await kos(...is.shift()); }));
  await b.close(); srv.close(); console.log((kirmizi ? 'SONUÇ: KIRMIZI ' : 'SONUÇ: YEŞİL ') + (n - kirmizi) + '/' + n); process.exit(kirmizi ? 1 : 0); });
