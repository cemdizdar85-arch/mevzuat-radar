/* ============================================================================
   TETİKTE FİYAT MOTORU — TEK GERÇEK KAYNAK
   Kuruldu 21.08.2026 · Baştan yazıldı 29.08.2026 (Cem onayı: "onay")

   ⚠️ RAKAM DEĞİŞTİRİLECEKSE YALNIZ BURADAN DEĞİŞİR.
   fiyat.html · satin-al.html · radar-fiyat.html üçü de buradan okur;
   birine elle rakam yazmak sayfaları ayırır.

   29.08 KARARLARI (fiyat oturumu, ölçümlü):
   1) GÜN MERDİVENİ KALKTI. Eski yapı sınava kalan güne göre fiyatı kendiliğinden
      yükseltiyordu; 29.08'de patladı (kutu 2.190 yazarken manşet 1.790 diyordu).
      Yerine ÜYE KOTASI: ilk N üye kuruluş fiyatı, sonrası liste fiyatı.
      Kotayı biz kontrol ederiz, sessizce tetiklenmez.
   2) SÜRE 3 AY (90 gün), sınav gününe bağlı değil. Sebep: "sınava kadar" derken
      sınava 20 gün kala alan aynı parayı ödeyip 20 gün alıyordu.
      Açık kapatan kural: paket en yakın sınavı kapsamıyorsa ücretsiz uzatılır.
   3) İKİ DÖNEMLİK PAKET SATILMIYOR. Piyasanın tamamı (Suat 20.000 ikili,
      Prensip 11.000 iki dönem, Deha 8de8 29.250) adayın kalacağını varsayıyor.
      Biz varsaymıyoruz. (25.09 Cem: ikinci dönem %50 ve üst sınav %30 sözleri kaldırıldı — uygulayan mekanizma yoktu.)
   4) DERS/MODÜL BAZLI SATIŞ. Yeterlilik'te ders ders kalınıyor; kaldığı 2 dersi
      olan adama 8 derslik paket satmak onu dışarıda bırakıyordu.
   5) İÇERİK KADEMESİ YOK. Ucuz pakette de konu notu ve madde bağı var —
      farkımızı göstermeyen paket, bedava rakibin kopyası olur.

   ⚠️ Sınav tarihi ROBOTLA DEĞİŞTİRİLMEZ; elle teyitle güncellenir.
   ============================================================================ */

var KDV_ORAN = 0.20;

/* Tarihler TÜRMOB 2027 Yılı Sınav Takvimi'nden (PDF 04.12.2026, 21.12.2026'da okundu): Staja Giriş 1. dönem 3 Nisan 2027,
   SMMM 1. dönem 20 Mart 2027. Eski hâl (2026 sınavları) geçmişte kaldığı için bitisTarihi() "sınav + 3 gün" sözünü
   uygulayamıyordu (21.12 dış rapor: ana sayfa 20 Mart, satın alma 21 Mart). ⚠ mobil uygulama doğrulaması
   (radar-app/edge/magaza-dogrula.ts SINAV_TARIHI) ve yonetim.html SINAV_GUNU AYNI commit'te değişir (mobil/magaza-sinavi.js C2).
   Sınav geçince bir sonraki dönem yazılır (2. dönem: SGS 17 Temmuz, SMMM 24 Temmuz 2027). */
var SINAVLAR = [
  { ad:'Staja Giriş', tarih:'2027-04-03', yazi:'3 Nisan 2027', anahtar:'sgs' },
  { ad:'Yeterlilik',    tarih:'2027-03-20', yazi:'20 Mart 2027', anahtar:'yeterlilik' }
];
/* 21.12.2026 Cem ("kampanya süresini 31 Ocak 2027'ye taşıyalım, sitede her yerde, hem bitirme hem SGS"): açılış fiyatının son
   günü TEK yerden. Geçiş anı FIYAT.sgs2027.gecis + FIYAT.yet2027.gecis (sunucu iyzico-odeme.ts aynı dosyayı okur);
   ekrandaki "31 Ocak'a kadar" / "1 Şubat'tan" yazıları bu nesneden. Tarih değişirse İKİSİ birlikte değişir. */
var KAMPANYA_SON = { son:'31 Ocak', sonTam:'31 Ocak 2027', sonra:'1 Şubat', sonraTam:'1 Şubat 2027' };

/* ---------------------------------------------------------------------------
   RESMÎ HARÇLAR — fiyat argümanımızın belkemiği. Hepsi BİRİNCİL kaynaktan,
   29.08.2026'da yeniden okundu. Sayfa bu rakamları kendisi yazar; elle
   kopyalanmaz (eskiyince tek yerden güncellenir).
   Kaynak 1: TESMER 2026 Yılı Sınav ve Eğitim Ücretleri (kendi PDF'i)
   Kaynak 2: KGK 2026 Ücret Listesi (29.12.2025 tarihli Kurul kararı)
--------------------------------------------------------------------------- */
var HARC = {
  sgs:        { basvuru:1635, itiraz:820 },
  yeterlilik: { ilkBasvuru:10080, ders:1260, itiraz:910 },
  /* KGK sınavı a-g konu yapısındadır. TEMEL ALAN = a-d (4 konu); e/f/g
     (sermaye piyasası · bankacılık · sigortacılık) EK ALANLARDIR ve ayrı
     yetki içindir. Ürünümüz temel alandır → çapa 4 konu, 7 değil.
     ⚠️ KGK'da harç ÇAPA OLARAK ZAYIFTIR (4 konu e-sınav 4.200 TL, 31.12.2026 kılavuzu; bizim
     tüm modüller 3.990 TL). Bu yüzden KGK'nın satış çapası harç değil KURS
     fiyatıdır: 29.08 ölçümü — Suat Hoca tam paket 13.500, modül 5.250;
     Deha online full 15.120. Harç bilgi olarak yazılır, "ucuzuz" iddiası
     KURULMAZ. Yeterlilik'te tersi geçerli: orada her basamak harçtan ucuz. */
  kgk:        { konu:565, konuESinav:1050, belge:1885, temelAlanKonu:4, ekAlanKonu:3 },
  diger:      { stajDosya:10500, zorunluEgitim:7890, stajyerKimlik:1540 }
};
var HARC_KAYNAK = {
  tesmer:'https://www.tesmer.org.tr/wp-content/uploads/2024/12/TESMER_2026_yili_ucretler-2.pdf',
  tesmerTarih:'29.08.2026',
  kgk:'https://www.alomaliye.com/2026/01/03/2026-yili-kamu-gozetimi-kurumu-hizmetlere-iliskin-ucret-listesi/',
  kgkTarih:'29.08.2026'
};

/* ---------------------------------------------------------------------------
   KOTA — kurucu fiyatının bitiş şartı. Kota dolunca fiyat liste fiyatına ÇIKAR — bu bir söz,
   tutulmazsa "üstü çizili sahte fiyat" yapmış oluruz (Ticari Reklam ve HTU Yön. m.14 + Ek A-7).
   27.09.2026 CEM KARARI: SGS ve Yeterlilik'te "ilk 1.000 kurucu" (sınav başına ayrı sayılır,
   yalnız ÖDEYEN: siparisler durum='odendi' + magaza_siparis verildi/tuketildi).
   Sayaç 27.09'dan beri EKRANDA GÖSTERİLİR ama yalnız sunucu gerçek sayıyı verirse
   (rpc kurucu_sayac, radar-app/sql/2026-09-27-kurucu-sayac.sql). Sunucu yanıt vermezse satır
   HİÇ çizilmez — tahmini/uydurma sayı yazılmaz.
--------------------------------------------------------------------------- */
var KOTA = { sgs:1000, yeterlilik:1000, kgk:150, radar:300, kurucu:100 };

/* Erişim: en az 3 ay VE en yakın sınavın gününe kadar (hangisi geçse). 25.09'dan beri vitrinde 'sınava kadar' yazılır. */
var SURE_GUN = 90;

/* Kart ödemesi açıldığında true yapılır — taksit satırları o zaman görünür.
   Bugün havale/EFT var, taksit YOK; kapalıyken hiçbir yerde taksit yazmaz. */
var TAKSIT_ACIK = false;
var TAKSIT_ADET = 3;

/* ---------------------------------------------------------------------------
   ELÇİ KODU — 15.09.2026 Cem kararı: elçi koduyla alan takipçiye SGS'de 400 TL
   indirim; 25.09'da 480'e çıkmıştı, 27.09 CEM KARARIYLA yine 400 TL KDV dahil (2.995 → 2.595; 01.10 fiyatıyla 2.988 → 2.588). İndirimin geçerliliğine SUNUCU karar verir
   (radar-app/sql/2026-09-15-elci-programi.sql · siparis_elci_damga); buradaki
   rakam yalnız EKRAN gösterimidir ve sunucudaki elci_indirim tablosuyla AYNI olmalı.
   acik=false iken satin-al.html'de kod alanı HİÇ görünmez: SQL basılmadan
   açılırsa takipçi indirimi ekranda görür ama sipariş indirimsiz yazılır.
   SQL basılıp doğrulandıktan sonra true yapılır.
   29.09: Yeterlilik TÜM DERSLER de 400 TL (27.09 Cem: 3.490 → 3.090); 1–4 ders merdiveni indirimsiz
   (1 derste 1.190 − 400 − 750 komisyon zarar yazar). Sunucudaki elci_indirim ile birebir.
   Elçiler kendi panelinden (elci.html) satış adedini ve komisyonunu görür.
   29.09 AÇILDI: SQL Cem tarafından basıldı; anonim ölçüm AE42 → sgs 400 · yeterlilik-tum 400 · yeterlilik-1 0
   (bu nesneyle birebir), panel fonksiyonları anona 401. Site aynı akşam yayına girdi (GONG f28cf522).
   01.10 TEK DERS (Cem "150 tl olsun" + "50 olsun"): 1–4 ders paketinde alıcıya DERS BAŞINA 50 TL indirim (8 ders × 50 = tüm dersler 400), elçiye DERS BAŞINA 150 TL
   komisyon; kademe sayacına girmez. Sunucu: radar-app/sql/2026-10-01-elci-ders-komisyonu.sql
   (elci_indirim.sabit_komisyon_tl). dersKomisyon buradaki ekran gösterimidir, sunucuyla birebir olmalı.
   ⚠ SQL basılmadan elci_kodu_kontrol bu paketlerde 0 döner → satın almada 'kod bulunamadı' yazar, indirim uygulanmaz.
--------------------------------------------------------------------------- */
var ELCI = { acik:true, indirim:{ sgs:400, 'yeterlilik-tum':0, 'yeterlilik-1':0, 'yeterlilik-2':0, 'yeterlilik-3':0, 'yeterlilik-4':0 },   /* 23.11 Cem 'Yeterlilik 2027de elci indirimi kaldiralim, girersek haber veririz' (sunucu: radar-app/sql/2026-11-23-yet-2027-indirimsiz.sql); dersKomisyon degismedi */
             dersKomisyon:{ 'yeterlilik-1':150, 'yeterlilik-2':300, 'yeterlilik-3':450, 'yeterlilik-4':600 },
             bicim:/^[A-Z0-9]{3,12}$/ };

