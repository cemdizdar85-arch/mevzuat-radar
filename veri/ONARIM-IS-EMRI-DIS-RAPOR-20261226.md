# İŞ EMRİ — DIŞ RAPORDAN 6 SORU KUSURU (7 KAYIT) (26.12.2026)

**Açan:** "PDF rapor incelemesi" oturumu, Cem 26.12 "Altısını onar" (kapsam: onarım kuyruğuna alma; ekranlara ve başka sorulara dokunma).
**Sahibi:** SGS satırları `sgs` kolu · SMMM satırları `sinav` kolu.
**Durum:** 7 kaydın 7'si 26.12'de yayında, kusurlu metin sitede duruyor (kasadan okundu). ONARILAN: 0.
Yanlış anahtar ya da iki doğru şık görülmedi → **yayından ÇEKİLMEZ**, bu yüzden elle ret listesine YAZILMADI. Soru metni ve cevap bu dosyada YOK.

| # | Kayıt | Kusur | Alanlar | Yapılacak | Yol |
|---|---|---|---|---|---|
| 1 | `smmm-4k-a-ydenetim-kolay-r5-2/kp-03` | Sorumlu denetçi tanımına kimi yerde m.4/1-s, kimi yerde 4/1-ş deniyor. Doğrusu **ş** (s = "Sınav"); `veri/mevzuat-hazir/bd-yonetmelik.txt` 64–65, RG 21/7/2017-30130 | hap, kural, dayanak, teshis.A, teshis.D (gercek + paragraf), celdiriciYol.A | s → ş; öteki bent anmalarına dokunma | açıklama |
| 2 | `smmm-4k-a-fmuh-zor-r8/kp-05` | 128 hesabının adı kökte eksik; şıkta ve adımlarda tam ad var: "128 Şüpheli Ticari Alacaklar" | soru, oyun.soru, oyunBonus.soru | Tam adı yaz. Aynı partide kp-02'nin 128 ibaresi 21.12'de onarılmıştı | **kök değişir → yeniden hakem** |
| 3 | `sgs-t1-genel-yd-cokzor/kp-05` | Kökte neden, sonucu desteklemiyor (tahliye, depremin olmadığını göstermez). Dil bilgisi sağlam | soru, tablo, teshis.C, adimlar, verilenler | Aynı kalıbı, nedeni sonucunu taşıyan bir olayla kur | **kök değişir → yeniden hakem** |
| 4 | `sgs-t1-genel-yd-cokzor/kp-07` | "unless" için "daima will" kuralı aşırı kesin; can / may / should da gelir | hap | Kuralı anlama göre yaz; "daima"yı kaldır | açıklama |
| 5a | `sgs-t1-genel-turkce-cokzor/kp-04` | Kök "altı çizili" diyor, şıklarda çizgi yerine tırnak var | soru, konuGiris.sinavda, konuGiris.yontemler | Kökteki işaret sözü şıktaki işaretle aynı olsun | **kök değişir → yeniden hakem** |
| 5b | `sgs-t1-genel-turkce-cokzor/kp-29` | Kök "altı çizili" diyor, metinde hiçbir sözcük işaretli değil; açıklama "aynı yazılış" deyip işaret farkını anlatıyor | soru, hap, kural, sade, konuGiris | Hedef sözcükleri metinde göster; "aynı yazılış" yerine "yalnız düzeltme işaretiyle ayrılan" | **kök değişir → yeniden hakem** |
| 6 | `sgs-p-mta-zor-r1/kp-02` | Çözüm, stok devir hızından bulduğu ortalama stoku dönem sonu stoku sayıyor; bu varsayım yazılı değil | soru (varsayım cümlesi), kural, olay, sade | Dönem başı ve sonu stokun eşit olduğunu yaz | **kök değişir → yeniden hakem** |

## Onaran için
- 6 numara 26.12'de grup 9 ve grup 19'da yeniden hakem planına girmiş; önce ambardaki son hâline bak, varsayım eklendiyse satırı kapat.
- "Kök değişir" satırlarında `onarim-hatti.js teslim` kaydı yeniden hakeme kadar yayın dışı bırakır ve hakem koşusu para harcar.
  Bu iş emri o harcamanın onayı DEĞİLDİR; kolun kendi onaylı payında değilse Cem'e sorulur.
- Aynı kusurlar öteki sorularda taranmadı.

## Kapanış
Onarılan satırın yanına tarih + kasadan geri okuma yazılır. Üç sayı ayrı tutulur: kuyrukta 7 · sitede kusurlu 7 · onarılan 0.
