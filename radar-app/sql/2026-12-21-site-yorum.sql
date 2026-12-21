-- ============================================================================
--  SİTE İÇİ ÜYE YORUMLARI  ·  21.12.2026  (site kolu)
--
--  Cem 21.12 ("sitenin içine yorum kısmı" → "burda yorum yapsınlar, bizle ilgili hiç yorum yok" → "Başla"):
--  Google İşletme Profili yalnız online iş için uygun değil (Dizdar Denetim profiline karışmaz) → yorum sitede toplanır.
--
--  KURALLAR (Ticaret Bakanlığı tüketici yorumu kuralları + "uydurma yok"):
--   · Yalnız ÖDEMESİ YAPILMIŞ siparişi olan üye yazar (siparisler.durum = 'odendi', bagli_kullanici = üye) ve en az
--     20 soru çözmüş olur (kasa_cevap). Hediye/davetle paket alan ama ödemeyen yazamaz. Yönetici hesabı YAZAMAZ.
--   · Olumsuz yorum gizlenmez. Yönetim yalnız küfür / kişisel veri / konu dışı için gizler (neden zorunlu, iz kalır).
--   · Metinde e-posta, telefon, bağlantı varsa kayıt reddedilir (kişisel veri sızmasın).
--   · Görünen ad "Ad S." biçimine kısaltılır; tam ad SAKLANMAZ. Ad boşsa "Tetikte üyesi".
--   · Ortalama puan en az 5 yayındaki yorum olunca döner (1 yorumla "5,0" gösterilmez).
--   · Üye kendi yorumunu düzeltebilir ya da silebilir; hesap silinince yorum da silinir (on delete cascade).
--
--  FONKSİYONLAR (radar-app/acik-rpc.txt'te satırları var):
--   yorum_liste(p_sinav)            A  yayındaki yorumlar + sayı + ortalama (≥5)
--   yorum_durumum()                 U  hakkım var mı, neden yok, kendi yorumum
--   yorum_yaz(sinav,puan,metin,ad,gecti)  U  ekle / güncelle (dakikada 1)
--   yorum_sil_benim()               U  kendi yorumunu siler
--   yonetim_yorumlar()              U  yönetici: hepsi (gizliler dahil)
--   yonetim_yorum_gizle(id,gizle,neden)  U  yönetici: gizle / geri aç
--  🚫 GÖRMEZ: küfür (otomatik süzgeç yok, yönetim gizler) · yazının gerçekten üyenin görüşü olup olmadığı · aynı kişinin
--     ikinci hesabı (ikinci ödemeli sipariş gerekir) · harf aralıklı yazılmış telefon/e-posta.
--  GERİ ALMA: drop function ×7 + drop table public.site_yorum.
--  Push ile otomatik (sql-uygula.yml). Sonunda göç içi öz-sınav (geri alınır).
-- ============================================================================

create table if not exists public.site_yorum (
  id           bigserial primary key,
  user_id      uuid not null unique references auth.users(id) on delete cascade,
  sinav        text not null check (sinav in ('sgs','yeterlilik','kgk')),
  puan         smallint not null check (puan between 1 and 5),
  metin        text not null check (char_length(metin) between 20 and 1200),
  gorunen_ad   text not null check (char_length(gorunen_ad) between 2 and 40),
  gecti        boolean not null default false,
  durum        text not null default 'yayinda' check (durum in ('yayinda','gizli')),
  gizleme_neden text check (gizleme_neden is null or char_length(gizleme_neden) <= 200),
  gizleme_zaman timestamptz,
  olusturma    timestamptz not null default now(),
  guncelleme   timestamptz not null default now()
);
alter table public.site_yorum enable row level security;
revoke all on public.site_yorum from anon, authenticated;
revoke all on sequence public.site_yorum_id_seq from anon, authenticated;
create index if not exists site_yorum_yayin_idx on public.site_yorum (durum, olusturma desc);

-- iç: üyenin ödenmiş siparişlerinden hangi sınavlara yorum yazabileceği
create or replace function public._yorum_sinavlarim(p_uid uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct x.s order by x.s), '{}'::text[]) from (
    select unnest(case
      when lower(s.paket) in ('tam','kurucu') then array['sgs','yeterlilik','kgk']
      when lower(s.paket) like 'yeterlilik-kgk%' then array['yeterlilik','kgk']
      when lower(s.paket) like 'sgs%' or lower(s.paket) like 'sinav-%' or lower(s.paket) like 'son20-sgs%' then array['sgs']
      when lower(s.paket) like 'yeterlilik%' or lower(s.paket) like 'smmm%' or lower(s.paket) like 'son20-yet%' then array['yeterlilik']
      when lower(s.paket) like 'kgk%' then array['kgk']
      else array[]::text[] end) as s
    from public.siparisler s
    where s.bagli_kullanici = p_uid and s.durum = 'odendi'
  ) x;
