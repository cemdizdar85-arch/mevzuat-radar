#!/usr/bin/env node
/* ============================================================================
 *  VİTRİN HESAP — ana sayfa kahraman kartının soruları (06.10.2026, Cem: "bekçi koyalım ... çok mail geliyor,
 *  otomatikleştiremiyor muyuz").
 *
 *  NE YAPAR: arac/vitrin-hesap-liste.json'daki ELLE OKUNMUŞ kimlikleri kasadan (paket_soru) okur, ana sayfanın
 *  oynatıcısına hazır biçimde veri/vitrin-hesap.json'a yazar. KENDİLİĞİNDEN DÜŞÜRÜR:
 *    · ücretsizden çıkmış soru (06.10 olayı: havuz yayını bir soruyu ücretliye aldı, ana sayfada yarım saat açıkta kaldı)
 *    · vitrin dışlama listesindeki soru (public.vitrin_aciklama_dislanan - kusurlu anlatım)
 *    · anlatımı eksik (doğru açıklaması / en sık yanlışın tuzağı yok) ya da şıkkı uzun (> 40 harf, karta sığmaz) soru
 *  Onarılan sorunun yeni metni kendiliğinden gelir (içerik her koşuda kasadan). Sınavda hiç soru kalmazsa ana sayfa
 *  robotun günün sorusunu oynatır (index.html). MAİL ATMAZ; sabah kontrolü (motor/sabah-kontrol.js) tek satır yazar.
 *  Gösterilen yanlış = sorunun İLK TUZAK şıkkı (üretimde en tipik yanlış). Dayanaktaki iç not ("teori notu") silinir.
 *
 *  ⛔ GÜNLÜK PUBLIC: ekrana yalnız sayı ve kimlik basılır (soru metni yok). Çıktı dosyası public'tir ama yalnız
 *     ücretsiz soruları taşır (ana sayfada zaten gösterilen içerik).
 *  🚫 GÖRMEZ: anlatımın DOĞRULUĞU (elle okuma işi; listeye girerken yapılır) · onarımda anlamı değişen sorunun yeniden
 *     okunması (yeni metin okunmadan yayına girer - onarım hattının kapıları geçerli).
 *
 *  Kullanım: SUPABASE_SERVICE_KEY=... node motor/vitrin-hesap.js [--kuru]
 *            node motor/vitrin-hesap.js --sinav   (ağsız öz-sınav)
 * ==========================================================================*/
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..');
const SB = 'https://bjrleanjpyujtajmazxn.supabase.co', SK = (process.env.SUPABASE_SERVICE_KEY || '').trim();
const HEDEF = path.join(KOK, 'veri', 'vitrin-hesap.json');
const SIK_EN_UZUN = 40;

const temizDayanak = s => String(s || '').replace(/\s*\(teori notu:[^)]*\)/i, '').replace(/\s*teori notu:.*$/i, '').trim();
/* 07.10 Cem "1 yap": kartta "(soruda verilen)" kalabalığı gizlenir (bankaya dokunulmaz). "Soru bize verdi" adımı kartta atlandığı için
   bankadaki "(3. adımda bulduk)" kartta 2. adımdır -> atıf numarası kartın sırasına çevrilir; atlanan adıma atıf düşer. */
function kartAdimlari(ham) {
  ham = Array.isArray(ham) ? ham : [];
  const yeniNo = {}; let n = 0;
  ham.forEach((x, i) => { if (x && !x.verilenAdim && (x.anlatim || x.formul)) yeniNo[i + 1] = ++n; });
  const temiz = s => String(s || '').replace(/\s*\(soruda verilen\)/g, '')
    .replace(/\s*\((\d+)\. adımda bulduk\)/g, (m, k) => (yeniNo[k] ? ' (' + yeniNo[k] + '. adımda bulduk)' : '')).replace(/\s{2,}/g, ' ').trim();
  return ham.filter((x, i) => yeniNo[i + 1]).map(x => ({ a: temiz(x.anlatim), f: temiz(x.formul) }));
}
const buyukBas = s => { s = String(s || '').trim(); return s ? s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) : s; };

