-- 24.12.2026: örnek sayfanın yayından ÖNCEKİ yerel denemeleri cevap_kayit'e yazıldı (≈50 satır; "N adayın %X'i" sayısını şişirir).
-- ÖLÇÜT: bu 5 soru + kaynak 'ornek-soru' + 24.12 15:57 UTC'den (yayın) önce. Bu sorular o saatten önce örnek sayfada değildi.
-- BASILMADI. Önce 1. komut (say), sayı ≈50 ise 2. komut.
select soru_id, count(*) from public.cevap_kayit
 where kaynak='ornek-soru' and olusturma between '2026-12-24 15:00+00' and '2026-12-24 15:57+00'
   and soru_id in ('sgs-t3-maliyet-kolay/kp-04','sgs-c5-fmuh-kolay-r2-3/kp-06','sgs-t1-ticaret-zor/kp-09','sgs-k13-vergi-kolay/kp-02','sgs-c5-ticaret-kolay-r1/kp-08')
 group by 1;
-- delete from public.cevap_kayit
--  where kaynak='ornek-soru' and olusturma between '2026-12-24 15:00+00' and '2026-12-24 15:57+00'
--    and soru_id in ('sgs-t3-maliyet-kolay/kp-04','sgs-c5-fmuh-kolay-r2-3/kp-06','sgs-t1-ticaret-zor/kp-09','sgs-k13-vergi-kolay/kp-02','sgs-c5-ticaret-kolay-r1/kp-08');
