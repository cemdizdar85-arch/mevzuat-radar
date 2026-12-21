-- ============================================================================
-- ERİŞİM TABANI SINAV TAKVİMİNE BAĞLI (21.12.2026, site kolu; Cem "Sunucu tabanını sınav tarihine bağlamak. bunu yapalım").
--
-- NEDEN: _siparis_isle ve kart_siparis_odendi Yeterlilik/SGS bitişini greatest(SABİT TARİH, ödeme + 92) yazıyordu; sabit
-- tarih 28.11.2026 / 21.11.2026'da kaldı. Mart 2027 sınavını kapsamayan 12 üye 2026-12-21-yet2027-erisim-uzat.sql ile elle
-- uzatıldı. Sitenin sözü (fiyat-motoru.js bitisTarihi): en geç (90 gün, EN YAKIN sınav + 3 gün). Artık sunucu da öyle.
--
-- 1) public.sinav_takvimi (sinav · tarih · kaynak): RLS açık, politika yok (yalnız sunucu okur). 2027'nin üç dönemi,
--    TÜRMOB 2027 Yılı Sınav Takvimi (asmmmo.org.tr PDF, 21.12'de okundu). Yeni yıl = yeni göçle satır.
--    Site kopyası fiyat-motoru.js SINAVLAR; ikisi ayrışırsa arac/sinav-takvimi-kapisi.js KIRMIZI (dogrula.yml).
-- 2) public._sinav_taban(paket, gun): paketin sınavının gun'den sonraki (gun dahil) ilk tarihi + 3. Eşleme:
--    yeterlilik-* / son20-yet → yeterlilik · sgs-* / son20-sgs → sgs · kgk-* ve tanınmayan → NULL (yalnız ödeme + 92).
--    Takvimde ileri tarih yoksa NULL → ödeme + 92 (eski davranış; tarih bitmeden yeni yıl girilmeli).
-- 3) İki fonksiyon canlı tanımından (radar-app/canli-sema/fonksiyonlar.sql, 21.12 08:18 dökümü) AYNEN alındı; değişen tek
--    ifade: greatest(<sabit>, current_date + 92) → greatest(coalesce(_sinav_taban(paket), current_date), current_date + 92).
--    sgs-2027 dalı (_sgs_donem_bitis) ve yönetici onayı (yonetim_siparis_onayla, tarihi panel yazar) DEĞİŞMEDİ.
-- BUGÜNE ETKİ: 21.12'de Yeterlilik için 20.03 + 3 = 23.03 = 21.12 + 92 → aynı. Fark ilk kez 21.03.2027–23.04.2027 arası
--    ödemede çıkar (Temmuz sınavı 27.07'ye kadar). Mevcut üyelerin bitişine DOKUNMAZ.
-- 🚫 GÖRMEZ: KGK sınav tarihi (takvimde yok) · sgs_donem_tarih (sgs-2027 dönem tarihleri ayrı tablo, boş; bkz. not) ·
--    mobil mağaza alımı (radar-app/edge/magaza-dogrula.ts kendi SINAV_TARIHI'ni kullanır; magaza-sinavi.js C2 ile site eşi).
-- ============================================================================

create table if not exists public.sinav_takvimi (
  sinav  text not null check (sinav in ('sgs', 'yeterlilik', 'kgk')),
  tarih  date not null,
  kaynak text not null,
  primary key (sinav, tarih)
);
alter table public.sinav_takvimi enable row level security;
revoke all on public.sinav_takvimi from public, anon, authenticated;

insert into public.sinav_takvimi (sinav, tarih, kaynak) values
  ('yeterlilik', date '2027-03-20', 'TÜRMOB 2027 Yılı Sınav Takvimi - SMMM Yeterlilik 2027/1'),
  ('yeterlilik', date '2027-07-24', 'TÜRMOB 2027 Yılı Sınav Takvimi - SMMM Yeterlilik 2027/2'),
  ('yeterlilik', date '2027-11-13', 'TÜRMOB 2027 Yılı Sınav Takvimi - SMMM Yeterlilik 2027/3'),
  ('sgs',        date '2027-04-03', 'TÜRMOB 2027 Yılı Sınav Takvimi - Staja Giriş 2027/1'),
  ('sgs',        date '2027-07-17', 'TÜRMOB 2027 Yılı Sınav Takvimi - Staja Giriş 2027/2'),
  ('sgs',        date '2027-11-06', 'TÜRMOB 2027 Yılı Sınav Takvimi - Staja Giriş 2027/3')
on conflict (sinav, tarih) do nothing;

create or replace function public._sinav_taban(p_paket text, p_gun date default current_date)
 returns date
 language sql
 stable
 set search_path to 'public'
as $function$
  select min(t.tarih) + 3
    from public.sinav_takvimi t
   where t.tarih >= p_gun
     and t.sinav = case when p_paket ~ '^(yeterlilik|son20-yet)' then 'yeterlilik'
                        when p_paket ~ '^(sgs|son20-sgs)'        then 'sgs' end;
$function$;
revoke execute on function public._sinav_taban(text, date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._siparis_isle(p_sid bigint, p_uid uuid, p_yol text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  tum_dersler constant text[] := array['Finansal Muhasebe', 'Maliyet Muhasebesi', 'Finansal Tablolar ve Analizi',
    'Muhasebe Denetimi', 'Vergi Mevzuatı ve Uygulaması', 'Hukuk', 'Sermaye Piyasası Mevzuatı', 'Meslek Hukuku'];
  s public.siparisler%rowtype; v_bitis date; v_eski public.paket_uyeler%rowtype; v_var boolean; v_ders text[];
  v_birlesik text[]; v_paket text;
begin
  if p_uid is null then return 'BOS'; end if;
  select * into s from public.siparisler where id = p_sid for update;
  if not found or s.durum <> 'odendi' then return 'SIPARIS_YOK'; end if;
  if s.bagli_kullanici is not null and s.bagli_kullanici <> p_uid then return 'BASKA_HESAPTA'; end if;
  v_bitis := coalesce(s.paket_bitis,
                      case when s.paket = 'sgs-2027' then public._sgs_donem_bitis(s.sgs_donem)   -- 23.11 SGS 2027: seçilen dönem + 3 gün
                           else greatest(coalesce(public._sinav_taban(s.paket), current_date), current_date + 92) end);
  if v_bitis < current_date then return 'SURESI_GECMIS'; end if;
  v_ders := case when s.paket ~ '^(yeterlilik-[1-4]|kgk-[1-3])$' then s.secilen_dersler else null end;
  -- KGK modül paketinde boş seçim = kasada "hepsi"; tek konu parasına dört konu açılmasın
  if s.paket ~ '^kgk-[1-3]$' and coalesce(array_length(v_ders, 1), 0) = 0 then return 'DERS_SECIMI_YOK'; end if;
  select * into v_eski from public.paket_uyeler where user_id = p_uid for update;
  v_var := found;

  -- 03.11 (paket-koruma): başka sınavın süren paketi silinmez
  if v_var and v_eski.bitis >= current_date and lower(v_eski.paket) not in ('tam', 'kurucu', 'yeterlilik-kgk')
     and public._paket_sinavi(v_eski.paket) is not null and public._paket_sinavi(s.paket) is not null
     and public._paket_sinavi(v_eski.paket) <> public._paket_sinavi(s.paket) then
    return 'BASKA_SINAV_ACIK';
  end if;

  -- 03.11: açık ders paketine yeni ders → birleştir (eski ders kapanmaz, yeni ders açılır)
  if v_var and s.paket ~ '^yeterlilik-[1-4]$' and coalesce(array_length(v_ders, 1), 0) > 0
     and v_eski.paket ~ '^yeterlilik-[1-7]$' and coalesce(array_length(v_eski.dersler, 1), 0) > 0
     and v_eski.bitis >= current_date then
    select array_agg(x order by coalesce(array_position(tum_dersler, x), 99), x) into v_birlesik
      from (select distinct unnest(v_eski.dersler || v_ders) x) t;
    if v_birlesik @> tum_dersler then v_paket := 'yeterlilik-tum'; v_birlesik := null;
    else v_paket := 'yeterlilik-' || array_length(v_birlesik, 1); end if;
    update public.paket_uyeler
       set paket = v_paket, dersler = v_birlesik, bitis = greatest(v_eski.bitis, v_bitis)
     where user_id = p_uid;
    update public.siparisler set bagli_kullanici = p_uid, bagli_tarih = now(), bagli_yol = left(coalesce(p_yol, ''), 20)
     where id = s.id and bagli_kullanici is null;
    return case when v_ders <@ v_eski.dersler and v_eski.bitis >= v_bitis then 'ZATEN_ACIK' else 'ACILDI' end;
  end if;

  if not (v_var and v_eski.paket = s.paket and v_eski.bitis >= v_bitis) then
    insert into public.paket_uyeler (user_id, paket, bitis, dersler)
      values (p_uid, s.paket, v_bitis, v_ders)
      on conflict (user_id) do update
        set paket = excluded.paket, dersler = excluded.dersler,
            bitis = greatest(excluded.bitis, case when paket_uyeler.paket = excluded.paket and paket_uyeler.bitis >= current_date then paket_uyeler.bitis else excluded.bitis end);
  end if;
  update public.siparisler set bagli_kullanici = p_uid, bagli_tarih = now(), bagli_yol = left(coalesce(p_yol, ''), 20)
   where id = s.id and bagli_kullanici is null;
  return case when v_var and v_eski.paket = s.paket and v_eski.bitis >= v_bitis then 'ZATEN_ACIK' else 'ACILDI' end;
end $function$
;

CREATE OR REPLACE FUNCTION public.kart_siparis_odendi(p_no text, p_payment_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare s public.siparisler%rowtype; v_uid uuid; v_bitis date; v_sonuc text;
begin
  select * into s from public.siparisler where siparis_no = p_no for update;
  if not found then raise exception 'SIPARIS_YOK'; end if;
  if s.durum = 'odendi' then return jsonb_build_object('siparis', 'ZATEN_ODENDI'); end if;
  if s.durum <> 'odeme_bekliyor' then raise exception 'DURUM_%', upper(s.durum); end if;

  v_bitis := case when s.paket = 'sgs-2027' then public._sgs_donem_bitis(s.sgs_donem)   -- 23.11 SGS 2027: seçilen dönem + 3 gün
                  else greatest(coalesce(public._sinav_taban(s.paket), current_date), current_date + 92) end;
  update public.siparisler set durum = 'odendi', odeme = 'kart', paket_bitis = v_bitis where id = s.id;   -- odendi_tarihi tetikleyicide

  select id into v_uid from auth.users where lower(email) = lower(s.email) limit 1;
  if v_uid is null then
    return jsonb_build_object('siparis', 'odendi', 'paket', 'BEKLIYOR', 'not', 'hesap yok; üye olunca kendiliğinden açılır', 'odeme', p_payment_id);
  end if;
  v_sonuc := public.siparis_paket_bagla(v_uid, s.email);
  return jsonb_build_object('siparis', 'odendi', 'paket', s.paket, 'bitis', v_bitis, 'sonuc', v_sonuc, 'odeme', p_payment_id);
end $function$
;

-- ---- ÖZ-SINAV (göç içinde; biri tutmazsa göç bütünüyle geri döner) ----
do $$
declare v record; n int := 0;
begin
  for v in select * from (values
      ('yeterlilik-1',   date '2026-12-21', date '2027-03-23', 'Mart sınavı, bugün'),
      ('yeterlilik-tum', date '2027-03-20', date '2027-03-23', 'sınav günü alan o sınavı kapsar'),
      ('yeterlilik-tum', date '2027-03-21', date '2027-07-27', 'sınavdan sonraki gün → Temmuz'),
      ('yeterlilik-kgk', date '2027-08-01', date '2027-11-16', 'ikili paket yeterlilik takvimini izler'),
      ('son20-yet',      date '2027-01-05', date '2027-03-23', 'son 20 gün Yeterlilik'),
      ('sgs-1',          date '2027-01-10', date '2027-04-06', 'SGS Nisan'),
      ('son20-sgs',      date '2027-04-04', date '2027-07-20', 'SGS Temmuz'),
      ('kgk-1',          date '2027-01-10', null,              'KGK takvimde yok → yalnız + 92'),
      ('yeterlilik-2',   date '2027-11-14', null,              'takvim bitti → yalnız + 92')
    ) as x(paket, gun, beklenen, ad)
  loop
    if public._sinav_taban(v.paket, v.gun) is distinct from v.beklenen then
      raise exception 'OZ-SINAV: % (% / %) → % (beklenen %)', v.ad, v.paket, v.gun, public._sinav_taban(v.paket, v.gun), v.beklenen;
    end if;
    n := n + 1;
  end loop;
  -- iki ödeme fonksiyonu tabanı çağırıyor, sabit tarih kalmadı
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('_siparis_isle', 'kart_siparis_odendi')
     and p.prosrc like '%_sinav_taban(s.paket)%' and p.prosrc not like '%2026-11-28%' and p.prosrc not like '%2026-11-21%';
  if n <> 2 then raise exception 'OZ-SINAV: tabana bağlı ödeme fonksiyonu % / 2', n; end if;
  -- bugün eşdeğerlik: Yeterlilik tabanı 21.12'de ödeme + 92 ile aynı gün (mevcut davranış değişmiyor)
  if current_date = date '2026-12-21' and public._sinav_taban('yeterlilik-1') <> current_date + 92 then
    raise exception 'OZ-SINAV: 21.12 eşdeğerliği tutmadı (% / %)', public._sinav_taban('yeterlilik-1'), current_date + 92;
  end if;
  raise notice 'SINAV TABANI: öz-sınav 9/9 + 2 fonksiyon bağlı · bugün yeterlilik tabanı % · sgs tabanı %',
    public._sinav_taban('yeterlilik-1'), public._sinav_taban('sgs-1');
end $$;
