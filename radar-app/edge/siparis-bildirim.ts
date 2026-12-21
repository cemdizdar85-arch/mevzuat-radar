// ============================================================================
//  SIPARIS-BILDIRIM Edge Function — müşteriye sipariş mailleri (04.10.2026, Cem: "üye olanlar, ücret ödeyenlerin
//  hepsi Amazon / Trendyol gibi otomatik olsun ... eksiğimiz varsa site açılmadan düzeltelim")
//
//  BOŞLUK (04.10 ölçüldü): sipariş bilgisi (no + IBAN + tutar) yalnız ekranda kalıyordu; sayfayı kapatan IBAN'ı
//  kaybediyordu. Ödeme onaylanınca da müşteriye haber gitmiyordu.
//
//  İKİ MAİL:
//    tur:'alindi'  -> satin-al.html alıcı "Havale/EFT ile ödeyeceğim" deyince çağırır (21.10'dan önce: sipariş kaydından
//                     hemen sonra, kartla ödeyene de giderdi): sipariş no, tutar, IBAN, açıklama notu, sözleşme ekleri.
//    Kartla ödeyende 'alindi' hiç gitmez; 'acildi' TEK mail olur (özet + sözleşme ekleri).
//    tur:'acildi'  -> yonetim.html "Ödendi, paketi aç" başarılı olunca çağırır: paketin açıldı / üye ol.
//
//  SPAM / İSTİSMAR KAPISI OLMASIN DİYE:
//    - Tarayıcıdan YALNIZ sipariş no + tür gelir. Alıcı adresi, ad, tutar, paket SUNUCUDA siparisler'den okunur.
//    - Her mail siparişte BİR KEZ (alindi_mail / acildi_mail damgası). 'alindi' yalnız ödeme bekleyen ve 2 saatten
//      yeni siparişte; 'acildi' yalnız durumu 'odendi' olan siparişte. Başka biri sipariş no tahmin etse bile
//      yalnız o siparişin sahibine, yalnız bir kez, doğru içerikli mail gider.
//    - Günlüğe kişi verisi basılmaz (yalnız sipariş no + sonuç).
//  SQL: radar-app/sql/2026-10-05-otomatik-paket.sql (alindi_mail, acildi_mail, paket_bitis kolonları).
//  YAYIN: .github/workflows/edge-yukle.yml OTOMATİK (radar-app/edge/YAYIN.json'da listeli). Secrets karne-gonder ile
//         ortak: RESEND_KEY, RESEND_FROM; SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY Supabase'in kendi değişkenleri.
//  ⚠ IBAN fiyat-motoru.js ODEME_BANKA ile AYNI olmalı (orada değişirse burada da).
//  08.10.2026 (Cem "2 ve 3 yap"; yasal tarama: mesafeli-satis/on-bilgilendirme "kopyası e-postanıza iletilir" diyordu, mailde yoktu):
//  'alindi' mailine Ön Bilgilendirme Formu + Mesafeli Satış Sözleşmesi'nin O ANKİ metni EK olarak gider (kalıcı veri saklayıcısı:
//  Mesafeli Sözleşmeler Yön. - Tetikte-Hukuk/resmi-mesafeli-sozlesmeler-yonetmeligi.md). Metin tetikte.com'dan gönderim anında okunur,
//  betik/stil temizlenir, başına sipariş künyesi yazılır. Okunamazsa mail YİNE gider (bağlantılarla) ve günlüğe "ek yok" düşer.
// ============================================================================

const KOD_IMZA = "33769b75b0eb6078";
const BANKA = { ad: "VakıfBank", iban: "TR74 0001 5001 5800 7376 2710 72", alici: "Dizdar Denetim Danışmanlık ve Yazılım A.Ş." };
const IZINLI = new Set(["https://tetikte.com", "https://www.tetikte.com"]);
const YEREL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const izinli = (o: string | null) => !!o && (IZINLI.has(o) || YEREL.test(o));
const kacis = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tl = (n: number) => Number(n || 0).toLocaleString("tr-TR") + " TL";
const tarih = (d: string | null) => { if (!d) return ""; const [y, a, g] = String(d).slice(0, 10).split("-"); return `${g}.${a}.${y}`; };

