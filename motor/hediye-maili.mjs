#!/usr/bin/env node
/* ============================================================================
 *  HEDİYE AÇILDI MAİLİ (28.12.2026, Cem: "aç ve kendisine mail atalım lütfen")
 *
 *  arac/paket-hediye.js ile açılan hediyenin sahibine TEK bilgilendirme maili gönderir. RESEND_KEY yalnız GitHub'da
 *  olduğu için hediye-maili.yml koşar; alıcı, paket ve bitiş paket_hediye kütüğünden okunur.
 *  ⛔ GÜNLÜK PUBLIC: girdi e-posta DEĞİL, küçük harfli e-postanın sha256 özeti. E-posta/ad basılmaz.
 *  ⛔ Etkin (iptal edilmemiş, bitmemiş) hediye yoksa ya da üyenin paketi kütükle aynı değilse GÖNDERMEZ.
 *  🚫 GÖRMEZ: 24 saatten eski tekrar gönderim (Resend Idempotency-Key yalnız 24 saat korur).
 *
 *  Kullanım: node motor/hediye-maili.mjs <ozet> · --sinav (öz-sınav, ağ yok)
 * ==========================================================================*/
import { kurumsalMail } from '../radar-app/edge/karne-gonder.ts';
import crypto from 'node:crypto';

const SB = 'https://bjrleanjpyujtajmazxn.supabase.co', SITE = 'https://tetikte.com/';
const SK = (process.env.SUPABASE_SERVICE_KEY || '').trim(), RK = (process.env.RESEND_KEY || '').trim();
const FROM = (process.env.RESEND_FROM || 'Tetikte <bildirim@tetikte.com>').trim();
const AD = { sgs: 'SMMM Staja Giriş (SGS)', 'yeterlilik-tum': 'SMMM Yeterlilik', tam: 'Tüm Sınavlar' };
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const NEDEN = 'Bu e-postayı, Tetikte hesabına ücretsiz paket tanımlandığı için aldın.';
const ozet = e => crypto.createHash('sha256').update(String(e).trim().toLowerCase()).digest('hex');
const tarih = d => { const [y, a, g] = d.split('-').map(Number); return `${g} ${AY[a - 1]} ${y}`; };

function sec(liste, oz, bugun) { return liste.find(h => !h.iptal && h.bitis >= bugun && AD[h.paket] && ozet(h.eposta) === oz) || null; }
function mailKur(h) {
  const konu = 'Ücretsiz erişimin açıldı';
  const govde = [`Hesabına ${AD[h.paket]} paketini hediye olarak tanımladık. Ödeme yapman gerekmiyor.`,
    `Erişimin ${tarih(h.bitis)} tarihine kadar açık.`,
    'Başlamak için bu e-posta adresiyle açtığın hesabına giriş yapman yeterli. Paketi göremezsen çıkış yapıp yeniden gir.',
    'Bir sorun olursa destek@tetikte.com adresine yazabilirsin.'];
  const metin = ['Merhaba,', '', ...govde.flatMap(p => [p, '']), 'Çalışmaya başla: ' + SITE, '', 'Tetikte Destek Ekibi', '', NEDEN].join('\n');
  const html = kurumsalMail(`<h1 style="font-size:24px;margin:0 0 10px">${konu}</h1>
<p style="margin:0 0 12px">Merhaba,</p>
${govde.map(p => `<p style="margin:0 0 12px">${p}</p>`).join('\n')}
<p style="margin:4px 0 18px"><a href="${SITE}" style="background:#f5a524;color:#1b1206;text-decoration:none;font-weight:800;padding:11px 18px;border-radius:8px;display:inline-block">Çalışmaya başla →</a></p>`, NEDEN);
  return { konu, metin, html };
}

function sinav() {
  const h = { eposta: 'A@Ornek.com', paket: 'sgs', bitis: '2027-04-06', iptal: null }, o = ozet('a@ornek.com'), b = '2026-12-28', m = mailKur(h);
  const v = [['bulur', sec([h], o, b) === h], ['iptali seçmez', !sec([{ ...h, iptal: 'x' }], o, b)], ['biteni seçmez', !sec([{ ...h, bitis: '2026-12-27' }], o, b)],
    ['başkasını seçmez', !sec([h], ozet('b@ornek.com'), b)], ['tanınmayan paketi seçmez', !sec([{ ...h, paket: 'x' }], o, b)],
    ['tarih yazısı', m.metin.includes('6 Nisan 2027') && m.html.includes('6 Nisan 2027')]];
  for (const [a, k] of v) console.log((k ? '✓ ' : '✗ ') + a);
  if (v.some(x => !x[1])) process.exitCode = 1;
}
async function oku(yol) {
  const r = await fetch(SB + yol, { headers: { apikey: SK, Authorization: 'Bearer ' + SK } });
  if (!r.ok) throw new Error(yol.split('?')[0] + ' http ' + r.status); return r.json();
}
async function ana() {
  const a = (process.argv[2] || '').trim().toLowerCase();
  if (a === '--sinav') return sinav();
  if (!/^[0-9a-f]{64}$/.test(a)) throw new Error('sha256 özeti gerekli');
  if (!SK || !RK) throw new Error('anahtar yok');
  const h = sec(await oku('/rest/v1/paket_hediye?select=id,user_id,eposta,paket,bitis,iptal&order=tarih.desc&limit=1000'), a, new Date().toISOString().slice(0, 10));
  if (!h) throw new Error('bu özete ait etkin hediye yok');
  const p = (await oku('/rest/v1/paket_uyeler?select=paket,bitis&user_id=eq.' + h.user_id))[0];
  if (!p || p.paket !== h.paket || p.bitis !== h.bitis) throw new Error('üyenin paketi kütükle aynı değil');
  const m = mailKur(h);
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RK, 'Content-Type': 'application/json', 'Idempotency-Key': 'hediye-' + h.id },
    body: JSON.stringify({ from: FROM, to: [h.eposta], reply_to: 'destek@tetikte.com', subject: m.konu, text: m.metin, html: m.html }) });
  if (!r.ok) throw new Error('Resend http ' + r.status);
  const id = (await r.json()).id; let son = '?';
  for (let i = 0; i < 8; i++) {
    await new Promise(s => setTimeout(s, 4000));
    const d = await fetch('https://api.resend.com/emails/' + id, { headers: { Authorization: 'Bearer ' + RK } });
    if (d.ok) son = (await d.json()).last_event; if (['delivered', 'bounced', 'complained'].includes(son)) break;
  }
  console.log('gönderildi · son durum: ' + son);
  if (son === 'bounced') process.exitCode = 1;
}
ana().catch(e => { console.error('HATA: ' + e.message); process.exitCode = 1; });
