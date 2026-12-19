-- ============================================================================
-- 2026-12-19 · ÜYENİN CEVAP GÜNLÜĞÜ — TEK KAYNAK (Cem 19.12 "Evet, birleştir")
-- Sorun (ölçüldü 19.12, Cem'in hesabı): aynı hesap için pano "Amortisman başlamadın", Hesabım "13 soruda 1 doğru",
-- Yanlışlarım "65 çözülen" diyordu. Pano hesaptaki cevaplardan (kasa_cevap), öbür ikisi tarayıcıdaki günlükten
-- (kc_kayit: ücretsiz örnekler, 11.10 öncesi cevaplar, konusuz kayıtlar dahil) sayıyordu.
-- Çözüm: üç ekran da hesaptaki cevap günlüğünden sayar. Bu fonksiyon girişli kişinin KENDİ son 3.000 cevabını,
-- kc_kayit biçimine çevrilebilir alanlarla döner (calisma-ozet.js hesapKayit()).
-- DÖNEN: jsonb [{i: soru_id, s: sinav, d: ders, k: konu, o: doğru mu, t: epoch ms}] eskiden yeniye.
-- Soru metni / şık / doğru cevap DÖNMEZ. Yalnız auth.uid() satırları.
-- 🚫 GÖRMEZ: ücretsiz örnek cevapları (kasa_cevap'a yazılmıyor) · 11.10 öncesi · son 3.000'den eskisi.
-- ============================================================================

create or replace function public.uye_cevaplarim()
returns jsonb
language sql
stable
security definer
set search_path = public
as $fn$
  select coalesce(jsonb_agg(jsonb_build_object(
           'i', t.soru_id, 's', t.sinav, 'd', t.ders, 'k', t.konu, 'o', t.dogru,
           't', (extract(epoch from t.zaman) * 1000)::bigint) order by t.zaman), '[]'::jsonb)
  from (
    select a.soru_id, a.dogru, a.zaman, s.sinav, s.ders,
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
begin
  if has_function_privilege('anon', 'public.uye_cevaplarim()', 'execute') then
    raise exception 'OZ-SINAV: anon uye_cevaplarim() cagirabiliyor';
  end if;
  if not has_function_privilege('authenticated', 'public.uye_cevaplarim()', 'execute') then
    raise exception 'OZ-SINAV: authenticated uye_cevaplarim() cagiramiyor';
  end if;
end
$oz$;