/* tek soru -> kart ya da düşme nedeni (saf işlev, öz-sınavlı) */
/* 07.10 (Cem 'seviye testindeki sorulardan al'): Yeterlilik seviye testi HERKESE AYNI sabit 30 soru (veri/seviye/smmm-set.json);
   onlardan biri günün sorusunda cevabıyla gösterilirse test bozulur -> o set kartta kullanılamaz. SGS havuzu (675, rastgele
   30) için ana sayfa gördüğü soruyu 'görüldü' işaretler (index.html), test onu atlar. */
function kartKur(satir, disli, setli) {
  if (!satir) return { neden: 'kasada yok' };
  if (setli) return { neden: 'Yeterlilik seviye testinin sabit setinde' };
  if (satir.ucretsiz !== true) return { neden: 'ücretsiz değil' };
  if (disli) return { neden: 'vitrin dışlama listesinde' };
  const v = satir.veri || {}, sk = v.siklar || {};
  if (!v.soru || Object.keys(sk).length !== 5 || !sk[v.dogru]) return { neden: 'soru/şık eksik' };
  if (Object.values(sk).some(s => String(s).length > SIK_EN_UZUN)) return { neden: 'şık uzun' };
  const sen = Object.keys(v.tuzak || {}).filter(h => h !== v.dogru && sk[h] != null)[0], t = (v.tuzak || {})[sen] || {};
  const aciklama = (v.sade || {}).dogru;
  if (!sen || !t.metin || !aciklama || /^undefined$/i.test(String(aciklama).trim())) return { neden: 'anlatım eksik' };
  return { kart: { id: satir.id, ders: String(satir.ders || '').split('|')[0].trim(), soru: v.soru, siklar: sk, secim: sen, dogru: v.dogru,
    tuzak_ad: t.ad || '', tuzak_metin: t.metin, aciklama,
    // 07.10 'Sen çöz': ziyaretçi hangi yanlışı seçerse onun tuzağı anlatılır
    // 07.10 Cem ("bankada tek tek açıklıyoruz, hangi hesaba; burada kısa olmuş"): bankadaki adım adım çözüm + yevmiye kaydı karta gelir.
    // "Soru bize şunları vermiş" adımı (verilenAdim) atlanır - soru zaten ekranda. Adımı olmayan kartta eski kısa açıklama oynar.
    adimlar: kartAdimlari(v.adimlar),
    kayitlar: (Array.isArray(v.kayitlar) ? v.kayitlar : []).map(y => ({ baslik: y.baslik || '', kayit: (y.kayit || []).map(s => ({ hesap: s.hesap, taraf: s.taraf, tutar: s.tutar })) })),
    tuzaklar: Object.fromEntries(Object.entries(v.tuzak || {}).filter(([hf, x]) => hf !== v.dogru && sk[hf] != null && x && x.metin).map(([hf, x]) => [hf, { ad: x.ad || '', metin: x.metin }])), kural: buyukBas(v.kural), dayanak: temizDayanak(v.dayanak) } };
}

/* 08.10 "5 örnek soru" (arac/ornek5-liste.json -> veri/ornek-soru.json, ornek-sorular.html). Zorluk kimlik etiketinden
   (-zor/, -cokzor-r1/ ...; motor/seviye-havuz-bas.js ile aynı kalıp). Konu ve "kaç dönemde soruldu" yalnız OKUNMUŞ bağdan
   (CLAUDE.md "dışarı çıkan sınav rakamı"): SGS veri/deneme/sgs-sik-kimlik.json, Yeterlilik smmm-banka-esleme + smmm-sik-dizin. */
function zorlukEtiket(id) { const e = String(id || '').split('/')[0]; return /-cokzor(-|$)/.test(e) ? 'çok zor' : /-zor(-|$)/.test(e) ? 'zor' : /-kolay(-|$)/.test(e) ? 'kolay' : ''; }
function ornekKonu(id, sinav, kaynak) {
  if (sinav === 'sgs') { const sk = kaynak.sgs, i = sk && sk.kimlik ? sk.kimlik[id] : undefined; if (i == null) return null; const k = sk.konular[i]; return { konu: k.konu, donem: k.donem, toplam: sk.donem }; }
  const e = kaynak.esleme && kaynak.esleme[id]; if (!e) return null;
  const k = (e.konular || []).map(kk => (kaynak.yetSik || []).find(z => z.ders === e.ders && z.konu === kk)).find(Boolean);
  return k ? { konu: k.konu.replace(/ › /g, ' — '), donem: k.donem, toplam: kaynak.yetToplam } : null;
}

