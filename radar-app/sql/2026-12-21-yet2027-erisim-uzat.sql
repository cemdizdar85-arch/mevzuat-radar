-- ============================================================================
-- YETERLİLİK 2027 ERİŞİMİ 20 MART SINAVINI KAPSASIN (21.12.2026, site kolu; Cem "gm önerileri yap").
--
-- NEDEN (ölçüldü, kod): kart_siparis_odendi / _siparis_isle Yeterlilik bitişini greatest(28.11.2026, ödeme günü + 92) yazıyor.
-- 2027 paketi 23.11.2026 20:50 TR'de satışa çıktı; 23.11–20.12 arasında ödeyenin erişimi 23 Şubat – 22 Mart 2027 arasında
-- bitiyor. 2027/1 SMMM sınavı 20 Mart 2027 (TÜRMOB 2027 takvimi). Sitenin sözü (fiyat-motoru.js bitisTarihi) = en geç
-- (90 gün, sınav + 3 gün) = 23 Mart 2027. 21.12'den sonra ödeyen zaten ≥ 23 Mart alıyor (ödeme + 92).
--
-- KAPSAM: paket_uyeler.bitis 2027-02-23 … 2027-03-22 arasında olan Yeterlilik satırları (yeterlilik-1..4, yeterlilik-tum).
-- 23.11'den önceki alıcı en geç 22.11 + 92 = 22 Şubat'ta biter → aralığa girmez (2026 paketi, 28 Kasım sınavı içindi).
-- Mağaza (Apple/Google) alımı siparişsiz paket_uyeler'e yazıldığı için tarih aralığıyla yakalanır.
-- Aynı aralıktaki ödenmiş Yeterlilik siparişlerinin paket_bitis'i de 23 Mart'a çekilir (Hesabım sipariş kartı aynı tarihi yazsın).
-- YALNIZ UZATIR: 23 Mart'tan geç biten satıra dokunmaz; kimsenin erişimi kısalmaz.
-- Günlüğe kişi verisi basılmaz (yalnız sayı; depo ve Actions günlüğü herkese açık).
-- 🚫 GÖRMEZ: bundan sonraki dönemin tabanı (fonksiyonlardaki sabit 2026-11-28; 21.12'den sonra ödeme + 92 ≥ 23 Mart olduğu
--    için bu dönem etkisiz - Temmuz dönemi için ayrı iş) · son20-yet / yeterlilik-kgk / kurucu satırları (ayrı ürün).
-- ============================================================================
do $$
declare
  n_uye_once int; n_sip_once int; n_uye int; n_sip int; n_kalan int; x record;
begin
  select count(*) into n_uye_once from public.paket_uyeler
   where paket ~ '^yeterlilik-([1-4]|tum)$' and bitis >= date '2027-02-23' and bitis < date '2027-03-23';
  select count(*) into n_sip_once from public.siparisler
   where durum = 'odendi' and paket ~ '^yeterlilik-([1-4]|tum)$' and paket_bitis >= date '2027-02-23' and paket_bitis < date '2027-03-23';
  raise notice 'YET2027 ONCE: paket_uyeler % satir · odenmis siparis % satir', n_uye_once, n_sip_once;
  for x in select paket, to_char(bitis, 'YYYY-MM') as ay, count(*) as n from public.paket_uyeler
            where paket ~ '^yeterlilik-([1-4]|tum)$' and bitis >= date '2027-02-23' and bitis < date '2027-03-23'
            group by 1, 2 order by 1, 2 loop
    raise notice 'YET2027 dagilim: % · bitis % · % uye', x.paket, x.ay, x.n;
  end loop;

  update public.paket_uyeler set bitis = date '2027-03-23'
   where paket ~ '^yeterlilik-([1-4]|tum)$' and bitis >= date '2027-02-23' and bitis < date '2027-03-23';
  get diagnostics n_uye = row_count;
  update public.siparisler set paket_bitis = date '2027-03-23'
   where durum = 'odendi' and paket ~ '^yeterlilik-([1-4]|tum)$' and paket_bitis >= date '2027-02-23' and paket_bitis < date '2027-03-23';
  get diagnostics n_sip = row_count;

  select count(*) into n_kalan from public.paket_uyeler
   where paket ~ '^yeterlilik-([1-4]|tum)$' and bitis >= current_date and bitis < date '2027-03-23';
  raise notice 'YET2027 SONRA: uzatilan uye % · uzatilan siparis % · 23 Mart oncesi biten aktif Yeterlilik satiri %', n_uye, n_sip, n_kalan;
  if n_uye <> n_uye_once or n_sip <> n_sip_once then raise exception 'YET2027: sayim tutmadi (once %/% · guncellenen %/%)', n_uye_once, n_sip_once, n_uye, n_sip; end if;
end $$;