/* 27.10.2026 GEÇENE KADAR TETİKTE (Cem: "ful paket 600 tl indirim"): 1 Kasım 2026 23:59 TR'ye kadar SGS'de elçi ve kanal
   kodları 600 TL indirir (ERKEN600 · INSTA600 · GOOGLE600 · TELEGRAM600; eski ...400 kodları da 600). Sunucu: elci_indirim
   sgs = 600 (radar-app/sql/2026-10-27-gecene-kadar-tetikte.sql); süre bitince erken-kayit-kapat.yml kodları kapatır, sgs
   satırını 400'e (elçi sözleşmesi Madde 5) geri yazar. Yukarıdaki ELCI.indirim sözleşme tutarıdır, değişmedi. */
var ERKEN_KAYIT = { bitis:Date.UTC(2026, 10, 1, 21, 4, 59), indirim:600, kod:'ERKEN600' };
function erkenKayitAcik(){ return Date.now() < ERKEN_KAYIT.bitis; }
if(erkenKayitAcik()){ ELCI.indirim.sgs = ERKEN_KAYIT.indirim; }
/* 28.10.2026 YETERLİLİK ERKEN KAYIT (Cem: "Tüm dersler 3.468 yerine 2.868 TL, kodsuz, 7 Kasım 23:59'a kadar, SGS'deki gibi her
   yerde aynı rakam"): yalnız yeterlilik-tum; sunucu elci_indirim yeterlilik-tum = 600 + kanal kodu ERKENYET600
   (radar-app/sql/2026-10-28-yet-erken-kayit.sql); satın almada kod kutusu boşsa kendiliğinden uygulanır (satin-al otoKod).
   Süre bitince erken-kayit-yet-kapat.yml kodu kapatır, satırı 400'e geri yazar; site bu tarihle kendiliğinden eski fiyata döner. */
/* 28.10 Cem ("ders ders tam fiyatın altında kaldı, örnek 4 ders" → "ders başı 120 TL indir"): erken kayıtta 4 ders 2.988,
   tüm dersler 2.868'di. Ders merdiveni de ders başı 120 TL (KDV dahil) iner: 1.068 / 1.668 / 2.148 / 2.508 · tüm 2.868
   (+KDV 890 / 1.390 / 1.790 / 2.090 / 2.390). Sunucu: radar-app/sql/2026-10-28-yet-erken-ders.sql; kapanışta 50/100/150/200. */
/* 02.11 Cem ("600 TL indirimleri iptal, bütün fiyatlar aynı olsun"): erken kayıt 7 Kasım yerine SGS'yle birlikte bitti. */
var ERKEN_YET = { bitis:Date.UTC(2026, 10, 1, 21, 4, 59), indirim:600, kod:'ERKENYET600', paket:'yeterlilik-tum',
                  ders:{ 'yeterlilik-1':120, 'yeterlilik-2':240, 'yeterlilik-3':360, 'yeterlilik-4':480 } };
function erkenYetAcik(){ return Date.now() < ERKEN_YET.bitis; }
function erkenYetInd(id){ return !erkenYetAcik() ? 0 : id === ERKEN_YET.paket ? ERKEN_YET.indirim : (ERKEN_YET.ders[id] || 0); }
if(erkenYetAcik()){ ELCI.indirim[ERKEN_YET.paket] = ERKEN_YET.indirim;
  for(var _ed in ERKEN_YET.ders){ ELCI.indirim[_ed] = ERKEN_YET.ders[_ed]; } }
/* Erken kayıt süresince paketin KDV dahil indirimli tutarı (yoksa 0), kodu ve bitiş yazısı — sayfalar tek yerden okur */
function erkenNet(p){ if(!p) return 0; if(p.id === 'sgs' && erkenKayitAcik()) return p.fiyat - ERKEN_KAYIT.indirim;
  if(erkenYetInd(p.id)) return p.fiyat - erkenYetInd(p.id); return 0; }
function erkenKod(id){ return (id === 'sgs' && erkenKayitAcik()) ? ERKEN_KAYIT.kod : erkenYetInd(id) ? ERKEN_YET.kod : ''; }
function erkenBitisYazi(id){ return id === 'sgs' ? '1 Kasım 23:59\'a kadar' : '7 Kasım 23:59\'a kadar'; }

/* ÖZEL İNDİRİM KODU — 19.10.2026 Cem ("birisine 600 TL indirim" → "hem yeterlilik hem SGS için bir kod").
   Yönetim panelinden kişiye üretilir, tek kullanımlık; paketler, paket başına tutar ve süre kodun kendisinde (sunucu:
   ozel_kod tablosu, radar-app/sql/2026-10-19-ozel-indirim-kodu.sql + -ozel-kod-paket-tutar.sql). Burada yalnız kod
   BİÇİMİ var (satın almada elçi kodundan ayırmak için). Elçi kodu / anlık teklifle üst üste binmez (sunucu zorlar). */
var OZEL_KOD = { bicim:/^OZ[ACDEFHJKLMNPRTUVXYZ2345679]{6}$/ };

/* ---------------------------------------------------------------------------
   ANLIK TEKLİF — 12.10.2026 CEM KARARI ("tek ders için 200 TL" · "süre olmasın, anlık gibi olsun").
   Yeterlilik seviye testi / Sınav Provası sonucunda EN ZAYIF derse tek ders teklifi (anlik-teklif.js çizer).
   Teklif o sonuç için BİR KEZ gösterilir; sayaç, süre, kıtlık ifadesi YAZILMAZ (Ticari Reklam Yön. m.13-14, Ek-A).
   İndirimin geçerliliğine SUNUCU karar verir: belirteç hesaba bağlı, tek kullanımlık
   (radar-app/sql/2026-10-12-anlik-teklif.sql · anlik_teklif_ayar + siparis_teklif_damga). Buradaki rakam
   yalnız EKRAN gösterimidir ve sunucudaki anlik_teklif_ayar ile AYNI olmalı. KDV dahil.
   sinav → paket: bu turda yalnız Yeterlilik (Cem SGS'ye karar vermedi); açmak için satır + SQL satırı.
   Elçi indirimiyle üst üste binmez (sunucu da zorlar).
--------------------------------------------------------------------------- */
/* 12.10 (Cem "evet bunları yapalım"): İKİ seçenek - en zayıf ders tek ders −200 · tüm 8 ders −600 ("önerilen").
   Ara paketler (2/3/4 ders) teklife girmez. Elçi koduyla müşteri lehine TEK indirim (sunucu karar verir). */
/* 23.11 Cem: Yeterlilik 2027de anlik teklif KAPALI (sunucu anlik_teklif_ayar acik=false) */
var ANLIK_TEKLIF = { acik:false, paket:{ yeterlilik:'yeterlilik-1' }, tum:{ yeterlilik:'yeterlilik-tum' },
                     indirim:{ 'yeterlilik-1':200, 'yeterlilik-tum':600 } };
function anlikTeklifPaket(pid){
  var ind = ANLIK_TEKLIF.indirim[pid], p = paketBul(pid);
  if(!p || !p.acik || !(ind > 0) || !(p.fiyat > ind)) return null;
  return { paket:pid, once:p.fiyat, simdi:p.fiyat - ind, indirim:ind };
}
/* Tek ders seçeneği: { paket, once: kuruluş fiyatı, simdi: indirimli, indirim } KDV dahil · teklif yoksa null */
function anlikTeklifFiyat(sinavAnahtar){
  if(typeof ANLIK_TEKLIF === 'undefined' || ANLIK_TEKLIF.acik !== true) return null;
  var pid = ANLIK_TEKLIF.paket[sinavAnahtar];
  return pid ? anlikTeklifPaket(pid) : null;
}
/* Tüm dersler seçeneği (önerilen) · yoksa null */
function anlikTeklifTum(sinavAnahtar){
  if(typeof ANLIK_TEKLIF === 'undefined' || ANLIK_TEKLIF.acik !== true || !ANLIK_TEKLIF.tum) return null;
  var pid = ANLIK_TEKLIF.tum[sinavAnahtar];
  return pid ? anlikTeklifPaket(pid) : null;
}

/* ---------------------------------------------------------------------------
   İÇERİK HAZIR MI — 15.09.2026 CEM KARARI ("1.2.3 yap"): soru sayfası yayında
   olmayan sınavın paketi SATILMAZ, ÖN KAYIT alınır. Ölçüm 15.09: sitede soru
   bankası, ücretsiz deneme ve seviye testi yalnız Staja Başlama için var;
   Yeterlilik ve KGK paketleri satışta görünüyordu ama alan kişinin girecek
   sayfası yoktu (kasada soru var, yayında sayfa yok).
   false iken: satin-al.html bu paketleri listelemez · fiyat.html düğmesi
   "Ön kayıt ol" olur (ucretsiz-dene.html?sinav=...#onkayit) · ana sayfa ön kayda
   yönlendirir (uye-durumu.js SINAVLAR.icerik ile AYNI tutulur).
   Sayfalar yayına girince true yapılır; iki dosya birlikte değişir.
--------------------------------------------------------------------------- */
/* 24.09 Cem ("bu da satışta" + "1.2.3 ÜÇÜNÜ DE YAP"): Yeterlilik SATIŞA AÇILDI. Dayanak: kaydir/smmm 8 ders sayfası
   yayında (18.09), paket-kapisi.js yeterlilik paketine açıyor, paket_soru kasası basılı (16.09). uye-durumu.js ile AYNI commit. */
