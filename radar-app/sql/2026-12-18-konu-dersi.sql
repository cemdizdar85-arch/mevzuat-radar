-- 2026-12-18-konu-dersi.sql — SESLİ KONU DERSİ (canlı tahta), PAKET KAPISININ ARKASINDA
-- Cem 18.12 ("ders ders, dersin altında konu konu; hem konu çalışacakları hem soru çözebilecekleri bir yer" → öneri "yalnız
-- kuşkusuz konu dersleri açılsın" → "Evet, başla"). Yeterlilik konu sayfası (konu.html) "Konuyu çalış" düğmesiyle dersi açar.
-- Ders verisi (metin, çizim, zamanlar) paralı içeriktir, depoda durmaz: konu_dersi tablosu, yalnız servis anahtarı yazar
-- (kasa betiği _yerel-veri-kasasi/konu-dersi/canli-tahta/_is/konu-yayin.js). Ses mevcut cizim-ses-paket kovasında,
-- klasör = kimlik ('/' yerine '__'): konu__fm-amortisman/tahta-oku.mp3.
-- Erişim: dersin bağlı olduğu ders sayfalarından (sayfalar, ör. kaydir/smmm/finansal-muhasebe.html) birinin sorularına
-- paket_erisim_var ile erişebilen üye. Kural kasa_soru_getir / soru_dersi_getir ile AYNI kaynaktan (paket_soru.sinav, ders).
-- cizim_ses_erisim'e konu dalı eklenir; soru dalı AYNEN kalır.
-- Eskitir: yok.
-- 🚫 GÖRMEZ: imzalı ses adresi 30 dk boyunca adresi bilen herkese açıktır (soru dersiyle aynı) · ders dinleme sayılmaz.

create table if not exists public.konu_dersi (
  id text primary key,                 -- 'konu/fm-amortisman'
  sayfalar text[] not null,            -- bağlı ders sayfaları; erişim bunların paket_soru sinav/ders'inden
  veri jsonb not null,                 -- { tahta: { ders, hiz, surum } }
  guncelleme timestamptz not null default now()
);
alter table public.konu_dersi enable row level security;   -- politika YOK: üye doğrudan okuyamaz
revoke all on public.konu_dersi from public, anon, authenticated;

-- iç işlev: başka SD işlevler çağırır, üyeye/ziyaretçiye açık değil
create or replace function public._konu_dersi_erisim(p_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select auth.uid() is not null and exists (
    select 1
    from public.konu_dersi k
    cross join lateral (select distinct s.sinav, s.ders from public.paket_soru s where s.sayfa = any(k.sayfalar)) x
    where k.id = p_id and public.paket_erisim_var(x.sinav, x.ders)
  );
$fn$;
revoke all on function public._konu_dersi_erisim(text) from public, anon, authenticated;

create or replace function public.konu_dersi_getir(p_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $fn$
  select k.veri from public.konu_dersi k where k.id = p_id and public._konu_dersi_erisim(p_id);
$fn$;
revoke all on function public.konu_dersi_getir(text) from public, anon, authenticated;
grant execute on function public.konu_dersi_getir(text) to authenticated;

-- ses kovası okuma işlevi: soru dalı AYNEN (2026-10-22-cizim-ses-paket-kasasi.sql), konu dalı eklendi
create or replace function public.cizim_ses_erisim(p_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select auth.uid() is not null and (
    exists (
      select 1 from public.paket_soru s
      where s.id = p_id and public.paket_erisim_var(s.sinav, s.ders)
    )
    or (p_id like 'konu/%' and public._konu_dersi_erisim(p_id))
  );
$fn$;
revoke all on function public.cizim_ses_erisim(text) from public;
revoke all on function public.cizim_ses_erisim(text) from anon;
grant execute on function public.cizim_ses_erisim(text) to authenticated;

-- GÖÇ İÇİ ÖZ-SINAV (biri tutmazsa göç GERİ ALINIR). Sınav satırı geçici yazılır, sonunda silinir.
do $$
declare v_uye uuid; v_sayfa text; v_soru text; v_ok boolean;
begin
  if has_table_privilege('anon', 'public.konu_dersi', 'select') or has_table_privilege('authenticated', 'public.konu_dersi', 'select') then
    raise exception 'KONU_DERSI: tablo üyeye/ziyaretçiye açık kaldı';
  end if;
  if has_function_privilege('anon', 'public.konu_dersi_getir(text)', 'execute') then raise exception 'KONU_DERSI: anon getir çağırabiliyor'; end if;
  if has_function_privilege('anon', 'public._konu_dersi_erisim(text)', 'execute')
     or has_function_privilege('authenticated', 'public._konu_dersi_erisim(text)', 'execute') then raise exception 'KONU_DERSI: iç işlev açık'; end if;
  if not has_function_privilege('authenticated', 'public.konu_dersi_getir(text)', 'execute') then raise exception 'KONU_DERSI: getir üyeye kapalı'; end if;
  if has_function_privilege('anon', 'public.cizim_ses_erisim(text)', 'execute') then raise exception 'KONU_DERSI: anon ses işlevini çağırabiliyor'; end if;

  select s.sayfa, s.id into v_sayfa, v_soru from public.paket_soru s where s.sinav = 'smmm' and s.sayfa like 'kaydir/smmm/%' limit 1;
  if v_sayfa is null then raise exception 'KONU_DERSI: smmm ders sayfası kasada yok'; end if;
  insert into public.konu_dersi (id, sayfalar, veri) values ('konu/__oz-sinav__', array[v_sayfa], '{"tahta":{}}'::jsonb);

  -- (a) oturumsuz: hayır
  perform set_config('request.jwt.claims', '', true);
  if public.konu_dersi_getir('konu/__oz-sinav__') is not null then raise exception 'KONU_DERSI: oturumsuz veri aldı'; end if;
  if public.cizim_ses_erisim('konu/__oz-sinav__') then raise exception 'KONU_DERSI: oturumsuz ses EVET'; end if;
  -- (b) paketsiz uydurma kimlik: hayır
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c1a0","role":"authenticated"}', true);
  if public.konu_dersi_getir('konu/__oz-sinav__') is not null then raise exception 'KONU_DERSI: paketsiz veri aldı'; end if;
  if public.cizim_ses_erisim('konu/__oz-sinav__') then raise exception 'KONU_DERSI: paketsiz ses EVET'; end if;
  if public.cizim_ses_erisim('konu/yok-boyle-ders') then raise exception 'KONU_DERSI: olmayan ders EVET'; end if;
  -- (c) o dersin paketi olan gerçek üye (varsa): evet, ve kural soru kasasıyla aynı
  select pu.user_id into v_uye from public.paket_uyeler pu, public.paket_soru s
   where s.id = v_soru and (pu.bitis is null or pu.bitis >= current_date)
     and (pu.dersler is null or s.ders = any(pu.dersler))
     and (lower(trim(coalesce(pu.paket, ''))) in ('yeterlilik', 'smmm', 'yeterlilik-kgk', 'tam', 'kurucu') or lower(trim(pu.paket)) like 'yeterlilik-%')
   limit 1;
  if v_uye is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_uye, 'role', 'authenticated')::text, true);
    if public.konu_dersi_getir('konu/__oz-sinav__') is null then raise exception 'KONU_DERSI: paketli üye veri alamadı'; end if;
    v_ok := public.cizim_ses_erisim('konu/__oz-sinav__');
    if not v_ok then raise exception 'KONU_DERSI: paketli üye ses alamadı'; end if;
    if not public.cizim_ses_erisim(v_soru) then raise exception 'KONU_DERSI: soru dalı bozuldu (paketli üye soru sesi alamadı)'; end if;
    raise notice 'KONU_DERSI öz-sınav: oturumsuz HAYIR · paketsiz HAYIR · olmayan HAYIR · Yeterlilik paketli EVET · soru dalı EVET';
  else
    raise notice 'KONU_DERSI öz-sınav: oturumsuz HAYIR · paketsiz HAYIR · olmayan HAYIR · paketli üye YOK (EVET yönü ÖLÇÜLMEDİ)';
  end if;
  perform set_config('request.jwt.claims', '', true);
  delete from public.konu_dersi where id = 'konu/__oz-sinav__';
end $$;
