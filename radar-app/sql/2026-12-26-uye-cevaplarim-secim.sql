-- ============================================================================
-- 2026-12-26 · ÜYENİN CEVAP GÜNLÜĞÜNE SEÇTİĞİ ŞIK (Cem 26.12 "sgs ve yeterlilikte aç", yanlış kutusu yeni ekranı)
-- Yanlış kutusu "Senin cevabın D, doğrusu C" yazabilsin diye uye_cevaplarim() 'c' alanını da döner
-- (kasa_cevap.secim: A-E, '?' = Bilmiyorum). Gerisi 2026-12-19 tanımıyla AYNI: yalnız auth.uid() satırları, son 3.000,
-- soru metni / doğru şık DÖNMEZ. Tablo ve yetki değişmez.
-- 🚫 GÖRMEZ: ücretsiz örnek cevapları · 11.10 öncesi · son 3.000'den eskisi.
-- ============================================================================

create or replace function public.uye_cevaplarim()
returns jsonb
language sql
stable
security definer
set search_path = public
as $fn$
  select coalesce(jsonb_agg(jsonb_build_object(
           'i', t.soru_id, 's', t.sinav, 'd', t.ders, 'k', t.konu, 'o', t.dogru, 'c', t.secim,
           't', (extract(epoch from t.zaman) * 1000)::bigint) order by t.zaman), '[]'::jsonb)
  from (
    select a.soru_id, a.dogru, a.secim, a.zaman, s.sinav, s.ders,
           nullif(trim(coalesce(s.konu, s.veri->>'konu')), '') as konu
    from public.kasa_cevap a
    left join public.paket_soru s on s.id = a.soru_id
    where a.user_id = auth.uid()
    order by a.zaman desc
    limit 3000
  ) t;
$fn$;

revoke all on function public.uye_cevaplarim() from public;
revoke all on function public.uye_cevaplarim() from anon;
grant execute on function public.uye_cevaplarim() to authenticated;

do $oz$
declare r record;
begin
  if has_function_privilege('anon', 'public.uye_cevaplarim()', 'execute') then
    raise exception 'OZ-SINAV: anon uye_cevaplarim() cagirabiliyor';
  end if;
  if not has_function_privilege('authenticated', 'public.uye_cevaplarim()', 'execute') then
    raise exception 'OZ-SINAV: authenticated uye_cevaplarim() cagiramiyor';
  end if;
  if public.uye_cevaplarim() <> '[]'::jsonb then
    raise exception 'OZ-SINAV: oturumsuz cagri satir dondurdu';
  end if;
  -- ölçü: yanlış şıkların yüzde kaçında "neden yanlış" yazısı, soruların yüzde kaçında doğru yol var (yalnız oran; banka sayısı yazılmaz)
  for r in
    select s.sinav,
           round(100.0 * count(*) filter (where k.sik <> s.veri->>'dogru' and coalesce(nullif(s.veri#>>array['sade','siklar',k.sik],''), nullif(s.veri#>>array['teshis',k.sik,'gercek'],'')) is not null)
                 / nullif(count(*) filter (where k.sik <> s.veri->>'dogru'), 0), 1) as neden,
           round(100.0 * count(*) filter (where k.sik = s.veri->>'dogru' and coalesce(nullif(s.veri#>>'{sade,dogru}',''), nullif(s.veri#>>array['teshis',k.sik,'gercek'],''), nullif(s.veri->>'kural','')) is not null)
                 / nullif(count(*) filter (where k.sik = s.veri->>'dogru'), 0), 1) as yol
      from public.paket_soru s cross join lateral jsonb_object_keys(s.veri->'siklar') k(sik)
     where jsonb_typeof(s.veri->'siklar') = 'object'
     group by 1 order by 1
  loop
    raise notice 'OLCU % : yanlis sikta neden yuzde %, dogru yol yuzde %', r.sinav, r.neden, r.yol;
  end loop;
end
$oz$;
