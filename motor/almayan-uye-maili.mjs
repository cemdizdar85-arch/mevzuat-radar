#!/usr/bin/env node
/* ============================================================================
 *  HESAP AÇIP HİÇ ALMAMIŞ ÜYEYE TEK MAİL (31.12.2026, Cem: "bize üye olup sipariş vermeyenlere yazalım …
 *  yarın öğlen 15 gibi … ama yanlış kişiye atmamak lazım")
 *
 *  KİME: e-postası doğrulanmış + e-posta izni var + hatırlatmalardan çıkmamış + HİÇ paketi olmamış + HİÇ siparişi yok.
 *    erken-kayit-kampanya.mjs yalnız BUGÜN AKTİF paketi eliyordu; paketi bitmiş eski müşteri "almamış" sayılırdı. Burada:
 *    paket_uyeler'de herhangi bir satır (bitmiş, hediye dahil) ya da herhangi bir durumda sipariş = gönderilmez.
 *    Sipariş e-postası gmail noktası / +ek farkıyla yazılmışsa da eşleşir. Alıcıyla AYNI AD SOYADLI hesap da ayrılır
 *    (başka e-postayla almış olabilir): gönderilmez, "şüpheli" sayılır.
 *  ⛔ ONAYSIZ GÖNDERMEZ: --gonder + ONAY (Cem'in cümlesi) + IMZA (bugünkü metin imzası) + TAVAN (onaylanan en çok kişi).
 *  ⛔ YALNIZ 01.01.2027 14:45-20:00 (TR) gönderir. Kişiye bir kez: form_kayit "Hatırlatma gönderildi" {tur:'almayan0101'}.
 *  ⛔ GÜNLÜK PUBLIC: e-posta/ad basılmaz, yalnız sayı.
 *  🚫 GÖRMEZ: başka e-posta VE başka adla almış kişi · WhatsApp'tan yazışılan kişi (telefon hesapta yok) · İYS kaydı.
 *  Kullanım: node motor/almayan-uye-maili.mjs [sayım] | --sinav | --imza | --ornek <klasör> | --gonder
 * ==========================================================================*/
import { kurumsalMail } from '../radar-app/edge/karne-gonder.ts';
import { jeton } from './hatirlatma-dizisi.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SB = 'https://bjrleanjpyujtajmazxn.supabase.co', SITE = 'https://tetikte.com', TUR = 'almayan0101', GUN_TR = '2027-01-01';
const SK = (process.env.SUPABASE_SERVICE_KEY || '').trim();
const RESEND_KEY = (process.env.RESEND_KEY || '').trim(), RESEND_FROM = (process.env.RESEND_FROM || 'Tetikte <bildirim@tetikte.com>').trim();
const ALARM = (process.env.ALARM_ALICI || 'cem@dizdardenetim.com').trim();
const ONAY = (process.env.ONAY || '').trim(), IMZA = (process.env.IMZA || '').trim(), TAVAN = parseInt(process.env.TAVAN || '0', 10) || 0;
const arg = a => { const i = process.argv.indexOf(a); return i > 0 ? process.argv[i + 1] : null; };
const kac = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NEDEN = 'Bu e-postayı, Tetikte hesabını açarken sınav hatırlatmalarına ve duyurulara izin verdiğin için aldın.';
const DUGME = 'background:#f5a524;color:#1b1206;text-decoration:none;font-weight:800;padding:11px 18px;border-radius:8px;display:inline-block';
const trGun = d => new Date(d.getTime() + 3 * 36e5).toISOString().slice(0, 10);
const kalan = (tarih, simdi) => Math.round((new Date(tarih + 'T00:00:00Z') - new Date(trGun(simdi) + 'T00:00:00Z')) / 864e5);
export const saatUygun = d => { const t = new Date(d.getTime() + 3 * 36e5), dk = t.getUTCHours() * 60 + t.getUTCMinutes(); return trGun(d) === GUN_TR && dk >= 14 * 60 + 45 && dk < 20 * 60; };
export const epostaAnahtar = s => {
  let [y, a] = String(s || '').trim().toLowerCase().split('@'); if (!a) return '';
  if (a === 'googlemail.com') a = 'gmail.com';
  y = y.split('+')[0]; if (a === 'gmail.com') y = y.replace(/\./g, '');
  return y + '@' + a;
};
/* yalnız ad + soyad varsa anahtar; tek kelimelik ad eşleşmeye girmez */
export const adAnahtar = s => { const w = String(s || '').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü ]/g, ' ').trim().split(/\s+/).filter(Boolean); return w.length > 1 ? w.join(' ') : ''; };
const uyeAd = u => { const m = u.user_metadata || {}; return String(m.ad || m.full_name || m.name || '').trim(); };
export function ilkAd(s) {
  const w = String(s || '').trim().split(/\s+/)[0] || '';
  return /^[A-Za-zÇĞİÖŞÜçğıöşü]{2,}$/.test(w) ? w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR') : '';
}