var ICERIK_HAZIR = { sgs:true, yeterlilik:true, kgk:false };

/* 13.10.2026 KGK AÇILIŞ HAZIRLIĞI (site kolu): KGK'nın açılış anahtarı yukarıdaki kgk:true + uye-durumu.js SINAVLAR.kgk.icerik
   (aynı commit). Açılınca ana sayfa sekmesi, fiyat kartı, satın alma, sorular.html dizini (motor/soru-dizini.js bu satırı okur),
   ucretsiz-dene sekmesi ve robots.txt (arac/robots-yaz.ps1 bu satırı okur, -Yaz ile yeniden yazılır) kendiliğinden açılır.
   KGK MODÜL MERDİVENİ (kgk-1/2/3 + Yeterlilik+KGK) AÇILIŞTA SATILMAZ, yalnız "dört konunun tamamı" (kgk-tum). Ölçüldü 13.10:
   (1) radar-app/sql/2026-10-05-otomatik-paket.sql ve 2026-10-05-yonetim-islemleri.sql seçilen dersleri yalnız yeterlilik-[1-4]
       için paket_uyeler.dersler'e yazar → kgk-1 alan kişiye KGK'nın tamamı açılırdı (tek konu parasına dört konu);
   (2) DERSLER.kgk modül adları sitedeki ders adlarıyla (veri/soru-dizini.json kgk: "Türkiye Muhasebe Standartları", "Kurumsal Yönetim",
       "Finansal Yönetim", "Türkiye Denetim Standartları"…) birebir değil → yazılsaydı da ders kilitli kalırdı (10.10 "Temel Hukuk" olayı).
   true yapmadan önce: SQL göçü (kgk-[1-3] → dersler) + modül→ders eşlemesi + arac/ders-adi-kapisi.js KGK kolu.
   13.10 akşam (site kolu): ÜÇÜ DE KURULDU — radar-app/sql/2026-10-13-kgk-modul-paket.sql (_siparis_isle kgk-[1-3] →
   dersler; seçim boşsa açmaz; kurucu_sayac kgk satırı) · KGK_MODUL_DERS + kgkModulDersleri (aşağıda; satin-al.html
   siparişe sitedeki ders adlarını yazar) · ders-adi-kapisi.js KGK kolu (dogrula.yml). Anahtarı çevirmek Cem kararı
   (fiyat/paket). true olunca kgk-1/2/3 + Yeterlilik+KGK satışa, fiyat.html YMM/tek konu satırı + muafiyet tablosu açılır. */
var KGK_PAKET_MERDIVENI = false;

/* ---------------------------------------------------------------------------
   KDV HARİÇ GÖSTERİM — 25.09.2026 CEM KARARI ("sitede artı KDV olarak yazalım, KDV'siz fiyatı görelim").
   Risk Cem'e iki kez yazıldı: 6502 m.54 + Fiyat Etiketi Yönetmeliği tüketiciye tüm vergiler dahil tutar
   gösterilmesini ister. Riski küçültmek için KDV dahil toplam HER YERDE hemen altında yazar; ödeme özeti
   KDV dahildir. Yalnız SGS: diğer paketler KDV dahil yuvarlak kuruldu (1.190 → '991,67 + KDV' olurdu).
   Kapatmak için sgs:false yeter; sayfalar bu iki yardımcıyı okur.
   27.09.2026 CEM KARARI ("tamam bu fiyatları uygula"): KAPATILDI. Ana rakam KDV dahil yazılır —
   Ticari Reklam ve HTU Yön. m.13/2 "reklamda fiyat tüm vergiler dahil toplam satış fiyatı" (resmî metin
   26.09'da mevzuat.gov.tr'den okundu). Rakiplerin bir kısmı '+KDV' yazıyor; bu bizim için kıyas avantajı.
   01.10.2026 CEM KARARI (22:17, KDV oturumu iletti: "sitede kdv hariç rakam görmek istiyorum"): YENİDEN AÇILDI, riski bilerek.
   Ana rakam '+ KDV', KDV dahil toplam HER YERDE hemen altında/yanında; ödeme özeti KDV dahil. Yalnız SGS (yeterlilik
   ayrıca soruluyor). İSTİSNA: fiyat.html kurs kıyas cümlesi (vurusFiyat) KDV dahil kalır — kurs fiyatı KDV dahil
   yazılmışken bizimkini hariç yazmak farklı temelde kıyas olurdu (karşılaştırmalı reklam).
--------------------------------------------------------------------------- */
/* 01.10 (aynı gece) Cem "bitirme artı kdv olarak göster": Yeterlilik paketleri de '+ KDV' (anahtar paket kimliğiyle). */
var KDV_HARIC_GOSTER = { sgs:true, 'sgs-2027':true, 'son20-sgs':true, 'son20-yet':true,'yeterlilik-1':true, 'yeterlilik-2':true, 'yeterlilik-3':true, 'yeterlilik-4':true, 'yeterlilik-tum':true };
/* 27.10: 999 TL'nin KDV hariç tutarı 832,50 (yuvarlanırsa 833 + KDV = 999,60 olurdu); kuruşlu tutar iki haneyle yazılır. */
function kdvHaric(n){ var h = Math.round(n / (1 + KDV_ORAN) * 100) / 100; return h % 1 ? h.toLocaleString('tr-TR', { minimumFractionDigits:2, maximumFractionDigits:2 }) : tl(h); }
function fiyatAna(id, n){ return KDV_HARIC_GOSTER[id] ? kdvHaric(n) + ' TL + KDV' : tl(n) + ' TL'; }
function fiyatDahilNot(id, n){ return KDV_HARIC_GOSTER[id] ? 'KDV dahil ' + tl(n) + ' TL' : ''; }
/* 05.10 Cem ("KDV'yi küçük göster, bas bas KDV gösteriyorsun"): HTML basan yerler için aynı metin, KDV ekleri küçük ve
   soluk (stil.css .kdv-ek / .kdv-dahil). Metin ve rakam yukarıdakilerle AYNI; yalnız görünüş. KDV dahil toplam okunur
   boyda kalır (en az 12px) - Fiyat Etiketi Yön. tüketiciye toplamın görünmesini ister. */
function fiyatAnaHtml(id, n){ return KDV_HARIC_GOSTER[id] ? kdvHaric(n) + ' TL<small class="kdv-ek"> + KDV</small>' : tl(n) + ' TL'; }
function fiyatDahilHtml(id, n){ var d = fiyatDahilNot(id, n); return d ? ' <small class="kdv-dahil">(' + d + ')</small>' : ''; }

