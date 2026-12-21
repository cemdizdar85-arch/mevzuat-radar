-- ============================================================================
--  HESAP BAŞINA CİHAZ SINIRI  ·  21.12.2026  (site kolu)
--
--  Cem 21.12 ("<bir hesap> 3 olan kullanıcı sayısı bunda 5 çıkar" + "sadece bu maile ama başka değil"): cihaz sınırı
--  herkes için 3 KALIR; yalnız yönetimin satır yazdığı hesapta o satırdaki sınır geçer.
--
--  NE YAPAR:
--   1) public.uye_cihaz_sinir (user_id · sinir 1..10 · neden · olusturma): RLS açık, politika yok, anon/üye erişemez;
--      satırı yalnız servis anahtarı yazar. Hesabın e-postası depo HERKESE AÇIK olduğu için bu dosyaya YAZILMADI;
--      satır göçten sonra servis anahtarıyla eklendi (UYGULANDI.md satırı).
--   2) public._cihaz_siniri(uid) (iç, kapalı): satır varsa onun sınırı, yoksa 3.
--   3) cihaz_kontrol · cihazlarim · yonetim_uye_cihazlar: sabit 3 yerine _cihaz_siniri. Gövdenin geri kalanı canlı tanımla
--      (radar-app/canli-sema/fonksiyonlar.sql, 21.12) AYNI. Sayfalar (cihaz-kapisi.js, ogrenci.html, yonetim.html) sınırı zaten
--      cevaptaki 'sinir' alanından okuyor; sayfa değişmedi.
--  🚫 GÖRMEZ: 30 günde 2 çıkarma hakkı (değişmedi, herkes için 2) · "aynı anda tek ekran" kuralı (değişmedi) · ogrenci.html'deki
--     sabit "en fazla 3 cihazda" tanıtım cümlesi (satırlı hesapta da 3 yazar; sayaç satırı doğru sınırı gösterir).
--  GERİ ALMA: canli-sema/fonksiyonlar.sql'deki 21.12 öncesi üç tanım yeniden basılır; tablo kalabilir (satırsız = herkes 3).
--  Push ile otomatik (sql-uygula.yml). Sonunda göç içi öz-sınav (geri alınır).
-- ============================================================================

create table if not exists public.uye_cihaz_sinir (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  sinir      integer not null check (sinir between 1 and 10),
  neden      text check (neden is null or length(neden) <= 200),
  olusturma  timestamptz not null default now()
);
alter table public.uye_cihaz_sinir enable row level security;
revoke all on public.uye_cihaz_sinir from anon, authenticated;