/* Fiyatlar fiyat-motoru.js FIYAT.sgs2027 / yet2027 + KAMPANYA_SON; öz-sınav dosyadaki değerle kıyaslar. */
export function mailKur(ad, e, simdi) {
  const selam = ilkAd(ad) ? `Merhaba ${ilkAd(ad)},` : 'Merhaba,';
  const konu = 'Hesabın duruyor. Sınava hazırlanıyor musun?';
  const p1 = `Tetikte'de hesap açtın ama paket almadın. Yeterlilik sınavı 20 Mart'ta (${kalan('2027-03-20', simdi)} gün), Staja Giriş 3 Nisan'da (${kalan('2027-04-03', simdi)} gün).`;
  const p2 = '31 Ocak 23:59\'a kadar açılış fiyatı geçerli:';
  const fiyat = ['Staja Giriş: 3.585,60 TL (1 Şubat\'tan itibaren 8.985,60 TL)', 'Yeterlilik, tüm dersler: 4.161,60 TL (1 Şubat\'tan itibaren 10.425,60 TL)'];
  const p3 = 'Fiyatlara KDV dahil. Peşin fiyatına 3 taksit yapabilirsin.';
  const p4 = 'Aklına takılan bir şey varsa WhatsApp\'tan yaz, birlikte bakalım: 0532 344 80 58';
  const href = `${SITE}/fiyat.html?k=mail-${TUR}`, ret = `${SITE}/hatirlatma-ret.html?t=${jeton(e || '')}`;
  const metin = [selam, '', p1, '', p2, ...fiyat.map(x => '- ' + x), p3, '', `Paketleri gör: ${href}`, '', p4, '', 'Cem Dizdar · Tetikte', '', NEDEN, `Bir daha gönderme: ${ret}`].join('\n');
  const P = x => `<p style="margin:0 0 12px">${kac(x)}</p>`;
  const html = kurumsalMail(`<h1 style="font-size:24px;margin:0 0 14px">Sınava hazırlanıyor musun?</h1>
${P(selam)}
${P(p1)}
${P(p2)}
<ul style="margin:0 0 12px;padding-left:20px">${fiyat.map(x => `<li style="margin:0 0 6px">${kac(x)}</li>`).join('')}</ul>
${P(p3)}
<p style="margin:4px 0 18px"><a href="${href}" style="${DUGME}">Paketleri gör →</a></p>
${P(p4)}
<p style="margin:14px 0 18px;font-weight:700">Cem Dizdar · Tetikte</p>
<p style="margin:0;font-size:12px;color:#6b7280"><a href="${ret}" style="color:#6b7280">Bu e-postaları bir daha gönderme</a></p>
`, NEDEN);
  return { konu, metin, html };
}
export const imza = () => { const m = mailKur('Ayşe Örnek', 'ornek@ornek.com', new Date('2027-01-01T12:00:00Z')); return crypto.createHash('sha256').update(m.konu + m.metin.replace(/t=[0-9a-f]{64}/g, 't=X')).digest('hex').slice(0, 16); };