/* ---------------------------------------------------------------------------
   FİYATLAR — kuruluş / liste çifti. TL, KDV DAHİL (sınav tarafı). Rakamlar hep KDV dahil tutulur;
   ekranda SGS 25.09'dan beri '+ KDV' gösterilir (KDV_HARIC_GOSTER), hesap değişmez.
   Sınav tarafı KDV dahil olmak ZORUNDA: 6502 m.54 + Fiyat Etiketi Yönetmeliği,
   tüketiciye satışta tüm vergiler dahil tek tutar gösterilir.
--------------------------------------------------------------------------- */
var FIYAT = {
  /* 15.09.2026 CEM KARARI: "1.990 + KDV" → etikette 2.390 (KDV dahil); liste 2.490 + KDV → 2.990.
     Gerekçe: rakip taraması (58 kurum) — uygulamalar 499, kurslar 4.500+; "ucuz = kalitesiz" algısı olmasın.
     Yeterlilik ve KGK bilerek DEĞİŞMEDİ (Cem: "bitirme ve KGK aynı kalsın").
     15.09 aksam GUNCELLEME (Cem onayi): kurulus 2.590. Elci koduyla 400 TL indirim -> takipci 2.190 oder.
     Kodsuz alan 2.590 oder; elci satisinda bize kalan ayni (2.190 uzerinden).
     25.09.2026 CEM KARARI: kurulus 3.390 (2.825 + KDV) / liste 3.990. Hedef: elci kodlu satista
     (3.390 - 400 = 2.990) 1.000 TL komisyon, %5 kart kesintisi ve %25 KV sonrasi bize 1.007 TL kalsin;
     elcisiz satista 1.992 TL. Etikette KDV dahil tutar buyuk, altinda 'KDV haric' kucuk (6502 m.54).
     25.09.2026 (aksam) CEM KARARI 'F isle': kurulus 2.590 + KDV = 3.108 (ilk 500) / liste 2.990 + KDV = 3.588.
     Elci kodu 400 + KDV = 480 TL -> takipci 2.190 + KDV = 2.628 oder. Kart acilinca 3 taksit (ayda 1.036 / 1.196).
     Rapor: Masaustu Tetikte-SGS-Fiyat-Raporu-20260925-v2.xlsx (1.000 uyede ~1,69 milyon TL net, %8 taksit komisyonuyla).
     Bant gerekcesi: uygulamalar 400-2.000, video 4.500-7.700 -> 3.108 uygulama rafinin ustunde, 'ucuz' okunmaz.
     27.09.2026 CEM KARARI ("tamam bu fiyatları uygula"): KURUCU 1.000 + LİSTE İKİ KATI. SGS kurucu 2.995 (ilk 1.000
     ödeyen) / liste 5.990; Yeterlilik merdiveninin listesi kurucu × 2 (tüm dersler 3.490 / 6.990). Hepsi KDV dahil.
     Liste fiyatı gerçekten uygulanacak fiyattır (video paketleri 5.900'e, canlı kurslar 8.500-14.000'e çıkıyor);
     'yüzde 50 indirim' DENMEZ (o fiyattan satış yapılmadı, m.14/3) -> '1.000 kurucudan sonra 5.990 TL' denir.
     Kalan (elçisiz, KDV + %8 kart + %25 KV sonrası): 2.995 -> ~1.690 · 5.990 -> ~3.380 · elçili 750 komisyonla ~900.
     01.10.2026 CEM KARARI ("tamam 2490 tl artı kdv uygula"; şart: KDV dahil 3.000'i geçmesin): kurucu 2.490 + KDV = 2.988 /
     liste 4.990 + KDV = 5.988. Ekranda '+ KDV' tam sayı çıksın diye KDV dahil tutar 1,2'nin katı. Elçi kodu 400 TL KDV dahil
     DEĞİŞMEDİ → takipçi 2.588 öder (Cem'in elçilere ilk paylaşımı "2.590, 400 TL indirim"; söz tutulur).
     Kalan (tahmin, 750 komisyon, %25 KV): elçili havale ~1.055 / kart ~900. Fiyat düştü → m.14 sahte indirim riski yok. */
  sgs:            { kurulus:2988, liste:5988 },   /* 23.11: 2026 SGS paketi SATIŞTAN KALKTI (acik:false); eski alıcının erişimi aynen */
  /* 23.11.2026 CEM KARARI — SGS 2027 PAKETİ (21.12: açılış 31.01.2027 23:59'a uzadı, KAMPANYA_SON): 31.12.2026 23:59 (TR) dahil 2.988 TL + KDV = KDV dahil 3.585,60; 1 Ocak 2027 00:00'dan
     7.488 TL + KDV = KDV dahil 8.985,60. Geçiş KOTA değil TARİH: gecis = 1 Ocak 2027 00:00 TR (epoch ms). Üstü çizili eski fiyat YOK
     (Fiyat İndirimi Yön.); ekranda "1 Şubat 2027'den itibaren 7.488 TL + KDV" yazar (21.12'ye dek "1 Ocak"). Bugünkü Tam Paketten (2.490 + KDV) %20 YÜKSEK
     → reklamda "2026 fiyatıyla" DENMEZ. Kotasız; elçi / özel kod / erken kayıt kodu işlemez (sunucu da reddeder).
     taksit: 3 = kartla 3 taksit gösterimi ("3 × 1.195,20 TL") + iyzico'da 3 taksit açık. 0 = kapalı. Cem ödeme firmasıyla taksit
     anlaşmasını yapınca 3 yapılır; iyzico-odeme.ts aynı alanı okur (taksitsiz ödeme sayfası taksit göstermez, gösterim de kalkar).
     ⚠ Bu nesneyi sunucu (radar-app/edge/iyzico-odeme.ts fiyatlar()) JSON diye okur: değer yalnız sayı, ifade/fonksiyon YAZILMAZ. */
  sgs2027:        { kurulus:3585.6, liste:8985.6, gecis:1801429200000, taksit:3 },   /* 21.12 Cem: gecis 1 Ocak → 1 Şubat 2027 00:00 TR */   /* 23.11 Cem "peşin fiyatına 3 taksit imkânı var diyelim": AÇIK. iyzico ölçümü (?taksit=1, para çekmez) 7 kart ailesinde 3 × 1.195,20 = 3.585,60 */
  /* 27.10.2026 CEM KARARI ("sadece soru alana 999 tl"): Son 20 Gün "Sadece 7 Deneme" — 7 deneme + konu görevleri,
     sitedeki diğer SGS soruları YOK. KDV dahil 999 (832,50 + KDV). Kotasız; elçi/erken kayıt kodu işlemez. */
  son20Sgs:       { kurulus:999, liste:999 },
  son20Yet:       { kurulus:999, liste:999 },   /* 28.10 Yeterlilik Son 20 Gün ön satış (8 Kasım'da açılır) */
  /* Yeterlilik ders merdiveni — her basamak RESMÎ HARÇTAN UCUZ:
     1 ders 1.188 < 1.260 · 2 ders 1.908 < 2.520 · 3 ders 2.508 < 3.780
     4 ders 2.988 < 5.040 · tüm dersler 3.468 < 10.080 (01.10 fiyatları, KDV dahil)
     ⚠ 27.09: liste (kurucu x 2) harçtan PAHALI; 'harçtan ucuz' cümlesi yalnız kurucu fiyatı için doğrudur. */
  /* 01.10.2026 CEM KARARI ("bitirme artı kdv olarak göster" + tablo onayı): '+ KDV' tam sayı çıksın diye KDV dahil
     tutarlar 1,2'nin katı; hepsi eski fiyatın altında, hepsi hâlâ harçtan ucuz (1.188 < 1.260 …).
     Ekranda: 990 / 1.590 / 2.090 / 2.490 / tüm 2.890 + KDV · liste ×2 (1.980 / 3.180 / 4.180 / 4.980 / 5.780 + KDV).
     Elçi indirimi KDV dahil aynı (tüm 400, ders başı 50) → sunucu elci_indirim değişmedi. */
  /* 23.11 Cem ("taksit 3 taksit yapıyoruz sgs ve bitirmede 2027 için"): Yeterlilik paketlerinde de peşin fiyatına 3 taksit — taksit:3.
     Ölçüldü 23.11 (iyzico-odeme ?taksit=1&paket=<id>, para çekmez): beş tutarın beşinde 7 kart ailesinde 3 taksit toplamı = peşin
     (396×3=1.188 · 636×3=1.908 · 836×3=2.508 · 996×3=2.988 · 1.156×3=3.468). AÇIK. */
  yeterlilik:     [ null, {kurulus:1188,liste:2376,taksit:3}, {kurulus:1908,liste:3816,taksit:3},
                          {kurulus:2508,liste:5016,taksit:3}, {kurulus:2988,liste:5976,taksit:3} ],
  yeterlilikTum:  { kurulus:3468, liste:6936, taksit:3 },
  /* 23.11.2026 CEM KARARI ("A — SGS'nin aynısı … peşin fiyatına 3 taksit"): YETERLİLİK 2027. 28 Kasım 2026 sınavına kadar yukarıdaki fiyat;
     29.11.2026 00:00 TR'den 31.12.2026 23:59'a kadar (21.12 Cem: 31.01.2027 23:59'a uzadı) AÇILIŞ (+%20: 1.188 / 1.908 / 2.508 / 2.988 / 3.468 + KDV), 1 Ocak 2027'den
     açılışın 2,5 katı (2.988 / 4.788 / 6.288 / 7.488 / 8.688 + KDV). KDV dahil tutulur (×1,2). Geçiş TARİHLE kendiliğinden; kota yok.
     Siparişin OLUŞTUĞU an esas (iyzico-odeme.ts). Dizinler ders sayısı (0 boş). ⚠ Sunucu JSON okur: yalnız sayı. */
  /* 23.11 akşam Cem ("fiyatları yeni fiyat yap, bir gün içinde kimse almaz, site yeni fiyatlar olsun sadece"): başlangıç 29.11 yerine
     23.11.2026 20:50 TR (bu değişikliğin canlıya çıktığı an); öncesinde verilmiş ödeme bekleyen sipariş eski fiyatından ödenir. */
  yet2027:        { baslangic:1795456200000, gecis:1801429200000,   /* 21.12 Cem: açılış 31 Ocak 2027 23:59'a kadar (eski 31.12.2026) */
                    acilis:[0, 1425.6, 2289.6, 3009.6, 3585.6], son:[0, 3585.6, 5745.6, 7545.6, 8985.6],
                    acilisTum:4161.6, sonTum:10425.6 },
  /* KGK modül merdiveni — çapa e-sınav harcı: 7 modül × 1.050 = 7.350 TL (31.12.2026 kılavuzu) */
  kgk:            [ null, {kurulus:1490,liste:1990}, {kurulus:2490,liste:3290},
                          {kurulus:3190,liste:4190} ],
  kgkTum:         { kurulus:3990, liste:5490 },
  yeterlilikKgk:  { kurulus:5990, liste:8490 }
  /* 02.10.2026 Cem: "son 15 gün planımız yok" -> son15 (890 TL) kaldırıldı; ürün hiçbir sınavı açmıyordu. */
};

/* ---------------------------------------------------------------------------
   RADAR — B2B, fiyatlar KDV HARİÇ yazılır (piyasa normu: rakip de "8.000+KDV"
   diyor) ama etikette KDV dahil karşılığı da gösterilir; tüketici de satın
   alabildiği için Fiyat Etiketi Yönetmeliği bunu gerektirir.
   Alıcı KDV'yi indirdiği için gerçek maliyeti değişmez, net gelirimiz %20 artar.
--------------------------------------------------------------------------- */
var RADAR = {
  tekFirma:  { ay:{kurulus:299, liste:399},  yil:{kurulus:2990, liste:3990},  kota:KOTA.radar },
  tekRadar:  { ay:{kurulus:599, liste:799},  yil:{kurulus:5990, liste:7990},  kota:KOTA.radar },
  tamPaket:  { ay:{kurulus:999, liste:1299}, yil:{kurulus:9990, liste:12990}, kota:KOTA.radar },
  /* KURUCU: "ömür boyu 599 SABİT" sözü 29.08'de KALDIRILDI.
     Sebep 1 — enflasyon: TÜİK Temmuz 2026 yıllık TÜFE %31,75. 599 TL beş yılda
     bugünkü parayla ~151 TL'ye, on yılda ~38 TL'ye düşer.
     Sebep 2 — hukuk: Abonelik Sözleşmeleri Yönetmeliği, taahhüt süresince
     tüketici aleyhine değişiklik yasak. "Ömür boyu sabit" yazarsak fiyatı
     HİÇBİR ZAMAN artıramayız.
     Yerine: 3 yıl nominal sabit, sonrasında ömür boyu liste fiyatının %46'sı
     (yani kalıcı %54 indirim) — rakam eskimez, indirim eskimez. */
  kurucu:    { ay:{kurulus:599, liste:1299}, sabitYil:3, omurBoyuOran:0.46, kota:KOTA.kurucu }
};

