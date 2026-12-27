# Tetikte mağaza uygulaması (Google Play + App Store)

> 25.09.2026 · Cem "1.2.3 üçünü de yap" + "1 ve 2 yap" (uygulama içi satış, sınav başına 30 ücretsiz) · altyapi kolu.
> Kısa cevap: **sınavlar mağazaya yüklenmez.** Mağazaya bir kez uygulama kabuğu yüklenir;
> sorular çalışma anında kilitli kasadan (`paket_soru`, RLS) gelir. Yeni soru, düzeltme,
> yeni ders → mağaza incelemesi YOK.

## 🔜 SONRAKİ SÜRÜMDE (tek başına sürüm çıkarılmaz; başka işle birlikte)
- **Konu dersi** (`konu.html`, `konular.html`) uygulamada yok; 1.9.3 soru sayfasındaki bağlarını kaldırır, sesli soru dersi (canlı tahta) vardır.
- **App Store destek adresi**: sayfada `info@dizdardenetim.com`, Play'de `destek@tetikte.com` → App Store Connect'te eşitle.

## Ne var, ne yapıyor

| Parça | Görev |
|---|---|
| `uygulama/` | Uygulamanın ana ekranı: giriş · Sınavlarım · Ücretsiz dene · günlük hatırlatıcı · hesap |
| `uygulama/uygulama-kapisi.js` | Sitedeki `paket-kapisi.js`'in uygulama karşılığı: aynı paket kuralı, **siteye satış bağı yok**; paketi olmayana uygulamanın kendi "Paketler" bölümü |
| `uygulama/magaza.js` | **Uygulama içi satın alma** (Google Play): fiyat mağazadan okunur, ders seçimi, sunucuda doğrulama, yarım kalanı yeniden deneme |
| `magaza-urunleri.json` | Satılan 6 ürün (SGS + Yeterlilik 1/2/3/4/tüm) · site fiyatı ve mağaza fiyatı (÷ 0,85) · satılan ders adları |
| `magaza-sinavi.js` | Satın alma kararının öz-sınavı (29 vaka) + `--mutasyon` (5 kural) |
| `radar-app/edge/magaza-dogrula.ts` | Sunucu: Google'dan ödemeyi doğrular → `paket_uyeler`'e yazar → tüketir. Tanımlayamazsa ONAYLAMAZ → Google 3 günde iade eder |
| `radar-app/sql/2026-09-25-magaza-siparis.sql` | `magaza_siparis` kütüğü (jeton başına tek satır; çift kullanım yok) |
| `uygulama/ortak.js` | Supabase istemcisi + çevrimdışı önbellek (IndexedDB) + paket kuralı |
| `hazirla.js` | `www/`'yi derler + **4 kapı** (aşağıda). Bulutta her derlemede koşar |
| `hazirla-sinavi.js` | Kapıların öz-sınavı (`dogrula.yml`, her push) + `--mutasyon` |
| `ikon-uret.js` | favicon şekillerinden ikon + açılış ekranı (bulutta) |
| `.github/workflows/mobil-android.yml` | İmzalı AAB → Play (servis hesabı varsa) ya da şifreli artifact |
| `.github/workflows/mobil-ios.yml` | Bulut Mac'te derle → otomatik imza → TestFlight |
| `anahtar-kur.ps1` · `aab-indir.ps1` | Cem'in bilgisayarında bir kez / her elle yüklemede |

Kimlik: **`com.tetikte.app`** (Android + iOS aynı; değişmez, mağazada kalıcıdır). Ad: **Tetikte**.

## Dört kapı: uygulamaya ne girer

1. **KAPI-KASA:** yalnız `arac/kasa-modu.json`'daki sorusuz kabuklar girer. Bugün **9 sayfa**
   (SGS Türkçe + bitirmenin 8 dersi). Kasaya taşınmamış **14 SGS dersi** uygulamaya girmez,
   "Hazırlanıyor" listesinde yalnız adı görünür. Site kolu bir dersi kasa moduna aldığında bir
   sonraki derlemede kendiliğinden uygulamaya girer.
2. **KAPI-SIZINTI:** vitrin dışında hiçbir dosyada `"dogru":` ya da gömülü `SORULAR=[` yok.
   Mağaza paketi herkesin indirebildiği bir dosya; içine giren soru açık depodaki gibi dağılır.
