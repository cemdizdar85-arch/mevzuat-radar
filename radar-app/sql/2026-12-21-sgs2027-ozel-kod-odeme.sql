-- ============================================================================
--  SGS 2027: ÖZEL İNDİRİM KODU ÖDEME ADIMINDA GEÇER  ·  21.12.2026  (site kolu)
--
--  Cem 21.12 ("SGS 2027 için istemiştik zaten, hem bitirmede biz kod verelim hem de ödeme adımında kullanabilsinler"):
--  24.11 göçü (2026-11-24-ozel-kod-sgs2027.sql) yönetimde SGS 2027 için kod üretimini açmıştı, ama siparişte
--  _sgs2027_kapi her indirimi (ozel_kod_tl dahil) INDIRIM_YOK_SGS2027 ile reddediyordu → üretilen kod kullanılamıyordu.
--
--  NE YAPAR: _sgs2027_kapi'de indirim yasağından YALNIZ ozel_kod_tl çıkar. Elçi indirimi (indirim_tl) ve anlık teklif
--  (anlik_teklif_tl) SGS 2027'de yine INDIRIM_YOK_SGS2027 (Cem 23.11 "reklam fiyatı tek" kararı bunlar için aynen).
--  Gövdenin geri kalanı 23.11 tek-dönem tanımıyla AYNI. Tutarı siparis_teklif_damga damgalar (_ozel_kod_gecerli, paket başına
--  tutar); ödeme iyzico-odeme.ts'de taban - ozel_kod_tl (paketten bağımsız, dokunulmadı).
--  Sayfa: satin-al.html SGS 2027'de kod kutusunu gösterir, yalnız OZ… kodunu sorar (aynı commit).
--  🚫 GÖRMEZ: gerçek kartla indirimli ödeme (öz-sınav sipariş satırında ölçer) · taksitli indirimli tutar iyzico'da.
--  GERİ ALMA: 2026-11-23-sgs-2027-tek-donem.sql'deki _sgs2027_kapi yeniden basılır.
--  Push ile otomatik (sql-uygula.yml). Sonunda göç içi öz-sınav (geri alınır, iz bırakmaz).
-- ============================================================================

create or replace function public._sgs2027_kapi()
returns trigger
language plpgsql
security definer   -- anon siparişinde de dönem tablosunu okuyabilsin (tablo RLS açık, politikasız)
set search_path = public
as $$
declare p text := lower(btrim(coalesce(new.paket, '')));
begin
  if tg_op = 'INSERT' and p in ('sgs', 'son20-sgs') then
    raise exception 'PAKET_SATISTA_DEGIL' using hint = 'Bu paket satıştan kalktı; SGS 2027 paketini seç.';
  end if;
  if p = 'sgs-2027' then
    if new.sgs_donem is null then
      -- 23.11 Cem: dönem sorulmaz → en yakın, süresi geçmemiş 2027 SGS'si
      select d.donem into new.sgs_donem
        from public.sgs_donem_tarih d
       where coalesce(d.sinav_tarihi + 3, d.gecici_bitis) >= current_date
       order by coalesce(d.sinav_tarihi, d.gecici_bitis)
       limit 1;
      if new.sgs_donem is null then
        raise exception 'SGS_DONEM_YOK' using hint = '2027 SGS dönemleri bitti; yeni yılın paketi henüz kurulmadı.';
      end if;
    elsif not exists (select 1 from public.sgs_donem_tarih d where d.donem = new.sgs_donem) then
      raise exception 'SGS_DONEM_GEREKLI' using hint = 'Bilinmeyen 2027 SGS dönemi.';
    end if;
    -- 21.12: yönetimin verdiği özel kod (ozel_kod_tl) GEÇER; elçi indirimi ve anlık teklif geçmez
    if coalesce(new.indirim_tl, 0) > 0 or coalesce(new.anlik_teklif_tl, 0) > 0 then
      raise exception 'INDIRIM_YOK_SGS2027' using hint = 'SGS 2027 paketinde yalnız size verilen özel indirim kodu kullanılabilir.';
    end if;
  end if;
  return new;
end
$$;
revoke all on function public._sgs2027_kapi() from public, anon, authenticated;