/* RADAR ABONELİK PLANLARI — radar-fiyat.html sipariş formu bunu okur (29.09, iyzico "aboneliği
   düzenleyin"). id siparisler.paket'e yazılır (<=40 karakter). Rakam YOK; hepsi RADAR'dan.
   kdvHaric = sipariş anındaki fiyat, liste = kota dolunca geçilecek fiyat. */
function radarPlanlari(){
  var P = [
    ['radar-tam-ay',     'Tam Paket',               RADAR.tamPaket, 'ay'],
    ['radar-tam-yil',    'Tam Paket',               RADAR.tamPaket, 'yil'],
    ['radar-tek-ay',     'Tek Radar',               RADAR.tekRadar, 'ay'],
    ['radar-tek-yil',    'Tek Radar',               RADAR.tekRadar, 'yil'],
    ['radar-firma-ay',   'Tek Firma',               RADAR.tekFirma, 'ay'],
    ['radar-firma-yil',  'Tek Firma',               RADAR.tekFirma, 'yil'],
    ['radar-kurucu-ay',  'Tam Paket · Kurucu fiyatı', RADAR.kurucu, 'ay']
  ];
  return P.map(function(x){
    var f = x[2][x[3]];
    return { id:x[0], ad:x[1], donem:x[3], donemAd:(x[3] === 'ay' ? 'Aylık' : 'Yıllık'),
             ay:(x[3] === 'ay' ? 1 : 12), kdvHaric:f.kurulus, liste:f.liste,
             kdvDahil:kdvDahil(f.kurulus), tekRadar:(x[2] === RADAR.tekRadar) };
  });
}
function radarPlanBul(id){ return radarPlanlari().filter(function(p){ return p.id === id; })[0] || null; }

/* KART ÖDEMESİ — TEK BAYRAK (07.10'a dek satin-al.html içindeydi; fiyat sayfasının "Nasıl ödenir" kutusu da okusun diye buraya
   taşındı, Cem "banka havalesi yazıyor, başka yazan var mı bak"). false iken kart yalnız ?kart=1 ile görünür (Cem'in gerçek
   deneme alımı); deneme + iade doğrulanınca true yapılır ve bütün ödeme metinleri kendiliğinden "kartla ya da havale/EFT" der. */
var KART_ACIK = true;   /* 07.10 Cem: "deneme tamam, aç" (iyzico gerçek ortam api.iyzipay.com) */
/* 10.10 Cem ("adres eklerinin hepsini iptal et"): ?kart=1 kaçışı kaldırıldı - kart yalnız KART_ACIK ile açılır/kapanır. */
function kartAcik(){ return KART_ACIK; }

/* BANKA — havale/EFT ödeme bilgisi, TEK YER (29.09'a dek satin-al.html içindeydi; radar abonelik
   formu da aynısını gösterdiği için buraya taşındı). IBAN '[' içerirse sipariş düğmeleri kapalı kalır.
   Ad ODEME_BANKA: 'BANKA' deneme.html ve kaydir/ sayfalarında SORU dizisinin adı, bu dosya oralarda da yüklenir. */
var ODEME_BANKA = {
  ad:   'VakıfBank',
  iban: 'TR74 0001 5001 5800 7376 2710 72'
};

/* ---------------------------------------------------------------------------
   DERS / MODÜL LİSTELERİ — ders bazlı satışın karşılığı.
   "2 ders" satmak yetmez; HANGİ iki ders olduğunu satın alma anında sormak
   zorundayız, yoksa erişimi neye açacağımızı bilemeyiz.
   Yeterlilik sekiz dersi 29.08.2026'da iki rakibin kendi sınav sayfasından
   birebir okundu (Fuat Hoca YTR 2026/3 · Suat Hoca Yeterlilik 2026-3).
   KGK dört modülü kendi vitrinimizde ilan ettiğimiz temel alan kapsamıdır.
--------------------------------------------------------------------------- */
/* 10.10: 'Temel Hukuk' → 'Hukuk'. Bu adlar siparişten paket_uyeler.dersler'e AYNEN geçer; sorular.html ve kasa RLS
   sitedeki ders adıyla (veri/soru-dizini.json) BİREBİR eşler. "Temel Hukuk" alan ilk müşteride Hukuk kilitli kaldı.
   Ad değişirse: node arac/ders-adi-kapisi.js (dogrula.yml'de koşar). */
var DERSLER = {
  yeterlilik: ['Finansal Muhasebe','Maliyet Muhasebesi','Finansal Tablolar ve Analizi',
               'Muhasebe Denetimi','Vergi Mevzuatı ve Uygulaması','Hukuk',
               'Sermaye Piyasası Mevzuatı','Meslek Hukuku'],
  /* ⚠️ 29.08 DÜZELTMESİ — KGK konuları KGK'nın kendi sayfasından okundu
     (kgk.gov.tr/DynamicContentDetail/6617 ve /6618, 29.08.2026):
       SMMM'ler DÖRT konudan sorumlu: (a) Muhasebe Standartları,
       (b) Kurumsal Yönetim İlkeleri ve Finansal Yönetim, (c) Denetim,
       (d) Sermaye Piyasası/Bankacılık/Sigortacılık/Özel Emeklilik Mevzuatı
       — ve (d) için "bu sektörlerde denetim yapmayacaklar MUAFTIR".
       Yani tipik SMMM fiilen ÜÇ konudan sınava giriyor.
       YMM'ler ÜÇ konudan sorumlu: (a) Muhasebe Standartları, (b) Denetim,
       (c) sektör mevzuatı — aynı muafiyetle fiilen İKİ konu.
     Önceki liste YANLIŞTI: "Kurumsal Yönetim İlkeleri" ile "Finansal Yönetim"
     iki ayrı modül sanılmıştı; KGK'da bunlar TEK konudur. Sektör mevzuatı ise
     listede hiç yoktu. Dört modüllük kapsam sayısı doğruydu, içeriği değildi. */
  kgk:        ['Muhasebe Standartları (TMS)',
               'Kurumsal Yönetim İlkeleri ve Finansal Yönetim',
               'Denetim (TDS · etik · bağımsızlık · iç kontrol)',
               'Sermaye Piyasası, Bankacılık, Sigortacılık ve Özel Emeklilik Mevzuatı']
};

/* 13.10.2026 KGK MODÜL → SİTEDEKİ DERS ADLARI (site kolu). KGK'nın dört modülü KGK'nın kendi konu başlıklarıdır;
   sitede ve kasada ise ders adları KGK'nın alt başlıklarıyla ayrı (veri/soru-dizini.json kgk · paket_soru.ders, 13.10 kasadan
   okundu: "Türkiye Muhasebe Standartları", "Türkiye Denetim Standartları", "Kurumsal Yönetim", "Finansal Yönetim",
   "Sermaye Piyasası Mevzuatı", "Bankacılık Mevzuatı", "Sigortacılık ve Özel Emeklilik Mevzuatı"). Kasa RLS
   (paket_erisim_var) ders adını paket_uyeler.dersler ile BİREBİR eşler (10.10 "Temel Hukuk" olayı) → siparişe modül adı
   değil, bu eşlemeyle açılmış SİTE ders adları yazılır (satin-al.html kgkModulDersleri). Anahtarlar DERSLER.kgk ile
   aynı; her değer soru-dizini.json kgk ders adlarında var — arac/ders-adi-kapisi.js KGK kolu bunu dogrula.yml'de ölçer.
   Sürdürülebilirlik (ek alan e/f/g) dört temel modülün hiçbirinde değildir; yalnız kgk-tum (dersler boş = hepsi) açar. */
var KGK_MODUL_DERS = {
  'Muhasebe Standartları (TMS)':                                           ['Türkiye Muhasebe Standartları'],
  'Kurumsal Yönetim İlkeleri ve Finansal Yönetim':                         ['Kurumsal Yönetim', 'Finansal Yönetim'],
  'Denetim (TDS · etik · bağımsızlık · iç kontrol)':                       ['Türkiye Denetim Standartları'],
  'Sermaye Piyasası, Bankacılık, Sigortacılık ve Özel Emeklilik Mevzuatı': ['Sermaye Piyasası Mevzuatı', 'Bankacılık Mevzuatı', 'Sigortacılık ve Özel Emeklilik Mevzuatı']
};
/* Seçilen modül adlarını sitedeki ders adlarına açar (tekil, sıra korunur). Eşlemesi olmayan modül adı ATLANIR —
   bilinmeyen adı siparişe yazmak ders kilitlemekten (10.10) kötüdür; kapı o adı zaten depoda yakalar. */
function kgkModulDersleri(moduller){
  var out = [];
  (moduller || []).forEach(function(m){
    (KGK_MODUL_DERS[m] || []).forEach(function(d){ if(out.indexOf(d) < 0) out.push(d); });
  });
  return out;
}

/* Kime hangi konular düşüyor — satın alma ekranı bunu kendisi söylesin ki
   adam "ben kaç konu alacağım" diye aramasın. Kaynak: kgk.gov.tr (yukarıda). */
var KGK_SORUMLULUK = [
  { kim:'SMMM',                 konu:3, not:'sektör mevzuatı hariç (o sektörlerde denetim yapmayacaksan muafsın)' },
  { kim:'SMMM · sektör denetimi', konu:4, not:'sermaye piyasası, bankacılık veya sigortacılık denetimi yapacaksan' },
  { kim:'YMM',                  konu:2, not:'sektör mevzuatı hariç' },
  { kim:'YMM · sektör denetimi',  konu:3, not:'sektör mevzuatı dahil' }
];