3. **KAPI-SATIS:** SİTENİN satış sayfasına bağ (`satin-al`/`fiyat`/`radar-fiyat`/`mesafeli-satis`)
   ve sitenin satış düğmesi metni yok. `kasa-yukle.js`'teki "paketini güncelle" düğmesi derlemede sökülür.
   Uygulama içi satın alma (Google ödemesi) bu kapının konusu değil — mağaza kuralı dışarı yönlendirmeyi yasaklar.
4. **KAPI-UCRETSIZ:** ücretsiz vitrin sınav başına en çok **30 soru** (Cem 25.09). Sitedeki vitrin 70'er
   soru; uygulamaya ders dağılımı korunarak 30'a kesilir (SGS 15 dersten 1–3'er, SMMM 8 dersten 3–4'er).

5. **KAPI-SAYFA (09.10, Cem "1.8 seviyesini koy · siteye aynıları olsun"):** Kaydır-Çöz dışı site sayfaları
   (`hazirla.js` `SITE_SAYFALARI`, bugün `seviye-testi.html`) uygulamaya **sorusuz** girer: soruyu sunucudan çeker.
   Derleme sayfadan canonical, sayaç, `menu.js`, `komut.js/css`, `fiyat-motoru.js`, `uye-durumu.js` etiketlerini söker
   (her biri TAM 1 kez bulunmalı; sayfa değişirse derleme durur), `stil.css` bağının ardına kütüphane + `ortak.js` +
   `uygulama-sayfa.js` koyar, satış/hesap bağlarını `index.html#paketler` / `index.html`e, öteki site sayfalarını
   `https://tetikte.com/…`e, `veri/` çekimlerini siteye çevirir (havuz taze kalır). `uygulama-sayfa.js` sayfanın
   `uye-durumu.js`'ten beklediği `TetikteUye` + `__pkSb`'yi uygulamanın ayağından verir, iPhone'da satış çağrısı taşıyan
   öğeleri kaldırır. Öz-sınav 5 vaka + mutasyon `sayfa`. **Site `seviye-testi.html`'i değiştirince `node mobil/hazirla-sinavi.js` koşulmalı.**
   **1.8.2 (10.10, Cem "1.2.3"):** Hesap sekmesinde "Ekibe sorduğun sorular" (sitedeki ogrenci.html ile aynı; ekibin cevabı, "Yeni cevap", Hesap sekmesinde turuncu nokta, sekme açılınca `ekibe_cevap_goruldu()`). Mağazaya YÜKLENMEDİ — Cem onayıyla `mobil-android.yml`.
   **1.8.1 (09.10, Cem "hepsi gelsin"):** + `yanlislarim.html` · `canli-deneme.html` · `en-cok-cikan-konular-{sgs,yeterlilik}.html` ·
   `sinav-gibi.html` (Sınav gibi + `?tur=sik` 20 konu denemesi; `paket:true` → kapı `uygulama-kapisi.js`, `?sinav=smmm` Yeterlilik paketi
   arar, site 07.10 ile aynı) · "💬 Nöbetçiye sor" açılmış ders sayfasında (`uygulama-kapisi.js` `ac()` yükler, vitrinde yok) ·
   örnek sorular sitedeki gibi **5'er** (`kaydir/vitrin/ornek-*.html`). Sayfa başına söküm listesi `SITE_SAYFALARI[].sok`.
   **Veri köprüsü** (`ortak.js` başı): aynı kökten `…/veri/…` isteği `https://tetikte.com/veri/…`'ye gider (paket veri taşımaz);
   sayfanın CSP'si varsa derleme `connect-src`'ye siteyi ekler. **iPhone (satış kapalı):** `uygulama-sayfa.js` `#paketler` bağını,
   `data-tt-satis` öğeyi (`iosGizle`, seviye `svTeklif`) ve görünür metinde "paket" geçen cümleyi siler; sınav ekranında yalnız
   ücretsiz kartlar (örnek · seviye · canlı deneme) çizilir, Yanlışlarım/konu listesi/denemeler Android'de.

⚠ **Düzeltme (25.09):** ilk sürümde "420 ücretsiz soru" yazıyordu — YANLIŞTI. Sayaç soruyu değil
`"dogru":` alanını sayıyordu (soru başına birden çok). Gerçek: SGS 70 + SMMM 70 = 140; uygulamada artık 30 + 30 = 60.
**Kapıların göremediği:** kasa RLS'i (sunucuda), cihazda çalışma, bağlantısız satış cümlesi.

## Cem'in adımları

