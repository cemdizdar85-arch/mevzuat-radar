-- ============================================================================
-- SGS 2027 DÖNEM TARİHLERİ = RESMÎ SINAV GÜNÜ (21.12.2026, site kolu; Cem "SGS 2027 yapalım sınav tarihi ne zamansa ona çek").
--
-- 23.11'de TÜRMOB 2027 takvimi yoktu → sgs_donem_tarih.sinav_tarihi boş, sgs-2027 erişimi GEÇİCİ bitişte (Nisan 30.06.2027,
-- Temmuz 30.09, Kasım 31.12). Takvim (TÜRMOB 2027 Yılı Sınav Takvimi, asmmmo.org.tr PDF, 21.12 okundu): Staja Giriş
-- 3 Nisan · 17 Temmuz · 6 Kasım 2027. Sitenin sözü (fiyat-motoru.js sgs2027 erisim): "… SGS'sinden 3 gün sonra biter".
-- Yol: panelin kullandığı _sgs_donem_tarih_uygula (aynı fonksiyon, yonetim_sgs_donem_tarih) → dönemin ödenmiş siparişleri +
-- hesap bitişleri sınav + 3 güne iner/çıkar. ⚠ Nisan alıcısının bitişi 30.06.2027 → 06.04.2027 (Cem kararı, söze uygun).
-- Yeni alıcı: _sgs2027_kapi 06.04'ten sonra kendiliğinden Temmuz dönemini verir.
-- Günlüğe kişi verisi basılmaz (yalnız sayı). 🚫 GÖRMEZ: mobil mağaza alımı (magaza-dogrula.ts SINAV_TARIHI zaten 03.04)
-- · siparişsiz elle verilmiş sgs-2027 hesabı (yalnız siparişle bağlı hesaplar güncellenir; sayısı aşağıda).
-- ============================================================================
do $$
declare r jsonb; x record; n_siparissiz int;
begin
  for x in select coalesce(s.sgs_donem, '(boş)') d, count(*) n, min(s.paket_bitis) a, max(s.paket_bitis) b
             from public.siparisler s where s.paket = 'sgs-2027' and s.durum = 'odendi' group by 1 order by 1 loop
    raise notice 'SGS2027 ONCE: donem % · odenmis siparis % · bitis % … %', x.d, x.n, x.a, x.b;
  end loop;
  select count(*) into n_siparissiz from public.paket_uyeler pu
   where pu.paket = 'sgs-2027' and pu.bitis >= current_date
     and not exists (select 1 from public.siparisler s where s.paket = 'sgs-2027' and s.durum = 'odendi' and s.bagli_kullanici = pu.user_id);
  raise notice 'SGS2027 siparissiz aktif hesap (dokunulmaz): %', n_siparissiz;

  r := public._sgs_donem_tarih_uygula('2027-nisan',  date '2027-04-03'); raise notice 'SGS2027 nisan  → %', r;
  r := public._sgs_donem_tarih_uygula('2027-temmuz', date '2027-07-17'); raise notice 'SGS2027 temmuz → %', r;
  r := public._sgs_donem_tarih_uygula('2027-kasim',  date '2027-11-06'); raise notice 'SGS2027 kasim  → %', r;

  -- öz-sınav: üç dönem resmî gün + 3, ödenmiş siparişte başka bitiş kalmadı
  if (select string_agg(donem || '=' || public._sgs_donem_bitis(donem), ',' order by donem) from public.sgs_donem_tarih)
     <> '2027-kasim=2027-11-09,2027-nisan=2027-04-06,2027-temmuz=2027-07-20' then
    raise exception 'OZ-SINAV: donem bitisleri beklenen degil';
  end if;
  if exists (select 1 from public.siparisler s where s.paket = 'sgs-2027' and s.durum = 'odendi' and s.sgs_donem is not null
              and s.paket_bitis is distinct from public._sgs_donem_bitis(s.sgs_donem)) then
    raise exception 'OZ-SINAV: donem bitisine inmeyen odenmis siparis var';
  end if;
  for x in select pu.bitis, count(*) n from public.paket_uyeler pu where pu.paket = 'sgs-2027' and pu.bitis >= current_date group by 1 order by 1 loop
    raise notice 'SGS2027 SONRA hesap bitisi % · % hesap', x.bitis, x.n;
  end loop;
end $$;