/* ---------------------------------------------------------------------------
   YARDIMCILAR
--------------------------------------------------------------------------- */
/* 23.11: kuruşlu tutar iki haneyle (3.585,60 — eskiden "3.585,6" yazardı); tam sayı eskisi gibi */
function tl(n){ n = Number(n); return (Math.round(n * 100) % 100) ? n.toLocaleString('tr-TR', { minimumFractionDigits:2, maximumFractionDigits:2 }) : n.toLocaleString('tr-TR'); }
function kdvDahil(net){ return Math.round(net * (1 + KDV_ORAN) * 100) / 100; }
function kdvDahilYazi(net){
  var d = kdvDahil(net);
  return d.toLocaleString('tr-TR', {minimumFractionDigits:2, maximumFractionDigits:2});
}
function indirimYuzde(kurulus, liste){
  if(!liste || liste <= kurulus) return 0;
  return Math.round((1 - kurulus / liste) * 100);
}
/* 02.10: TAKVİM GÜNÜ farkı (Türkiye saatiyle bugün → sınav günü). Eski hâl saat farkını yukarı yuvarlıyordu
   (ceil, sınav 09:00): gece yarısından sonra bir gün fazla çıkıyor, sorular.html ile 1 gün ayrışıyordu (58↔57). */
function gunFarki(t){
  var trBugun = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }); /* YYYY-MM-DD */
  return Math.round((Date.parse(t + 'T00:00:00Z') - Date.parse(trBugun + 'T00:00:00Z')) / 86400000);
}
function sinav(anahtar){
  return SINAVLAR.filter(function(x){ return x.anahtar === anahtar; })[0] || null;
}
function taksitYazi(fiyat){
  if(!TAKSIT_ACIK) return '';
  return TAKSIT_ADET + ' taksitle aylık ' + tl(Math.round(fiyat / TAKSIT_ADET)) + ' TL';
}

/* Erişimin biteceği gün: 90 gün, AMA en yakın sınavı kapsamıyorsa sınavdan
   3 gün sonrasına uzatılır. Bu bir söz: "paketin en yakın sınavı kapsamıyorsa
   ücretsiz uzatılır." Sayfa da satın alma ekranı da aynı fonksiyonu kullanır. */
function bitisTarihi(anahtar, baslangic){
  var b = baslangic ? new Date(baslangic) : new Date();
  var normal = new Date(b.getTime() + SURE_GUN * 86400000);
  var s = sinav(anahtar);
  if(!s) return normal;
  var sg = new Date(s.tarih + 'T09:00:00+03:00');
  if(sg < b) return normal;                       /* sınav geçmiş: normal süre */
  var uzatilmis = new Date(sg.getTime() + 3 * 86400000);
  return uzatilmis > normal ? uzatilmis : normal;
}
function sinaviKapsiyorMu(anahtar, baslangic){
  var b = baslangic ? new Date(baslangic) : new Date();
  var s = sinav(anahtar);
  if(!s) return null;                             /* tarihi ilan edilmemiş */
  var sg = new Date(s.tarih + 'T09:00:00+03:00');
  if(sg < b) return false;
  return sg <= new Date(b.getTime() + SURE_GUN * 86400000);
}
function erisimYazi(anahtar){
  var bit = bitisTarihi(anahtar);
  var kaps = sinaviKapsiyorMu(anahtar);
  var t = bit.toLocaleDateString('tr-TR', {day:'numeric', month:'long', year:'numeric'});
  var s = sinav(anahtar);
  /* 25.09 Cem: pazarın dili 'sınava kadar' (rakiplerin 4/4'ü). Kural DEĞİŞMEDİ: bitiş = max(90 gün, sınav+3 gün);
     25.09 akşam Cem ("aralığa kadar değil sınava kadar"): vitrinde YALNIZ sınav tarihi yazar, 90 günlük
     bitiş tarihi gösterilmez. Kural yine aynı; sınava az kala alana verilen fazladan süre sessiz kalır. */
  var sg = s ? new Date(s.tarih + 'T09:00:00+03:00') : null;
  if(s && sg >= new Date()){ return s.yazi + ' sınavına kadar'; }
  return 'Sınavına kadar · en az 3 ay (' + t + ')';
}

/* ---------------------------------------------------------------------------
   SATILABİLİR PAKETLER — satin-al.html'in ürün listesi buradan doğar.
   Bir paket burada yoksa SATILMAZ.
   `acik:false` olan paket listede görünür ama satın alınamaz — içeriği
   hazır olmayan paket satılmaz (dolu görünen boş paket satmayız).
--------------------------------------------------------------------------- */
/* ---------------------------------------------------------------------------
   SGS 2027 DÖNEMLERİ — 23.11.2026 Cem: öğrenci satın alırken gireceği 2027 SGS'sini seçer, erişim o sınavdan 3 GÜN SONRA biter.
   2027 TÜRMOB takvimi 23.11.2026'da YAYIMLANMADI → tarih:null. Yayımlanınca TEK YERDEN girilir: yönetim panelinden
   (sunucu: yonetim_sgs_donem_tarih, radar-app/sql/2026-11-23-sgs-2027-paket.sql — bütün alıcıların bitişini de günceller)
   ve buraya aynı tarih yazılır (ekran). Tarih yokken sunucu geçici bitiş verir (gecici, sınav açıklanınca sınav + 3 güne iner).
   Kimlikler sunucudaki sgs_donem_tarih.donem ile AYNI olmalı.
--------------------------------------------------------------------------- */
/* 21.12.2026 Cem ("SGS 2027 sınav tarihi ne zamansa ona çek"): TÜRMOB 2027 takvimi girildi (sunucu: radar-app/sql/2026-12-21-sgs2027-donem-tarih.sql). */
var SGS2027_DONEM = [
  { id:'2027-nisan',  ad:'Nisan 2027 SGS',  tarih:'2027-04-03' },
  { id:'2027-temmuz', ad:'Temmuz 2027 SGS', tarih:'2027-07-17' },
  { id:'2027-kasim',  ad:'Kasım 2027 SGS',  tarih:'2027-11-06' }
];
/* 23.11: en yakın 2027 SGS'si (tarih yoksa sırayla ilki) — sunucudaki _sgs2027_kapi ile aynı kural.
   21.12 Cem ("Evet, düzelt"): sınav günü gelen dönem satılmaz (eskiden sınav + 3 güne kadar satılıyordu) → sınavı YARIN ve
   sonra olan ilk dönem (radar-app/sql/2026-12-21-sgs2027-sinav-gunu-sonraki-donem.sql). */
function sgs2027EnYakin(simdi){ var b = (simdi ? new Date(simdi) : new Date()).toLocaleDateString('en-CA', { timeZone:'Europe/Istanbul' });
  for(var i = 0; i < SGS2027_DONEM.length; i++){ var d = SGS2027_DONEM[i]; if(!d.tarih) return d;
    if(d.tarih > b) return d; }
  return SGS2027_DONEM[SGS2027_DONEM.length - 1]; }
/* 21.12 Cem ("1 ve 2 yap"): sınav yaklaşınca (≤ SGS2027_UYARI_GUN gün) erişim yazısı kalan günü ve son günü söyler; alan kişi kaç gün
   kullanacağını satın almadan görür. Tarihsiz dönemde ya da uzakta eski cümle aynen. Kart, özet ve fiyat sayfası bu yazıyı okur. */