### 1 · Android yükleme anahtarı (bir kez, 1 dk)
```powershell
powershell -NoProfile -File mobil/anahtar-kur.ps1
```
Anahtar `C:\TETIKTE-YEDEK\mobil\` altına üretilir. Şifre ekrana basılmaz, iki GitHub sırrı yazılır.
**Bu klasörü ayrıca yedekle.** Kaybolursa Play'den sıfırlama istenir, birkaç gün sürer.

### 2 · İlk Android paketi (elle, bir kez)
```powershell
gh workflow run mobil-android.yml
```
Koşu bitince (~15 dk):
```powershell
powershell -NoProfile -File mobil/aab-indir.ps1
```
Sonra Play Console'da sırasıyla: **Uygulama oluştur** (ad: Tetikte · uygulama · ücretsiz) →
**Test ve yayınla → Dahili test → Yeni sürüm** → `C:\TETIKTE-YEDEK\mobil\aab\tetikte-N.aab` yüklenir →
test kullanıcısı olarak kendi e-postan eklenir.
Google yeni bir uygulamanın **ilk paketini API'den kabul etmiyor**, bu yüzden ilk yükleme elle.

**Sonraki sürümler otomatik (isteğe bağlı):** Play Console → Kurulum → API erişimi → servis hesabı
(Google Cloud) → JSON anahtarı → GitHub sırrı `MOBIL_PLAY_SERVIS_JSON`. Bundan sonra
`gh workflow run mobil-android.yml` paketi doğrudan dahili teste koyar.

### 3 · iOS (TestFlight)
1. **App Store Connect → Uygulamalar → +** · ad **Tetikte** · paket kimliği **com.tetikte.app**
   (listede yoksa ilk derleme kaydeder; o zaman bir kez daha bak) · SKU `tetikte-ios`.
2. **Kullanıcılar ve Erişim → Entegrasyonlar → App Store Connect API → +** · rol **Admin**
   (bulutta imza sertifikası üretebilsin diye) · `.p8` indirilir. **Tek sefer iner**, kaybetme.
3. GitHub → Settings → Secrets → Actions, dört sır: `MOBIL_ASC_ANAHTAR_ID` (Key ID) ·
   `MOBIL_ASC_YAYINCI_ID` (Issuer ID) · `MOBIL_ASC_ANAHTAR_P8` (.p8 dosyasının metni) ·
   `MOBIL_APPLE_TAKIM_ID` (developer.apple.com → Membership → Team ID).
4. `gh workflow run mobil-ios.yml` → 10–30 dk sonra TestFlight'ta görünür → iPhone'a TestFlight.

## 💳 Uygulama içi satın alma (Google Play) — Cem'in adımları

Karar 25.09: SGS + Yeterlilik birlikte · fiyat = site kuruluş fiyatı ÷ 0,85 (Google %15 kesince net aynı).

| Ürün kimliği (Play) | Ad | Site | **Play fiyatı** |
|---|---|---:|---:|
| `sgs` | Staja Başlama (SGS) | 2.988 | **3.516 TL** (01.10 kurucu fiyatı 2.490 + KDV; Play'de hâlâ 27.09 basamağı 3.529,99 — Cem elle indirecek) |
| `yeterlilik_1` | Yeterlilik — 1 ders | 1.188 | **1.398 TL** (01.10: 990 + KDV; Play'de eski 1.400 basamağı — Cem elle günceller) |
| `yeterlilik_2` | Yeterlilik — 2 ders | 1.908 | **2.245 TL** (01.10: 1.590 + KDV; Play eski) |
| `yeterlilik_3` | Yeterlilik — 3 ders | 2.508 | **2.951 TL** (01.10: 2.090 + KDV; Play eski) |
| `yeterlilik_4` | Yeterlilik — 4 ders | 2.988 | **3.516 TL** (01.10: 2.490 + KDV; Play eski) |
| `yeterlilik_tum` | Yeterlilik — tüm dersler | 3.468 | **4.080 TL** (01.10: 2.890 + KDV; Play eski) |

Sıra (hepsi yapılmadan satış açılmaz; eksik adımda uygulama "Paketler şu an yüklenemedi" ya da
"Satın alma şu an kapalı" der, **para alınmaz**):
1. **Satıcı hesabı** — Play Console → Tetikte → Google Play ile para kazanın → "satıcı hesabı oluşturun"
   (`/paymentssettings`): şirket, TL IBAN, vergi. **%15 hizmet ücreti programına** kaydol (yoksa %30).
2. **Faturalandırma izinli paket** — Play, uygulama içi ürün oluşturmaya ancak faturalandırma izni taşıyan
   bir paket yüklendikten sonra izin verir. 1.1.0 (bu sürüm) o izni taşır: `gh workflow run mobil-android.yml`
   → `aab-indir.ps1` → dahili teste yükle.
3. **Ürünler** — Play Console → Tetikte → Uygulama içi ürünler → yukarıdaki 6 kimlik, tek seferlik ürün,
   fiyat TL (tablodaki). Kimlik harfi harfine aynı olmalı.
4. **SQL** — `radar-app/sql/2026-09-25-magaza-siparis.sql` (SQL Editor, düşük trafik).
5. **Servis hesabı** — Google Cloud → IAM → Servis hesabı → JSON anahtar; Play Console → Kullanıcılar ve izinler
   → bu e-postayı davet et (izin: "Finansal verileri görüntüle" + "Siparişleri ve abonelikleri yönet").
6. **Uç fonksiyon** — Supabase → Edge Functions → yeni "magaza-dogrula" → `radar-app/edge/magaza-dogrula.ts`
   yapıştır → **Verify JWT KAPALI** → Secrets: `MAGAZA_GOOGLE_SERVIS_JSON` = 5'teki JSON.
   Sonra `arac/edge-imza.js` içindeki ESLEME'ye `'magaza-dogrula': 'magaza-dogrula.ts'` eklenir (nöbetçi izlesin).
7. **Prova** — Play Console → Ayarlar → Lisans testi → kendi e-postan (test kartıyla para çekilmez) →
   uygulamada 1 ders satın al → Supabase'de `magaza_siparis` `tuketildi` + `paket_uyeler` satırı.

**Sınırlar (bilerek):** hesapta başka sınavın AKTİF paketi varsa ikinci sınav uygulamadan alınamaz
(`paket_uyeler` kişi başına tek satır; uygulama ödemeden ÖNCE söyler). İade/iptal edilen ödemenin
erişimi kendiliğinden kapanmaz (izlenmiyor). Elçi kodu mağazada yok. Kota (ilk 1.000 kurucu, 27.09) mağazada
otomatik değişmez — kota dolunca Play fiyatı elle güncellenir (SGS liste 5.988 ÷ 0,85 = 7.045; Yeterlilik liste merdiveni ×2).

## 🍎 Uygulama içi satın alma (App Store) — 26.09.2026

Kod hazır, **anahtar kapalı** (`magaza-urunleri.json` → `"ios_satis": false`): iPhone'da Paketler ekranı ve kilitli
sınavdaki "Paket seç" görünmez. Açmak için sırayla:

1. **Apple Paid Apps sözleşmesi Active** (Business → banka + W-8BEN-E vergi formu). Banka "Bank key doesn't exist"
   veriyorsa: hesabın bağlı olduğu şube kodu bankadan öğrenilip "Don't know your Banka Kodu" aramasından seçilir.
2. **In-App Purchase anahtarı**: App Store Connect → Users and Access → Integrations → **In-App Purchase** → Generate.
   Key ID + Issuer ID + .p8 → Supabase → Edge Functions → Secrets: `MAGAZA_APPLE_ANAHTAR_ID`,
   `MAGAZA_APPLE_YAYINCI_ID`, `MAGAZA_APPLE_P8` (.p8 İÇERİĞİ). Denetim: `…/functions/v1/magaza-dogrula?tani=1` → `"apple":true`.
3. **magaza-dogrula yeniden yüklenir** (`?surum=1` = `arac/edge-imza.js` ESLEME'deki imza).
4. **6 ürün** App Store Connect → In-App Purchases → **Consumable**, kimlikler `magaza-urunleri.json` ile BİREBİR
   (sgs, yeterlilik_1..4, yeterlilik_tum); TRY fiyat = `fiyat_tl`'e en yakın Apple fiyat basamağı; her ürüne inceleme
   ekran görüntüsü. Ürünler ilk IAP'li sürümle BİRLİKTE incelemeye gönderilir.
5. `"ios_satis": true` → iOS derlemesi (`gh workflow run mobil-ios.yml`) → yeni sürüm incelemeye.

⚠ Apple, bitirilmemiş işlemi Google gibi **kendiliğinden iade etmez**. Bu yüzden ödeme ekranından önce sunucu
"kontrol" adımı şart; yine de tanımlanamayan ödemede kullanıcıya reportaproblem.apple.com gösterilir ve kayıt
`magaza_siparis`'te `red` olarak iade takibine kalır.

## 🔴 Mağazaya ÇIKMADAN önceki kararlar

- **Apple 3.1.1 · uygulama içi satın alma:** Apple, dijital içeriğin **uygulamada açılmasını**
  genelde uygulama içi satın almaya (IAP) bağlıyor. "Başka yerde alınanı aç" izni (3.1.3(b)) aynı
  içeriğin **IAP olarak da sunulması** şartıyla geçerli. 3.1.3(a) "okuyucu uygulama" istisnası
  dergi/kitap/müzik/video içindir; sınav hazırlığı sayılması ölçülmedi.
  **Sonuç:** TestFlight'a şimdi çıkılır. **App Store yayını** için ya IAP eklenir (Apple %15 alır,
  sunucuda makbuz doğrulaması gerekir) ya da ret riskiyle "yalnız giriş" denenir. **Karar Cem'de.**
- **Google Play:** uygulama içi satış Google ödemesiyle (yukarıda); siteye yönlendirme yok (KAPI-SATIS).
- **İnceleme hesabı:** her iki mağaza da giriş isteyen uygulama için **paketli bir deneme hesabı**
  ister (e-posta + şifre inceleme formuna yazılır). Kurucu hesabı verilmez. Ayrı bir hesap açılıp
  paketi tanımlanır.
- **Hesap silme:** Play "Veri güvenliği" formu bir silme adresi ister. Bugünkü kanal kvkk.html'deki
  `destek@tetikte.com` (25.09 Cem: yalnız tetikte adresleri). Uygulamadaki "Hesabımı sil" de oraya e-posta açar.
  ⚠ Hafızadaki kayda göre (23.08) bu kutuya erişilemiyor. Silme talebi okunmazsa KVKK riski oluşur.
- **SGS içeriği:** uygulamada bugün SGS'den yalnız **Türkçe** var (kasa pilotu). SGS paketi satan
  bir uygulama tek dersle mağazaya çıkmamalı. Önce site kolu Adım 2'yi 14 derse yaymalı
  (`ADIM2-PAKET-KASASI-PLANI.md` §6.4 madde 7). SGS ürünü satışta; 14 ders kasaya girene kadar
  SGS alan kişi yalnız Türkçe'yi görür — Cem 25.09 bilerek seçti ("Yeterlilik + SGS birlikte").
- **Bot koruması (captcha):** Supabase'de Turnstile açılırsa (`captcha.js`) uygulama girişi
  token'sız kalır ve **giriş düşer**. Açmadan önce Turnstile'a `localhost` alan adı eklenmeli, ve
  uygulamaya token akışı bağlanmalı (bugün yok).
- **Hukuk (5580):** mağaza sayfası ürünü herkese görünür kılar. Avukat okuması bekleyen iş.

## Geliştirici notu

- Yerel önizleme: `node mobil/hazirla.js` → `mobil/www/` herhangi bir statik sunucuyla açılır
  (Capacitor yokken hatırlatıcı gizlenir).
- `android/`, `ios/`, `www/` depoya girmez; bulutta her koşuda `npx cap add` ile üretilir.
- Paket kuralı (`kapsar`) ve kasa sorgusu **iki yerde** yaşar (site + uygulama). Kayarsa
  `hazirla-sinavi.js` KIRMIZI düşer. Site tarafı değişince `uygulama/ortak.js` ve `uygulama.js`
  aynı commit'te güncellenir.
- Sürüm: `mobil/package.json` `version` (kullanıcının gördüğü) + koşu numarası (derleme no).

## Konu dersleri + mağaza fiyatı (27.12.2026, 1.9.4)

- `konular.html` + `konu.html` uygulamada (`hazirla.js` SITE_SAYFALARI). Oturum `TT.istemci()`'den; ücretsiz dersin sesi siteden, üye dersininki `konu_dersi_getir` + imzalı adresten. Giriş: Sınavlar → "Sesli konu dersleri".
- Fiyat: `node mobil/magaza-fiyat.js` (yalnız okur) · `--yaz` iki mağazaya yazar. Hedef `fiyat-motoru.js`'ten; elle rakam yok. 1 Şubat 2027 00:05 TR'de `mobil-magaza-fiyat.yml` kendiliğinden koşar.
- GÖRMEZ: gerçek üye hesabıyla konu dersi (yalnız sahte oturumla ölçüldü); zamanlı işin o gün gerçekten koştuğu (1 Şubat'ta bakılır).