$$;
revoke all on function public._yorum_sinavlarim(uuid) from public, anon, authenticated;

-- iç: "Ayşe Nur Kaya" → "Ayşe K." · boş → "Tetikte üyesi"
create or replace function public._yorum_ad(p_ad text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(btrim(regexp_replace(coalesce(p_ad,''), '[^[:alpha:] .''-]', '', 'g')), '') = '' then 'Tetikte üyesi'
    else (
      select case when array_length(p, 1) = 1 then left(p[1], 30)
                  else left(p[1], 30) || ' ' || left(p[array_length(p, 1)], 1) || '.' end
      from (select regexp_split_to_array(btrim(regexp_replace(p_ad, '[^[:alpha:] .''-]', '', 'g')), '\s+') as p) t)
  end;
$$;
revoke all on function public._yorum_ad(text) from public, anon, authenticated;

create or replace function public.yorum_liste(p_sinav text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with y as (
    select * from public.site_yorum
    where durum = 'yayinda' and (p_sinav is null or p_sinav = '' or sinav = p_sinav)
  )
  select jsonb_build_object(
    'sayi', (select count(*) from y),
    'ortalama', case when (select count(*) from y) >= 5 then (select round(avg(puan)::numeric, 1) from y) end,
    'yorumlar', coalesce((select jsonb_agg(jsonb_build_object(
        'ad', gorunen_ad, 'sinav', sinav, 'puan', puan, 'metin', metin, 'gecti', gecti,
        'tarih', to_char(olusturma at time zone 'Europe/Istanbul', 'YYYY-MM-DD'),
        'duzeltildi', guncelleme > olusturma + interval '1 minute') order by olusturma desc)
      from (select * from y order by olusturma desc limit 100) z), '[]'::jsonb)
  );
$$;
revoke all on function public.yorum_liste(text) from public, anon, authenticated;
grant execute on function public.yorum_liste(text) to anon, authenticated;

create or replace function public.yorum_durumum()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_s text[]; v_n int; v_y public.site_yorum%rowtype;
begin
  if v_uid is null then return jsonb_build_object('hak', false, 'neden', 'oturum_yok'); end if;
  if public.yonetici_mi() then return jsonb_build_object('hak', false, 'neden', 'yonetici'); end if;
  v_s := public._yorum_sinavlarim(v_uid);
  select count(*) into v_n from public.kasa_cevap where user_id = v_uid;
  select * into v_y from public.site_yorum where user_id = v_uid;
  return jsonb_build_object(
    'hak', cardinality(v_s) > 0 and v_n >= 20,
    'neden', case when cardinality(v_s) = 0 then 'paket_yok' when v_n < 20 then 'az_cozum' end,
    'sinavlar', to_jsonb(v_s), 'cozulen', v_n, 'gereken', 20,
    'yorumum', case when v_y.id is null then null else jsonb_build_object(
      'sinav', v_y.sinav, 'puan', v_y.puan, 'metin', v_y.metin, 'ad', v_y.gorunen_ad, 'gecti', v_y.gecti,
      'durum', v_y.durum, 'gizleme_neden', v_y.gizleme_neden) end);
end $$;
revoke all on function public.yorum_durumum() from public, anon, authenticated;
grant execute on function public.yorum_durumum() to authenticated;

create or replace function public.yorum_yaz(p_sinav text, p_puan integer, p_metin text, p_ad text, p_gecti boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_s text[]; v_n int; v_metin text := btrim(coalesce(p_metin, '')); v_son timestamptz; v_durum text;
begin
  if v_uid is null then return jsonb_build_object('durum', 'oturum_yok'); end if;
  if public.yonetici_mi() then return jsonb_build_object('durum', 'yonetici'); end if;
  v_s := public._yorum_sinavlarim(v_uid);
  if cardinality(v_s) = 0 then return jsonb_build_object('durum', 'paket_yok'); end if;
  select count(*) into v_n from public.kasa_cevap where user_id = v_uid;
  if v_n < 20 then return jsonb_build_object('durum', 'az_cozum', 'cozulen', v_n, 'gereken', 20); end if;
  if p_sinav is null or not (p_sinav = any(v_s)) then return jsonb_build_object('durum', 'sinav_gecersiz'); end if;
  if p_puan is null or p_puan not between 1 and 5 then return jsonb_build_object('durum', 'puan_gecersiz'); end if;
  if char_length(v_metin) < 20 then return jsonb_build_object('durum', 'kisa'); end if;
  if char_length(v_metin) > 1200 then return jsonb_build_object('durum', 'uzun'); end if;
  if v_metin ~* '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}' or regexp_replace(v_metin, '[ ().-]', '', 'g') ~ '[0-9]{10,}' then
    return jsonb_build_object('durum', 'kisisel_veri');
  end if;
  if v_metin ~* '(https?://|www\.|\.com\y|\.net\y|\.org\y)' then return jsonb_build_object('durum', 'baglanti'); end if;
  select guncelleme, durum into v_son, v_durum from public.site_yorum where user_id = v_uid;
  if v_son is not null and v_son > now() - interval '1 minute' then return jsonb_build_object('durum', 'cok_sik'); end if;
  insert into public.site_yorum (user_id, sinav, puan, metin, gorunen_ad, gecti)
  values (v_uid, p_sinav, p_puan, v_metin, public._yorum_ad(p_ad), coalesce(p_gecti, false))
  on conflict (user_id) do update set sinav = excluded.sinav, puan = excluded.puan, metin = excluded.metin,
    gorunen_ad = excluded.gorunen_ad, gecti = excluded.gecti, guncelleme = now();
  -- yönetimin gizlediği yorum, üye düzeltince yeniden yayına çıkmaz: yönetim yeniden bakar
  return jsonb_build_object('durum', case when v_durum = 'gizli' then 'gizli_kaldi' else 'tamam' end);
end $$;
revoke all on function public.yorum_yaz(text, integer, text, text, boolean) from public, anon, authenticated;
grant execute on function public.yorum_yaz(text, integer, text, text, boolean) to authenticated;

create or replace function public.yorum_sil_benim()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return jsonb_build_object('durum', 'oturum_yok'); end if;
  delete from public.site_yorum where user_id = auth.uid();
  return jsonb_build_object('durum', case when found then 'silindi' else 'yok' end);
end $$;
revoke all on function public.yorum_sil_benim() from public, anon, authenticated;
grant execute on function public.yorum_sil_benim() to authenticated;

create or replace function public.yonetim_yorumlar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.yonetici_mi() then raise exception 'YETKI_YOK' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', id, 'ad', gorunen_ad, 'sinav', sinav, 'puan', puan, 'metin', metin, 'gecti', gecti, 'durum', durum,
      'gizleme_neden', gizleme_neden, 'olusturma', olusturma, 'guncelleme', guncelleme) order by guncelleme desc)
    from public.site_yorum), '[]'::jsonb);
