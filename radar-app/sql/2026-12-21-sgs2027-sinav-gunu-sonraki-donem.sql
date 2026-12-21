-- ============================================================================
-- SGS 2027: SINAV GÜNÜ GELEN DÖNEM SATILMAZ (21.12.2026, site kolu; Cem "Evet, düzelt").
--
-- NEDEN: _sgs2027_kapi dönemsiz yeni siparişe "sınav + 3 gün >= bugün" olan ilk dönemi veriyordu. 21.12'de dönem günleri
-- girildi (2026-12-21-sgs2027-donem-tarih.sql) → 3/4/5/6 Nisan 2027'de alan Nisan dönemine düşer, tam fiyata ≤ 3 gün
-- (sınav günü dahil 4) erişim alırdı. Artık: sınavı YARIN ve sonra olan ilk dönem (3 Nisan'da alan Temmuz'u alır,
-- 20 Temmuz'a kadar). Dönemi açıkça gönderilen YENİ siparişte sınavı bugün/geçmiş dönem SGS_DONEM_GECTI ile reddedilir.
-- Gövde canlı tanımdan (radar-app/canli-sema/fonksiyonlar.sql, 21.12 12:47 TR dökümü; 2026-12-21-sgs2027-ozel-kod-odeme.sql
-- sonrası) AYNEN alındı; değişen yalnız dönem seçim koşulu + yeni elsif. Tetikleyici aynı (siparis_zz_sgs2027_kapi).
-- Mevcut siparişlere ve erişim bitişlerine DOKUNMAZ (güncellemede dönem değiştirmez).
-- Site eşi: fiyat-motoru.js sgs2027EnYakin aynı kural (aynı commit).
-- 🚫 GÖRMEZ: tarihsiz dönem (eski geçici-bitiş kuralı sürer) · mobil mağaza alımı (magaza-dogrula.ts kendi SINAV_TARIHI).
-- ============================================================================

CREATE OR REPLACE FUNCTION public._sgs2027_kapi()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p text := lower(btrim(coalesce(new.paket, '')));
begin
  if tg_op = 'INSERT' and p in ('sgs', 'son20-sgs') then
    raise exception 'PAKET_SATISTA_DEGIL' using hint = 'Bu paket satıştan kalktı; SGS 2027 paketini seç.';
  end if;
  if p = 'sgs-2027' then
    if new.sgs_donem is null then
      -- 23.11 Cem: dönem sorulmaz → en yakın 2027 SGS'si. 21.12 Cem ("Evet, düzelt"): sınav günü gelen dönem satılmaz
      -- (eskiden sınav + 3 gün boyunca satılıyordu: 4–6 Nisan'da alan tam fiyata ≤ 3 gün erişim alırdı) → sınavı YARIN ve sonra
      -- olan ilk dönem. Tarihsiz dönemde eski kural (geçici bitiş bugün ya da sonra).
      select d.donem into new.sgs_donem
        from public.sgs_donem_tarih d
       where case when d.sinav_tarihi is not null then d.sinav_tarihi > current_date else d.gecici_bitis >= current_date end
       order by coalesce(d.sinav_tarihi, d.gecici_bitis)
       limit 1;
      if new.sgs_donem is null then
        raise exception 'SGS_DONEM_YOK' using hint = '2027 SGS dönemleri bitti; yeni yılın paketi henüz kurulmadı.';
      end if;
    elsif not exists (select 1 from public.sgs_donem_tarih d where d.donem = new.sgs_donem) then
      raise exception 'SGS_DONEM_GEREKLI' using hint = 'Bilinmeyen 2027 SGS dönemi.';
    elsif tg_op = 'INSERT' and exists (select 1 from public.sgs_donem_tarih d where d.donem = new.sgs_donem
                                         and d.sinav_tarihi is not null and d.sinav_tarihi <= current_date) then
      -- 21.12: dönemi açıkça gönderilen YENİ siparişte de sınavı geçmiş/bugün olan dönem satılmaz (eski siparişin güncellemesine dokunmaz)
      raise exception 'SGS_DONEM_GECTI' using hint = 'Bu SGS dönemi yapıldı; paketi bir sonraki 2027 SGS dönemiyle al.';
    end if;
    -- 21.12: yönetimin verdiği özel kod (ozel_kod_tl) GEÇER; elçi indirimi ve anlık teklif geçmez
    if coalesce(new.indirim_tl, 0) > 0 or coalesce(new.anlik_teklif_tl, 0) > 0 then
      raise exception 'INDIRIM_YOK_SGS2027' using hint = 'SGS 2027 paketinde yalnız size verilen özel indirim kodu kullanılabilir.';
    end if;
  end if;
  return new;
end
$function$
;
revoke all on function public._sgs2027_kapi() from public, anon, authenticated;

-- ---------------------------------------------------------------------------- öz-sınav (hepsi geri alınır)
do $$
declare n int := 0; d text; ok boolean; eski date;
begin
  select sinav_tarihi into eski from public.sgs_donem_tarih where donem = '2027-nisan';
  begin
    -- 1) bugün: Nisan sınavı ileride → Nisan
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
      ('TT-20261221-T8A1', 'sgs-2027', 3585.60, 'Olcu Bir', 'olcu-t8-a@tetikte.invalid', 'kart', 'odeme_bekliyor');
    select sgs_donem into d from public.siparisler where siparis_no = 'TT-20261221-T8A1';
    if d is distinct from '2027-nisan' then raise exception 'OLCU: bugun % aldi (beklenen 2027-nisan)', d; end if;
    n := n + 1;
    -- 2) sınav YARIN → hâlâ Nisan
    update public.sgs_donem_tarih set sinav_tarihi = current_date + 1 where donem = '2027-nisan';
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
      ('TT-20261221-T8A2', 'sgs-2027', 3585.60, 'Olcu Iki', 'olcu-t8-b@tetikte.invalid', 'kart', 'odeme_bekliyor');
    select sgs_donem into d from public.siparisler where siparis_no = 'TT-20261221-T8A2';
    if d is distinct from '2027-nisan' then raise exception 'OLCU: sinav yarin % aldi (beklenen 2027-nisan)', d; end if;
    n := n + 1;
    -- 3) sınav BUGÜN → Temmuz (eski kural Nisan verirdi)
    update public.sgs_donem_tarih set sinav_tarihi = current_date where donem = '2027-nisan';
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
      ('TT-20261221-T8A3', 'sgs-2027', 3585.60, 'Olcu Uc', 'olcu-t8-c@tetikte.invalid', 'kart', 'odeme_bekliyor');
    select sgs_donem into d from public.siparisler where siparis_no = 'TT-20261221-T8A3';
    if d is distinct from '2027-temmuz' then raise exception 'OLCU: sinav bugun % aldi (beklenen 2027-temmuz)', d; end if;
    n := n + 1;
    -- 4) sınavdan 2 gün sonra (eski kuralla hâlâ Nisan, +3 içinde) → Temmuz
    update public.sgs_donem_tarih set sinav_tarihi = current_date - 2 where donem = '2027-nisan';
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
      ('TT-20261221-T8A4', 'sgs-2027', 3585.60, 'Olcu Dort', 'olcu-t8-d@tetikte.invalid', 'kart', 'odeme_bekliyor');
    select sgs_donem into d from public.siparisler where siparis_no = 'TT-20261221-T8A4';
    if d is distinct from '2027-temmuz' then raise exception 'OLCU: sinav+2 % aldi (beklenen 2027-temmuz)', d; end if;
    n := n + 1;
    -- 5) geçmiş dönemi açıkça gönderen YENİ sipariş reddedilir
    ok := false;
    begin
      insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum, sgs_donem) values
        ('TT-20261221-T8A5', 'sgs-2027', 3585.60, 'Olcu Bes', 'olcu-t8-e@tetikte.invalid', 'kart', 'odeme_bekliyor', '2027-nisan');
    exception when others then if sqlerrm like 'SGS_DONEM_GECTI%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: gecmis donem acikca gonderilince gecti'; end if;
    n := n + 1;
    -- 6) eski siparişin güncellemesi dönemini korur (1. vakanın siparişi Nisan'da kalır)
    update public.siparisler set paket = 'sgs-2027' where siparis_no = 'TT-20261221-T8A1';
    select sgs_donem into d from public.siparisler where siparis_no = 'TT-20261221-T8A1';
    if d is distinct from '2027-nisan' then raise exception 'OLCU: guncellemede donem degisti %', d; end if;
    n := n + 1;
    -- 7) eski kurallar aynen: bilinmeyen dönem, satıştan kalkan paket, elçi indirimi
    ok := false;
    begin
      insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum, sgs_donem) values
        ('TT-20261221-T8A6', 'sgs-2027', 3585.60, 'Olcu Alti', 'olcu-t8-f@tetikte.invalid', 'kart', 'odeme_bekliyor', '2027-mart');
    exception when others then if sqlerrm like 'SGS_DONEM_GEREKLI%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: bilinmeyen donem gecti'; end if;
    ok := false;
    begin
      insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
        ('TT-20261221-T8A7', 'son20-sgs', 999, 'Olcu Yedi', 'olcu-t8-g@tetikte.invalid', 'kart', 'odeme_bekliyor');
    exception when others then if sqlerrm like 'PAKET_SATISTA_DEGIL%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: son20-sgs gecti'; end if;
    ok := false;
    begin
      insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum, indirim_tl) values
        ('TT-20261221-T8A8', 'sgs-2027', 3385.60, 'Olcu Sekiz', 'olcu-t8-h@tetikte.invalid', 'kart', 'odeme_bekliyor', 200);
    exception when others then if sqlerrm like 'INDIRIM_YOK_SGS2027%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: elci indirimi gecti'; end if;
    n := n + 3;
    raise exception 'OLCU_TAMAM %', n;
  exception when others then
    if sqlerrm not like 'OLCU_TAMAM %' then raise; end if;
    n := split_part(sqlerrm, ' ', 2)::int;
  end;
  if exists (select 1 from public.siparisler where siparis_no like 'TT-20261221-T8A%')
     or (select sinav_tarihi from public.sgs_donem_tarih where donem = '2027-nisan') is distinct from eski
  then raise exception 'OLCU: geri alma iz birakti'; end if;
  raise notice 'SGS 2027 SINAV GUNU OZ-SINAV: % vaka TAMAM (nisan sinavi %)', n, eski;
end $$;