/* saf seçim (öz-sınavlı) */
export function sec({ kullanicilar, paketler, siparisler, karneIzin, cikan, retJeton, gitmis }) {
  const paketli = new Set(paketler.map(p => p.user_id)), spId = new Set(siparisler.map(s => s.bagli_kullanici).filter(Boolean)), spE = new Set(siparisler.map(s => epostaAnahtar(s.email)).filter(Boolean));
  const alanAd = new Set([...siparisler.map(s => adAnahtar(s.ad_soyad)), ...kullanicilar.filter(u => paketli.has(u.id)).map(u => adAnahtar(uyeAd(u)))].filter(Boolean));
  const say = { hesap: 0, paketli: 0, siparisli: 0, onaysiz: 0, izinsiz: 0, cikti: 0, gitmis: 0, supheli: 0, ekip: 0 }, liste = [], gorulen = new Set();
  for (const u of kullanicilar) {
    const e = String(u.email || '').trim().toLowerCase(), k = epostaAnahtar(e); if (!k) continue; say.hesap++;
    if (paketli.has(u.id)) { say.paketli++; continue; }
    if (spId.has(u.id) || spE.has(k)) { say.siparisli++; continue; }
    if (/@(tetikte\.com|dizdardenetim\.com)$/.test(e)) { say.ekip++; continue; }
    if (!u.email_confirmed_at) { say.onaysiz++; continue; }
    if (!((u.user_metadata || {}).pazarlama_rizasi === true || karneIzin.has(e))) { say.izinsiz++; continue; }
    if (cikan.has(e) || retJeton.has(jeton(e))) { say.cikti++; continue; }
    if (gitmis.has(e) || gorulen.has(k)) { say.gitmis++; continue; }
    if (alanAd.has(adAnahtar(uyeAd(u)))) { say.supheli++; continue; }
    gorulen.add(k); liste.push({ e, ad: uyeAd(u) });
  }
  return { say, liste };
}