// KURUMSAL-MAIL-BASLA — 05.10.2026 Cem ("kurumsal bir yapı yap ... diğerlerine de bunu yapalım"): bütün müşteri
// maillerinin ORTAK kabuğu. Edge fonksiyonları TEK DOSYA yüklenir (edge-yukle.yml) → bu blok karne-gonder, siparis-bildirim,
// elci-sozlesme, nobetci-sor'da AYNEN durur; birinde değişirse hepsinde değiştir (şifre maili radar-app/auth-mail/recovery.html
// aynı görünüm, Supabase panelinden). Mail istemcileri CSS/SVG çizmez: tablo düzeni + satır içi stil; logo gorsel/logo-mail.png
// (Outlook ilk açılışta resmi gizleyebilir → alt="Tetikte"). "neden" yalnız sabit metin alır (kullanıcı verisi GİRMEZ).
export function kurumsalMail(ic: string, neden: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6;padding:28px 12px;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px">
<tr><td style="padding:26px 32px 18px;border-bottom:1px solid #f0f1f3"><img src="https://tetikte.com/gorsel/logo-mail.png" width="137" height="40" alt="Tetikte" style="display:block;border:0;outline:none"></td></tr>
<tr><td style="padding:26px 32px 6px;color:#16191d;font-size:15px;line-height:1.6">${ic}</td></tr>
<tr><td style="padding:14px 32px 26px"><p style="margin:0;font-size:14px;color:#16191d">Saygılarımızla,<br><b>Tetikte Destek Ekibi</b></p></td></tr>
<tr><td style="padding:18px 32px;background:#fafafa;border-top:1px solid #f0f1f3;border-radius:0 0 12px 12px;font-size:12px;line-height:1.6;color:#6b7280">
<b style="color:#16191d">Sınava tetikte gir.</b><br>
<b style="color:#4b5563">Dizdar Denetim Danışmanlık ve Yazılım A.Ş.</b><br>Alsancak Mah. Atatürk Cad. Kavalalı İş Merkezi No:378 B, Konak / İzmir<br>
<a href="mailto:destek@tetikte.com" style="color:#6b7280">destek@tetikte.com</a> · 0532 344 80 58 · <a href="https://tetikte.com" style="color:#6b7280">tetikte.com</a><br>
<span style="color:#9ca3af">${neden} <a href="https://tetikte.com/kvkk.html" style="color:#9ca3af">Kişisel verilerin korunması</a></span></td></tr>
</table></td></tr></table>`;
}
// KURUMSAL-MAIL-BITIR

// 08.10: sayfayı e-posta ekine çevir (betik, stil, gezinti temizlenir; ana içerik + sipariş künyesi)
export function ekHtml(sayfa: string, baslik: string, s: { siparis_no: string; paket_ad: string | null; paket: string; tutar: number }, an: string): string {
  let govde = sayfa;
  const m = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(sayfa); if (m) govde = m[1];
  govde = govde.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<link[^>]*>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\son[a-z]+="[^"]*"/gi, "");
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${kacis(baslik)} · ${kacis(s.siparis_no)}</title>
<style>body{font-family:Segoe UI,Roboto,Arial,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#16191d;line-height:1.55}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d1d5db;padding:6px 8px;text-align:left;vertical-align:top}.kunye{border:1px solid #d1d5db;border-radius:8px;padding:10px 14px;background:#f9fafb;margin:0 0 18px}</style></head><body>
<div class="kunye"><b>Bu belge, aşağıdaki siparişe ait nüshadır.</b><br>Sipariş no: <b>${kacis(s.siparis_no)}</b> · Paket: ${kacis(s.paket_ad || s.paket)} · Tutar (KDV dahil): ${kacis(tl(s.tutar))}<br>Gönderim zamanı: ${kacis(an)} · Kaynak: tetikte.com</div>
${govde}</body></html>`;
}
// UTF-8 metni base64'e çevir (Resend eki)
export function b64(metin: string): string {
  const b = new TextEncoder().encode(metin); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

// 28.10 Cem "1 ve 2 yap": iPhone uygulaması siteden alınan paketi AÇMAZ (mobil/uygulama/ortak.js IOS_SATIS=false, Apple 3.1.1).
// SGS alıcısı uygulamada paketini göremedi, hesabını silip paketini kaybetti → her sipariş mailinde doğru yol yazar.
// mobil/magaza-urunleri.json "ios_satis" true olup yeni iOS sürümü yayına girince bu satır KALDIRILIR.
export const IPHONE_SATIR = "iPhone kullanıyorsan paketini Tetikte uygulamasında değil, tetikte.com'da Safari ile aç: uygulama şimdilik yalnız örnek sorularla çalışıyor. İstersen Safari'de Paylaş → Ana Ekrana Ekle ile siteyi uygulama gibi kullanabilirsin.";

export function alindiMail(s: { siparis_no: string; ad_soyad: string; paket_ad: string | null; paket: string; tutar: number }) {
  const ad = (s.ad_soyad || "").split(/\s+/)[0] || "Merhaba";
  const konu = `Siparişin alındı: ${s.siparis_no} · ${tl(s.tutar)}`;
  const satirlar = [
    `Merhaba ${ad},`, "",
    // 07.10 Cem kartı açtı (KART_ACIK): sipariş maili kartla ödeyene de doğru konuşur
    `Tetikte siparişin alındı. Kartla ödediysen paketin hemen açılır, aşağıdaki havale adımını geçebilirsin. Havale/EFT ile ödeyeceksen ödemeni aşağıdaki hesaba yapınca paketin açılır.`, "",
    `Sipariş no: ${s.siparis_no}`, `Paket: ${s.paket_ad || s.paket}`, `Ödenecek tutar (KDV dahil): ${tl(s.tutar)}`, "",
    `Banka: ${BANKA.ad}`, `Alıcı: ${BANKA.alici}`, `IBAN: ${BANKA.iban}`,
    `Açıklama: ${s.siparis_no}  (havale açıklamasına yalnız sipariş numaranı yaz)`, "",
    "Ödemen hesabımıza geçtiği gün paketin açılır ve sana ayrıca e-posta gelir. E-arşiv faturan da bu adrese gönderilir.",
    "Siparişi verdiğin e-postayla tetikte.com'da ücretsiz hesap açmadıysan şimdi açabilirsin; ödeme onaylanınca paket o hesaba kendiliğinden bağlanır.", "",
    IPHONE_SATIR, "",
    "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'nin bu siparişe ait kopyası bu e-postanın ekindedir:",
    "https://tetikte.com/on-bilgilendirme.html", "https://tetikte.com/mesafeli-satis.html", "",
    "Sorun olursa bu e-postayı yanıtla ya da destek@tetikte.com'a yaz.", "", "Sınava tetikte gir.",
  ];
  const html = kurumsalMail(`<p>Merhaba ${kacis(ad)},</p><p>Tetikte siparişin alındı. <b>Kartla ödediysen</b> paketin hemen açılır, aşağıdaki havale adımını geçebilirsin. <b>Havale/EFT</b> ile ödeyeceksen ödemeni aşağıdaki hesaba yapınca paketin açılır.</p>
<table style="border-collapse:collapse;margin:10px 0">
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">Sipariş no</td><td><b>${kacis(s.siparis_no)}</b></td></tr>
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">Paket</td><td>${kacis(s.paket_ad || s.paket)}</td></tr>
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">Ödenecek (KDV dahil)</td><td><b>${kacis(tl(s.tutar))}</b></td></tr>
<tr><td style="padding:12px 14px 4px 0;color:#3d4b63">Banka</td><td style="padding-top:12px">${kacis(BANKA.ad)}</td></tr>
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">Alıcı</td><td>${kacis(BANKA.alici)}</td></tr>
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">IBAN</td><td><b>${kacis(BANKA.iban)}</b></td></tr>
<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">Açıklama</td><td><b>${kacis(s.siparis_no)}</b> <span style="color:#3d4b63">(yalnız sipariş numaran)</span></td></tr>
</table>
<p>Ödemen hesabımıza geçtiği gün paketin açılır ve sana ayrıca e-posta gelir. E-arşiv faturan da bu adrese gönderilir.</p>
<p>Siparişi verdiğin e-postayla <a href="https://tetikte.com/ogrenci.html#uye-ol">tetikte.com'da ücretsiz hesap</a> açmadıysan şimdi açabilirsin; ödeme onaylanınca paket o hesaba kendiliğinden bağlanır.</p>
<p><b>${kacis(IPHONE_SATIR)}</b></p>
<p><a href="https://tetikte.com/on-bilgilendirme.html">Ön Bilgilendirme Formu</a> ve <a href="https://tetikte.com/mesafeli-satis.html">Mesafeli Satış Sözleşmesi</a>'nin bu siparişe ait kopyası bu e-postanın <b>ekindedir</b>; saklamanı öneririz.</p>
<p style="color:#3d4b63">Sorun olursa bu e-postayı yanıtla ya da destek@tetikte.com'a yaz.</p>`, "Bu e-posta, tetikte.com'da verdiğin sipariş üzerine gönderilmiştir.");
  return { konu, metin: satirlar.join("\n"), html };
}

// 21.10 (Cem "iki kere mail gitmesin, günde binlerce sipariş alanlar ne yapıyorsa onu yap"): kartla ödeyene 'alindi' (IBAN)
// maili GİTMEZ; tek mail budur → tekMail=true iken sipariş özeti (no, paket, tutar, ödeme) + sözleşme ekleri de burada.
// Havale seçene 'alindi' (ödeme bilgisi) gitmiştir; bu mail o zaman yalnız "ödemen geldi, paketin açıldı" der.
export function acildiMail(s: { siparis_no: string; ad_soyad: string; paket_ad: string | null; paket: string; paket_bitis: string | null; tutar?: number; odeme?: string | null; sgs_donem?: string | null }, hesapVar: boolean, tekMail = false, yeniHesap = false) {
  const ad = (s.ad_soyad || "").split(/\s+/)[0] || "Merhaba";
  // 28.10 Cem ("7 deneme ön sipariş verecekler"): Sadece 7 Deneme ön satış — "paketin açıldı, hemen başla" YAZILMAZ; denemeler 1 Kasım'da
  // son-20-gun.html'de açılır. Öteki paketlerin maili birebir aynı.
  // 28.10: Yeterlilik Son 20 Gün (son20-yet) de ön satış — denemeler 8 Kasım'da; sayfası henüz yok → adres Hesabım.
  const onYet = s.paket === "son20-yet";
  // 02.11 Cem ("açıldı, hâlâ 1 Kasım açılacak gibi duruyor"): açılış günü geçince ön sipariş değil, "paketin açıldı" maili gider.
  const s20 = s.paket === "son20-sgs" || onYet;
  const onSiparis = s20 && Date.now() < Date.parse(onYet ? "2026-11-08T00:00:00+03:00" : "2026-11-01T00:00:00+03:00");
  const acilisG = onYet ? "8 Kasım 2026" : "1 Kasım 2026";
  const durumAd = onSiparis ? "ön siparişin kayda geçti" : "paketin açıldı";
  const konu = tekMail ? `Siparişin onaylandı: ${s.siparis_no} · ${durumAd}` : `Ödemen onaylandı, ${durumAd}: ${s.paket_ad || s.paket}`;
  const odemeAd = s.odeme === "kart" ? "Kart (iyzico)" : s.odeme === "havale" ? "Havale/EFT" : "";
  // 23.11 SGS 2027: 2027 sınav tarihi açıklanmadan paket_bitis GEÇİCİ üst sınırdır (sgs_donem_tarih.gecici_bitis); mail tarih yazmaz,
  // kuralı yazar ("tarihine kadar" kalıbına oturur: "seçtiğin 2027 SGS'sinden 3 gün sonrası tarihine kadar" olmasın diye paket adına eklenir)
  // 21.12 (Cem "1 ve 2 yap"): 2027 SGS günleri girildi (sgs_donem_tarih, 2026-12-21-sgs2027-donem-tarih.sql) → paket_bitis KESİN
  // (sınav + 3 gün); mail tarihi yazar. paket_bitis boşsa eski kural cümlesi kalır.
  const bitis = s.paket_bitis ? tarih(s.paket_bitis) : "";
  // 23.11 tek dönem: dönem sunucuda siparişe yazılır (sgs_donem); mail dönemin adını söyler
  const donemAd: Record<string, string> = { "2027-nisan": "Nisan 2027 SGS", "2027-temmuz": "Temmuz 2027 SGS", "2027-kasim": "Kasım 2027 SGS" };
  const donemGun: Record<string, string> = { "2027-nisan": "3 Nisan 2027", "2027-temmuz": "17 Temmuz 2027", "2027-kasim": "6 Kasım 2027" };
  if (s.paket === "sgs-2027") {
    const dn = String(s.sgs_donem ?? "");
    s = { ...s, paket_ad: s.paket_bitis
      ? `${s.paket_ad || "SGS 2027 paketi"} · ${donemAd[dn] ?? "Nisan 2027 SGS"}${donemGun[dn] ? " (" + donemGun[dn] + ")" : ""}`
      : `${s.paket_ad || "SGS 2027 paketi"} · erişim ${donemAd[dn] ?? "Nisan 2027 SGS"}'sinden 3 gün sonra biter` };
  }
  const adres = onYet ? "https://tetikte.com/son-20-gun.html?sinav=yeterlilik" : s20 ? "https://tetikte.com/son-20-gun.html" : "https://tetikte.com/ogrenci.html";
  // 31.10: hesabı ödeme anında biz açtıysak (yeniHesap) alıcı "üye ol" demez; Google ya da şifre belirleyerek girer.
  const yeniGiris = `Hesabın bu e-postayla açıldı, ayrıca üye olman gerekmiyor. tetikte.com → Giriş → "Google ile gir" deyip bu e-postanın Google hesabını seç; Google kullanmıyorsan bu e-postayı yazıp "Şifremi unuttum" ile kendine şifre belirle.`;
  const giris = yeniHesap
    ? (onSiparis ? `Son 20 Gün denemelerin ${acilisG}'da hesabında açılır. ${yeniGiris}` : `Paketin hesabında hazır. ${yeniGiris}`)
    : onSiparis
    ? (hesapVar
      ? `Son 20 Gün denemelerin ${acilisG}'da hesabında açılır. O gün tetikte.com'a bu e-postayla giriş yap, Son 20 Gün sayfasından başla.`
      : `Son 20 Gün denemelerin ${acilisG}'da açılır. Bu e-postayla tetikte.com'da ücretsiz hesap aç (Hesabım → Üye ol ya da Google ile); paketin hesabına kendiliğinden bağlanır.`)
    : s20 && hesapVar
    ? "Son 20 Gün denemelerin açık. tetikte.com'a bu e-postayla giriş yap, Son 20 Gün sayfasından hemen başla."
    : hesapVar
    ? "tetikte.com'a bu e-postayla giriş yap; Hesabım'da paketin görünür, soru çözmeye hemen başlayabilirsin."
    : "Bu e-postayla tetikte.com'da ücretsiz hesap aç (Hesabım → Üye ol ya da Google ile); paketin hesabına kendiliğinden bağlanır.";
  // 28.10 Cem onayı (ön satış cayma): açılışa kadar tam iade — sözleşmelerdeki "Ön satış paketleri" maddesiyle aynı.
  const cayma = onSiparis ? `Denemeler açılana kadar (${acilisG} 00:00) bu e-postayı yanıtlayarak cayabilirsin; ödediğin tutarın tamamı iade edilir.` : "";
  // 12.10: alıcı Google ile BAŞKA adresten girdi, paketi göremedi → kendi başına çözebileceği yol mailde yazar
  const baska = `Siteye başka bir e-postayla (ör. Google hesabınla) girdiysen paket orada görünmez: Hesabım → "Ödedim ama paketim görünmüyor"a bas, sipariş numarasını (${s.siparis_no}) ve bu e-postayı yaz; paket o hesaba bağlanır.`;
  const ekCumle = "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'nin bu siparişe ait kopyası bu e-postanın ekindedir; saklamanı öneririz. E-arşiv faturan da bu adrese gönderilir.";
  const ozet = tekMail
    ? [`Sipariş no: ${s.siparis_no}`, `Paket: ${s.paket_ad || s.paket}${bitis ? " · " + bitis + " tarihine kadar" : ""}`,
       `Ödenen tutar (KDV dahil): ${tl(Number(s.tutar))}`, ...(odemeAd ? [`Ödeme: ${odemeAd}`] : [])]
    : [`Paket: ${s.paket_ad || s.paket}${bitis ? " · " + bitis + " tarihine kadar" : ""}`];
  const satirlar = [`Merhaba ${ad},`, "", tekMail ? `Siparişin onaylandı, ödemen alındı ve ${durumAd}.` : `${s.siparis_no} numaralı siparişinin ödemesi hesabımıza geçti.`, "",
    ...ozet, "", giris, "", IPHONE_SATIR, "", ...(cayma ? [cayma, ""] : []), baska, "", adres, "",
    ...(tekMail ? [ekCumle, "https://tetikte.com/on-bilgilendirme.html", "https://tetikte.com/mesafeli-satis.html", ""] : []),
    "Sorun olursa bu e-postayı yanıtla ya da destek@tetikte.com'a yaz.", "", "Sınava tetikte gir."];
  const satir = (k: string, v: string) => `<tr><td style="padding:4px 14px 4px 0;color:#3d4b63">${k}</td><td>${v}</td></tr>`;
  const ust = tekMail
    ? `<p>Siparişin onaylandı, ödemen alındı ve <b>${durumAd}</b>.</p>
<table style="border-collapse:collapse;margin:10px 0">
${satir("Sipariş no", "<b>" + kacis(s.siparis_no) + "</b>")}
${satir("Paket", kacis(s.paket_ad || s.paket) + (bitis ? " · " + kacis(bitis) + " tarihine kadar" : ""))}
${satir("Ödenen (KDV dahil)", "<b>" + kacis(tl(Number(s.tutar))) + "</b>")}
${odemeAd ? satir("Ödeme", kacis(odemeAd)) : ""}
</table>`
    : `<p><b>${kacis(s.siparis_no)}</b> numaralı siparişinin ödemesi hesabımıza geçti.</p>
<p>Paket: <b>${kacis(s.paket_ad || s.paket)}</b>${bitis ? " · " + kacis(bitis) + " tarihine kadar" : ""}</p>`;
  const html = kurumsalMail(`<p>Merhaba ${kacis(ad)},</p>${ust}
<p>${kacis(giris)}</p>
<p><b>${kacis(IPHONE_SATIR)}</b></p>
${cayma ? `<p>${kacis(cayma)}</p>` : ""}
<p style="color:#3d4b63">${kacis(baska)}</p>
<p><a href="${adres}" style="display:inline-block;background:#f3a52a;color:#0f1b2d;font-weight:700;padding:10px 18px;border-radius:9px;text-decoration:none">${s20 && (onSiparis || hesapVar) ? "Son 20 Gün sayfası" : hesapVar ? "Hesabıma git" : "Ücretsiz hesap aç"}</a></p>
${tekMail ? `<p><a href="https://tetikte.com/on-bilgilendirme.html">Ön Bilgilendirme Formu</a> ve <a href="https://tetikte.com/mesafeli-satis.html">Mesafeli Satış Sözleşmesi</a>'nin bu siparişe ait kopyası bu e-postanın <b>ekindedir</b>; saklamanı öneririz. E-arşiv faturan da bu adrese gönderilir.</p>` : ""}
<p style="color:#3d4b63">Sorun olursa bu e-postayı yanıtla ya da destek@tetikte.com'a yaz.</p>`, "Bu e-posta, tetikte.com'da verdiğin sipariş üzerine gönderilmiştir.");
  return { konu, metin: satirlar.join("\n"), html };
}

if (typeof Deno !== "undefined" && Deno.serve) Deno.serve(async (req: Request) => {
  const SB_URL = (Deno.env.get("SUPABASE_URL") ?? "https://bjrleanjpyujtajmazxn.supabase.co").replace(/\/$/, "");
  const SB_SERVICE = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "").trim();
  const RESEND_KEY = (Deno.env.get("RESEND_KEY") ?? "").trim();
  const RESEND_FROM = (Deno.env.get("RESEND_FROM") ?? "Tetikte <bildirim@tetikte.com>").trim();
  const origin = req.headers.get("origin");
  const cors = {
    "Access-Control-Allow-Origin": izinli(origin) ? (origin as string) : "https://tetikte.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, accept",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json; charset=utf-8",
  };
  const cevap = (k: number, g: unknown) => new Response(JSON.stringify(g), { status: k, headers: cors });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (new URL(req.url).searchParams.get("surum") === "1") return cevap(200, { surum: KOD_IMZA, secret: { RESEND_KEY: !!RESEND_KEY, SERVICE: !!SB_SERVICE } });
  if (req.method !== "POST") return cevap(405, { hata: "yalniz POST" });
  if (!SB_SERVICE || !RESEND_KEY) return cevap(503, { hata: "kurulum eksik" });

  let g: { tur?: string; no?: string } = {};
  try { g = await req.json(); } catch { return cevap(400, { hata: "gecersiz istek" }); }
  const tur = g.tur === "acildi" ? "acildi" : g.tur === "alindi" ? "alindi" : "";
  const no = String(g.no ?? "");
  if (!tur || !/^TT-[0-9]{8}-[ACDEFHJKLMNPRTUVXYZ2345679]{4}$/.test(no)) return cevap(400, { hata: "gecersiz istek" });

  const sb = (yol: string, sec?: RequestInit) => fetch(`${SB_URL}/rest/v1/${yol}`, Object.assign({
    headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}`, "Content-Type": "application/json" } }, sec || {}));
  const r = await sb(`siparisler?select=id,siparis_no,ad_soyad,email,paket,paket_ad,tutar,odeme,durum,olusturma,paket_bitis,sgs_donem,alindi_mail,acildi_mail,bagli_kullanici&siparis_no=eq.${encodeURIComponent(no)}&limit=1`);
  if (!r.ok) return cevap(502, { hata: "siparis okunamadi" });
  const s = (await r.json())[0];
  if (!s) return cevap(404, { hata: "siparis yok" });

  let m: { konu: string; metin: string; html: string }; let damga: string;
  // 21.10 tek mail: 'alindi' hiç gitmemişse (kartla ödeyen) 'acildi' siparişin TEK maili olur → özet + sözleşme ekleri onda
  const tekMail = tur === "acildi" && !s.alindi_mail;
  if (tur === "alindi") {
    if (s.alindi_mail) return cevap(200, { success: true, zaten: true });
    if (s.durum !== "odeme_bekliyor" || Date.now() - new Date(s.olusturma).getTime() > 2 * 3600 * 1000) return cevap(409, { hata: "uygun degil" });
    // 08.10 HIZ SINIRI (açılış öncesi güvenlik denetimi): siparisler'e anon satır yazabildiği için bir betik başkasının
    // adresiyle sahte sipariş açıp her birine 'alindi' maili attırabiliyordu (sınırsız; Resend kotası + alan adı itibarı).
    // (1) aynı alıcıya 24 saatte en çok 3 'alindi' maili (ilike: büyük/küçük harf oyunu sayılır; % _ fazla sayar = güvenli yön)
    // (2) aynı IP'den 10 dakikada en çok 5 çağrı (rate_limit_check; rate_log 10 dk'dan eskiyi siler → pencere 600 sn).
    // Sınıra takılan sipariş KAYDI durur (yönetim panelinde görünür), yalnız mail gitmez. Sayaç okunamazsa engellemez.
    // 🚫 GÖRMEZ: sahte siparişin TABLOYA yazılması (o, ekleme hız sınırlı sunucu fonksiyonuna taşınınca kapanır).
    const gun = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    try {
      const say = await sb(`siparisler?select=id&email=ilike.${encodeURIComponent(String(s.email))}&alindi_mail=gte.${encodeURIComponent(gun)}&limit=3`);
      if (say.ok && (await say.json()).length >= 3) { console.log(`siparis-bildirim ${no} alindi SINIR alici`); return cevap(429, { hata: "cok sik" }); }
    } catch { /* sayılamadı: engelleme */ }
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    if (ip) {
      try {
        const rl = await fetch(`${SB_URL}/rest/v1/rpc/rate_limit_check`, { method: "POST",
          headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}`, "Content-Type": "application/json" },
          body: JSON.stringify({ p_ip: "siparis-bildirim:" + ip, p_limit: 5, p_pencere_sn: 600 }) });
        if (rl.ok && (await rl.json()) === false) { console.log(`siparis-bildirim ${no} alindi SINIR ip`); return cevap(429, { hata: "cok sik" }); }
      } catch { /* sayaç yok: engelleme */ }
    }
    m = alindiMail(s); damga = "alindi_mail";
  } else {
    if (s.acildi_mail) return cevap(200, { success: true, zaten: true });
    if (s.durum !== "odendi") return cevap(409, { hata: "odenmemis" });
    // hesap var mı: paket_uyeler üzerinden değil, auth admin ile (e-posta eşleşmesi) — yalnız var/yok
    let hesapVar = false;
    try {
      const u = await fetch(`${SB_URL}/auth/v1/admin/users?page=1&per_page=1000`, { headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` } });
      const j = await u.json(); hesapVar = (j.users || []).some((x: { email?: string }) => String(x.email || "").toLowerCase() === String(s.email).toLowerCase());
    } catch { /* bilinmiyorsa aşağıdaki açma denemesi söyler */ }
    // 31.10 (Cem "google girene girdiği mail adresi ile üyelik açalım"): aynı gün iki alıcı (44CF, X5XF) kartla ödedi ama siteye
    // hiç üye olmadı → paket "hiçbir hesapta açılmadı" listesinde bekledi. Ödenmiş siparişin e-postasıyla hesap yoksa hesabı
    // BURADA açarız (onaylı e-posta, şifresiz): yeni üye tetikleyicisi (yeni_uye_paket_bagla) paketi o an bağlar. Alıcı Google'la
    // aynı adresten girince Supabase onaylı e-postayı aynı hesaba bağlar; e-postayla girecekse "Şifremi unuttum" ile şifre koyar.
    // Yalnız ödenmiş + başka hesaba bağlanmamış siparişte; hesap zaten varsa (liste 1000'i aşmış olabilir) Supabase 422 döner → hesapVar.
    // 🚫 GÖRMEZ: alıcı forma yanlış/yabancı adres yazdıysa hesap o adrese açılır (paket orada; panelden yeniden bağlanır).
    let yeniHesap = false;
    if (!hesapVar && !s.bagli_kullanici) {
      try {
        const h = await fetch(`${SB_URL}/auth/v1/admin/users`, { method: "POST",
          headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}`, "Content-Type": "application/json" },
          body: JSON.stringify({ email: String(s.email).trim().toLowerCase(), email_confirm: true, user_metadata: { full_name: s.ad_soyad || "", kaynak: "siparis" } }) });
        if (h.ok) yeniHesap = true; else if (h.status === 422) hesapVar = true;
        console.log(`siparis-bildirim ${no} hesap ${h.ok ? "acildi" : "acilmadi " + h.status}`);
      } catch { /* açılamazsa eski "hesap aç" metni gider */ }
    }
    m = acildiMail(s, hesapVar || yeniHesap, tekMail, yeniHesap); damga = "acildi_mail";
  }

  // önce damga (iki eşzamanlı istekte iki mail gitmesin): yalnız damga boşsa yazılır
  const d = await sb(`siparisler?id=eq.${s.id}&${damga}=is.null`, { method: "PATCH", body: JSON.stringify({ [damga]: new Date().toISOString() }),
    headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}`, "Content-Type": "application/json", Prefer: "return=representation" } });
  const dj = d.ok ? await d.json() : [];
  if (!dj.length) return cevap(200, { success: true, zaten: true });

  // 08.10: 'alindi' mailine sözleşme ekleri (o anki metin). Okunamazsa ek yok, mail yine gider.
  // 21.10: kartla ödeyende ekler tek maile ('acildi') gider.
  const ekler: { filename: string; content: string }[] = [];
  if (tur === "alindi" || tekMail) {
    const an = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
    for (const [yol, baslik, ad] of [["on-bilgilendirme.html", "Ön Bilgilendirme Formu", "On-Bilgilendirme-Formu"], ["mesafeli-satis.html", "Mesafeli Satış Sözleşmesi", "Mesafeli-Satis-Sozlesmesi"]]) {
      try {
        const y = await fetch(`https://tetikte.com/${yol}`, { headers: { "Cache-Control": "no-cache" } });
        const t = y.ok ? await y.text() : "";
        if (t.length > 1000) ekler.push({ filename: `${ad}-${s.siparis_no}.html`, content: b64(ekHtml(t, baslik, s, an)) });
      } catch { /* ek yok, mail yine gider */ }
    }
    if (ekler.length < 2) console.log(`siparis-bildirim ${no} ${tur} ek eksik (${ekler.length}/2)`);
  }
  const gonder = await fetch("https://api.resend.com/emails", { method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ from: RESEND_FROM, to: [s.email], subject: m.konu, text: m.metin, html: m.html, reply_to: "destek@tetikte.com" }, ekler.length ? { attachments: ekler } : {})) });
  if (!gonder.ok) {
    // gönderilemedi: damgayı geri al ki yeniden denenebilsin
    await sb(`siparisler?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ [damga]: null }) });
    console.log(`siparis-bildirim ${no} ${tur} RESEND ${gonder.status}`);
    return cevap(502, { hata: "mail gonderilemedi" });
  }
  console.log(`siparis-bildirim ${no} ${tur}${tekMail ? " tek-mail" : ""} gonderildi${tur === "alindi" || tekMail ? " ek " + ekler.length : ""}`);
  return cevap(200, { success: true, gonderildi: true });
});