async function sb(yol) {
  const r = await fetch(SB + '/rest/v1/' + yol, { headers: { apikey: SK, Authorization: 'Bearer ' + SK } });
  if (!r.ok) throw new Error(yol.split('?')[0] + ' http ' + r.status); return r.json();
}

async function ana() {
  if (!SK) throw new Error('SUPABASE_SERVICE_KEY yok');
  const liste = JSON.parse(fs.readFileSync(path.join(KOK, 'arac', 'vitrin-hesap-liste.json'), 'utf8'));
  let ornek = { sgs: [], yeterlilik: [] }; try { ornek = JSON.parse(fs.readFileSync(path.join(KOK, 'arac', 'ornek5-liste.json'), 'utf8')); } catch (e) {}
  const tum = [...(liste.sgs || []), ...(liste.yeterlilik || []), ...(ornek.sgs || []), ...(ornek.yeterlilik || [])];
  const satirlar = await sb('paket_soru?select=id,ders,ucretsiz,veri&id=in.(' + encodeURIComponent(tum.map(x => '"' + x + '"').join(',')) + ')');
  const disli = new Set((await sb('vitrin_aciklama_dislanan?select=id')).map(x => x.id));
  // 07.10 (sınav oturumu: "elle rettekileri günün sorusunda kullanma"): SGS + SMMM elle ret listesindeki kimlik de dışlanır (yayın onu kasadan çıkarana dek).
  for (const f of ['sgs-elle-ret.json', 'smmm-elle-ret.json']) { try { Object.keys(JSON.parse(fs.readFileSync(path.join(KOK, 'veri', 'sinav', f), 'utf8')).kayitlar || {}).forEach(id => disli.add(id)); } catch (e) {} }
  let sabitSet = new Set(); try { sabitSet = new Set(JSON.parse(fs.readFileSync(path.join(KOK, 'veri', 'seviye', 'smmm-set.json'), 'utf8')).sorular.map(x => x.id)); } catch (e) { throw new Error('smmm-set.json okunamadı - sabit set korunamaz, yazılmadı'); }
  const cikti = { uretici: 'motor/vitrin-hesap.js', liste: 'arac/vitrin-hesap-liste.json', sinavlar: {}, dusen: [] };
  for (const s of ['sgs', 'yeterlilik']) {
    cikti.sinavlar[s] = [];
    for (const id of liste[s] || []) {
      const k = kartKur(satirlar.find(x => x.id === id), disli.has(id), sabitSet.has(id));
      if (k.kart) cikti.sinavlar[s].push(k.kart); else cikti.dusen.push({ sinav: s, id, neden: k.neden });
    }
  }
  const ozet = `VİTRİN HESAP: SGS ${cikti.sinavlar.sgs.length}/${(liste.sgs || []).length} · Yeterlilik ${cikti.sinavlar.yeterlilik.length}/${(liste.yeterlilik || []).length}`
    + (cikti.dusen.length ? ' · düşen: ' + cikti.dusen.map(d => d.id + ' (' + d.neden + ')').join(', ') : '');
  console.log(ozet);
  /* 08.10 5 örnek soru: aynı kart kuralları + zorluk + okunmuş konu sıklığı. Konusu okunmuş bağda bulunamayan soru düşer
     (sayfada "kaç dönemde soruldu" yazılamaz). */
  const okuJ = f => { try { return JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8')); } catch (e) { return null; } };
  const kaynak = { sgs: okuJ('veri/deneme/sgs-sik-kimlik.json'), esleme: (okuJ('veri/sinav/smmm-banka-esleme.json') || {}).sorular,
    yetSik: (okuJ('veri/deneme/smmm-sik-dizin.json') || {}).konular, yetToplam: (okuJ('veri/sinav/smmm-konu-okuma.json') || {}).donem };
  const ornekCikti = { uretici: 'motor/vitrin-hesap.js', liste: 'arac/ornek5-liste.json', sinavlar: {}, dusen: [] };
  for (const s of ['sgs', 'yeterlilik']) {
    ornekCikti.sinavlar[s] = [];
    for (const id of ornek[s] || []) {
      const k = kartKur(satirlar.find(x => x.id === id), disli.has(id), sabitSet.has(id)), kn = ornekKonu(id, s, kaynak);
      if (!k.kart) { ornekCikti.dusen.push({ sinav: s, id, neden: k.neden }); continue; }
      if (!kn) { ornekCikti.dusen.push({ sinav: s, id, neden: 'okunmuş konu bağı yok' }); continue; }
      ornekCikti.sinavlar[s].push({ ...k.kart, zorluk: zorlukEtiket(id), konu: kn.konu, konu_donem: kn.donem, konu_toplam: kn.toplam });
    }
  }
  console.log(`5 ÖRNEK SORU: SGS ${ornekCikti.sinavlar.sgs.length}/${(ornek.sgs || []).length} · Yeterlilik ${ornekCikti.sinavlar.yeterlilik.length}/${(ornek.yeterlilik || []).length}`
    + (ornekCikti.dusen.length ? ' · düşen: ' + ornekCikti.dusen.map(d => d.id + ' (' + d.neden + ')').join(', ') : ''));
  if (process.argv.includes('--kuru')) return;
  /* 08.10 Cem ("5 örnek soru bizim soru paketi gibi değil" -> "yap"): örnek sorular ders sayfasının BİREBİR şablonuyla basılır
     (motor/kaydir-coz.ps1 -> kaydir/vitrin/ornek-<sgs|smmm>.html, yayin-bas.yml vitrin adımı). Seçim dosyası yalnız robotun GEÇİRDİĞİ
     sorulardan kurulur: düşen soru sayfadan da düşer. Biçim vitrin-*-secim.json ile aynı. */
  const secim = s => ornekCikti.sinavlar[s].map(x => ({ etiket: x.id.split('/')[0], id: x.id.split('/')[1], ders: x.ders, konu: x.konu, donem: x.konu_donem, kurtarma: false }));
  const secimDizin = path.join(KOK, 'veri', 'sinav', 'kaydir-secim');
  for (const [hedef, nesne, ad] of [[HEDEF, cikti, 'veri/vitrin-hesap.json'], [path.join(KOK, 'veri', 'ornek-soru.json'), ornekCikti, 'veri/ornek-soru.json'],
    [path.join(secimDizin, 'ornek-sgs-secim.json'), ornek.sgs_sabit || secim('sgs'), 'veri/sinav/kaydir-secim/ornek-sgs-secim.json'],
    [path.join(secimDizin, 'ornek-smmm-secim.json'), secim('yeterlilik'), 'veri/sinav/kaydir-secim/ornek-smmm-secim.json']]) {
    const yeni = JSON.stringify(nesne) + '\n';
    let eski = null; try { eski = fs.readFileSync(hedef, 'utf8'); } catch (e) {}
    if (eski === yeni) console.log('  ' + ad + ': değişiklik yok - dosyaya dokunulmadı');
    else { fs.writeFileSync(hedef, yeni); console.log('  yazıldı -> ' + ad); }
  }
}

function sinav() {
  let h = 0, n = 0; const b = (ad, k) => { n++; console.log((k ? "  geçti  " : "  DÜŞTÜ  ") + ad); if (!k) h++; };
  const iyi = () => ({ id: 'x', ders: 'Finansal Muhasebe|a', ucretsiz: true, veri: { soru: 'S?', dogru: 'B', siklar: { A: '1', B: '2', C: '3', D: '4', E: '5' },
    tuzak: { A: { ad: 'T', metin: 'm' } }, sade: { dogru: 'neden' }, kural: 'kural', dayanak: 'VUK m.1 (teori notu: iç)' } });
  const k = kartKur(iyi(), false);
  b('sağlam soru karta girer, dayanaktan iç not silinir, kural büyük harfle', k.kart && k.kart.dayanak === 'VUK m.1' && k.kart.kural === 'Kural' && k.kart.secim === 'A');
  b('her yanlış şıkkın tuzağı karta girer, doğru şık girmez', k.kart && k.kart.tuzaklar.A && k.kart.tuzaklar.A.metin === 'm' && !k.kart.tuzaklar.B);
  b('ücretsizden çıkan soru düşer (06.10 olayı)', kartKur({ ...iyi(), ucretsiz: false }, false).neden === 'ücretsiz değil');
  b('vitrin dışlama listesindeki soru düşer', kartKur(iyi(), true).neden === 'vitrin dışlama listesinde');
  b('Yeterlilik sabit setindeki soru düşer (test bozulmasın)', kartKur(iyi(), false, true).neden === 'Yeterlilik seviye testinin sabit setinde');
  b('kasada olmayan soru düşer', kartKur(undefined, false).neden === 'kasada yok');
  const uzun = iyi(); uzun.veri.siklar.C = 'x'.repeat(41); b('uzun şıklı soru düşer (karta sığmaz)', kartKur(uzun, false).neden === 'şık uzun');
  const bos = iyi(); bos.veri.sade.dogru = 'undefined'; b('açıklaması "undefined" olan soru düşer', kartKur(bos, false).neden === 'anlatım eksik');
  const ad = iyi(); ad.veri.adimlar = [{ verilenAdim: true, anlatim: 'Soru bize verdi', formul: 'V' }, { anlatim: 'Oranı bul', formul: '1/2 = %50' }];
  ad.veri.kayitlar = [{ baslik: 'Tahsil', kayit: [{ hesap: '102 BANKALAR', taraf: 'B', tutar: '5' }, { hesap: '120 ALICILAR', taraf: 'A', tutar: '5' }] }];
  const adk = kartKur(ad, false).kart;
  b('bankadaki adımlar karta gelir, "soru bize verdi" adımı düşer', adk.adimlar.length === 1 && adk.adimlar[0].f === '1/2 = %50');
  b('yevmiye kaydı hesap/taraf/tutarla karta gelir', adk.kayitlar.length === 1 && adk.kayitlar[0].kayit[1].taraf === 'A');
  const ad2 = iyi(); ad2.veri.adimlar = [{ verilenAdim: true, anlatim: 'V' }, { anlatim: 'Oran', formul: 'A = 10 (soruda verilen) / 20 (soruda verilen) = %50' }, { anlatim: 'Tutar', formul: 'T = 100 × %50 (2. adımda bulduk) = 50' }, { anlatim: 'X', formul: 'Y (1. adımda bulduk)' }];
  const a2 = kartKur(ad2, false).kart.adimlar;
  b('"(soruda verilen)" kartta görünmez', a2[0].f === 'A = 10 / 20 = %50');
  b('adım atfı kartın sırasına kayar (2 -> 1), atlanan adıma atıf düşer', a2[1].f === 'T = 100 × %50 (1. adımda bulduk) = 50' && a2[2].f === 'Y');
  b('adımsız soru boş adımla gelir (oynatıcı kısa açıklamaya düşer)', kartKur(iyi(), false).kart.adimlar.length === 0);
  const tz = iyi(); tz.veri.tuzak = {}; b('tuzağı olmayan soru düşer', kartKur(tz, false).neden === 'anlatım eksik');
  // 08.10 5 örnek soru
  b('zorluk etiketten okunur (-zor/, -cokzor-r2/, -kolay/, etiketsiz)', zorlukEtiket('sgs-k5-ekonomi-zor/kp-01') === 'zor' && zorlukEtiket('smmm-4k-a-yvergi-cokzor-r2/kp-02') === 'çok zor'
    && zorlukEtiket('sgs-e16-turkce-kolay/kp-02') === 'kolay' && zorlukEtiket('sgs-x-zorluk/kp-01') === '');
  const kay = { sgs: { donem: 32, kimlik: { 'a/kp-01': 0 }, konular: [{ ders: 'D', konu: 'K', donem: 30 }] }, esleme: { 'b/kp-01': { ders: 'FM', konular: ['Yok', 'GVK › X'] } },
    yetSik: [{ ders: 'FM', konu: 'GVK › X', donem: 18 }], yetToplam: 31 };
  const ks = ornekKonu('a/kp-01', 'sgs', kay), ky = ornekKonu('b/kp-01', 'yeterlilik', kay);
  b('örnek soru konusu okunmuş bağdan gelir (SGS kimlik, Yeterlilik eşleme ∩ sık dizin)', ks && ks.donem === 30 && ks.toplam === 32 && ky && ky.konu === 'GVK — X' && ky.donem === 18 && ky.toplam === 31);
  b('okunmuş bağı olmayan örnek sorunun konusu yok (düşer)', ornekKonu('z/kp-09', 'sgs', kay) === null && ornekKonu('z/kp-09', 'yeterlilik', kay) === null);
  console.log(`VİTRİN HESAP öz-sınav: ${n - h}/${n}`); process.exitCode = h ? 1 : 0;
}

if (require.main === module) { if (process.argv.includes('--sinav')) sinav(); else ana().catch(e => { console.log('VİTRİN HESAP HATA: ' + e.message); process.exitCode = 1; }); }
module.exports = { kartKur };