end $$;
revoke all on function public.yonetim_yorumlar() from public, anon, authenticated;
grant execute on function public.yonetim_yorumlar() to authenticated;

create or replace function public.yonetim_yorum_gizle(p_id bigint, p_gizle boolean, p_neden text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_neden text := left(btrim(coalesce(p_neden, '')), 200);
begin
  if not public.yonetici_mi() then raise exception 'YETKI_YOK' using errcode = '42501'; end if;
  if p_gizle and v_neden = '' then return jsonb_build_object('durum', 'neden_gerekli'); end if;
  update public.site_yorum
     set durum = case when p_gizle then 'gizli' else 'yayinda' end,
         gizleme_neden = case when p_gizle then v_neden end,
         gizleme_zaman = case when p_gizle then now() end
   where id = p_id;
  return jsonb_build_object('durum', case when found then 'tamam' else 'yok' end);
end $$;
revoke all on function public.yonetim_yorum_gizle(bigint, boolean, text) from public, anon, authenticated;
grant execute on function public.yonetim_yorum_gizle(bigint, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------- öz-sınav (geri alınır)
-- (a) ad kısaltma · (b) liste: gizli görünmez, <5 yorumda ortalama yok, 5'te var · (c) _yorum_sinavlarim ödenmemiş siparişi saymaz
-- (d) anon/üye tabloya ve iç fonksiyonlara erişemez; liste anon'a açık, yazma yalnız üyeye
do $olcu$
declare n int := 0; r jsonb; u uuid[]; i int;
begin
  if public._yorum_ad('Ayşe Nur Kaya') <> 'Ayşe K.' or public._yorum_ad('  ') <> 'Tetikte üyesi'
     or public._yorum_ad('Mehmet') <> 'Mehmet' or public._yorum_ad('ali 0532 veli') <> 'ali v.' then
    raise exception 'OLCU: a ad % / % / % / %', public._yorum_ad('Ayşe Nur Kaya'), public._yorum_ad('  '), public._yorum_ad('Mehmet'), public._yorum_ad('ali 0532 veli');
  end if;
  n := n + 1;
  select array_agg(id) into u from (select a.id from auth.users a
     where not exists (select 1 from public.site_yorum y where y.user_id = a.id) limit 5) t;
  if cardinality(u) < 5 then raise exception 'OLCU: 5 hesap yok'; end if;
  begin
    if exists (select 1 from public.site_yorum where durum = 'yayinda') then raise exception 'OLCU_ATLA'; end if;
    for i in 1..4 loop
      insert into public.site_yorum (user_id, sinav, puan, metin, gorunen_ad) values (u[i], 'sgs', 4, 'olcu olcu olcu olcu olcu', 'olcu');
    end loop;
    insert into public.site_yorum (user_id, sinav, puan, metin, gorunen_ad, durum) values (u[5], 'sgs', 1, 'olcu olcu olcu olcu olcu', 'olcu', 'gizli');
    r := public.yorum_liste(null);
    if (r->>'sayi')::int <> 4 or r->'ortalama' <> 'null'::jsonb then raise exception 'OLCU: b dort %', r - 'yorumlar'; end if;
    update public.site_yorum set durum = 'yayinda' where user_id = u[5];
    r := public.yorum_liste('sgs');
    if (r->>'sayi')::int <> 5 or (r->>'ortalama')::numeric <> 3.4 then raise exception 'OLCU: b bes %', r - 'yorumlar'; end if;
    if (public.yorum_liste('kgk')->>'sayi')::int <> 0 then raise exception 'OLCU: b suzgec'; end if;
    raise exception 'OLCU_TAMAM';
  exception when others then
    if sqlerrm = 'OLCU_ATLA' then raise notice 'OLCU: yayinda yorum var, b vakasi atlandi';
    elsif sqlerrm <> 'OLCU_TAMAM' then raise; else n := n + 1; end if;
  end;
  if exists (select 1 from public.site_yorum where gorunen_ad = 'olcu') then raise exception 'OLCU: geri alma iz birakti'; end if;
  if exists (select 1 from auth.users a where cardinality(public._yorum_sinavlarim(a.id)) > 0
               and not exists (select 1 from public.siparisler s where s.bagli_kullanici = a.id and s.durum = 'odendi')) then
    raise exception 'OLCU: c odenmemis siparis sayildi';
  end if;
  n := n + 1;
  if has_table_privilege('anon', 'public.site_yorum', 'select') or has_table_privilege('authenticated', 'public.site_yorum', 'select')
     or has_table_privilege('authenticated', 'public.site_yorum', 'insert')
     or has_function_privilege('anon', 'public._yorum_sinavlarim(uuid)', 'execute') or has_function_privilege('authenticated', 'public._yorum_sinavlarim(uuid)', 'execute')
     or not has_function_privilege('anon', 'public.yorum_liste(text)', 'execute')
     or has_function_privilege('anon', 'public.yorum_yaz(text,integer,text,text,boolean)', 'execute')
     or has_function_privilege('anon', 'public.yonetim_yorumlar()', 'execute') then
    raise exception 'OLCU: d yetki';
  end if;
  n := n + 1;
  raise notice 'SITE YORUM OZ-SINAV: % vaka TAMAM', n;
end $olcu$;