create or replace function public._cihaz_siniri(p_uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.sinir from public.uye_cihaz_sinir s where s.user_id = p_uid), 3);
$$;
revoke all on function public._cihaz_siniri(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cihaz_kontrol(p_cihaz text, p_etiket text DEFAULT ''::text, p_devral boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid    uuid := auth.uid();
  v_var    boolean;
  v_sayi   int;
  v_ekran  record;
  v_etiket text := left(coalesce(p_etiket, ''), 60);
  v_sinir  int;
begin
  if v_uid is null then
    return jsonb_build_object('durum', 'oturum_yok');
  end if;
  if p_cihaz is null or char_length(p_cihaz) not between 8 and 64 then
    return jsonb_build_object('durum', 'gecersiz');
  end if;

  select exists(select 1 from public.uye_cihazlar where user_id = v_uid and cihaz_id = p_cihaz) into v_var;
  if v_var then
    update public.uye_cihazlar set son_gorulme = now(), etiket = v_etiket
     where user_id = v_uid and cihaz_id = p_cihaz;
  else
    select count(*) into v_sayi from public.uye_cihazlar where user_id = v_uid;
    v_sinir := public._cihaz_siniri(v_uid);   -- 21.12: hesap başına sınır (satır yoksa 3)
    if v_sayi >= v_sinir then
      insert into public.uye_cihaz_olay (user_id, cihaz_id, olay) values (v_uid, p_cihaz, 'sinir');
      return jsonb_build_object(
        'durum', 'cihaz_siniri', 'sinir', v_sinir,
        'cihazlar', coalesce((select jsonb_agg(jsonb_build_object('etiket', etiket, 'son_gorulme', son_gorulme) order by son_gorulme desc)
                              from public.uye_cihazlar where user_id = v_uid), '[]'::jsonb));
    end if;
    insert into public.uye_cihazlar (user_id, cihaz_id, etiket) values (v_uid, p_cihaz, v_etiket);
    insert into public.uye_cihaz_olay (user_id, cihaz_id, olay) values (v_uid, p_cihaz, 'eklendi');
  end if;

  select e.cihaz_id, e.devralma, c.etiket into v_ekran
    from public.uye_ekran e
    left join public.uye_cihazlar c on c.user_id = e.user_id and c.cihaz_id = e.cihaz_id
   where e.user_id = v_uid;

  if not found then
    insert into public.uye_ekran (user_id, cihaz_id) values (v_uid, p_cihaz);
    return jsonb_build_object('durum', 'tamam');
  end if;
  if v_ekran.cihaz_id = p_cihaz then
    return jsonb_build_object('durum', 'tamam');
  end if;
  if p_devral then
    update public.uye_ekran set cihaz_id = p_cihaz, devralma = now() where user_id = v_uid;
    insert into public.uye_cihaz_olay (user_id, cihaz_id, olay) values (v_uid, p_cihaz, 'devraldi');
    return jsonb_build_object('durum', 'tamam');
  end if;
  return jsonb_build_object('durum', 'baska_ekran', 'aktif_etiket', coalesce(v_ekran.etiket, 'baska bir cihaz'));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.cihazlarim(p_cihaz text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'sinir', public._cihaz_siniri(auth.uid()),
    'cikarma_hakki', greatest(0, 2 - (select count(*) from public.uye_cihaz_olay
                                       where user_id = auth.uid() and olay = 'cikarildi'
                                         and zaman > now() - interval '30 days')),
    'cihazlar', coalesce((select jsonb_agg(jsonb_build_object(
                    'cihaz_id', c.cihaz_id, 'etiket', c.etiket,
                    'ilk_gorulme', c.ilk_gorulme, 'son_gorulme', c.son_gorulme,
                    'bu_cihaz', c.cihaz_id = coalesce(p_cihaz, ''),
                    'aktif_ekran', exists(select 1 from public.uye_ekran e where e.user_id = c.user_id and e.cihaz_id = c.cihaz_id)
                  ) order by c.son_gorulme desc)
                  from public.uye_cihazlar c where c.user_id = auth.uid()), '[]'::jsonb)
  );
$function$
;

CREATE OR REPLACE FUNCTION public.yonetim_uye_cihazlar(p_eposta text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare v_ep text := lower(trim(coalesce(p_eposta, ''))); v_uid uuid; v_cikan int; v_ilk timestamptz;
begin
  if not public.yonetici_mi() then raise exception 'YETKI_YOK' using errcode = '42501'; end if;
  select id into v_uid from auth.users where lower(email) = v_ep limit 1;
  if v_uid is null then raise exception 'HESAP_YOK'; end if;
  select count(*), min(zaman) into v_cikan, v_ilk from public.uye_cihaz_olay
   where user_id = v_uid and olay = 'cikarildi' and zaman > now() - interval '30 days';
  return jsonb_build_object(
    'sinir', public._cihaz_siniri(v_uid),
    'cikarma_hakki', greatest(0, 2 - v_cikan),
    'hak_acilis', case when v_cikan >= 2 then v_ilk + interval '30 days' end,
    'sinir_7g', (select count(*) from public.uye_cihaz_olay
                  where user_id = v_uid and olay = 'sinir' and zaman > now() - interval '7 days'),
    'son_sinir', (select max(zaman) from public.uye_cihaz_olay where user_id = v_uid and olay = 'sinir'),
    'cihazlar', coalesce((select jsonb_agg(jsonb_build_object('etiket', c.etiket, 'ilk_gorulme', c.ilk_gorulme,
                    'son_gorulme', c.son_gorulme) order by c.son_gorulme desc)
                  from public.uye_cihazlar c where c.user_id = v_uid), '[]'::jsonb));
end $function$
;

-- ---------------------------------------------------------------------------- öz-sınav (geri alınır)
-- (a) satırsız hesapta 3 · (b) satırlı hesapta satırdaki sınır · (c) üç fonksiyon tanımı _cihaz_siniri çağırıyor, sabit 3 kalmadı
-- (d) anon/üye tabloya ve iç fonksiyona erişemez
do $olcu$
declare n int := 0; u uuid;
begin
  select a.id into u from auth.users a where not exists (select 1 from public.uye_cihaz_sinir s where s.user_id = a.id) limit 1;
  if u is null then raise exception 'OLCU: satirsiz hesap yok'; end if;
  begin
    if public._cihaz_siniri(u) <> 3 then raise exception 'OLCU: a satirsiz %', public._cihaz_siniri(u); end if;
    n := n + 1;
    insert into public.uye_cihaz_sinir (user_id, sinir, neden) values (u, 5, 'olcu');
    if public._cihaz_siniri(u) <> 5 then raise exception 'OLCU: b satirli %', public._cihaz_siniri(u); end if;
    n := n + 1;
    raise exception 'OLCU_TAMAM %', n;
  exception when others then
    if sqlerrm not like 'OLCU_TAMAM %' then raise; end if;
    n := split_part(sqlerrm, ' ', 2)::int;
  end;
  if exists (select 1 from public.uye_cihaz_sinir where neden = 'olcu') then raise exception 'OLCU: geri alma iz birakti'; end if;
  if position('_cihaz_siniri' in pg_get_functiondef('public.cihaz_kontrol(text,text,boolean)'::regprocedure)) = 0
     or position('''sinir'', 3' in pg_get_functiondef('public.cihaz_kontrol(text,text,boolean)'::regprocedure)) > 0
     or position('_cihaz_siniri' in pg_get_functiondef('public.cihazlarim(text)'::regprocedure)) = 0
     or position('_cihaz_siniri' in pg_get_functiondef('public.yonetim_uye_cihazlar(text)'::regprocedure)) = 0 then
    raise exception 'OLCU: c tanimlar';
  end if;
  n := n + 1;
  if has_table_privilege('anon', 'public.uye_cihaz_sinir', 'select') or has_table_privilege('authenticated', 'public.uye_cihaz_sinir', 'select')
     or has_function_privilege('anon', 'public._cihaz_siniri(uuid)', 'execute') or has_function_privilege('authenticated', 'public._cihaz_siniri(uuid)', 'execute') then
    raise exception 'OLCU: d yetki acik';
  end if;
  n := n + 1;
  raise notice 'CIHAZ SINIRI OZEL OZ-SINAV: % vaka TAMAM', n;
end $olcu$;