var SGS2027_UYARI_GUN = 21;
function sgs2027ErisimYazi(simdi){
  var d = sgs2027EnYakin(simdi), eski = d.ad + '\'sinden 3 gün sonra biter';
  if(!d.tarih) return eski;
  var bugun = (simdi ? new Date(simdi) : new Date()).toLocaleDateString('en-CA', { timeZone:'Europe/Istanbul' });
  var kalan = Math.round((Date.parse(d.tarih + 'T00:00:00Z') - Date.parse(bugun + 'T00:00:00Z')) / 864e5);
  if(kalan > SGS2027_UYARI_GUN) return eski;
  var son = new Date(Date.parse(d.tarih + 'T12:00:00Z') + 3 * 864e5).toLocaleDateString('tr-TR', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
  return (kalan > 0 ? d.ad + '\'sine ' + kalan + ' gün kaldı' : kalan === 0 ? d.ad + ' bugün' : d.ad + ' yapıldı')
    + ' · erişimin son günü ' + son;
}
function sgs2027Fiyat(){ return Date.now() < FIYAT.sgs2027.gecis ? FIYAT.sgs2027.kurulus : FIYAT.sgs2027.liste; }
function sgs2027ErkenMi(){ return Date.now() < FIYAT.sgs2027.gecis; }
/* 23.11: 2027 paketinin erişim yazısı. Sunucu bitişi = en geç(28 Kasım 2026, satın alma + 92 gün) (kart_siparis_odendi) → 28 Kasım dahil, en az 3 ay */
function yetErisim(ye){ var s = sinav('yeterlilik'); if(!ye) return erisimYazi('yeterlilik');
  return (s && new Date(s.tarih + 'T09:00:00+03:00') >= new Date()) ? 'En az 3 ay · ' + s.yazi + ' sınavı da dahil' : erisimYazi('yeterlilik'); }
/* 23.11 Cem ("fiyatların üstünü çizerek … pazarlama" → "Yasal güçlü kart"): üstü çizili fiyat YOK (o fiyattan hiç satılmadı, Fiyat
   İndirimi / Ticari Reklam Yön. m.14). Yerine gerçekten uygulanacak 1 Ocak fiyatı ve aradaki fark ileriye dönük, büyük yazılır.
   Dönen: { yeni:'7.488 TL + KDV', fark:'4.500 TL + KDV', tarih:"1 Ocak'ta" } — tarihli olmayan pakette null. */
function artisBilgi(p){
  if(!p || !p.sonraYazi || !(p.liste > p.fiyat)) return null;
  var f = Math.round((p.liste - p.fiyat) * 100) / 100;
  return { tarih:KAMPANYA_SON.sonra + "'ta", yeni:fiyatAna(p.id, p.liste), fark:(KDV_HARIC_GOSTER[p.id] ? kdvHaric(f) + ' TL + KDV' : tl(f) + ' TL') };
}
function yet2027Evre(){ var t = Date.now(), y = FIYAT.yet2027; return !y || t < y.baslangic ? 0 : t < y.gecis ? 1 : 2; }
/* 23.11 Cem: "Peşin fiyatına 3 taksit · 3 × 1.195,20 TL (KDV dahil toplam 3.585,60 TL)" — yalnız taksit açıkken (FIYAT.sgs2027.taksit);
   kapalıyken boş dize, hiçbir yerde taksit yazmaz. "Peşin fiyatına" iddiası iyzico taksit sorgusuyla ölçüldü (vade farkı alıcıya yansımıyor);
   ölçüm: iyzico-odeme ?taksit=1. TAKSIT_KARTLAR = ölçümde 3 taksiti vade farksız gelen kart aileleri (23.11). */
var TAKSIT_KARTLAR = 'Bankkart, Paraf, World, Axess, QNB, Bonus, SağlamKart';
function taksitGoster(p){
  var n = p && p.taksitAdet; if(!n) return '';
  return 'Peşin fiyatına ' + n + ' taksit · ' + n + ' × ' + tl(Math.round(p.fiyat / n * 100) / 100) + ' TL (KDV dahil toplam ' + tl(p.fiyat) + ' TL)';
}
function sgs2027DonemYazi(id){
  var d = SGS2027_DONEM.filter(function(x){ return x.id === id; })[0]; if(!d) return '';
  if(!d.tarih) return d.ad + ' · erişim o sınavdan 3 gün sonra biter';
  var b = new Date(Date.parse(d.tarih + 'T12:00:00+03:00') + 3 * 86400000);
  return d.ad + ' (' + new Date(d.tarih + 'T12:00:00+03:00').toLocaleDateString('tr-TR', { day:'numeric', month:'long' }) + ') · erişimin son günü '
    + b.toLocaleDateString('tr-TR', { day:'numeric', month:'long', year:'numeric' });
}

function paketler(){
  var L = [];

  /* 23.11 SGS 2027. Kimlik bilerek 'sgs-' ile BAŞLAR: sgs-öneki (uye-durumu paketSinavlari, kasa paket_erisim_var,
     _paket_sinavi) bütün SGS bankasını açar — paket bankanın tamamını satıyor. Bitiş siparişteki sgs_donem'den (sunucu). */
  /* 23.11 Cem ("biz 3 aylık paket satıyoruz, nisana kadar"): dönem SORULMAZ (donemSec:false); paket en yakın 2027 SGS'sini kapsar,
     sunucu siparişe yazar (radar-app/sql/2026-11-23-sgs-2027-tek-donem.sql). Bugün en yakın = Nisan 2027. */
  L.push({ id:'sgs-2027', grup:'Staja Giriş (SGS)', ad:'SGS 2027 paketi',
           fiyat:sgs2027Fiyat(), liste:FIYAT.sgs2027.liste, kota:null, donemSec:false,
           taksitAdet:(FIYAT.sgs2027.taksit || 0),
           sonraYazi:(sgs2027ErkenMi() ? KAMPANYA_SON.sonraTam + '\'den itibaren' : ''),
           erisim:sgs2027ErisimYazi(), sinav:'sgs',
           harcYazi:'Sınav başvuru bedeli ' + tl(HARC.sgs.basvuru) + ' TL', acik:true });

  L.push({ id:'sgs', grup:'Staja Giriş (SGS)', ad:'Staja Giriş — soru bankası',
           fiyat:FIYAT.sgs.kurulus, liste:FIYAT.sgs.liste, kota:KOTA.sgs,
           erisim:erisimYazi('sgs'), sinav:'sgs',
           harcYazi:'Sınav başvuru bedeli ' + tl(HARC.sgs.basvuru) + ' TL', acik:false });   /* 23.11: yerini SGS 2027 aldı */

  /* 27.10 Geçene Kadar Tetikte. Kimlik 'sgs' ile BAŞLAMAZ (sgs-öneki her yerde bütün SGS bankasını açar).
     acilis: denemeler bu gün açılır; o güne kadar ön satış (arac/fiyat-urun-kapisi.js FU-ONSATIS). */
  L.push({ id:'son20-sgs', grup:'Staja Giriş (SGS)', ad:'Son 20 Gün — Sadece 7 Deneme',
           fiyat:FIYAT.son20Sgs.kurulus, liste:FIYAT.son20Sgs.liste, kota:null,
           erisim:'21 Kasım 2026 sınavına kadar · denemeler açık', sinav:'sgs', acilis:'2026-11-01',   /* 02.11: 1 Kasım'da açıldı */
           harcYazi:'7 deneme + konu görevleri · sitedeki diğer SGS soruları yok', acik:false });   /* 23.11 Cem: Son 20 Gün satıştan kalktı; eski alıcının deneme/sonuç verisi aynen */
  /* 28.10 Cem ("satın al diyeceğiz, 20 gün kala o gün açılacak diye yaz"): Yeterlilik Son 20 Gün ön satış. Kimlik bilerek
     'yeterlilik' ile BAŞLAMAZ (paket_erisim_var 'yeterlilik-%' bütün bankayı açar). Sunucu: radar-app/sql/2026-10-28-son20-yet.sql. */
  L.push({ id:'son20-yet', grup:'SMMM Yeterlilik', ad:'Son 20 Gün — Yeterlilik Sadece Denemeler',
           fiyat:FIYAT.son20Yet.kurulus, liste:FIYAT.son20Yet.liste, kota:null,
           erisim:'28 Kasım 2026 sınavına kadar · denemeler 8 Kasım\'da açılır', sinav:'yeterlilik', acilis:'2026-11-08',
           harcYazi:'8 ders × 5 deneme + konu görevleri · sitedeki diğer Yeterlilik soruları yok',
           acik:false });   /* 24.11 Cem ("son 20 gün denemesini kaldır, o da kalmasın"): satıştan kalktı; alanın denemeleri ve Hesabım kartı aynen (son20-kart.js 28 Kasım sonuna kadar). Eski: 29.11 00:00'da kendiliğinden kalkacaktı; iyzico-odeme.ts yarım kalan siparişi 29.11'e kadar kabul eder */

  var ye = yet2027Evre(), Y7 = FIYAT.yet2027;   /* 23.11 Yeterlilik 2027: 0 = 28 Kasım'a kadar eski fiyat · 1 = açılış · 2 = 1 Ocak'tan */
  for(var n = 1; n <= 4; n++){
    L.push({ id:'yeterlilik-' + n, grup:'SMMM Yeterlilik',
             ad:'Yeterlilik ' + (ye ? '2027 ' : '') + '— ' + n + ' ders', ders:n,   /* 23.11 Cem "2027 diye belirtelim" */
             fiyat:(ye === 0 ? FIYAT.yeterlilik[n].kurulus : ye === 1 ? Y7.acilis[n] : Y7.son[n]),
             liste:(ye === 0 ? FIYAT.yeterlilik[n].liste : Y7.son[n]), sonraYazi:(ye === 1 ? KAMPANYA_SON.sonraTam + "'den itibaren" : ''),
             kota:(ye === 0 ? KOTA.yeterlilik : null), erisim:yetErisim(ye), sinav:'yeterlilik', taksitAdet:(FIYAT.yeterlilik[n].taksit || 0),
             harcYazi:n + ' dersin harcı ' + tl(HARC.yeterlilik.ders * n) + ' TL', acik:ICERIK_HAZIR.yeterlilik });
  }
  L.push({ id:'yeterlilik-tum', grup:'SMMM Yeterlilik', ad:'Yeterlilik ' + (ye ? '2027 ' : '') + '— tüm dersler', ders:8,
           fiyat:(ye === 0 ? FIYAT.yeterlilikTum.kurulus : ye === 1 ? Y7.acilisTum : Y7.sonTum),
           liste:(ye === 0 ? FIYAT.yeterlilikTum.liste : Y7.sonTum), sonraYazi:(ye === 1 ? KAMPANYA_SON.sonraTam + "'den itibaren" : ''),
           kota:(ye === 0 ? KOTA.yeterlilik : null), erisim:yetErisim(ye), sinav:'yeterlilik', taksitAdet:(FIYAT.yeterlilikTum.taksit || 0),
           harcYazi:'İlk başvuru harcı ' + tl(HARC.yeterlilik.ilkBasvuru) + ' TL', acik:ICERIK_HAZIR.yeterlilik });

  /* KGK'da harç çapası kullanılmaz (yukarıdaki nota bak); satır KURS fiyatını
     gösterir — 29.08'de rakiplerin kendi sitelerinden ölçüldü. */
  /* KGK paketleri KONU SAYISINA göre değil, KİME göre adlandırılır — çünkü
     alıcı "kaç modül lazım" diye değil "ben SMMM'yim, ne almalıyım" diye
     bakıyor. SMMM 3, YMM 2 konudan sorumlu (muafiyet: sektör mevzuatı).
     Harç çapası KGK'da kullanılmaz; satır KURS fiyatını gösterir. */
  var KGK_ADLAR = {
    1:'KGK — tek konu',
    2:'KGK — YMM paketi (2 konu)',
    3:'KGK — SMMM paketi (3 konu)'
  };
  var KGK_KIM = {
    1:'Kaldığın tek konu için',
    2:'YMM ruhsatlısına düşen kapsam',
    3:'SMMM ruhsatlısına düşen kapsam'   /* 01.10: "en çok alınan" silindi - ölçülmemiş iddia (Ek A-7); etiket enCokSecilen'den gelir */
  };
  for(var m = 1; m <= 3; m++){
    L.push({ id:'kgk-' + m, grup:'Bağımsız Denetçilik (KGK)',
             ad:KGK_ADLAR[m], kim:KGK_KIM[m], modul:m,
             fiyat:FIYAT.kgk[m].kurulus, liste:FIYAT.kgk[m].liste,
             kota:KOTA.kgk, erisim:erisimYazi('kgk'), sinav:'kgk',   /* 13.10: sinav anahtarı (kurucu sayacı KGK satırı dönmez -> satır boş kalır) */
             /* 15.09.2026 ölçümü (kurumların kendi siteleri): modül başına kurs
                5.250 (Suat Hoca) · 7.250+KDV (Fuat Hoca, kayıttan) · 10.800 (Piyasa Okulu)
                · 12.600+KDV (Deha) · 13.500 (Uğurlu). Eski "2.500 – 5.250" ek alan
                modüllerini de sayıyordu, temel alan konusu için yanıltıcıydı. */
             harcYazi:'Piyasada konu başına kurs 5.250 TL\'den başlıyor', acik:(ICERIK_HAZIR.kgk && KGK_PAKET_MERDIVENI) });
  }
  L.push({ id:'kgk-tum', grup:'Bağımsız Denetçilik (KGK)',
           ad:'KGK — dört konunun tamamı', modul:HARC.kgk.temelAlanKonu,
           kim:KGK_PAKET_MERDIVENI ? 'Sektör mevzuatından da sorumluysan' : 'Bankadaki bütün KGK modülleri',
           fiyat:FIYAT.kgkTum.kurulus, liste:FIYAT.kgkTum.liste,
           kota:KOTA.kgk, erisim:erisimYazi('kgk'), sinav:'kgk',
           harcYazi:'Piyasada tam paket kursu 13.500 – 15.120 TL', acik:ICERIK_HAZIR.kgk });

  L.push({ id:'yeterlilik-kgk', grup:'Bağımsız Denetçilik (KGK)',
           ad:'Yeterlilik + KGK', fiyat:FIYAT.yeterlilikKgk.kurulus, liste:FIYAT.yeterlilikKgk.liste,
           kota:KOTA.kgk, erisim:'İki sınava da kadar · en az 3 ay', sinav:null,
           harcYazi:'Ayrı ayrı ' + tl(FIYAT.yeterlilikTum.kurulus + FIYAT.kgkTum.kurulus) + ' TL',
           acik:(ICERIK_HAZIR.yeterlilik && ICERIK_HAZIR.kgk && KGK_PAKET_MERDIVENI) });

  /* Ortak alanlar */
  L.forEach(function(p){
    p.indirim = indirimYuzde(p.fiyat, p.liste);
    /* 25.09 Cem: yüzde rozeti kaldırıldı. Liste fiyatı ÜSTÜ ÇİZİLİ de gösterilmez: o fiyattan hiç satış yapılmadı,
     çizili 'eski fiyat' İndirimli Satış mevzuatında sahte indirim sayılır (29.08 dersi 6). Liste ileriye dönük yazılır. */
  p.not     = (p.liste > p.fiyat && p.kota) ? 'açılış fiyatı · ilk ' + tl(p.kota) + ' üye' : (p.sonraYazi ? KAMPANYA_SON.sonTam + ' 23:59\'a kadar' : p.indirim ? 'açılış fiyatı' : 'sabit fiyat');   /* 08.10 Cem: "kurucu fiyatı" yerine "açılış fiyatı" · 23.11 SGS 2027 tarihli */
    p.taksit  = taksitYazi(p.fiyat);
  });
  return L;
}
function paketBul(id){
  return paketler().filter(function(p){ return p.id === id; })[0] || null;
}
function acikPaketler(){ return paketler().filter(function(p){ return p.acik; }); }

/* ---------------------------------------------------------------------------
   KURUCU SAYACI — 27.09.2026. Kalan kurucu yerini SUNUCUDAN okur (yalnız sayı döner,
   kişi verisi yok). Sunucu yanıt vermezse / fonksiyon basılmamışsa cb(null) → sayfa
   satırı HİÇ çizmez. Tek istek, sayfa başına önbellekli.
   cb(kalanlar) → { sgs: 873, yeterlilik: 1000 } (0'ın altına inmez)
--------------------------------------------------------------------------- */
var KURUCU_SB = { url:'https://bjrleanjpyujtajmazxn.supabase.co', key:'sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg' };
var __kurucuSoz = null;
function kurucuKalan(cb){
  if(!__kurucuSoz){
    __kurucuSoz = (typeof fetch !== 'function') ? Promise.resolve(null) :
      fetch(KURUCU_SB.url + '/rest/v1/rpc/kurucu_sayac', { method:'POST',
        headers:{ apikey:KURUCU_SB.key, Authorization:'Bearer ' + KURUCU_SB.key, 'Content-Type':'application/json' }, body:'{}' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if(!Array.isArray(d)) return null;
        var o = {}, n = 0;
        d.forEach(function(x){
          if(x && KOTA[x.sinav] && typeof x.satilan === 'number'){ o[x.sinav] = Math.max(0, KOTA[x.sinav] - x.satilan); n++; }
        });
        /* 03.10 (V2 madde 19): eskiden cevapta olmayan sınava tam kota yazılıyordu ("Kalan kurucu yeri: 1.000",
           ölçülmeden). Sunucu fonksiyonu her zaman iki satır döner; satır yoksa sayı da yazılmaz (kurucuSatir boş döner). */
        return n ? o : null;
      })
      .catch(function(){ return null; });
  }
  __kurucuSoz.then(function(o){ try{ cb(o); }catch(e){} });
}
/* Sayfalar için tek cümle: 'Kalan kurucu yeri: 873' — sayaç yoksa boş dize. */
function kurucuSatir(sinavAnahtar, kalanlar){
  if(!kalanlar || !(sinavAnahtar in kalanlar)) return '';
  var k = kalanlar[sinavAnahtar];
  /* 08.10 Cem ("kurucu yerine ne koyalım"): "Kalan kurucu yeri: 1.000" kimsenin almadığını söylüyordu -> kontenjandan
     ilk satış düşene kadar sayaç YAZILMAZ; sonra "Açılış fiyatıyla kalan yer: N". */
  var kota = (typeof KOTA !== 'undefined' && KOTA[sinavAnahtar]) || 0;
  if(kota && k >= kota) return '';
  /* 12.10 Cem ("site şu an kaç üye var görünmesin" + "yazmasın"): kalan/satılan SAYISI sayfada HİÇ yazılmaz;
     yalnız kontenjan dolunca söylenir (liste fiyatına geçişin gerekçesi). */
  return k > 0 ? '' : 'Açılış fiyatı kontenjanı doldu';
}

/* ---------------------------------------------------------------------------
   PAKET KIYASI — 01.10.2026 (Cem "1.2.3 yap", madde 1). "Tüm dersler"in yanında, aynı 8 dersi
   bizim 1–4 derslik paketlerimizle almanın EN UCUZ yolu yazılır. Kıyas rakibin değil kendi
   GÜNCEL fiyatımızladır (BPP ACCA kalıbı "compared with purchasing separately"); eski fiyat
   ya da indirim iddiası değildir (Yön. m.14/3 dışı). "8 × tek ders" yazmak kıyası şişirirdi
   (en ucuz yol 4+4) → en ucuz kombinasyon hesaplanır, elle rakam yazılmaz.
   Dönen: { tutar: KDV dahil toplam, parca: [4,4] } — tüm paket daha ucuz değilse null.
--------------------------------------------------------------------------- */
function yeterlilikAyriEnAz(alan){
  alan = alan || 'kurulus';
  var N = (DERSLER.yeterlilik || []).length, en = [0], yol = [[]];
  for(var d = 1; d <= N; d++){
    en[d] = Infinity; yol[d] = null;
    for(var k = 1; k <= 4 && k <= d; k++){
      var f = FIYAT.yeterlilik[k] && FIYAT.yeterlilik[k][alan];
      if(alan === 'kurulus'){ var pk = paketBul('yeterlilik-' + k); if(pk) f = pk.fiyat; }   /* 23.11: bugünkü (tarihli) fiyat */
      /* 28.10 son kontrol: erken kayıtta ders paketleri de indirimli satılıyor (ERKEN_YET.ders); kıyas eski 4.980 TL + KDV'yi yazıyordu */
      if(f && alan === 'kurulus') f -= erkenYetInd('yeterlilik-' + k);
      if(f && en[d - k] + f < en[d]){ en[d] = en[d - k] + f; yol[d] = yol[d - k].concat([k]); }
    }
  }
  var tum = FIYAT.yeterlilikTum[alan] - (alan === 'kurulus' ? erkenYetInd('yeterlilik-tum') : 0);
  if(alan === 'kurulus' && paketBul('yeterlilik-tum')) tum = paketBul('yeterlilik-tum').fiyat;   /* 23.11 tarihli */
  if(!N || !isFinite(en[N]) || en[N] <= tum) return null;
  return { tutar:en[N], parca:yol[N].sort(function(a, b){ return b - a; }) };
}

/* ---------------------------------------------------------------------------
   EN ÇOK SEÇİLEN — 01.10.2026 (Cem "1.2.3 yap", madde 2). Etiket TAHMİNLE konmaz: yalnız ödenmiş
   siparişlerden sayılır (SQL radar-app/sql/2026-10-01-paket-secim-sayac.sql, kişi verisi yok).
   Etiket ancak sınavda en az EN_COK_SECILEN_ESIK ödenmiş sipariş varsa ve birinci paket TEK başına
   öndeyse çıkar; fonksiyon basılmamışsa / sayı azsa / eşitlik varsa HİÇ çıkmaz (Ek A-7: gerçeğe
   aykırı popülerlik iddiası haksız uygulama). cb(paketId | null).
--------------------------------------------------------------------------- */
var EN_COK_SECILEN_ESIK = 30;
var __secimSoz = null;
function enCokSecilen(sinavAnahtar, cb){
  if(!__secimSoz){
    __secimSoz = (typeof fetch !== 'function') ? Promise.resolve(null) :
      fetch(KURUCU_SB.url + '/rest/v1/rpc/paket_secim_sayac', { method:'POST',
        headers:{ apikey:KURUCU_SB.key, Authorization:'Bearer ' + KURUCU_SB.key, 'Content-Type':'application/json' }, body:'{}' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){ return Array.isArray(d) ? d : null; })
      .catch(function(){ return null; });
  }
  __secimSoz.then(function(d){
    var sonuc = null;
    try{
      if(d){
        var L = d.filter(function(x){ var p = x && paketBul(x.paket); return p && p.sinav === sinavAnahtar && typeof x.satilan === 'number'; });
        var top = L.reduce(function(a, x){ return a + x.satilan; }, 0);
        L.sort(function(a, b){ return b.satilan - a.satilan; });
        if(top >= EN_COK_SECILEN_ESIK && L[0] && (!L[1] || L[0].satilan > L[1].satilan)) sonuc = L[0].paket;
      }
    }catch(e){ sonuc = null; }
    try{ cb(sonuc); }catch(e){}
  });
}