async function sb(yol, s = {}) {
  const r = await fetch(SB + yol, { ...s, headers: { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json', ...(s.headers || {}) } });
  if (!r.ok) throw new Error(yol.split('?')[0] + ' http ' + r.status); return s.method === 'POST' ? null : r.json();
}
async function hepsi(yol) { const o = []; for (let i = 0; ; i += 1000) { const p = await sb(yol + `&limit=1000&offset=${i}`); o.push(...p); if (p.length < 1000) return o; } }
async function tumKullanicilar() { const o = []; for (let p = 1; p < 200; p++) { const L = (await sb(`/auth/v1/admin/users?page=${p}&per_page=200`)).users || []; o.push(...L); if (L.length < 200) break; } return o; }
const resend = g => fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(g) });
const kucuk = x => String(x.eposta || '').trim().toLowerCase();
const form = (konu, sel) => hepsi(`/rest/v1/form_kayit?select=${sel}&konu=eq.${encodeURIComponent(konu)}&order=olusturma.asc`);

async function ana() {
  if (process.argv.includes('--imza')) { console.log(imza()); return; }
  const simdi = new Date(), ornek = arg('--ornek');
  if (ornek) { fs.mkdirSync(ornek, { recursive: true }); const m = mailKur('Ayşe Örnek', 'ornek@ornek.com', new Date('2027-01-01T12:00:00Z')); fs.writeFileSync(path.join(ornek, 'almayan.html'), m.html); console.log(m.konu + '\n\n' + m.metin); return; }
  if (!SK) throw new Error('SUPABASE_SERVICE_KEY yok');
  const gonder = process.argv.includes('--gonder');
  if (gonder) {
    if (!ONAY) throw new Error('ONAY yok');
    if (IMZA !== imza()) throw new Error('metin imzası onaylanan metinle aynı değil');
    if (!TAVAN) throw new Error('TAVAN yok');
    if (!saatUygun(simdi)) throw new Error('gün/saat dışı: yalnız 01.01.2027 14:45-20:00 TR');
    if (!RESEND_KEY) throw new Error('RESEND_KEY yok');
  }
  const { say, liste } = sec({
    kullanicilar: await tumKullanicilar(),
    paketler: await hepsi('/rest/v1/paket_uyeler?select=user_id,paket&order=user_id.asc,paket.asc'),
    siparisler: await hepsi('/rest/v1/siparisler?select=ad_soyad,email,bagli_kullanici&order=olusturma.asc'),
    karneIzin: new Set((await form('Seviye testi karnesi', 'eposta,alanlar')).filter(x => (x.alanlar || {})['Kampanya/hatırlatma izni'] === 'evet').map(kucuk)),
    cikan: new Set((await form('Hatırlatma reddi', 'eposta')).map(kucuk)),
    retJeton: new Set((await hepsi('/rest/v1/hatirlatma_ret?select=jeton&order=jeton.asc')).map(x => x.jeton)),
    gitmis: new Set((await form('Hatırlatma gönderildi', 'eposta,alanlar')).filter(x => (x.alanlar || {}).tur === TUR).map(kucuk)),
  });
  let gitti = 0, dustu = 0;
  if (gonder) {
    if (liste.length > TAVAN) throw new Error(`alıcı ${liste.length} > onaylanan tavan ${TAVAN}: gönderilmedi`);
    for (const u of liste) {
      const m = mailKur(u.ad, u.e, simdi);
      const r = await resend({ from: RESEND_FROM, to: [u.e], reply_to: 'destek@tetikte.com', subject: m.konu, text: m.metin, html: m.html, headers: { 'List-Unsubscribe': `<${SITE}/hatirlatma-ret.html?t=${jeton(u.e)}>` } });
      if (r.ok) { gitti++; await sb('/rest/v1/form_kayit', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ konu: 'Hatırlatma gönderildi', gonderen: 'motor/almayan-uye-maili.mjs', eposta: u.e, alanlar: { tur: TUR, sinav: 'kampanya', onay: ONAY.slice(0, 120) } }) }); }
      else dustu++;
      await new Promise(r => setTimeout(r, 600));
    }
    const m = mailKur('', ALARM, simdi);
    await resend({ from: RESEND_FROM, to: [ALARM], subject: `[KOPYA · ${gitti} kişiye gitti, ${dustu} düştü] ` + m.konu, text: m.metin, html: m.html });
  }
  console.log(`ALMAYAN ÜYE ${gonder ? 'GÖNDERİM' : 'SAYIM (gönderilmedi)'}: hesap ${say.hesap} · paketi olmuş ${say.paketli} · siparişi olmuş ${say.siparisli} · ekip ${say.ekip} · e-postası onaysız ${say.onaysiz} · izinsiz ${say.izinsiz} · çıkmış ${say.cikti} · daha önce gitmiş ${say.gitmis} · alıcıyla aynı adlı (ayrıldı) ${say.supheli} · alıcı ${liste.length}${gonder ? ` · gitti ${gitti} · düştü ${dustu}` : ''} · imza ${imza()}`);
  if (gonder && dustu) process.exitCode = 1;
}