-- ---------------------------------------------------------------------------- öz-sınav (hepsi geri alınır)
-- (a) özel kodlu sgs-2027 siparişi geçer, ozel_kod_tl = kodun sgs-2027 tutarı, kod kullanıldı işaretlenir
-- (b) aynı kod ikinci siparişte OZEL_KOD_GECERSIZ · (c) elçi indirimi (indirim_tl) yine INDIRIM_YOK_SGS2027
-- (d) anlık teklif tutarı yine INDIRIM_YOK_SGS2027 · (e) kodsuz sipariş indirimsiz geçer
do $olcu$
declare n int := 0; ok boolean; v int; y uuid; k text;
begin
  select user_id into y from public.yoneticiler limit 1;
  begin
    insert into public.ozel_kod (kod, indirim_tl, paketler, son, kime, olusturan, indirim_paket, aciklama)
    values ('OZACDEFJ', 600, array['sgs-2027'], now() + interval '1 day', 'OLCU', y, jsonb_build_object('sgs-2027', 600), 'olcu');
    -- a
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum, ozel_kod) values
      ('TT-20261221-OZ01', 'sgs-2027', 2985.60, 'Olcu Bir', 'olcu-oz27-a@tetikte.invalid', 'kart', 'odeme_bekliyor', 'OZACDEFJ');
    select ozel_kod_tl, ozel_kod into v, k from public.siparisler where siparis_no = 'TT-20261221-OZ01';
    if v is distinct from 600 or k is distinct from 'OZACDEFJ' then raise exception 'OLCU: a ozel_kod_tl % kod %', v, k; end if;
    if not exists (select 1 from public.ozel_kod where kod = 'OZACDEFJ' and siparis_no = 'TT-20261221-OZ01' and kullanildi is not null) then
      raise exception 'OLCU: a kod kullanildi isaretlenmedi'; end if;
    n := n + 1;
    -- b
    ok := false;
    begin
      insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum, ozel_kod) values
        ('TT-20261221-OZ02', 'sgs-2027', 2985.60, 'Olcu Iki', 'olcu-oz27-b@tetikte.invalid', 'kart', 'odeme_bekliyor', 'OZACDEFJ');
    exception when others then if sqlerrm like 'OZEL_KOD_GECERSIZ%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: b ayni kod iki kez gecti'; end if;
    n := n + 1;
    -- e
    insert into public.siparisler (siparis_no, paket, tutar, ad_soyad, email, odeme, durum) values
      ('TT-20261221-OZ03', 'sgs-2027', 3585.60, 'Olcu Uc', 'olcu-oz27-c@tetikte.invalid', 'kart', 'odeme_bekliyor');
    select coalesce(ozel_kod_tl, 0) + coalesce(indirim_tl, 0) + coalesce(anlik_teklif_tl, 0) into v
      from public.siparisler where siparis_no = 'TT-20261221-OZ03';
    if v <> 0 then raise exception 'OLCU: e kodsuz sipariste indirim %', v; end if;
    n := n + 1;
    -- c
    ok := false;
    begin
      update public.siparisler set indirim_tl = 400 where siparis_no = 'TT-20261221-OZ03';
    exception when others then if sqlerrm like 'INDIRIM_YOK_SGS2027%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: c elci indirimi yazildi'; end if;
    n := n + 1;
    -- d
    ok := false;
    begin
      update public.siparisler set anlik_teklif_tl = 300 where siparis_no = 'TT-20261221-OZ03';
    exception when others then if sqlerrm like 'INDIRIM_YOK_SGS2027%' then ok := true; else raise; end if; end;
    if not ok then raise exception 'OLCU: d anlik teklif yazildi'; end if;
    n := n + 1;
    raise exception 'OLCU_TAMAM %', n;
  exception when others then
    if sqlerrm not like 'OLCU_TAMAM %' then raise; end if;
    n := split_part(sqlerrm, ' ', 2)::int;
  end;
  if exists (select 1 from public.siparisler where siparis_no like 'TT-20261221-OZ%')
     or exists (select 1 from public.ozel_kod where kod = 'OZACDEFJ') then raise exception 'OLCU: geri alma iz birakti'; end if;
  raise notice 'SGS2027 OZEL KOD ODEME OZ-SINAV: % vaka TAMAM', n;
end $olcu$;