function sinav() {
  let h = 0, n = 0; const b = (ad, k) => { n++; console.log((k ? '  geçti  ' : '  DÜŞTÜ  ') + ad); if (!k) h++; };
  const K = (id, email, ad = '', ek = {}) => ({ id, email, email_confirmed_at: 'x', user_metadata: { pazarlama_rizasi: true, ad }, ...ek });
  const t = { kullanicilar: [K('1', 'a@b.com')], paketler: [], siparisler: [], karneIzin: new Set(), cikan: new Set(), retJeton: new Set(), gitmis: new Set() };
  const L = o => sec({ ...t, ...o }).liste.map(x => x.e).join(',');
  b('izinli, hiç almamış üye seçilir', L({}) === 'a@b.com');
  b('paketi BİTMİŞ üye seçilmez', L({ paketler: [{ user_id: '1', paket: 'sgs', bitis: '2026-11-24' }] }) === '');
  b('siparişi olan (hesaba bağlı) seçilmez', L({ siparisler: [{ bagli_kullanici: '1', email: 'z@z.com' }] }) === '');
  b('siparişi olan (e-posta, büyük harf) seçilmez', L({ siparisler: [{ email: ' A@B.com ' }] }) === '');
  b('gmail nokta/+ek farkı siparişle eşleşir', L({ kullanicilar: [K('1', 'aliveli@gmail.com')], siparisler: [{ email: 'ali.veli+x@gmail.com' }] }) === '');
  b('alıcıyla aynı ad soyad ayrılır', L({ kullanicilar: [K('1', 'a@b.com', 'IŞIL Yılmaz')], siparisler: [{ email: 'q@q.com', ad_soyad: 'Işıl  YILMAZ' }] }) === '');
  b('yalnız ilk adı aynı olan ayrılmaz', L({ kullanicilar: [K('1', 'a@b.com', 'Ali')], siparisler: [{ email: 'q@q.com', ad_soyad: 'Ali' }] }) === 'a@b.com');
  b('izinsiz seçilmez', L({ kullanicilar: [K('1', 'a@b.com', '', { user_metadata: {} })] }) === '');
  b('karnede izin veren seçilir', L({ kullanicilar: [K('1', 'a@b.com', '', { user_metadata: {} })], karneIzin: new Set(['a@b.com']) }) === 'a@b.com');
  b('e-postası onaysız seçilmez', L({ kullanicilar: [K('1', 'a@b.com', '', { email_confirmed_at: null })] }) === '');
  b('çıkan (bağlantı) seçilmez', L({ retJeton: new Set([jeton('a@b.com')]) }) === '');
  b('çıkan (elle) seçilmez', L({ cikan: new Set(['a@b.com']) }) === '');
  b('daha önce gitmiş seçilmez', L({ gitmis: new Set(['a@b.com']) }) === '');
  b('ekip adresi seçilmez', L({ kullanicilar: [K('1', 'x@tetikte.com')] }) === '');
  b('saat kapısı', saatUygun(new Date('2027-01-01T12:00:00Z')) && !saatUygun(new Date('2027-01-01T11:30:00Z')) && !saatUygun(new Date('2027-01-01T17:00:00Z')) && !saatUygun(new Date('2027-01-02T12:00:00Z')) && !saatUygun(new Date('2026-12-31T12:00:00Z')));
  const m = mailKur('AYŞE NUR', 'a@b.com', new Date('2027-01-01T12:00:00Z'));
  b('ad düzgün, gün sayısı doğru', m.metin.includes('Merhaba Ayşe,') && m.metin.includes('(78 gün)') && m.metin.includes('(92 gün)'));
  b('çıkış bağlantısı var, e-posta gövdede yok', m.html.includes('hatirlatma-ret.html?t=' + jeton('a@b.com')) && !m.html.includes('a@b.com'));
  const F = fs.readFileSync(new URL('../fiyat-motoru.js', import.meta.url), 'utf8');
  b('fiyat ve tarih fiyat-motoru.js ile aynı', /sgs2027:\s*\{ kurulus:3585\.6, liste:8985\.6, gecis:1801429200000/.test(F) && /yet2027:\s*\{[^}]*gecis:1801429200000/.test(F) && F.includes("sonTam:'31 Ocak 2027'") && /4161\.6/.test(F) && /10425\.6/.test(F));
  console.log(`öz-sınav: ${n - h}/${n}`); process.exitCode = h ? 1 : 0;
}
if (process.argv[1] && process.argv[1].endsWith('almayan-uye-maili.mjs')) {
  if (process.argv.includes('--sinav')) sinav(); else ana().catch(e => { console.log('ALMAYAN ÜYE HATA: ' + e.message); process.exitCode = 1; });
}
