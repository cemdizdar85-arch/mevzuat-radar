/* ============================================================================
   CANLI TAHTA OYNATICISI — 5 örnek soru sayfası (kaydir/vitrin/ornek-*.html)

   NEDEN (Cem 09–10.12.2026): konu/soru dersinin yeni biçimi = canlı öğretmen sesi (ElevenLabs MERT v3)
   + sesle eşzamanlı çizilen tahta + "böyle sordular, kandırıyorlar" anları + ilk 5 sn "Sence hangisi?"
   kancası. Görünüm 09.12 likidite prototipinden (_yerel-veri-kasasi/ses-ornek-canli-0912, Cem "çok iyi"):
   yazı soldan açılır + kalem ucu, üstünü çizme, halka, fosforlu vurgu, ok, x.

   GİRDİ (sayfaya göre göreli, kaydir/vitrin/tahta/):
     liste.json                  { "<soru id>": "<ad>" }     — hangi soruda ders var
     <ad>.json                   ders: oku, coz, kapx (sesli metin) + cizim[]
                                 (şema: _yerel-veri-kasasi/konu-dersi/canli-tahta/_is/BICIM-SEMA-1012.md)
     <ad>__oku.mp3 / __coz.mp3 / __kapx.mp3          MERT v3 sesi (metni olan her bölüm için)
     <ad>__oku-hizalama.json / __coz-… / __kapx-…    ElevenLabs with-timestamps hizalaması
   Öğenin çizilme anı = "ifade"nin seste başladığı karakterin saniyesi (bölüm içinde ileri giden tek imleç).

   GERİ DÖNÜŞ: listede yoksa, ders/hizalama/ses inmezse ya da ses çalarken hata verirse oynatıcı HİÇ
   görünmez; sayfanın eski çözümü (adimlar + Nöbetçi anlatsın + çizerek çöz) olduğu gibi durur.

   RENK DİLİ (Cem kararı, yazar renk yazmaz): turuncu = dikkat (kart_tuzak, vurgu, halka) · kırmızı çizgi =
   yanlış yol (x, ustunu_ciz) · mavi = kural (baslik, yaz+kural, özet) · marka amber (düğmeler).
   kart_tuzak "TUZAK" başlığı BASMAZ. Bilançoda toplam satırı en altta. Sahne n/N = temizle sayısı + 1.

   🚫 GÖRMEZ: hizalamada bulunamayan "ifade" (öğe bir öncekinden 0,3 sn sonra çizilir, konsola yazılır:
   window.__canliTahta.eksik) · dalga 2 türleri (daire, terazi, huni…) · ses ile ders metninin farklı olması.
   ============================================================================ */
(function () {
  'use strict';
  if (!/\/vitrin\/ornek-/.test(location.pathname) && !window.__ctUye) return;   /* 17.12: üye sayfasında soru-dersi.js __ctUye ile yükler */
  var KOK = 'tahta/';
  var BOLUMLER = ['oku', 'coz', 'kapx'];
  var BOL_AD = { oku: 'Soru', coz: 'Çözüm', kapx: 'Kapanış' };
  var api = window.__canliTahta = { eksik: [], dersler: {} };

  /* ---------------------------------------------------------------- stil */
  var CSS = [
    '.ctCagri{margin:0 0 12px;display:flex;flex-direction:column;gap:8px}',
    /* 16.12 Cem: sessiz izleme = aynı ders, ses kapalı, 0,5× başlar; sesli 1×; ikisinde de hız/ses alt çubuktan değişir */
    '.ctSz{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font:inherit;font-weight:700;cursor:pointer}',
    '.ctSz small{font-weight:500;color:var(--dim)}',
    /* 16.12 Cem ("Nöbetçi anlatsın kısmı YouTube/Netflix gibi"): video kartı — solda tahta küçük resmi (şıkkın başlığı el yazısıyla),
       kırmızı ▶, süre rozeti; sağda etiket + başlık + ne göstereceği. Sessiz izle kartın altında küçük ikinci düğme. */
    '.ctCagri .ctAc.ctVid{display:flex;align-items:stretch;gap:12px;width:100%;padding:8px;border:2px solid var(--altin);border-radius:14px;background:var(--kart);color:var(--metin);font:inherit;text-align:left;cursor:pointer;min-height:0;box-shadow:none}',
    '.ctCagri .ctAc.ctVid:hover{box-shadow:0 4px 16px rgba(0,0,0,.12)}',
    '.ctVOn{position:relative;flex:0 0 132px;height:76px;border-radius:10px;overflow:hidden;background-color:#fbfaf6;background-image:linear-gradient(rgba(31,59,115,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(31,59,115,.10) 1px,transparent 1px);background-size:13px 13px}',
    '.ctVOn i{position:absolute;left:9px;top:8px;right:6px;font:700 12px/1.2 "Segoe Print","Ink Free","Comic Sans MS",cursive;color:#1f3b73;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ctVOy{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:rgba(200,30,30,.92);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;padding-left:3px;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.ctVSu{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.78);color:#fff;font:700 11px/1 system-ui,sans-serif;padding:3px 5px;border-radius:4px}',
    '.ctVYa{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}',
    '.ctVEt{font-size:11px;font-weight:800;letter-spacing:.6px;color:var(--mavi)}',
    '.ctVAd{font-weight:800;font-size:1.02em;line-height:1.25}',
    '.ctVAl{font-size:.82em;color:var(--dim);line-height:1.3}',
    '.ctCagri .ctSz.ctSzK{align-self:flex-start;min-height:36px;padding:5px 12px;border-radius:999px;font-size:.88em}',
    '.ctAlt .ctHz{min-width:48px;font-size:14px;font-weight:800}',
    '@media (max-width:420px){.ctPerde .ctAlt{flex-wrap:wrap;justify-content:center;row-gap:4px}.ctPerde .ctAlt input{order:-2;flex:0 0 calc(100% - 96px)}.ctPerde .ctAlt .ctSure{order:-1;flex:0 0 88px;text-align:right;font-size:12px}}',   /* telefonda çubuk + süre üst satırda, düğmeler altta */
    /* 10.12 (ses oturumu, Cem): yeni ders varken eski açıklama (adimlar, Nöbetçi kâğıdı, özet, hesap, kartlar) GÖRÜNMEZ; ses inmese de yalnız soru + doğru şık kalır */
    '.panel.ctDersli>:not(.tutamac):not(.geri):not(.ctCagri):not(.ctYazi):not(.panelBas):not(.sadeSonraki){display:none!important}',
    /* 16.12 Cem "evet kur": YAZILI ÇÖZÜM — UWorld'deki gibi cevabın altında okunur açıklama. Kaynak = aynı onaylı tahta dersinin
       ekrana yazılan satırları (yanlis.<harf>.cizim: baslik/yaz/kural/x/üstünü çiz/halka/vurgu/tablo); eski kontrolsüz açıklama gizli kalır. */
    '.ctYazi{margin:0 0 12px;padding:12px 12px;border:1px solid var(--cizgi);border-radius:14px;background:var(--kart);font-size:15px;line-height:1.5}',
    '.ctDurgun{position:relative;margin:6px 0 4px;border:1px solid var(--cizgi);border-radius:12px;overflow:hidden;background-color:var(--kart);background-image:linear-gradient(color-mix(in srgb,var(--cizgi) 70%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--cizgi) 70%,transparent) 1px,transparent 1px);background-size:26px 26px}',
    '.ctDurgun .ctSahne{display:block;padding:12px 14px 16px;font-size:16px}',
    '.ctDurgun .ctSahne+.ctSahne{border-top:1px dashed var(--cizgi)}',
    '@media (min-width:760px){.ctDurgun .ctSahne{font-size:18px;padding:16px 22px 20px}}',
    '.ctDurgun .ctDurB{display:none}',
    '.ctSek{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:4px 0 8px}',
    '.ctSekB{min-width:52px;min-height:40px;padding:4px 12px;border-radius:20px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font:inherit;font-weight:800;cursor:pointer}',
    '.ctSekB small{font-weight:600;color:var(--dim)}',
    '.ctSekB.acik{background:var(--metin);color:var(--kart);border-color:var(--metin)}.ctSekB.acik small{color:inherit;opacity:.8}',
    '.ctYzAc{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;margin:4px 0 10px;padding:8px 12px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font:inherit;font-weight:700;cursor:pointer}',
    '.ctSekA{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px}',
    '.ctSekY{min-height:44px;padding:6px 14px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font:inherit;font-weight:700;cursor:pointer}',
    '.ctSekY:disabled{opacity:.35;cursor:default}',
    '.ctSekN{color:var(--dim);font-size:13px}',
    '.ctSeritK{position:relative}',
    '.ctSerit{overflow:hidden;transition:height .3s ease}',
    '.ctRay{display:flex;align-items:flex-start;transition:transform .35s cubic-bezier(.2,.8,.2,1);will-change:transform}',
    '.ctSerit::-webkit-scrollbar{display:none}',
    '.ctSlayt{flex:0 0 100%;min-width:0}',
    '.ctSlayt>.ctDurgun{margin:0}',
    '.ctOkK{margin-left:auto;display:flex;gap:6px}',
    '.ctOkB{width:40px;height:40px;border-radius:50%;border:1px solid var(--cizgi);background:color-mix(in srgb,var(--kart) 92%,transparent);color:var(--metin);font-size:26px;line-height:36px;padding:0;cursor:pointer;box-shadow:0 2px 10px color-mix(in srgb,var(--metin) 22%,transparent)}',
    '.ctOkB:disabled{opacity:.3;cursor:default}',
    '@media (max-width:520px){.ctOkK{display:none}}',   // telefonda Netflix gibi: ok yok, parmakla kaydırılır
    '.ctYazi h4{margin:0 0 8px;font-size:15px;font-weight:800}',
    '.ctYazi .ctYzB{font-weight:800;margin:10px 0 4px}',
    '.ctYazi ul{margin:0 0 6px;padding:0 0 0 18px}.ctYazi li{margin:2px 0}',
    '.ctYazi .ctYzX{text-decoration:line-through;text-decoration-color:var(--kirmizi,#c0392b);color:var(--dim)}',
    '.ctYazi .ctYzX::after{content:" ✕";color:var(--kirmizi,#c0392b);font-weight:800}',
    '.ctYazi .ctYzK{list-style:none;margin-left:-18px;color:var(--mavi,#1f4e8c);font-weight:600}',
    '.ctYazi .ctYzD{font-weight:800;color:var(--yesil,#1e7a46)}.ctYazi li.ctYzD::after{content:" ✓"}',
    '.ctYazi tr.ctYzX::after,.ctYazi tr.ctYzX td:first-child::after{content:none}.ctYazi tr.ctYzX td:first-child::before{content:"✕ ";color:var(--kirmizi,#c0392b);font-weight:800}.ctYazi tr.ctYzD td:first-child::before{content:"✓ "}',
    '.ctYazi .ctYzA{margin:8px 0;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--altin) 14%,transparent)}',
    '.ctYazi table{border-collapse:collapse;margin:6px 0;font-size:14px;width:100%}.ctYazi td{padding:3px 6px;border-bottom:1px solid var(--cizgi)}.ctYazi td:last-child{text-align:right;white-space:nowrap}.ctYazi tr.ctYzT td{font-weight:800}',
    '.ctYazi details{margin-top:8px}.ctYazi summary{cursor:pointer;font-weight:700;min-height:36px;display:flex;align-items:center}',
    '.ctYazi .ctYzS{margin:6px 0 0;padding-top:8px;border-top:1px dashed var(--cizgi)}',
    '.ctYazi .ctYzKonu{margin-top:10px;font-size:13px;color:var(--dim)}',
    '.ctAc{flex:1;display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 14px;border-radius:14px;cursor:pointer;font:inherit;font-weight:800;text-align:left;',
    ' color:var(--metin);background:color-mix(in srgb,var(--altin) 16%,var(--kart));border:2px solid var(--altin)}',
    '.ctAc .ctAcIk{flex:0 0 auto;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--altin);color:var(--kart);font-size:15px}',
    '.ctAc small{display:block;font-weight:600;color:var(--dim)}',
    '.ctPerde{position:fixed;inset:0;z-index:2147483000;background:color-mix(in srgb,var(--metin) 55%,transparent);display:flex;align-items:center;justify-content:center}',
    '.ctKutu{position:relative;display:flex;flex-direction:column;width:min(100vw,980px);height:100dvh;max-height:100dvh;background:var(--bg2);color:var(--metin);overflow:hidden}',
    '@media (min-width:760px){.ctKutu{height:min(94dvh,900px);border-radius:18px;box-shadow:0 10px 50px color-mix(in srgb,var(--metin) 35%,transparent)}}',
    '.ctUst{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 14px;padding-top:max(6px,env(safe-area-inset-top));border-bottom:1px solid var(--cizgi);background:var(--kart)}',
    '.ctBaslik{flex:1;min-width:7em;font-weight:800;font-size:15px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.ctBaslik small{display:block;font-weight:600;color:var(--dim);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ctKapat{flex:0 0 auto;width:44px;height:44px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font-size:20px;cursor:pointer}',
    '.ctTahta{position:relative;flex:1;min-height:0;overflow:hidden;background-color:var(--kart);',
    ' background-image:linear-gradient(color-mix(in srgb,var(--cizgi) 70%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--cizgi) 70%,transparent) 1px,transparent 1px);background-size:26px 26px}',
    '.ctKaydir{position:absolute;inset:0;overflow:hidden}',
    '.ctSahne{position:relative;display:none;padding:16px 16px 40vh;font-family:"Segoe Print","Ink Free","Chalkboard SE","Comic Sans MS",system-ui,sans-serif;',
    ' font-size:17px;line-height:1.45;color:var(--metin);overflow-wrap:break-word;word-break:normal;hyphens:manual}',
    '@media (min-width:760px){.ctSahne{font-size:20px;padding:22px 34px 40vh}}',
    '.ctSahne.acik{display:block}',
    '.ctSvg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}',
    '.ctSvg path{fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.ctSat{margin:0 0 10px}',
    '.ctY{display:inline-block;max-width:100%;vertical-align:top}',
    '.ctBuyuk{font-size:1.45em;font-weight:700;line-height:1.3}',
    '.ctBas{font-size:1.3em;font-weight:800;color:var(--mavi);border-bottom:3px solid var(--mavi);padding-bottom:2px;margin-top:4px}',
    '.ctKural{color:var(--mavi);font-weight:700}',
    '.ctVurguY{background:color-mix(in srgb,var(--ct-turuncu) 32%,transparent);padding:0 6px;border-radius:6px;font-weight:700}',
    '.ctTuzak{display:block;border:3px solid var(--ct-turuncu);border-radius:12px;padding:8px 12px;font-weight:700;background:color-mix(in srgb,var(--ct-turuncu) 10%,var(--kart))}',
    '.ctOzet{display:block;border:3px solid var(--mavi);border-radius:14px;padding:12px 14px;font-weight:700;color:var(--mavi);background:color-mix(in srgb,var(--mavi) 8%,var(--kart))}',
    '.ctDur{display:block;border:3px dashed var(--altin);border-radius:14px;padding:10px 12px;text-align:center;font-weight:800;font-size:1.15em}',
    '.ctDur.ctKanca{font-size:1.5em}',
    '.ctDurB{display:inline-block;margin-top:8px;min-height:40px;padding:6px 14px;border-radius:999px;border:0;background:var(--altin);color:var(--kart);font:700 14px system-ui,sans-serif;cursor:pointer}',
    '.ctOkNot{display:inline-block;color:var(--metin);font-weight:700}',
    '.ctCer{border:2px solid var(--metin);border-radius:8px;background:color-mix(in srgb,var(--kart) 85%,transparent);padding:6px 10px 8px;max-width:640px}',
    '.ctCerB{font-weight:800;text-align:center;border-bottom:2px solid var(--metin);margin:0 -10px 6px;padding:0 10px 4px}',
    '.ctBasliklar{display:grid;font-size:.72em;font-family:system-ui,sans-serif;color:var(--dim);font-weight:700}',
    '.ctR{display:grid;column-gap:8px;align-items:baseline;padding:2px 0}',
    '.ctR .ctN,.ctBasliklar .ctN{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.ctBasliklar .ctN{white-space:normal;line-height:1.2}',
    '.ctYev .ctR,.ctYev .ctBasliklar{grid-template-columns:minmax(0,1fr) 5.6em 5.6em}',
    '.ctYev .ctRa .ctH{padding-left:1.4em}',
    '.ctYev .ctRc{display:block;font-style:italic;color:var(--dim);border-top:1px dashed var(--cizgi);margin-top:4px;padding-top:2px}',
    '.ctT{display:grid;grid-template-columns:1fr 1fr;border-top:3px solid var(--metin)}',
    '.ctT>div{padding:4px 8px;min-width:0}',
    '.ctT>div:first-child{border-right:3px solid var(--metin)}',
    '.ctTr{display:flex;justify-content:space-between;gap:8px}',
    '.ctTr .ctN{white-space:nowrap}',
    '.ctTk{border-top:2px solid var(--metin);font-weight:800;margin-top:4px;padding-top:2px}',
    '.ctBil{display:grid;grid-template-columns:repeat(var(--k,2),minmax(0,1fr));gap:0}',
    '.ctBil>div{padding:2px 8px;min-width:0}',
    '.ctBil>div+div{border-left:3px solid var(--metin)}',
    '@media (max-width:560px){.ctBil{grid-template-columns:minmax(0,1fr)}.ctBil>div+div{border-left:0;border-top:3px solid var(--metin);margin-top:8px;padding-top:4px}.ctCer{font-size:.92em}.ctYev .ctR,.ctYev .ctBasliklar{grid-template-columns:minmax(0,1fr) 5em 5em}}',
    '.ctBilT{font-weight:800;text-align:center;font-family:system-ui,sans-serif;font-size:.8em;letter-spacing:.06em}',
    '.ctBilG{font-size:.75em;font-family:system-ui,sans-serif;font-weight:700;color:var(--dim);margin-top:4px}',
    '.ctBil .ctR,.ctTab .ctR{grid-template-columns:minmax(0,1fr) 6.6em}',
    '.ctBil.ctYuz .ctR,.ctTab.ctYuz .ctR{grid-template-columns:minmax(0,1fr) 6.6em 3.8em}',
    '.ctTop{border-top:3px double var(--metin);font-weight:800;margin-top:4px}',
    '.ctAra{border-top:2px solid var(--metin);font-weight:800}',
    '.ctYz{color:var(--mavi);font-weight:700}',
    
    '.ctLst .ctR{display:block;border-bottom:1px dashed var(--cizgi)}',
    '.ctLst .ctR:last-child{border-bottom:0}',
    '.ctCub .ctCs{display:grid;grid-template-columns:minmax(0,9em) 1fr auto;gap:8px;align-items:center;margin:4px 0}',
    '.ctCubB{height:16px;border-radius:4px;background:color-mix(in srgb,var(--mavi) 55%,transparent)}',
    '.ctOlc{position:relative;height:30px;margin:10px 0 4px;border-bottom:2px solid var(--metin)}',
    '.ctOlcB{position:absolute;left:0;bottom:4px;height:18px;border-radius:4px;background:color-mix(in srgb,var(--mavi) 55%,transparent)}',
    '.ctOlcC{position:absolute;bottom:-6px;top:-8px;border-left:3px dashed var(--ct-turuncu)}',
    '.ctOlcE{position:absolute;top:-2.2em;transform:translateX(-50%);white-space:nowrap;font-size:.8em;font-weight:700;color:var(--ct-turuncu)}',
    '.ctAgac .ctDug,.ctAgac .ctYap{display:inline-block;border:2px solid var(--metin);border-radius:10px;padding:3px 10px;margin:2px 0;background:var(--kart)}',
    '.ctAgac .ctYap{border-radius:999px;font-weight:800}',
    '.ctAgac .ctCoc{margin-left:14px;padding-left:12px;border-left:2px solid var(--metin)}',
    '.ctAgac .ctCoc:empty{display:none}',
    '.ctAgac .ctDalE{display:block;font-weight:700;color:var(--dim);margin-top:4px}',
    '.ctAgac .ctDalE::before{content:"└ "}',
    '.ctTar{display:flex;flex-wrap:wrap;gap:10px}',
    '.ctTarK{border:2px solid var(--metin);border-radius:12px;padding:4px 12px;background:var(--kart);text-align:center}',
    '.ctTarK small{display:block;font-family:system-ui,sans-serif;color:var(--dim);font-weight:700}',
    '.ctTar2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr);column-gap:6px;align-items:center}',
    '.ctTar2 .ctTarK{grid-row:1/-1;align-self:stretch;display:flex;flex-direction:column;justify-content:center}',
    '.ctOkS{position:relative;padding:2px 0 8px;font-size:.82em;text-align:center;font-weight:700;line-height:1.2}',
    '.ctOkS::after{content:"";position:absolute;left:4px;right:12px;bottom:3px;border-top:3px solid var(--metin)}',
    '.ctOkS::before{content:"";position:absolute;right:2px;bottom:-2px;border:6.5px solid transparent;border-left:11px solid var(--metin);border-right:0}',
    '.ctOkS.ctSola::after{left:12px;right:4px}',
    '.ctOkS.ctSola::before{right:auto;left:2px;border-left:0;border-right:11px solid var(--metin)}',
    '.ctOkG{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}',
    '.ctOkG .ctOkS{flex:1 1 7em;min-width:6em}',
    '.ctOkG .ctCip{border:2px solid var(--metin);border-radius:999px;padding:0 8px;font-size:.85em}',
    '.ctZam{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));column-gap:6px;row-gap:2px;align-items:start;padding-top:4px}',
    '.ctZt{text-align:center;font-weight:800;font-size:.85em;align-self:end}',
    '.ctZc{grid-column:1/-1;height:0;border-top:3px solid var(--metin);position:relative;margin:8px 0}',
    '.ctZc::after{content:"";position:absolute;right:-2px;top:-8.5px;border:7px solid transparent;border-left:12px solid var(--metin);border-right:0}',
    '.ctZn{justify-self:center;width:16px;height:16px;border-radius:50%;background:var(--metin);margin-top:-17px;position:relative;z-index:1}',
    '.ctZm{text-align:center;font-size:.85em;line-height:1.25}',
    '.ctZb{text-align:center;font-size:.78em;font-weight:700;color:var(--mavi)}',
    '.ctZs{position:relative;margin-top:8px;padding-top:10px;text-align:center;font-size:.8em;font-weight:700;line-height:1.2}',
    '.ctZs::before{content:"";position:absolute;left:var(--sl,0);right:var(--sr,0);top:0;height:8px;border:2.5px solid var(--metin);border-bottom:0;border-radius:4px 4px 0 0}',
    '.ctZs.ctAcik::before{border-right:0;border-radius:4px 0 0 0}',
    // şema (17.12): el çizimi kutular, işaretler, kesir, kökten dallar
    '.ctSema{margin:6px 0 14px;max-width:760px}',
    '.ctSmEt{display:inline-block;font-weight:800;color:var(--mavi);border-bottom:2.5px solid var(--mavi);margin:0 0 8px;padding:0 2px;line-height:1.25}',
    '.ctSmSat{display:flex;flex-wrap:wrap;align-items:center;gap:10px 8px}',
    '.ctSmD{display:inline-flex;flex-direction:column;align-items:center;border:2.5px solid var(--metin);border-radius:16px 7px 15px 8px/8px 15px 7px 16px;padding:4px 12px;background:var(--kart);text-align:center;max-width:100%;line-height:1.3}',
    '.ctSmD small{font:700 .66em/1.2 system-ui,sans-serif;color:var(--dim);margin-top:2px}',
    '.ctSmS{border-width:3px;border-color:var(--mavi);color:var(--mavi);font-weight:800;background:color-mix(in srgb,var(--mavi) 9%,var(--kart))}',
    '.ctSmK{border-width:3px;border-color:var(--mavi);color:var(--mavi);font-weight:800;font-size:1.06em}',
    '.ctSmX{border-style:dashed;border-color:var(--kirmizi);color:var(--kirmizi)}',
    '.ctSmRef{border-style:dashed;opacity:.85}',
    '.ctSmOp{font-weight:800;font-size:1.35em;line-height:1;padding:0 1px}',
    '.ctSmKes{display:inline-flex;flex-direction:column;align-items:center;gap:4px;vertical-align:middle}',
    '.ctSmPay,.ctSmPd{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px}',
    '.ctSmCiz{display:block;align-self:stretch;height:0;border-top:3px solid var(--metin);margin:1px -4px}',
    '.ctSmGrup{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;padding:4px 8px;border:2px dotted var(--dim);border-radius:12px}',
    '.ctSm-dal:has(.ctSmUst){display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr);column-gap:58px;align-items:center}',
    '.ctSm-dal>.ctSmEt{grid-column:1/-1}',
    '.ctSmBir{display:inline-flex;align-items:center;flex-wrap:nowrap;gap:inherit}',
    '.ctSmUst{text-align:center}',
    '.ctSmCoc{display:flex;flex-direction:column;align-items:flex-start;gap:12px}',
    '.ctSmCoc.ctSmCip{flex-direction:row;flex-wrap:wrap;gap:10px}',
    '.ctSmBos{flex:0 0 74px;min-height:10px;align-self:center;padding-bottom:46px;font:800 .68em/1.1 system-ui,sans-serif;color:var(--kirmizi);text-align:center}',
    '@media (max-width:560px){.ctSm-dal:has(.ctSmUst){column-gap:34px;grid-template-columns:fit-content(48%) minmax(0,1fr)}.ctSmCoc{gap:9px}.ctSmD{padding:3px 9px}.ctSmOkS{flex-direction:column;align-items:flex-start;gap:0}.ctSmOkS .ctSmBos{flex:0 0 auto;align-self:flex-start;min-height:54px;padding:18px 0 0 40px;text-align:left}}',
    '.ctGr svg{width:100%;max-width:520px;height:auto;display:block}',
    '.ctGr text{font-size:13px;fill:var(--metin);font-family:system-ui,sans-serif}',
    '.ctOdakli .ctKap>*:not(.ctOdakA){opacity:.28;transition:opacity .4s}',
    '.ctOdak{outline:3px solid var(--altin);outline-offset:4px;border-radius:6px;background:color-mix(in srgb,var(--altin) 12%,transparent)}',
    '.ctOdakli .ctOdak{opacity:1}',
    '.ctKalem{position:absolute;left:0;top:0;width:22px;height:22px;margin:-20px 0 0 -2px;pointer-events:none;display:none;z-index:3}',
    '.ctAlt{display:flex;align-items:center;gap:6px;padding:8px 10px;padding-bottom:max(8px,env(safe-area-inset-bottom));border-top:1px solid var(--cizgi);background:var(--kart)}',
    '.ctAlt button{flex:0 0 auto;min-width:44px;height:44px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--metin);font-size:16px;cursor:pointer}',
    '.ctAlt .ctOyn{min-width:52px;height:52px;border-radius:50%;border:0;background:var(--altin);color:var(--kart);font-size:20px}',
    '.ctAlt input{flex:1;min-width:40px;accent-color:var(--altin)}',
    '.ctSure{flex:0 0 auto;font:600 12px system-ui,sans-serif;color:var(--dim);min-width:3.2em;text-align:right}',
    '.ctNo{flex:0 0 auto;font:800 12.5px system-ui,sans-serif;padding:4px 8px;border-radius:999px;background:color-mix(in srgb,var(--mavi) 14%,transparent);color:var(--mavi);white-space:nowrap;max-width:52%;overflow:hidden;text-overflow:ellipsis}',
    '@media(max-width:480px){.ctNoAd{display:none}}',
    '.ctKonu{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:4;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:56px;padding:10px 22px;border:0;border-radius:14px;background:#ffd54a;color:#1d2f5c;font:700 17px/1.2 system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap}' +
    '.ctYer{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:10px;max-width:94%;padding:6px 6px 6px 14px;border-radius:12px;background:var(--metin);color:var(--kart);font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 6px 18px color-mix(in srgb,var(--metin) 25%,transparent);white-space:nowrap}' +
    '.ctYer button{min-height:40px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}.ctYer .ctYerB{text-decoration:underline}' +
    '.ctKonu small{font-weight:500;font-size:13px;opacity:.85}' +
    '.ctBasla{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:4;min-height:56px;padding:14px 26px;border-radius:999px;border:0;background:var(--altin);color:var(--kart);font:800 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 24px color-mix(in srgb,var(--metin) 30%,transparent)}',
    '.ctSall{animation:ctSall .35s linear}',
    '@keyframes ctSall{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}',
    ':root{--ct-turuncu:color-mix(in srgb,var(--altin) 62%,var(--kirmizi))}',
    // açık temada --altin koyu altındır (yazı kontrastı için); "dikkat" turuncusu ondan türetilir: aynı ton ailesi, sabit açıklık
    '@supports (color:oklch(from red l c h)){:root{--ct-turuncu:oklch(from var(--altin) 0.68 0.17 52)}}'
  ].join('\n');
  function stilKoy() {
    if (document.querySelector('style[data-ct]')) return;
    var s = document.createElement('style'); s.setAttribute('data-ct', '1'); s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- yardımcılar */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(etiket, sinif, html) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (html != null) e.innerHTML = html; return e; }
  function sayi(n, eksiParantez) {
    if (typeof n !== 'number' || !isFinite(n)) return n == null ? '' : esc(n);
    var m = Math.abs(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
    return n < 0 ? (eksiParantez ? '(' + m + ')' : '−' + m) : m;
  }
  function yuzde(n) { return typeof n === 'number' ? '%' + n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : ''; }
  function sureYaz(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function getJson(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function var_mi(u) { return fetch(u, { method: 'HEAD', cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return true; }); }

  /* ---------------------------------------------------------------- hizalama: ifade → saniye */
  var HARF = /[\p{L}\p{N}]/u;
  function normalize(chars) {           // küçük harf, harf/rakam dışı tek boşluk; norm indeks → özgün indeks
    var s = '', map = [], bos = true;
    for (var i = 0; i < chars.length; i++) {
      var c = String(chars[i]).toLocaleLowerCase('tr');
      if (HARF.test(c)) { s += c; map.push(i); bos = false; }
      else if (!bos) { s += ' '; map.push(i); bos = true; }
    }
    return { s: s, map: map };
  }
  function hizalamaKur(j) {
    var a = (j && (j.alignment || j.normalized_alignment)) || j;
    if (!a || !a.characters || !a.character_start_times_seconds) throw new Error('hizalama biçimi');
    var n = normalize(a.characters), st = a.character_start_times_seconds, en = a.character_end_times_seconds || st;
    return { s: n.s, map: n.map, st: st, son: +(en[en.length - 1] || 0), imlec: 0, sonT: 0 };
  }
  function ifadeAni(H, ifade, kim) {
    var q = normalize(Array.from(String(ifade || ''))).s.trim();
    var i = -1;
    if (q) {
      i = H.s.indexOf(q, H.imlec);
      if (i >= 0) H.imlec = i;
      else {
        i = H.s.indexOf(q);
        if (i < 0) { var k = q.split(' ').slice(0, 3).join(' '); if (k.length >= 4) { i = H.s.indexOf(k, H.imlec); if (i >= 0) H.imlec = i; else i = H.s.indexOf(k); } }
      }
    }
    if (i < 0) { api.eksik.push(kim + ' · "' + ifade + '"'); H.sonT += 0.3; return H.sonT; }
    var t = +H.st[H.map[i]] || 0; H.sonT = Math.max(H.sonT, t); return t;
  }

  /* ---------------------------------------------------------------- tahta kurucu */
  // Her çizilen şey bir OLAY: {e, b(bölüm), lt(bölüm içi saniye), d(süre), tip}
  //  tip: 'yazi' (soldan açılır; sol:true ise sağdan) · 'goster' (belirir) · 'isaret' (svg çizgisi, hedefe bağlı)
  function kur(ders, H) {
    var sahneler = [], olaylar = [], kayit = {}, metinKayit = [], odaklar = [];
    var sahne = null;
    function yeniSahne(ad, b, lt) {
      sahne = { no: sahneler.length + 1, ad: ad || '', b: b, lt: lt, e: el('div', 'ctSahne'), olaylar: [], isaretler: [], odaklar: [] };
      sahne.kap = el('div', 'ctKap'); sahne.e.appendChild(sahne.kap);
      sahne.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sahne.svg.setAttribute('class', 'ctSvg'); sahne.e.appendChild(sahne.svg);
      sahne.kalem = el('div', 'ctKalem', '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 21l3.5-1 12-12-2.5-2.5-12 12z" fill="var(--altin)" stroke="var(--metin)" stroke-width="1.4" stroke-linejoin="round"/><path d="M3 21l1-3.5 2.5 2.5z" fill="var(--metin)"/></svg>');
      sahne.e.appendChild(sahne.kalem);
      sahneler.push(sahne);
    }
    yeniSahne('', 'oku', -1);
    function olay(e, b, lt, d, tip, ek) { var o = { e: e, b: b, lt: lt, d: d, tip: tip, sahne: sahne }; if (ek) for (var k in ek) o[k] = ek[k]; sahne.olaylar.push(o); olaylar.push(o); return o; }
    function yaziSuresi(m) { return Math.min(2.6, Math.max(0.45, String(m || '').length * 0.045)); }
    function at(c, ifade, kim) { var h = H[c.bolum]; return h ? ifadeAni(h, ifade, kim) : 0; }
    function blok(icerik) { var s = el('div', 'ctSat'); s.appendChild(icerik); sahne.kap.appendChild(s); return s; }
    function metinYaz(c, sinif, lt, ek) {
      var y = el('span', 'ctY ' + (sinif || ''), esc(c.metin)); blok(y);
      olay(y, c.bolum, lt, yaziSuresi(c.metin), 'yazi');
      if (c.id) kayit[c.id] = y; if (c.metin) metinKayit.push([String(c.metin).trim(), y]);
      return y;
    }
    function hedefBul(h) {
      if (h == null) return null; h = String(h);
      if (kayit[h]) return kayit[h];
      var t = h.trim(), tk = t.toLocaleLowerCase('tr');
      for (var i = metinKayit.length - 1; i >= 0; i--) if (metinKayit[i][0] === t) return metinKayit[i][1];
      for (i = metinKayit.length - 1; i >= 0; i--) if (metinKayit[i][0].toLocaleLowerCase('tr') === tk) return metinKayit[i][1];
      if (tk.length >= 3) for (i = metinKayit.length - 1; i >= 0; i--) if (metinKayit[i][0].toLocaleLowerCase('tr').indexOf(tk) >= 0) return metinKayit[i][1];
      return null;
    }
    // biçim öğesi: çerçeve kendi ifadesinde, her satır kendi ifadesinde (çerçeveden önce değil)
    function satirAni(c, s, t0, kim) { var t = at(c, s.ifade, kim); return Math.max(t, t0); }

    ders.cizim.forEach(function (c, ci) {
      var kim = (ders.__ad || '') + ' #' + ci + ' ' + c.tur;
      if (!H[c.bolum]) return;
      var t = at(c, c.ifade, kim), tur = c.tur;
      if (tur === 'temizle') {
        if (sahne.olaylar.length === 0) { sahne.ad = c.sahne || sahne.ad; if (sahne.lt < 0) { sahne.b = c.bolum; sahne.lt = t; } }
        else yeniSahne(c.sahne || '', c.bolum, t);
        return;
      }
      if (tur === 'baslik') { var bb = metinYaz(c, 'ctBas', t); if (!sahne.ad) sahne.ad = c.metin; return bb; }
      if (tur === 'yaz') return metinYaz(c, (c.buyuk ? 'ctBuyuk ' : '') + (c.kural ? 'ctKural' : ''), t);
      if (tur === 'kart_tuzak') return metinYaz(c, 'ctTuzak', t);          // "TUZAK" başlığı BASILMAZ (Cem kararı)
      if (tur === 'ozet_karti') return metinYaz(c, 'ctOzet', t);
      if (tur === 'vurgu' && !c.hedef) return metinYaz(c, 'ctVurguY', t);
      if (tur === 'dur_dene') {
        var dk = el('div', 'ctDur' + (c.kanca ? ' ctKanca' : ''), '⏸ ' + esc(c.metin || 'Dur, düşün') + '<br><button type="button" class="ctDurB">Durdur, düşün</button>');
        blok(dk); olay(dk, c.bolum, t, 0.5, 'goster'); if (c.metin) metinKayit.push([String(c.metin).trim(), dk]); return;
      }
      if (tur === 'tablo') {
        var tb = el('div', 'ctCer ctLst'); if (c.id) kayit[c.id] = tb; blok(tb);
        olay(tb, c.bolum, t, 0.5, 'goster');
        (c.satirlar || []).forEach(function (s, i) {
          var r = el('div', 'ctR', '<span class="ctY">' + esc(typeof s === 'string' ? s : (s.metin || s.kalem || '')) + '</span>'); tb.appendChild(r);
          olay(r.firstChild, c.bolum, t + 0.35 + i * 0.55, yaziSuresi(r.textContent), 'yazi');
          metinKayit.push([r.textContent.trim(), r]);
        });
        return;
      }
      if (tur === 'cubuk') return cubukKur(c, t);
      if (tur === 'yevmiye') return yevmiyeKur(c, t, kim);
      if (tur === 't_hesap') return tHesapKur(c, t, kim);
      if (tur === 'bilanco') return bilancoKur(c, t, kim);
      if (tur === 'gelir_tablosu' || tur === 'maliyet_tablosu') return tabloKur(c, t, kim);
      if (tur === 'grafik') return grafikKur(c, t, kim);
      if (tur === 'karar_agaci') return agacKur(c, t, kim);
      if (tur === 'taraflar') return taraflarKur(c, t, kim);
      if (tur === 'zaman_cizgisi') return zamanKur(c, t, kim);
      if (tur === 'yakinlas') { var hy = hedefBul(c.hedef); if (hy) sahne.odaklar.push({ b: c.bolum, lt: t, e: hy }); else api.eksik.push(kim + ' hedef yok: ' + c.hedef); return; }
      if (tur === 'uzaklas') { sahne.odaklar.push({ b: c.bolum, lt: t, e: null }); return; }
      if (tur === 'ok') {
        var not = el('span', 'ctOkNot', (c.not ? esc(c.not) : '') ); var hd = hedefBul(c.hedef);
        blok(not);
        olay(not, c.bolum, t, yaziSuresi(c.not), 'yazi');
        if (hd) sahne.isaretler.push(olay(null, c.bolum, t + 0.15, 0.8, 'isaret', { isaret: 'ok', hedef: hd, kaynak: not }));
        else not.innerHTML = '➜ ' + not.innerHTML;
        return;
      }
      if (tur === 'halka' || tur === 'x' || tur === 'ustunu_ciz' || tur === 'vurgu') {
        var h = hedefBul(c.hedef);
        if (!h) { api.eksik.push(kim + ' hedef yok: ' + c.hedef); return; }
        var o = olay(null, c.bolum, t + (tur === 'ustunu_ciz' ? 0.35 : 0), tur === 'vurgu' ? 0.7 : 0.6, 'isaret', { isaret: tur, hedef: h, dogruAcik: c.dogru });
        if (tur === 'ustunu_ciz') o.salla = { b: c.bolum, lt: t };
        sahne.isaretler.push(o); return;
      }
      if (tur === 'sema') return semaKur(c, t, kim);
      if (c.metin) return metinYaz(c, '', t);       // bilinmeyen tür: metni varsa yazı olarak
      api.eksik.push(kim + ' bilinmeyen tür');
    });

    /* ---- ŞEMA (17.12 Cem: "çözüm çizimle anlatılır, satır satır yazı değil") ----
       Bir yazı satırının çizim karşılığı; satırla bire bir, aynı ifade/id/metin (halka-x hedefi metinden de bulunur).
       duzen: 'denklem' (terimler: kutu · op · kesir · grup; sonuç kutusu mavi) · 'dal' (kök + dallar, kökten oklar)
              'etiket' (küçük etiket + kutu) · 'ok' (sol kutu → sağ kutu; kes:true ise ok üstünde ✕ = "girmez").
       Aynı sahnede bir denklemin ilk kutusu bir öncekinin sonucuysa iki kutu arasına ok çizilir (merdiven).
       Eski oynatıcı 'sema'yı tanımaz → metni yazı olarak basar (geri uyumlu). */
    function semaKur(c, t, kim) {
      var f = el('div', 'ctSema ctSm-' + (c.duzen || 'denklem')); if (c.id) kayit[c.id] = f;
      if (c.metin) metinKayit.push([String(c.metin).trim(), f]);
      blok(f); olay(f, c.bolum, t, 0.2, 'goster');
      var ts = t, ilk = null, son = null;
      function kutu(m, sinif, alt) {
        var k = el('div', 'ctSmD' + (sinif ? ' ' + sinif : ''), '<span class="ctY">' + esc(m) + '</span>' + (alt ? '<small>' + esc(alt) + '</small>' : ''));
        olay(k, c.bolum, ts, 0.25, 'goster'); olay(k.firstChild, c.bolum, ts + 0.05, Math.min(1.2, yaziSuresi(m)), 'yazi');
        metinKayit.push([String(m).trim(), k]); ts += Math.min(0.9, 0.3 + String(m).length * 0.02); return k;
      }
      function op(m, kap) { var o = el('span', 'ctSmOp', esc(m)); kap.appendChild(o); olay(o, c.bolum, ts, 0.2, 'goster'); ts += 0.15; }
      function dizi(liste, kap0) {
        var bir = null;   // '=' / '→' ile ardındaki terim aynı satırda kalır (telefonda sonuç tek başına alta düşmesin)
        (liste || []).forEach(function (n) {
          var kap = bir || kap0; bir = null;
          if (n.k === 'op' && (n.m === '=' || n.m === '→')) { bir = el('span', 'ctSmBir'); kap0.appendChild(bir); return op(n.m, bir); }
          if (n.k === 'op') return op(n.m, kap);
          if (n.k === 'kesir') { var kk = el('span', 'ctSmKes'), p = el('span', 'ctSmPay'), cz = el('span', 'ctSmCiz'), pd = el('span', 'ctSmPd'); kk.appendChild(p); kk.appendChild(cz); kk.appendChild(pd); kap.appendChild(kk);
            dizi(n.pay, p); olay(cz, c.bolum, ts, 0.3, 'yazi'); ts += 0.2; dizi(n.payda, pd); return; }
          if (n.k === 'grup') { var g = el('span', 'ctSmGrup'); kap.appendChild(g); dizi(n.ic, g); return; }
          var k = kutu(n.m, n.sonuc ? 'ctSmS' : '', n.alt); kap.appendChild(k); if (!ilk) ilk = k; if (n.sonuc) son = k;
        });
      }
      if (c.etiket) { var et = el('div', 'ctSmEt', esc(c.etiket)); f.appendChild(et); olay(et, c.bolum, ts, 0.5, 'yazi'); ts += 0.3; }
      var d = c.duzen || 'denklem';
      if (d === 'denklem') {
        var sat = el('div', 'ctSmSat'); f.appendChild(sat); dizi(c.terimler, sat);
        // merdiven: bir önceki satırın sonucuyla başlıyorsa ilk kutu kesik çizgili (yukarıdan gelen); ok çizilmez (tahtayı çaprazlama kesiyordu)
        var onceki = sahne.__sonSonuc;
        if (onceki && ilk && onceki.m === (ilk.firstChild.textContent || '').trim() && onceki.k !== ilk) ilk.classList.add('ctSmRef');
        sahne.__sonSonuc = son ? { m: (son.firstChild.textContent || '').trim(), k: son } : null;
      } else if (d === 'dal') {
        var kok = null;
        if (c.kok) { var ust = el('div', 'ctSmUst'); f.appendChild(ust); kok = kutu(c.kok, 'ctSmK'); ust.appendChild(kok); }
        var coc = el('div', 'ctSmCoc' + (kok ? '' : ' ctSmCip')); f.appendChild(coc);
        (c.cocuklar || []).forEach(function (m) { var t1 = ts, k = kutu(m); coc.appendChild(k); if (kok) sahne.isaretler.push(olay(null, c.bolum, t1, 0.45, 'isaret', { isaret: 'bag', kaynak: kok, hedef: k })); ts += 0.25; });
      } else if (d === 'etiket') {
        var s2 = el('div', 'ctSmSat'); f.appendChild(s2); s2.appendChild(kutu(c.deger, c.sonuc ? 'ctSmS' : ''));
      } else if (d === 'ok') {
        var s3 = el('div', 'ctSmSat ctSmOkS'); f.appendChild(s3); var a = kutu(c.sol); s3.appendChild(a);
        var bos = el('span', 'ctSmBos', c.not ? esc(c.not) : ''); s3.appendChild(bos); if (c.not) olay(bos, c.bolum, ts, 0.3, 'goster'); ts += 0.2;
        var b = kutu(c.sag, c.kes ? 'ctSmX' : 'ctSmS'); s3.appendChild(b);
        sahne.isaretler.push(olay(null, c.bolum, ts - 0.4, 0.5, 'isaret', { isaret: 'bag', kaynak: a, hedef: b, kes: !!c.kes, notEl: c.not ? bos : null }));
      }
      return f;
    }

    /* ---- biçim öğeleri ---- */
    function cerceve(c, t, sinif) {
      var f = el('div', 'ctCer ' + sinif); if (c.id) kayit[c.id] = f;
      if (c.baslik) f.appendChild(el('div', 'ctCerB', esc(c.baslik)));
      blok(f); olay(f, c.bolum, t, 0.5, 'goster'); return f;
    }
    function satirOlay(c, s, r, t0, kim, icY) {
      var ts = satirAni(c, s, t0, kim);
      olay(icY || r, c.bolum, ts, Math.min(1.6, Math.max(0.5, r.textContent.length * 0.04)), 'yazi');
      if (s.id) kayit[s.id] = r;
      return ts;
    }
    function yevmiyeKur(c, t, kim) {
      var f = cerceve(c, t, 'ctYev');
      f.appendChild(el('div', 'ctBasliklar', '<span></span><span class="ctN">Borç</span><span class="ctN">Alacak</span>'));
      var t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var r;
        if (s.taraf === 'aciklama') r = el('div', 'ctRc', '<span class="ctY">' + esc(s.metin) + '</span>');
        else if (s.taraf === 'alacak') r = el('div', 'ctR ctRa', '<span class="ctH">' + esc(s.hesap) + '</span><span></span><span class="ctN">' + sayi(s.tutar) + '</span>');
        else r = el('div', 'ctR ctRb', '<span class="ctH">' + esc(s.hesap) + '</span><span class="ctN">' + sayi(s.tutar) + '</span><span></span>');
        f.appendChild(r); t0 = satirOlay(c, s, r, t0, kim);
      });
    }
    function tHesapKur(c, t, kim) {
      var f = cerceve(c, t, 'ctTh'); var T = el('div', 'ctT'), B = el('div'), A = el('div'); T.appendChild(B); T.appendChild(A); f.appendChild(T); B.appendChild(el('div', 'ctBilG', 'Borç')); A.appendChild(el('div', 'ctBilG', 'Alacak'));
      var alt = el('div'); f.appendChild(alt); var t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var r;
        if (s.taraf === 'kalan') { r = el('div', 'ctTr ctTk', '<span>kalan' + (s.kalan_taraf ? ' (' + (s.kalan_taraf === 'borc' ? 'borç' : 'alacak') + ')' : '') + '</span><span class="ctN">' + sayi(s.tutar) + '</span>'); (s.kalan_taraf === 'alacak' ? A : B).appendChild(r); }
        else { r = el('div', 'ctTr', '<span>' + esc(s.metin || '') + '</span><span class="ctN">' + sayi(s.tutar) + '</span>'); (s.taraf === 'alacak' ? A : B).appendChild(r); }
        t0 = satirOlay(c, s, r, t0, kim);
      });
    }
    function bilancoKur(c, t, kim) {
      var f = cerceve(c, t, 'ctBilC'); var yz = c.sutun === 'yuzde' || (c.satirlar || []).some(function (s) { return typeof s.yuzde === 'number'; });
      var taraflar = []; (c.satirlar || []).forEach(function (s) { var x = s.taraf === 'pasif' ? 'pasif' : 'aktif'; if (taraflar.indexOf(x) < 0) taraflar.push(x); });
      taraflar.sort(); // aktif solda
      var g = el('div', 'ctBil' + (yz ? ' ctYuz' : '')); g.style.setProperty('--k', taraflar.length || 1); f.appendChild(g);
      var kol = {}; taraflar.forEach(function (x) { var k = el('div'); k.appendChild(el('div', 'ctBilT', x === 'aktif' ? 'AKTİF' : 'PASİF')); k.__govde = el('div'); k.__top = el('div'); k.appendChild(k.__govde); k.appendChild(k.__top); g.appendChild(k); kol[x] = k; });
      var gruplar = {}; var t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var k = kol[s.taraf === 'pasif' ? 'pasif' : 'aktif'];
        var r = el('div', 'ctR' + (s.toplam ? ' ctTop' : ''), '<span>' + esc(s.kalem) + '</span><span class="ctN">' + sayi(s.tutar, true) + '</span>' + (yz ? '<span class="ctN ctYz">' + yuzde(s.yuzde) + '</span>' : ''));
        if (s.toplam) k.__top.appendChild(r);                    // toplam satırı EN ALTTA (Cem kararı)
        else {
          if (s.grup && !gruplar[s.taraf + s.grup]) { var gb = el('div', 'ctBilG', esc(s.grup)); k.__govde.appendChild(gb); gruplar[s.taraf + s.grup] = gb; var tg = satirAni(c, s, t0, kim); olay(gb, c.bolum, tg, 0.4, 'goster'); }
          k.__govde.appendChild(r);
        }
        t0 = satirOlay(c, s, r, t0, kim);
      });
    }
    function tabloKur(c, t, kim) {
      var sut = c.sutunlar && c.sutunlar.length ? c.sutunlar : null;
      var yz = !sut && (c.sutun === 'yuzde' || (c.satirlar || []).some(function (s) { return typeof s.yuzde === 'number'; }));
      var f = cerceve(c, t, 'ctTab' + (yz ? ' ctYuz' : ''));
      var sablon = sut ? 'minmax(0,1fr) ' + sut.map(function () { return '5.4em'; }).join(' ') : null;   // sütunlar her satırda aynı genişlik: başlıkla hizalı
      if (sut) { var bh = el('div', 'ctBasliklar', '<span></span>' + sut.map(function (x) { return '<span class="ctN">' + esc(x) + '</span>'; }).join('')); bh.style.gridTemplateColumns = sablon; bh.style.columnGap = '8px'; f.appendChild(bh); }
      var t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var kalem = String(s.kalem || ''), girinti = (kalem.match(/^\s*/) || [''])[0].length;
        var h = '<span' + (girinti ? ' style="padding-left:' + (girinti * 0.6) + 'em"' : '') + '>' + esc(kalem.trim()) + '</span>';
        if (sut) h += sut.map(function (x) { var v = s.degerler ? s.degerler[x] : ''; return '<span class="ctN">' + sayi(v) + '</span>'; }).join('');
        else h += '<span class="ctN">' + (s.tutar == null ? '' : sayi(s.tutar, true)) + '</span>' + (yz ? '<span class="ctN ctYz">' + yuzde(s.yuzde) + '</span>' : '');
        var r = el('div', 'ctR' + (s.ara_toplam ? ' ctAra' : ''), h); if (sablon) r.style.gridTemplateColumns = sablon;
        f.appendChild(r); t0 = satirOlay(c, s, r, t0, kim);
      });
    }
    function cubukKur(c, t) {
      var f = el('div', 'ctCer ctCub'); blok(f); olay(f, c.bolum, t, 0.4, 'goster');
      if (c.satirlar && c.satirlar.length) {
        var sat = c.satirlar.map(function (s) { var m = String(s).match(/^(.*?)\s*(-?[\d.,]+)\s*$/); return m ? [m[1], parseFloat(m[2].replace(/\./g, '').replace(',', '.'))] : [String(s), 0]; });
        var enb = Math.max.apply(null, sat.map(function (x) { return x[1]; }).concat([1]));
        if (c.metin) f.appendChild(el('div', 'ctCerB', esc(c.metin)));
        sat.forEach(function (x, i) {
          var r = el('div', 'ctCs', '<span>' + esc(x[0]) + '</span><span><span class="ctCubB" style="display:block;width:' + Math.round(x[1] / enb * 100) + '%"></span></span><span class="ctN">' + sayi(x[1]) + (c.deger ? '/' + sayi(c.deger) : '') + '</span>');
          f.appendChild(r); olay(r, c.bolum, t + 0.3 + i * 0.45, 0.6, 'yazi');
        });
        return;
      }
      var olc = typeof c.olcut === 'number' ? c.olcut : null, dg = typeof c.deger === 'number' ? c.deger : null;
      var enb2 = Math.max(olc || 0, dg || 0) * 1.18 || 1;
      if (c.metin) f.appendChild(el('div', '', esc(c.metin)));
      var o = el('div', 'ctOlc'); f.appendChild(o);
      if (dg != null) { var b = el('div', 'ctOlcB'); b.style.width = (dg / enb2 * 100) + '%'; b.title = sayi(dg); o.appendChild(b); olay(b, c.bolum, t + 0.3, 0.9, 'yazi'); }
      if (olc != null) { var cz = el('div', 'ctOlcC'); cz.style.left = (olc / enb2 * 100) + '%'; o.appendChild(cz); var e2 = el('div', 'ctOlcE', sayi(olc)); e2.style.left = (olc / enb2 * 100) + '%'; o.appendChild(e2); }
      if (dg != null) { var e3 = el('div', '', '<b>' + sayi(dg) + '</b>'); f.appendChild(e3); olay(e3, c.bolum, t + 1, 0.5, 'yazi'); }
    }
    function grafikKur(c, t, kim) {
      var f = cerceve(c, t, 'ctGr'); var W = 320, Hh = 200, x0 = 34, y0 = 172;
      var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); f.appendChild(svg);
      function yol(d, renk, gen, dolgu) { var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('stroke', renk); p.setAttribute('stroke-width', gen || 2.5); p.setAttribute('fill', dolgu || 'none'); p.style.strokeDasharray = '1'; svg.appendChild(p); return p; }
      function yazi(x, y, m, anc) { var e = document.createElementNS(ns, 'text'); e.setAttribute('x', x); e.setAttribute('y', y); if (anc) e.setAttribute('text-anchor', anc); e.textContent = m; svg.appendChild(e); return e; }
      var ek = yol('M' + x0 + ' 10 L' + x0 + ' ' + y0 + ' L' + (W - 10) + ' ' + y0, 'var(--metin)', 2);
      olay(ek, c.bolum, t, 0.7, 'cizgi');
      yazi(W - 10, y0 + 18, c.eksen_x || '', 'end'); yazi(x0 + 4, 12, c.eksen_y || '');
      var noktalar = (c.satirlar || []).filter(function (s) { return typeof s.x === 'number' && typeof s.y === 'number'; });
      var mx = Math.max.apply(null, noktalar.map(function (s) { return s.x; }).concat([1])) * 2, my = Math.max.apply(null, noktalar.map(function (s) { return s.y; }).concat([1])) * 2;
      var X = function (v) { return x0 + v / mx * (W - x0 - 20); }, Y = function (v) { return y0 - v / my * (y0 - 20); };
      var dogruNo = 0, t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var ts = satirAni(c, s, t0, kim); t0 = ts; var e;
        if (s.tip === 'dogru' || s.tip === 'egri') {
          var e0 = dogruNo++ === 0 ? [x0, y0] : [x0, y0 - 50];
          var e1 = dogruNo === 1 ? [W - 24, 30] : [W - 24, 92];
          e = yol(s.tip === 'egri' ? 'M' + e0 + ' Q ' + (W * 0.55) + ' ' + (y0 - 10) + ' ' + e1 : 'M' + e0 + ' L' + e1, dogruNo === 1 ? 'var(--mavi)' : 'var(--metin)', 3);
          olay(e, c.bolum, ts, 0.9, 'cizgi'); var et = yazi(e1[0], e1[1] - 6, s.ad || '', 'end'); olay(et, c.bolum, ts + 0.6, 0.3, 'goster');
        } else if (s.tip === 'nokta') {
          var px = typeof s.x === 'number' ? X(s.x) : W * 0.55, py = typeof s.y === 'number' ? Y(s.y) : y0 * 0.55;
          e = yol('M' + (px - 0.1) + ' ' + py + ' L' + px + ' ' + py, 'var(--ct-turuncu)', 11); olay(e, c.bolum, ts, 0.3, 'cizgi');
          var et2 = yazi(px + 8, py + 18, (s.ad || '') + (typeof s.x === 'number' ? ' (' + sayi(s.x) + '; ' + sayi(s.y) + ')' : '')); olay(et2, c.bolum, ts + 0.2, 0.3, 'goster');
        } else if (s.tip === 'alan') {
          e = yol('M' + (W * 0.6) + ' ' + (y0 - 60) + ' L' + (W - 24) + ' 30 L' + (W - 24) + ' 92 Z', 'none', 0, 'color-mix(in srgb,var(--yesil) 25%,transparent)');
          e.removeAttribute('pathLength'); e.style.strokeDasharray = ''; olay(e, c.bolum, ts, 0.6, 'goster');
          var et3 = yazi(W - 30, 75, s.ad || '', 'end'); olay(et3, c.bolum, ts + 0.3, 0.3, 'goster');
        } else {
          e = yazi(W * 0.5, 40 + dogruNo++ * 16, s.ad || s.metin || ''); olay(e, c.bolum, ts, 0.4, 'goster');
        }
        if (s.id) kayit[s.id] = f;
      });
    }
    function agacKur(c, t, kim) {
      var f = cerceve(c, t, 'ctAgac'); var kap = {}, t0 = t;
      (c.satirlar || []).forEach(function (s) {
        var ana = s.ust && kap[s.ust] ? kap[s.ust] : f, r;
        if (s.tip === 'dal') { r = el('div', 'ctDal', '<span class="ctDalE">' + esc(s.metin) + '</span>'); var coc = el('div', 'ctCoc'); r.appendChild(coc); ana.appendChild(r); kap[s.id] = coc; t0 = satirOlay(c, s, r, t0, kim, r.firstChild); kayit[s.id] = r.firstChild; return; }
        r = el('div', '', '<span class="' + (s.tip === 'yaprak' ? 'ctYap' : 'ctDug') + '">' + esc(s.metin) + '</span>');
        var coc2 = el('div', 'ctCoc'); r.appendChild(coc2); ana.appendChild(r); kap[s.id] = coc2;
        t0 = satirOlay(c, s, r, t0, kim, r.firstChild); kayit[s.id] = r.firstChild;
      });
    }
    function taraflarKur(c, t, kim) {
      var f = cerceve(c, t, 'ctTaraf'); var tr = (c.satirlar || []).filter(function (s) { return s.tip === 'taraf'; });
      var adlar = {}; tr.forEach(function (s) { adlar[s.id] = s; });
      var oklar = (c.satirlar || []).filter(function (s) { return s.tip === 'ok'; });
      var iki = tr.length === 2 && oklar.every(function (o) { return adlar[o.kaynak] && adlar[o.varis]; }), t0 = t;
      if (iki) {
        var g = el('div', 'ctTar2'); f.appendChild(g); var sol = tr[0].id, kutu = {};
        tr.forEach(function (s, i) { var k = el('div', 'ctTarK', esc(s.ad) + '<small>' + esc(s.rol) + '</small>'); k.style.gridColumn = i === 0 ? '1' : '3'; kutu[s.id] = k; });
        g.appendChild(kutu[tr[0].id]);
        var orta = []; oklar.forEach(function (o, i) { var r = el('div', 'ctOkS' + (o.kaynak === sol ? '' : ' ctSola'), esc(o.etiket)); r.style.gridColumn = '2'; r.style.gridRow = String(i + 1); g.appendChild(r); orta.push(r); });
        g.appendChild(kutu[tr[1].id]);
        var satirSay = Math.max(1, oklar.length); kutu[tr[0].id].style.gridRow = '1 / span ' + satirSay; kutu[tr[1].id].style.gridRow = '1 / span ' + satirSay;
        (c.satirlar || []).forEach(function (s) {
          if (s.tip === 'taraf') { t0 = satirOlay(c, s, kutu[s.id], t0, kim); return; }
          var r = orta[oklar.indexOf(s)]; var ts = satirAni(c, s, t0, kim); t0 = ts;
          olay(r, c.bolum, ts, 0.9, 'yazi', { sol: s.kaynak !== sol }); if (s.id) kayit[s.id] = r;
        });
        return;
      }
      var ust = el('div', 'ctTar'); f.appendChild(ust); var alt = el('div'); f.appendChild(alt);
      (c.satirlar || []).forEach(function (s) {
        if (s.tip === 'taraf') { var k = el('div', 'ctTarK', esc(s.ad) + '<small>' + esc(s.rol) + '</small>'); ust.appendChild(k); t0 = satirOlay(c, s, k, t0, kim); return; }
        var ka = adlar[s.kaynak], va = adlar[s.varis];
        var r = el('div', 'ctOkG', '<span class="ctCip">' + esc(ka ? ka.ad : s.kaynak) + '</span><span class="ctOkS">' + esc(s.etiket) + '</span><span class="ctCip">' + esc(va ? va.ad : s.varis) + '</span>');
        alt.appendChild(r); t0 = satirOlay(c, s, r, t0, kim);
      });
    }
    function zamanKur(c, t, kim) {
      var f = cerceve(c, t, 'ctZamC'); var sat = c.satirlar || [];
      var olaylarZ = sat.filter(function (s) { return s.tip === 'olay'; }), n = Math.max(1, olaylarZ.length), sira = {};
      olaylarZ.forEach(function (s, i) { sira[s.id] = i; });
      var g = el('div', 'ctZam'); g.style.setProperty('--n', n); f.appendChild(g);
      var cz = el('div', 'ctZc'); cz.style.gridRow = '2'; g.appendChild(cz); olay(cz, c.bolum, t, 0.8, 'yazi');
      var sonrakiSatir = 5, t0 = t;
      sat.forEach(function (s) {
        if (s.tip === 'olay') {
          var i = sira[s.id] + 1;
          var tt = el('div', 'ctZt', esc(s.tarih || '')); tt.style.gridColumn = i; tt.style.gridRow = '1'; g.appendChild(tt);
          var nk = el('div', 'ctZn'); nk.style.gridColumn = i; nk.style.gridRow = '3'; g.appendChild(nk);
          var mm = el('div', 'ctZm', esc(s.metin || '')); mm.style.gridColumn = i; mm.style.gridRow = '4'; g.appendChild(mm);
          var ts = satirAni(c, s, t0, kim); t0 = ts;
          olay(nk, c.bolum, ts, 0.3, 'goster'); olay(tt, c.bolum, ts, 0.6, 'yazi'); olay(mm, c.bolum, ts + 0.2, Math.min(1.5, (s.metin || '').length * 0.04 + 0.3), 'yazi');
          if (s.id) kayit[s.id] = mm; return;
        }
        if (s.tip === 'baslangic') {
          var bi = (sira[s.olay] != null ? sira[s.olay] : 0) + 1;
          var bb = el('div', 'ctZb', '↳ ' + esc(s.metin || '')); bb.style.gridColumn = bi; bb.style.gridRow = String(sonrakiSatir++); g.appendChild(bb);
          t0 = satirOlay(c, s, bb, t0, kim); return;
        }
        // süre: bas → bit (yoksa sağa açık)
        var a = (sira[s.bas] != null ? sira[s.bas] : 0), b = s.bit != null && sira[s.bit] != null ? sira[s.bit] : null;
        var bas = Math.min(a, b == null ? a : b), bit = b == null ? n - 1 : Math.max(a, b), span = bit - bas + 1;
        var ss = el('div', 'ctZs' + (b == null ? ' ctAcik' : ''), esc(s.metin || '') + (b == null ? ' →' : ''));
        // çakışmayan süreler aynı satırda yan yana (45 gün · 45 gün)
        var zr = null; (g.__sureSat || (g.__sureSat = [])).some(function (r) { if (r.bit <= bas || r.bas >= bit) { zr = r; return true; } return false; });
        if (zr && zr.son === sonrakiSatir - 1) { zr.bas = Math.min(zr.bas, bas); zr.bit = Math.max(zr.bit, bit); } else { zr = { satir: sonrakiSatir++, bas: bas, bit: bit }; g.__sureSat.push(zr); } zr.son = zr.satir;
        ss.style.gridColumn = (bas + 1) + ' / span ' + span; ss.style.gridRow = String(zr.satir);
        ss.style.setProperty('--sl', (50 / span) + '%'); ss.style.setProperty('--sr', b == null ? '0%' : (50 / span) + '%');
        ss.style.paddingLeft = (50 / span) + '%'; ss.style.paddingRight = b == null ? '0' : (50 / span) + '%';   /* yazı parantezin ortasında */
        g.appendChild(ss); t0 = satirOlay(c, s, ss, t0, kim);
      });
    }
    return { sahneler: sahneler, olaylar: olaylar };
  }

  /* ---------------------------------------------------------------- işaret geometrisi (svg) */
  function goreli(e, kap) { var a = e.getBoundingClientRect(), b = kap.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  function satirKutulari(e, kap) {      // metnin satır satır kutuları (üstünü çizme ve fosfor için)
    var b = kap.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e);
    var L = Array.prototype.slice.call(r.getClientRects()).filter(function (q) { return q.width > 2 && q.height > 2; });
    var bir = []; L.forEach(function (q) { var son = bir[bir.length - 1]; if (son && Math.abs(son.top - q.top) < q.height * 0.5) { son.right = Math.max(son.right, q.right); son.left = Math.min(son.left, q.left); son.bottom = Math.max(son.bottom, q.bottom); } else bir.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom, height: q.height }); });
    if (!bir.length) { var g = goreli(e, kap); return [{ x: g.x, y: g.y, w: g.w, h: g.h }]; }
    return bir.map(function (q) { return { x: q.left - b.left, y: q.top - b.top, w: q.right - q.left, h: q.bottom - q.top }; });
  }
  function isaretCiz(s, o) {
    var ns = 'http://www.w3.org/2000/svg', g = goreli(o.hedef, s.e), d = '', renk = 'var(--kirmizi)', gen = 4, opak = 1;
    if (o.isaret === 'halka') {
      // yazıysa halka satır kutusunun değil yazının çevresine (tam genişlik kutu soldaki rakamı kesiyordu); tahtadan taşmaz
      if (!(o.hedef.classList && o.hedef.classList.contains('ctR'))) {
        var ks = satirKutulari(o.hedef, s.e), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        ks.forEach(function (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x + q.w); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); });
        if (ks.length) g = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      }
      // 11.12: elips yazının KÖŞELERİNİ de içine alır ((w/2/rx)² + (h/2/ry)² < 1); tahtaya sığmıyorsa kutu çizilir
      var W = s.e.clientWidth || 9999, cx = g.x + g.w / 2, cy = g.y + g.h / 2, rx = g.w / 2 * 1.25 + 6, ry = g.h / 2 * 1.7 + 4;
      if (g.w > W * 0.55 || rx > cx - 4 || rx > W - 4 - cx) {
        // geniş hedef: elips köşede rakamı keser -> el çizimi yuvarlak köşeli kutu (tahtanın içinde kalır)
        var satir = o.hedef.classList && o.hedef.classList.contains('ctR'), px = satir ? 3 : 8, py = satir ? 0 : 6;   // tablo satırı: komşu satıra değmesin
        var L = Math.max(3, g.x - px), R = Math.min(W - 3, g.x + g.w + px), U = g.y - py, A = g.y + g.h + py, r = Math.min(12, (A - U) / 2);
        d = 'M ' + (L + r + 6) + ' ' + (U - 1) + ' L ' + (R - r) + ' ' + U + ' Q ' + R + ' ' + U + ', ' + R + ' ' + (U + r) + ' L ' + (R + 1) + ' ' + (A - r) + ' Q ' + R + ' ' + A + ', ' + (R - r) + ' ' + A
          + ' L ' + (L + r) + ' ' + (A + 1) + ' Q ' + L + ' ' + A + ', ' + L + ' ' + (A - r) + ' L ' + (L - 1) + ' ' + (U + r) + ' Q ' + L + ' ' + U + ', ' + (L + r) + ' ' + U + ' L ' + (L + r + 22) + ' ' + (U + 2);
      } else
      d = 'M ' + (cx + rx) + ' ' + cy + ' C ' + (cx + rx) + ' ' + (cy - ry * 1.1) + ', ' + (cx - rx * 1.05) + ' ' + (cy - ry * 1.05) + ', ' + (cx - rx) + ' ' + cy + ' C ' + (cx - rx) + ' ' + (cy + ry * 1.1) + ', ' + (cx + rx * 1.1) + ' ' + (cy + ry) + ', ' + (cx + rx * 0.95) + ' ' + (cy - ry * 0.3);
      renk = o.dogru ? 'var(--yesil)' : 'var(--ct-turuncu)'; gen = 3.5;
    } else if (o.isaret === 'x') {
      d = 'M ' + (g.x - 4) + ' ' + (g.y - 2) + ' L ' + (g.x + g.w + 4) + ' ' + (g.y + g.h + 2) + ' M ' + (g.x - 4) + ' ' + (g.y + g.h + 2) + ' L ' + (g.x + g.w + 4) + ' ' + (g.y - 2); gen = 5;
    } else if (o.isaret === 'ustunu_ciz') {
      // 21.12 (dış denetim s.5, Cem "yap"): 4 px opak çizgi "420.000"ı "120.000" gibi okutuyordu; ince + yarı saydam + biraz yukarıda (0,55 → 0,42: el yazısı 4ün yatay çubuğunu örtmesin), rakam okunur kalır
      satirKutulari(o.hedef, s.e).forEach(function (q) { var y = q.y + q.h * 0.42; d += 'M ' + (q.x - 3) + ' ' + y + ' L ' + (q.x + q.w + 3) + ' ' + (y - 2) + ' '; }); gen = 2.5; opak = 0.7;
    } else if (o.isaret === 'vurgu') {
      var kut = satirKutulari(o.hedef, s.e); kut.forEach(function (q) { var y = q.y + q.h / 2; d += 'M ' + q.x + ' ' + y + ' L ' + (q.x + q.w) + ' ' + y + ' '; });
      renk = 'var(--ct-turuncu)'; gen = Math.max(14, (kut[0] ? kut[0].h : 20) * 0.95); opak = 0.33;
    } else if (o.isaret === 'ok') {
      // hedef bir tablo satırıysa ok satırın kenarına değil, ilk hücredeki yazının sonuna gelir
      var hy = o.hedef.classList && o.hedef.classList.contains('ctR') && o.hedef.firstElementChild ? satirKutulari(o.hedef.firstElementChild, s.e)[0] : null;
      if (hy) g = hy;
      var k = goreli(o.kaynak, s.e), sx = k.x + k.w + 8, sy = k.y + k.h / 2, tx = g.x + g.w + 10, ty = g.y + g.h / 2;
      if (tx > s.e.clientWidth - 10) { tx = g.x + g.w / 2; ty = g.y + g.h + 4; }
      if (sx > s.e.clientWidth - 30) { sx = k.x + k.w / 2; sy = k.y - 4; }
      var c1x = Math.max(sx, tx) + 40, c1y = sy, c2x = Math.max(sx, tx) + 40, c2y = ty;
      if (c1x > s.e.clientWidth - 6) { c1x = c2x = s.e.clientWidth - 6; }
      var ang = Math.atan2(ty - c2y, tx - c2x), L = 13;
      d = 'M ' + sx + ' ' + sy + ' C ' + c1x + ' ' + c1y + ', ' + c2x + ' ' + c2y + ', ' + tx + ' ' + ty +
        ' M ' + tx + ' ' + ty + ' L ' + (tx - L * Math.cos(ang - 0.45)) + ' ' + (ty - L * Math.sin(ang - 0.45)) +
        ' M ' + tx + ' ' + ty + ' L ' + (tx - L * Math.cos(ang + 0.45)) + ' ' + (ty - L * Math.sin(ang + 0.45));
      renk = 'var(--metin)'; gen = 3;
    } else if (o.isaret === 'bag') {
      // şema oku: kutudan kutuya, hafif kavisli el çizgisi; kes:true ise ortasında kırmızı ✕ ("girmez")
      var q = goreli(o.kaynak, s.e), sx2, sy2, tx2, ty2;
      // önce yan (kökten sağa açılan dallar kutuları kesmesin), sonra alt
      if (g.x >= q.x + q.w - 2) { sx2 = q.x + q.w + 3; sy2 = q.y + q.h / 2; tx2 = g.x - 5; ty2 = g.y + g.h / 2; }
      else if (g.x + g.w <= q.x + 2) { sx2 = q.x - 3; sy2 = q.y + q.h / 2; tx2 = g.x + g.w + 5; ty2 = g.y + g.h / 2; }
      else if (g.y >= q.y + q.h - 2) { sx2 = tx2 = Math.min(q.x + q.w / 2, g.x + g.w / 2); sy2 = q.y + q.h + 3; ty2 = g.y - 4; var dik = true; }
      else { sx2 = q.x + q.w / 2; sy2 = q.y - 3; tx2 = g.x + g.w / 2; ty2 = g.y + g.h + 4; }
      var mx2 = (sx2 + tx2) / 2 + (ty2 - sy2) * 0.08, my2 = (sy2 + ty2) / 2 - (tx2 - sx2) * 0.08;
      var an2 = Math.atan2(ty2 - my2, tx2 - mx2), L2 = 11;
      d = 'M ' + sx2 + ' ' + sy2 + ' Q ' + mx2 + ' ' + my2 + ', ' + tx2 + ' ' + ty2 +
        ' M ' + tx2 + ' ' + ty2 + ' L ' + (tx2 - L2 * Math.cos(an2 - 0.45)) + ' ' + (ty2 - L2 * Math.sin(an2 - 0.45)) +
        ' M ' + tx2 + ' ' + ty2 + ' L ' + (tx2 - L2 * Math.cos(an2 + 0.45)) + ' ' + (ty2 - L2 * Math.sin(an2 + 0.45));
      renk = 'var(--metin)'; gen = 2.6;
      if (o.kes) { var ox = (sx2 + 2 * mx2 + tx2) / 4, oy = (sy2 + 2 * my2 + ty2) / 4; d += ' M ' + (ox - 9) + ' ' + (oy - 9) + ' L ' + (ox + 9) + ' ' + (oy + 9) + ' M ' + (ox - 9) + ' ' + (oy + 9) + ' L ' + (ox + 9) + ' ' + (oy - 9); renk = 'var(--kirmizi)'; gen = 3; }
      // alt alta dizilen okta (telefon) yazı oku ve ✕'i örtmesin: çizginin sağına
      if (dik && o.notEl) { var nb = goreli(o.notEl, s.e); o.notEl.style.paddingLeft = Math.max(0, Math.round(mx2 + 18 - nb.x)) + 'px'; }
    }
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('stroke', renk); p.setAttribute('stroke-width', gen);
    if (opak < 1) p.setAttribute('stroke-opacity', opak);
    p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1';
    s.svg.appendChild(p); o.e = p;
  }
  function geometri(s) {
    if (s.geo) return;
    s.svg.innerHTML = ''; s.svg.setAttribute('width', s.e.scrollWidth); s.svg.setAttribute('height', s.e.scrollHeight);
    s.isaretler.forEach(function (o) { try { isaretCiz(s, o); } catch (e) { o.e = null; } });
    s.olaylar.forEach(function (o) { if (o.e && o.tip === 'yazi') o.g = goreli(o.e, s.e); });
    s.geo = true;
  }

  /* ---------------------------------------------------------------- oynatıcı */
  /* 11.12 (SGS göz B, ses oturumu): resmî cevabı gösteren halka tuzak turuncusuyla AYNI renkteydi; öğrenci doğru cevabı tuzak
     sanabilirdi (Cem: cevap şıkkına "tuzak" denmez). Halka doğru şıkkı gösteriyorsa YEŞİL çizilir; tuzak, vurgu ve öteki halkalar
     turuncu kalır. Ders c.dogru:true/false ile açıkça söyleyebilir; yoksa hedef yazı doğru şıkla karşılaştırılır: şıktaki bütün
     sayılar hedefte geçmeli, sayısı olmayan şıkta 4+ harfli sözcüklerin en az yarısı (ilk 4 harfiyle) hedefte bulunmalı. */
  function dogruSikMi(metin, s) {
    if (!s || !s.siklar || !s.dogru) return false;
    var norm = function (x) { return String(x || '').toLocaleLowerCase('tr').replace(/\u20ba|tl\b/g, ' '); };
    var sik = norm(s.siklar[s.dogru]), hed = norm(metin);
    var say = function (x) { return x.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) || []; };
    var hs = say(hed), ss = say(sik);
    var kok = function (x) { return (x.match(/[a-zçğıöşü]{4,}/g) || []).map(function (w) { return w.slice(0, 4); }); };
    var hk = kok(hed), sk = kok(sik), tut = sk.filter(function (w) { return hk.indexOf(w) >= 0; }).length;
    if (ss.length) return ss.every(function (n) { return hs.indexOf(n) >= 0; }) && (!sk.length || tut === sk.length);
    return sk.length > 0 && tut * 2 >= sk.length;
  }
  /* 11.12 (Cem: "hangi şıkkı seçtiyse ve o yanlış ise tek onu ona ayrıntılı, sen böyle anlamışsın, böyle olacak diye anlatalım"):
     ders.yanlis = { "<harf>": { ses, cizim } } doğru şık dışındaki her şık için. Öğrencinin seçtiği şık YANLIŞSA coz'dan sonra, kapx'ten
     önce yalnız o harfin bölümü çalar (kendi sesi <ad>__yanlis-<harf>.mp3 + hizalaması, kendi sahnesi). Doğru cevapta, "Bilmiyorum"da
     ve cevapsız açılışta hiç şık bölümü çalmaz. Bölümün sesi/hizalaması inmezse bölüm sessizce atlanır, ders yine oynar. */
  /* 16.12 Cem ("rakipler çizimle anlatıyor", "evet çizimliyi kur"): yazılı çözüm madde listesi DEĞİL; şıkkın tahta dersinin
     son karesi, durağan çizim olarak cevabın altında durur (el yazısı, üstü çizili yanlış adım, ✕, doğru sonucun yeşil halkası).
     Kaynak aynı onaylı ders (ders.yanlis.<harf>.cizim); ses ve bekleme yok. Kapalı "öbür şıklar" açılınca çizilir. */
  function durgunKur(y, s) {
    var kutu = el('div', 'ctDurgun'), H = { y: { s: '', map: [], st: [], son: 0, imlec: 0, sonT: 0 } }, eski = api.eksik;
    var cz = ((y && y.cizim) || []).map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.bolum = 'y'; return o; });
    api.eksik = []; var yap; try { yap = kur({ cizim: cz }, H); } finally { api.eksik = eski; }
    var S = yap.sahneler.filter(function (x) { return x.olaylar.length; });
    S.forEach(function (sh) { sh.e.classList.add('acik'); kutu.appendChild(sh.e); sh.isaretler.forEach(function (o) { if (o.isaret === 'halka') o.dogru = o.dogruAcik != null ? !!o.dogruAcik : dogruSikMi(o.hedef.textContent, s); }); });
    function goster() {
      S.forEach(function (sh) {
        sh.geo = false; geometri(sh); if (sh.kalem) sh.kalem.style.display = 'none';
        sh.olaylar.forEach(function (o) {
          if (!o.e) return;
          if (o.tip === 'isaret' || o.tip === 'cizgi') { o.e.style.strokeDashoffset = '0'; o.e.style.visibility = 'visible'; return; }
          o.e.style.visibility = 'visible'; o.e.style.clipPath = 'none'; if (o.tip === 'goster') o.e.style.opacity = '1';
        });
      });
    }
    var son = -1;
    function dene(n) {   // yerleşim (genişlik) olmadan çizgi konumu ölçülemez: görünür olunca çiz, genişlik değişince yeniden
      if (!kutu.isConnected) { if (n < 40) setTimeout(function () { dene(n + 1); }, 150); return; }
      var w = kutu.clientWidth; if (!w) { if (n < 40) setTimeout(function () { dene(n + 1); }, 150); return; }
      if (w !== son) { son = w; goster(); }
    }
    kutu.__ciz = function () { son = -1; dene(0); };
    window.addEventListener('resize', function () { if (kutu.isConnected && kutu.clientWidth && kutu.clientWidth !== son) { son = kutu.clientWidth; goster(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { son = -1; dene(0); });
    dene(0);
    return S.length ? kutu : null;
  }
  /* 21.12 (dış denetim raporu s.5 "Seçtiğin A" + Cem "yapalım"): şık tahtalarının yazısı öğrenciye hitap eder ("Seçtiğin: A) …",
     "Senin yolun", "Senin faaliyet kârın"). Öğrenci o şıkkı SEÇMEDİYSE (doğru cevap, "Bilmiyorum", başka yanlış) aynı tahta
     "X şıkkı nasıl bulunur?" diliyle gösterilir; yalnız ekran yazısı değişir, ders verisi, "ifade" (ses hizası) ve ses aynı kalır.
     21.12 ölçümü (tahta/*.json, 18 ders): 6 derste 20 hitap alanı; hepsi aşağıdaki kalıplara giriyor. 🚫 GÖRMEZ: listede olmayan
     hitap kalıbı (konsola "canlı tahta: hitap" yazılır, window.__canliTahta.hitap). */
  var HITAP = [
    [/Seçtiğin şık:\s*([A-E])/g, '$1 şıkkı'],
    [/Seçtiğin:\s*([A-E])\)\s*/g, '$1 şıkkı: '],
    [/Senin faaliyet giderleri toplamın/g, 'Bu yolda faaliyet giderleri toplamı'],
    [/Senin faaliyet kârın/g, 'Bu yolda faaliyet kârı'],
    [/senin sonucun/g, 'bu şıkkın sonucu'],
    [/Senin cevabın: ([A-E])/g, '$1 şıkkı'], [/Senin yolun/g, 'Bu şıkkın yolu'], [/senin yolun/g, 'bu şıkkın yolu'],
    [/senin kaydın/g, 'bu şıktaki kayıt'], [/senin hesabın/g, 'bu şıktaki hesap']
  ];
  function hitapsiz(y, x) {
    if (!y || !Array.isArray(y.cizim)) return y;
    function don(o, ad) {
      if (typeof o === 'string') {
        if (ad === 'ifade') return o;
        var t = o; HITAP.forEach(function (r) { t = t.replace(r[0], r[1]); });
        if (/(^|[^a-zçğıöşü])([Ss]enin|[Ss]eçtiğin)([^a-zçğıöşü]|$)/.test(t)) { (api.hitap = api.hitap || []).push(x + ': ' + t.slice(0, 60)); if (window.console) console.warn('canlı tahta: hitap kalıbı listede yok', x, t.slice(0, 60)); }
        return t;
      }
      if (Array.isArray(o)) return o.map(function (v) { return don(v, ad); });
      if (o && typeof o === 'object') { var n = {}; for (var k in o) n[k] = don(o[k], k); return n; }
      return o;
    }
    var y2 = {}; for (var k in y) y2[k] = y[k]; y2.cizim = don(y.cizim, 'cizim'); return y2;
  }
  function yaziKur(ders, s, h) {
    var Y = (ders && ders.yanlis) || {}, harfler = Object.keys(Y).filter(function (x) { return /^[A-E]$/.test(x) && x !== (s && s.dogru); }).sort();
    if (!harfler.length) return null;
    var dg = (s && s.dogru) || '', d = el('div', 'ctYazi');
    if (!(h && Y[h])) h = '';   // doğru cevap / "Bilmiyorum" / cevapsız: hiçbir şık öğrencinin değil
    d.appendChild(el('h4', null, h ? '✍️ Çözüm tahtası · doğru cevap ' + esc(dg) : '✍️ Öbür şıklar nasıl bulunur? · doğru cevap ' + esc(dg)));
    if (!(h && Y[h])) { var t = String(ders.kapx || '').replace(/^\s*Toparlayalım\.\s*/, '').replace(/\s*Şimdi sıra sende[\s\S]*$/, '').trim(); if (t) d.appendChild(el('div', 'ctYzA', '💡 <b>Akılda tut:</b> ' + esc(t))); }
    /* 16.12 Cem ("alt alta gelmesin, basınca direkt geçsin; YouTube/Netflix/Amazon nasıl yapıyorsa"): şık tahtaları yatay
       kaydırmalı şerit. Harf düğmesine basınca o tahtaya kayar; parmakla sağa-sola çekilir; kenarlarda ‹ › okları.
       Alt alta dizi ve ayrı Önceki/Sonraki satırı yok. Şeridin yüksekliği o anki tahtanın boyuna uyar. */
    var sira = h && Y[h] ? [h].concat(harfler.filter(function (x) { return x !== h; })) : harfler;
    var sek = el('div', 'ctSek'), kap = el('div', 'ctSeritK'), serit = el('div', 'ctSerit'), ray = el('div', 'ctRay'), slayt = [], ak = -1;
    sira.forEach(function (x, i) {
      var b = el('button', 'ctSekB', esc(x) + (x === h ? ' <small>senin</small>' : '')); b.type = 'button';
      b.setAttribute('aria-label', x + ' şıkkının çözüm tahtası'); b.addEventListener('click', function () { git(i); }); sek.appendChild(b);
      var sl = el('div', 'ctSlayt'); sl.appendChild(durgunKur(x === h ? Y[x] : hitapsiz(Y[x], x), s) || el('div', 'ctDurgun')); ray.appendChild(sl); slayt.push(sl);
    });
    var okS = el('button', 'ctOkB ctOkSol', '‹'), okG = el('button', 'ctOkB ctOkSag', '›'); okS.type = okG.type = 'button';
    okS.setAttribute('aria-label', 'Önceki şık'); okG.setAttribute('aria-label', 'Sonraki şık');
    okS.addEventListener('click', function () { git(ak - 1); }); okG.addEventListener('click', function () { git(ak + 1); });
    serit.appendChild(ray); kap.appendChild(serit); var okK = el('span', 'ctOkK'); okK.appendChild(okS); okK.appendChild(okG); sek.appendChild(okK);   // oklar harf düğmelerinin sağ ucunda, tahtanın yazısını örtmez
    function boyla() { var sl = slayt[ak]; if (sl && sl.offsetHeight) serit.style.height = sl.offsetHeight + 'px'; }
    function isaretle(i) {
      if (i === ak) { boyla(); return; } ak = i;
      Array.prototype.forEach.call(sek.children, function (b, j) { b.classList.toggle('acik', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      okS.disabled = i === 0; okG.disabled = i === sira.length - 1; boyla();
    }
    function git(i) { if (i < 0 || i >= sira.length) i = ak; ray.style.transition = ''; ray.style.transform = 'translateX(' + (-100 * i) + '%)'; isaretle(i);
      // güvence: tarayıcı kareyi geciktirirse (arka plan, düşük pil) geçiş yarıda kalmasın
      clearTimeout(git.z); git.z = setTimeout(function () { [ray, serit].forEach(function (e) { if (e.getAnimations) e.getAnimations().forEach(function (a) { try { a.finish(); } catch (_) {} }); }); boyla(); }, 520); }
    // parmakla çekme: ray parmağı izler, bırakınca en yakın tahtaya oturur (dikey kaydırmaya karışmaz)
    var tx = null, ty = null, yatay = null, gen = 1;
    serit.addEventListener('touchstart', function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; yatay = null; gen = serit.clientWidth || 1; }, { passive: true });
    serit.addEventListener('touchmove', function (e) {
      if (tx == null) return; var t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
      if (yatay == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) yatay = Math.abs(dx) > Math.abs(dy);
      if (!yatay) return; e.preventDefault();
      if ((ak === 0 && dx > 0) || (ak === sira.length - 1 && dx < 0)) dx = dx / 3;
      ray.style.transition = 'none'; ray.style.transform = 'translateX(calc(' + (-100 * ak) + '% + ' + dx + 'px))';
    }, { passive: false });
    serit.addEventListener('touchend', function (e) {
      if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (!yatay) return; git(Math.abs(dx) > gen * 0.18 ? ak + (dx < 0 ? 1 : -1) : ak);
    });
    window.addEventListener('resize', function () { if (serit.isConnected) boyla(); });
    [60, 400, 1200, 2500].forEach(function (t) { setTimeout(boyla, t); });
    /* 21.12 (rapor s.5/s.16): doğru cevapta ve "Bilmiyorum"da şık tahtaları KAPALI başlar; öğrenci ilk bakışta yanlış
       bir şıkkın hesabını kendi yolu sanmasın. Düğmeye basınca açılır (gizliyken çizgi ölçülemediği için açılınca yeniden çizilir). */
    var sar = d;
    if (!h) {
      sar = el('div', 'ctYzKapali'); sar.hidden = true;
      var ac = el('button', 'ctYzAc', 'Şıkların nasıl bulunduğunu göster (' + sira.join(', ') + ')'); ac.type = 'button'; ac.setAttribute('aria-expanded', 'false');
      ac.addEventListener('click', function () {
        sar.hidden = !sar.hidden; ac.setAttribute('aria-expanded', sar.hidden ? 'false' : 'true');
        ac.textContent = sar.hidden ? 'Şıkların nasıl bulunduğunu göster (' + sira.join(', ') + ')' : 'Şıkların çözümünü gizle';
        if (!sar.hidden) { slayt.forEach(function (sl) { var k = sl.firstChild; if (k && k.__ciz) k.__ciz(); }); git(ak < 0 ? 0 : ak); setTimeout(boyla, 60); }
      });
      d.appendChild(ac); d.appendChild(sar);
    }
    if (sira.length > 1) sar.appendChild(sek);
    sar.appendChild(kap);
    git(0);
    if (s && s.konu) d.appendChild(el('div', 'ctYzKonu', '📌 Konu: ' + esc(s.konu)));
    return d;
  }
  function secilenYanlis(k, s) { var b = k && k.querySelector('.sik.yanlis'), h = b ? b.dataset.h : ''; return h && s && h !== s.dogru && /^[A-E]$/.test(h) ? h : ''; }
  function yanlisHazirla(ad, ders, h) {
    var y = h && ders && ders.yanlis && ders.yanlis[h];
    if (!y || !Array.isArray(y.cizim) || !y.cizim.length) return Promise.resolve(null);
    var b = 'yanlis-' + h;
    return Promise.all([getJson(KOK + ad + '__' + b + '-hizalama.json'), var_mi(KOK + ad + '__' + b + '.mp3')])
      .then(function (x) { hizalamaKur(x[0]); return { b: b, h: h, hiz: x[0], sn: hizalamaKur(x[0]).son }; })
      .catch(function (e) { if (window.console) console.warn('canlı tahta: ' + b + ' bölümü inmedi, atlandı', e && e.message); return null; });
  }
  function yanlisEkle(ders, hiz, yan) {   // seçilen yanlış şık bölümünü coz ile kapx arasına koyar (ders ve hiz kopyalanır, asılları değişmez)
    var sira = BOLUMLER.slice(); if (!yan) return { ders: ders, hiz: hiz, sira: sira };
    // 15.12 Cem: "o niye yanlış yapmış diye anlatalım" → önce seçilen şıkkın bölümü. 20.12 Cem "evet çözüm çalsın": ardından çözüm (coz) kendiliğinden.
    var h2 = {}; Object.keys(hiz).forEach(function (k) { h2[k] = hiz[k]; }); h2[yan.b] = yan.hiz;
    // 24.12 Cem (SGS): 'önce soruyu çözüp en son onun verdiği cevaba baksak' → ders.yanlis_sonda ise çözüm önce, seçilen şık en sonda. Alan yoksa eski sıra.
    var sonda = !!ders.yanlis_sonda; sira = (sonda ? ['coz', yan.b] : [yan.b, 'coz']).filter(function (b) { return h2[b]; });
    var ek = ders.yanlis[yan.h].cizim.map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.bolum = yan.b; return o; });
    if (ek[0].tur !== 'temizle') ek.unshift({ tur: 'temizle', bolum: yan.b, ifade: ek[0].ifade, sahne: 'Senin seçimin: ' + yan.h });
    var czc = (ders.cizim || []).filter(function (c) { return c.bolum === 'coz'; });   // 20.12: çözüm yeni sahnede açılır (eski çizimli derste temizle yoksa eklenir)
    if (czc.length && czc[0].tur !== 'temizle') czc.unshift({ tur: 'temizle', bolum: 'coz', ifade: czc[0].ifade, sahne: 'Çözüm' });
    var cz = sonda ? czc.concat(ek) : ek.concat(czc);   // oku/kapx bu kısa derste yok; sonda "Konunun tamamı" düğmesi baştan açar
    var d2 = {}; for (var k2 in ders) d2[k2] = ders[k2]; d2.cizim = cz;
    return { ders: d2, hiz: h2, sira: sira };
  }
  /* 20.12 Cem ("ekrandan rahat çıkabiliyorlar"): telefonun / tarayıcının GERİ tuşu açık pencereyi kapatır, sayfadan çıkarmaz
     (Netflix/YouTube oynatıcısı gibi). Açılışta geçmişe bir adım eklenir; ✕ / Esc ile kapanınca o adım geri alınır.
     Arka arkaya açılan pencerede (ör. "Konunun tamamı") geri alma bitmeden yeni adım eklenmez (__ttGeriBekle). */
  function geriBagla(kapatFn) {
    var W = window, acik = true, itildi = false;
    if (!W.__ttGeriDin) { W.__ttGeriDin = 1; W.addEventListener('popstate', function () { W.__ttGeriBekle = false; }); }
    function pop() { if (!acik) return; acik = false; itildi = false; W.removeEventListener('popstate', pop); kapatFn(); }
    (function it() { if (!acik) return; if (W.__ttGeriBekle) return setTimeout(it, 40); try { history.pushState({ ttKat: 1 }, ''); itildi = true; W.addEventListener('popstate', pop); } catch (e) {} })();
    return function birak() {
      if (!acik) return; acik = false; W.removeEventListener('popstate', pop);
      if (itildi) { itildi = false; W.__ttGeriBekle = true; try { history.back(); } catch (e) { W.__ttGeriBekle = false; } setTimeout(function () { W.__ttGeriBekle = false; }, 1500); }
    };
  }
  var HIZLAR = [0.5, 0.75, 1, 1.25, 1.5, 2];
  function hizYaz(h) { return String(h).replace('.', ',') + '×'; }
  /* 25.12 Cem ("Netflix gibi"): ders kaldığı saniyeden açılır. ct_yer = { ders: [saniye, toplam, zaman] }, yalnız bu cihazda, en yeni 600 ders (26.12: Staja Giriş'te bir konu 14 bölüme kadar çıkıyor).
     Bitince saniye = toplam yazılır (kartlarda çizgi dolu görünür) ve sonraki açılış baştan başlar. GÖRMEZ: öteki cihaz. */
  function yerOku(k) { try { return (JSON.parse(localStorage.getItem('ct_yer') || '{}') || {})[k] || null; } catch (e) { return null; } }
  function yerYaz(k, t, top) {
    try {
      var o = JSON.parse(localStorage.getItem('ct_yer') || '{}') || {}; o[k] = [Math.round(t), Math.round(top), Date.now()];
      var kl = Object.keys(o); if (kl.length > 600) kl.sort(function (a, b) { return o[a][2] - o[b][2]; }).slice(0, kl.length - 600).forEach(function (x) { delete o[x]; });
      localStorage.setItem('ct_yer', JSON.stringify(o));
    } catch (e) {}
  }
  function oynaticiAc(ad, ders, hiz, konu, kapaninca, soruN, yan, ayar) {
    stilKoy(); var ders0 = ders, hiz0 = hiz;
    var SUS = !!(ayar && ayar.sus), HIZ = (ayar && ayar.hiz) || (SUS ? 0.5 : 1);   // sessiz: ses kapalı + 0,5× · sesli: 1×
    var SESYOL = (ayar && ayar.ses) || null;   // üye dersi: bölüm → imzalı ses adresi (uyeAc)
    var ek = yanlisEkle(ders, hiz, yan); ders = ek.ders; hiz = ek.hiz;
    var H = {}, BOL = ek.sira.filter(function (b) { return hiz[b]; });
    BOL.forEach(function (b) { H[b] = hizalamaKur(hiz[b]); });
    ders.__ad = ad; api.eksik = [];
    var yap = kur(ders, H), S = yap.sahneler.filter(function (s, i) { return i === 0 || s.olaylar.length; });
    S.forEach(function (s, i) { s.no = i + 1; });
    S.forEach(function (sh) { sh.isaretler.forEach(function (o) { if (o.isaret === 'halka') o.dogru = o.dogruAcik != null ? !!o.dogruAcik : dogruSikMi(o.hedef.textContent, soruN); }); });
    var DUR = {}, OFS = {}; BOL.forEach(function (b) { DUR[b] = H[b].son + 0.15; });
    function ofsHesapla() { var o = 0; BOL.forEach(function (b) { OFS[b] = o; o += DUR[b]; }); return o; }
    var TOPLAM = ofsHesapla();
    function T(o) { return (OFS[o.b] || 0) + o.lt; }
    if (api.eksik.length && window.console) console.warn('canlı tahta: hizalamada bulunamayan ifade', api.eksik);

    var perde = el('div', 'ctPerde'); perde.setAttribute('role', 'dialog'); perde.setAttribute('aria-modal', 'true'); perde.setAttribute('aria-label', 'Canlı tahta');
    var kutu = el('div', 'ctKutu'); perde.appendChild(kutu);
    var ust = el('div', 'ctUst', '<div class="ctBaslik">🎬 ' + esc(ders.ad || 'Canlı tahta') + '<small>' + esc(konu || '') + '</small></div><span class="ctNo">Sahne 1/' + S.length + '</span><button type="button" class="ctKapat" aria-label="Kapat" title="Kapat">✕</button>');
    var tahta = el('div', 'ctTahta'), kaydir = el('div', 'ctKaydir'); tahta.appendChild(kaydir);
    S.forEach(function (s) { kaydir.appendChild(s.e); });
    var alt = el('div', 'ctAlt', '<button type="button" class="ctOnc" aria-label="Önceki sahne" title="Önceki sahne">⏮</button><button type="button" class="ctGeri" aria-label="10 saniye geri" title="10 sn geri">↺10</button>' +
      '<button type="button" class="ctOyn" aria-label="Oynat">▶</button><input type="range" min="0" step="0.1" value="0" aria-label="Ders ilerlemesi"><span class="ctSure">0:00</span>' +
      '<button type="button" class="ctSs"></button><button type="button" class="ctHz" aria-label="Oynatma hızı" title="Hız"></button>');
    kutu.appendChild(ust); kutu.appendChild(tahta); kutu.appendChild(alt);
    var basla = el('button', 'ctBasla', '▶ Dersi başlat'); basla.type = 'button'; tahta.appendChild(basla);
    var konuB = null;
    if (yan && !ders0.yanlis_sonda) {
      var ksn = 0; BOLUMLER.forEach(function (b) { if (hiz0[b]) ksn += hizalamaKur(hiz0[b]).son; });
      konuB = el('button', 'ctKonu', '▶ Konunun tamamı<small>sesli konu anlatımı · ' + Math.max(1, Math.round(ksn / 60)) + ' dk</small>'); konuB.type = 'button'; konuB.style.display = 'none'; tahta.appendChild(konuB);
      konuB.addEventListener('click', function () { kapat(); oynaticiAc(ad, ders0, hiz0, konu, kapaninca, soruN, null, { sus: SUS, hiz: HIZ, ses: SESYOL }); });
    }
    if (!konuB && ayar && ayar.sonra) {   // 24.12: konu anlatımı bölüm bölüm; bitince sıradaki bölüm
      konuB = el('button', 'ctKonu', '▶ ' + esc(ayar.sonra.ad) + '<small>' + esc(ayar.sonra.alt) + '</small>'); konuB.type = 'button'; konuB.style.display = 'none'; tahta.appendChild(konuB);
      konuB.addEventListener('click', function () { kapat(); ayar.sonra.fn(); });
    }
    var bSs = alt.querySelector('.ctSs'), bHz = alt.querySelector('.ctHz');
    function ayarYaz() { bSs.textContent = SUS ? '🔇' : '🔊'; bSs.setAttribute('aria-label', SUS ? 'Sesi aç' : 'Sesi kapat'); bSs.title = SUS ? 'Sesi aç' : 'Sesi kapat'; bHz.textContent = hizYaz(HIZ); }
    ayarYaz();
    var no = ust.querySelector('.ctNo'), bOyn = alt.querySelector('.ctOyn'), rng = alt.querySelector('input'), sure = alt.querySelector('.ctSure');
    rng.max = TOPLAM.toFixed(1);
    document.body.appendChild(perde);
    var geriBirak = geriBagla(function () { kapat(); });
    var eskiTasma = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';

    var SES = {}, cur = BOL[0], caliyor = false, bitti = false, kapandi = false, hataVar = false;
    BOL.forEach(function (b) {
      var a = new Audio(); a.preload = 'auto'; a.muted = SUS; a.defaultPlaybackRate = HIZ; a.playbackRate = HIZ; a.src = (SESYOL && SESYOL[b]) || (KOK + ad + '__' + b + '.mp3');
      a.addEventListener('loadedmetadata', function () { if (isFinite(a.duration) && a.duration > 0) { DUR[b] = Math.max(H[b].son + 0.15, a.duration); TOPLAM = ofsHesapla(); rng.max = TOPLAM.toFixed(1); } });
      a.addEventListener('ended', function () { if (b !== cur) return; var i = BOL.indexOf(b); if (i < BOL.length - 1) { cur = BOL[i + 1]; SES[cur].currentTime = 0; if (caliyor) cal(); } else { caliyor = false; bitti = true; yerYaz(YER, TOPLAM, TOPLAM); durumYaz(); if (ayar && ayar.bitince) ayar.bitince(); } });
      a.addEventListener('error', function () { if (kapandi) return; hataVar = true; kapat(); if (kapaninca) kapaninca('ses'); });
      SES[b] = a;
    });
    function an() { return (OFS[cur] || 0) + (SES[cur].currentTime || 0); }
    function ayarUygula() { BOL.forEach(function (b) { var a = SES[b]; a.muted = SUS; a.defaultPlaybackRate = HIZ; a.playbackRate = HIZ; }); }
    function cal() { ayarUygula(); var p = SES[cur].play(); caliyor = true; basla.style.display = 'none'; if (p && p.catch) p.catch(function () { caliyor = false; basla.style.display = ''; durumYaz(); }); durumYaz(); }
    function dur() { caliyor = false; BOL.forEach(function (b) { SES[b].pause(); }); durumYaz(); yerTut(); }
    var YER = ad + (yan ? '~' + yan.h : ''), yerSaat = 0;
    function yerTut() { if (kapandi || bitti) return; var t = an(); if (t >= 10) yerYaz(YER, t, TOPLAM); }
    function git(t) {
      t = Math.max(0, Math.min(TOPLAM - 0.05, t)); bitti = false;
      var b = BOL[0]; BOL.forEach(function (x) { if (t >= OFS[x]) b = x; });
      if (b !== cur) { SES[cur].pause(); cur = b; }
      var a = SES[cur], hedef = Math.max(0, t - OFS[cur]);
      try { a.currentTime = hedef; } catch (e) {}
      // barındırıcı parça (Range) vermiyorsa sarma tutmaz: sesi bir kez bütün indirip blob'dan sar
      if (Math.abs((a.currentTime || 0) - hedef) > 1 && !a.__blob) {
        a.__blob = 1; var bb = cur;
        fetch(a.src).then(function (r) { return r.blob(); }).then(function (bl) {
          if (kapandi) return; a.src = URL.createObjectURL(bl);
          a.addEventListener('loadedmetadata', function f() { a.removeEventListener('loadedmetadata', f); if (bb === cur) { try { a.currentTime = hedef; } catch (e) {} if (caliyor) a.play().catch(function () {}); } });
        }).catch(function () {});
      }
      if (caliyor) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
      ciz(t, true);
    }
    function durumYaz() { if (konuB) konuB.style.display = bitti && !caliyor ? '' : 'none'; bOyn.textContent = caliyor ? '⏸' : (bitti ? '↻' : '▶'); bOyn.setAttribute('aria-label', caliyor ? 'Durdur' : 'Oynat'); }

    /* --- t anının tahtası (tamamen t'ye bağlı: geri sarma tutarlı) --- */
    var aktif = null, hedefKay = 0;
    function sahneBul(t) { var s = S[0]; for (var i = 1; i < S.length; i++) if (t >= T(S[i])) s = S[i]; return s; }
    /* 26.12 Cem ('ilk 5 saniye boş geliyor'): ses başlayıp tahtaya ilk yazı gelene kadar soru metni görünür, ilk yazıyla kalkar. Soru metni yoksa (konu dersi) konu adı.
       İlk yazısı ilk sözle gelen derste hiç görünmez. */
    var COZ1 = S.filter(function (x) { return x.b === 'coz'; })[0] || null;   // doğru şıkta giriş cümlesinden sonraki çözüm sahnesi de boş açılmasın
    var ACILIS = null, acMetin = String((soruN && soruN.soru) || konu || '').trim();
    if (acMetin && S[0]) {
      ACILIS = el('div', 'ctAcilis', (soruN && soruN.soru ? '<b>Soru</b>' : '') + '<p></p>'); ACILIS.lastChild.textContent = acMetin;
      ACILIS.style.cssText = 'position:absolute;left:0;right:0;top:0;padding:18px 20px;box-sizing:border-box;pointer-events:none;visibility:hidden;font-family:inherit;line-height:1.45;font-size:' + (acMetin.length > 420 ? 14 : acMetin.length > 220 ? 16 : 19) + 'px';
      ACILIS.lastChild.style.cssText = 'margin:6px 0 0;white-space:pre-line'; S[0].e.appendChild(ACILIS);
    }
    function ciz(t, atla) {
      var s = sahneBul(t);
      if (s !== aktif) { if (aktif) aktif.e.classList.remove('acik'); s.e.classList.add('acik'); aktif = s; geometri(s); atla = true; }
      var enAlt = 0, kalem = null;
      s.olaylar.forEach(function (o) {
        var t0 = T(o), gor = t >= t0, p = o.d > 0 ? Math.min(1, Math.max(0, (t - t0) / o.d)) : 1;
        if (!o.e) return;
        if (o.tip === 'isaret') {
          o.e.style.strokeDashoffset = gor ? String(1 - p) : '1'; var vi = gor && p > 0.001 ? 'visible' : 'hidden'; if (o.e.style.visibility !== vi) o.e.style.visibility = vi;   // yuvarlak uç boş çizgide nokta bırakır
          if (o.salla) { var ts = (OFS[o.salla.b] || 0) + o.salla.lt, sallaniyor = t >= ts && t < ts + 0.35; if (sallaniyor !== !!o.hedef.__sall) { o.hedef.__sall = sallaniyor; o.hedef.classList.toggle('ctSall', sallaniyor); } }
          if (gor && o.hedef) { var gh = o.hedef.__g || (o.hedef.__g = goreli(o.hedef, s.e)); enAlt = Math.max(enAlt, gh.y + gh.h); }
          return;
        }
        if (o.tip === 'cizgi') { o.e.style.visibility = gor ? 'visible' : 'hidden'; o.e.style.strokeDashoffset = String(1 - p); return; }
        var v = gor ? 'visible' : 'hidden'; if (o.e.style.visibility !== v) o.e.style.visibility = v;
        if (o.tip === 'yazi') {
          var cp = !gor || p >= 1 ? 'none' : (o.sol ? 'inset(-12% -2% -12% ' + (100 - p * 100) + '%)' : 'inset(-12% ' + (100 - p * 100) + '% -12% -2%)');
          if (o.__cp !== cp) { o.e.style.clipPath = cp; o.__cp = cp; }
          if (gor && p < 1 && o.g) kalem = [o.sol ? o.g.x + o.g.w * (1 - p) : o.g.x + o.g.w * p, o.g.y + o.g.h * 0.85];
        } else if (o.tip === 'goster') {
          var op = gor ? String(Math.min(1, 0.2 + p)) : '0'; if (o.__op !== op) { o.e.style.opacity = op; o.__op = op; }
        }
        if (gor) { var g = o.g || (o.g = goreli(o.e, s.e)); enAlt = Math.max(enAlt, g.y + g.h); }
      });
      if (ACILIS) { var ilkS = s === S[0] || s === COZ1, av = ilkS && !enAlt ? 'visible' : 'hidden'; if (ilkS && ACILIS.parentNode !== s.e) s.e.appendChild(ACILIS); if (ACILIS.style.visibility !== av) ACILIS.style.visibility = av; }
      // yakınlaş / uzaklaş
      // odak sırasında karartılan yalnız odaktan ÖNCE çizilmiş olanlardır; sonra gelen (ör. "Sence hangisi?") tam görünür
      var odak = null, odakT = 0; s.odaklar.forEach(function (x) { var tx = (OFS[x.b] || 0) + x.lt; if (t >= tx) { odak = x.e; odakT = tx; } });
      var acikA = [];
      if (odak) {
        var ust = function (e) { while (e && e.parentNode !== s.kap) e = e.parentNode; return e; };
        acikA.push(ust(odak));
        s.olaylar.forEach(function (o) { if (o.e && o.tip !== 'isaret' && T(o) >= odakT && t >= T(o)) { var u = ust(o.e); if (u && acikA.indexOf(u) < 0) acikA.push(u); } });
      }
      var anahtar = acikA.length + ':' + (odak ? 1 : 0) + ':' + acikA.map(function (e) { return e ? Array.prototype.indexOf.call(s.kap.children, e) : -1; }).join(',');
      if (anahtar !== s.__odakK || odak !== s.__odak) {
        if (s.__odak) s.__odak.classList.remove('ctOdak');
        Array.prototype.forEach.call(s.kap.children, function (c) { c.classList.remove('ctOdakA'); });
        s.e.classList.toggle('ctOdakli', !!odak);
        if (odak) { odak.classList.add('ctOdak'); acikA.forEach(function (e) { if (e) e.classList.add('ctOdakA'); }); }
        s.__odak = odak; s.__odakK = anahtar;
      }
      if (kalem) { s.kalem.style.display = 'block'; s.kalem.style.transform = 'translate(' + kalem[0] + 'px,' + kalem[1] + 'px)'; } else s.kalem.style.display = 'none';
      // en son çizilen görünsün: tahta kendiliğinden aşağı kayar
      var odakG = odak ? goreli(odak, s.e) : null;
      hedefKay = Math.max(0, (odakG ? odakG.y + odakG.h / 2 + kaydir.clientHeight * 0.1 : enAlt + 28) - kaydir.clientHeight * (odakG ? 0.6 : 0.92));
      // 17.12 Cem: üstte yarım kesik kutu kalmasın: kesilecek kutunun tepesine (sığmazsa altına) hizala
      if (hedefKay > 0) { var altS = odakG ? odakG.y + odakG.h + 8 : enAlt + 28; for (var ci = 0; ci < s.kap.children.length; ci++) { var gc = goreli(s.kap.children[ci], s.e); if (gc.h && gc.y < hedefKay + 2 && gc.y + gc.h > hedefKay + 2) { hedefKay = altS - (gc.y - 10) <= kaydir.clientHeight ? Math.max(0, gc.y - 10) : gc.y + gc.h + 4; break; } } }
      if (atla) kaydir.scrollTop = hedefKay;
      no.innerHTML = 'Sahne ' + s.no + '/' + S.length + (s.ad ? '<span class="ctNoAd"> · ' + esc(s.ad) + '</span>' : '');   // telefonda sahne adı gizlenir, başlık okunur
      if (!rng.__surukle) rng.value = t.toFixed(1);
      sure.textContent = sureYaz(t) + ' / ' + sureYaz(TOPLAM);
    }
    var raf = 0;
    function dongu() {
      if (kapandi) return;
      ciz(api.sabitT != null ? api.sabitT : an(), false);   // sabitT: ölçüm/ekran görüntüsü için (sessiz kare)
      var fark = hedefKay - kaydir.scrollTop; if (Math.abs(fark) > 1) kaydir.scrollTop += fark * 0.12;
      raf = requestAnimationFrame(dongu);
    }
    function yenidenOlc() { S.forEach(function (s) { s.geo = false; s.olaylar.forEach(function (o) { if (o.tip !== 'isaret' && o.tip !== 'cizgi') o.g = null; else if (o.hedef) o.hedef.__g = null; }); }); if (aktif) { var a = aktif; aktif = null; a.e.classList.remove('acik'); } ciz(an(), true); }
    window.addEventListener('resize', yenidenOlc);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!kapandi) yenidenOlc(); });

    function kapat() {
      if (kapandi) return; yerTut(); kapandi = true; cancelAnimationFrame(raf); clearInterval(yerSaat); window.removeEventListener('pagehide', yerTut);
      BOL.forEach(function (b) { try { SES[b].pause(); SES[b].removeAttribute('src'); SES[b].load(); } catch (e) {} });
      window.removeEventListener('resize', yenidenOlc); document.removeEventListener('keydown', tus);
      perde.remove(); document.documentElement.style.overflow = eskiTasma;
      geriBirak();
    }
    function tus(e) { if (e.key === 'Escape') kapat(); else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); caliyor ? dur() : (bitti ? (git(0), cal()) : cal()); } }
    document.addEventListener('keydown', tus);
    ust.querySelector('.ctKapat').addEventListener('click', kapat);
    perde.addEventListener('click', function (e) { if (e.target === perde) kapat(); });
    basla.addEventListener('click', function () { if (bitti) git(0); cal(); });
    bOyn.addEventListener('click', function () { if (caliyor) dur(); else { if (bitti) git(0); cal(); } });
    alt.querySelector('.ctGeri').addEventListener('click', function () { git(an() - 10); });
    bSs.addEventListener('click', function () { SUS = !SUS; ayarUygula(); ayarYaz(); });
    bHz.addEventListener('click', function () { HIZ = HIZLAR[(HIZLAR.indexOf(HIZ) + 1) % HIZLAR.length]; ayarUygula(); ayarYaz(); });
    alt.querySelector('.ctOnc').addEventListener('click', function () { var t = an(), s = sahneBul(t), i = S.indexOf(s); var bas = i > 0 ? T(s) : 0; git(t - bas > 2 || i === 0 ? bas : (i > 1 ? T(S[i - 1]) : 0)); });
    rng.addEventListener('input', function () { rng.__surukle = true; git(parseFloat(rng.value) || 0); });
    rng.addEventListener('change', function () { rng.__surukle = false; });
    kaydir.addEventListener('click', function (e) { if (e.target.classList && e.target.classList.contains('ctDurB')) { dur(); } });

    ciz(0, true); dongu();
    var yer = yerOku(YER), dev = yer && yer[0] >= 10 && yer[0] < TOPLAM - 10 ? yer[0] : 0;
    if (dev) {   // YouTube/Netflix: kaldığın yerden sürer, istersen baştan
      git(dev);
      var bant = el('div', 'ctYer', '<span>' + sureYaz(dev) + ' · kaldığın yerden</span><button type="button" class="ctYerB">↺ Baştan başla</button><button type="button" class="ctYerX" aria-label="Kapat">✕</button>');
      tahta.appendChild(bant);
      bant.querySelector('.ctYerB').addEventListener('click', function () { bant.remove(); git(0); cal(); });
      bant.querySelector('.ctYerX').addEventListener('click', function () { bant.remove(); });
      setTimeout(function () { bant.remove(); }, 9000);
    }
    cal();
    yerSaat = setInterval(function () { if (caliyor) yerTut(); }, 5000); window.addEventListener('pagehide', yerTut);
    api.acik = { git: git, an: an, dur: dur, cal: cal, kapat: kapat, ayar: function () { return { sus: SUS, hiz: HIZ, muted: SES[cur].muted, rate: SES[cur].playbackRate }; }, sahneler: S, toplam: function () { return TOPLAM; }, sahneBasi: function (i) { return i === 0 ? 0 : T(S[i]); }, olayAni: T, ciz: function (t) { ciz(t, true); } };
    return api.acik;
  }

  /* ---------------------------------------------------------------- dersin indirilmesi + panele düğme */
  var listeP = null;
  // 11.12 (ses oturumu): liste.json bir kez inmezse sayfa boyunca {} saklanıyordu -> o ziyarette düğme hiç çıkmıyordu.
  // Şimdi 1,5 sn sonra bir kez yeniden denenir; yine inmezse bu çağrı {} döner (düğme sessizce gizli) ama sonuç SAKLANMAZ:
  // sonraki cevaplanan kart listeyi yeniden ister. Başarılı liste sayfa boyunca saklanır.
  function liste() {
    if (listeP) return listeP;
    var p = getJson(KOK + 'liste.json').catch(function () {
      return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return getJson(KOK + 'liste.json'); });
    }).catch(function () { if (listeP === p) listeP = null; return {}; });
    return (listeP = p);
  }
  function dersHazirla(ad) {
    if (api.dersler[ad]) return api.dersler[ad];
    return api.dersler[ad] = getJson(KOK + ad + '.json').then(function (ders) {
      if (!ders || !Array.isArray(ders.cizim) || !ders.cizim.length) throw new Error('cizim yok');
      var gerek = BOLUMLER.filter(function (b) { return String(ders[b] || '').trim() || ders.cizim.some(function (c) { return c.bolum === b; }); });
      var hiz = {};
      return Promise.all(gerek.map(function (b) {
        return Promise.all([getJson(KOK + ad + '__' + b + '-hizalama.json'), var_mi(KOK + ad + '__' + b + '.mp3')]).then(function (x) { hizalamaKur(x[0]); hiz[b] = x[0]; });
      })).then(function () {
        var sn = 0; gerek.forEach(function (b) { sn += hizalamaKur(hiz[b]).son; });
        return { ders: ders, hiz: hiz, sn: sn };
      });
    }).catch(function (e) { delete api.dersler[ad]; throw e; });   // inmeyen ders saklanmaz, sonraki kartta yeniden denenir
  }
  // Ders listesindeki sorunun eski açıklaması kusurlu olabilir: panel yalnız hüküm + doğru şık (+ seçtiğin şık) gösterir.
  // Sayfa kartı sıfırlayıp yeniden cevaplatırsa .geri yeniden yazılır; işaret (.dogruSik[data-ct]) yoksa tara() bunu yeniden kurar.
  function sade(k, s) {
    var panel = k.querySelector('.panel'), geri = panel && panel.querySelector(':scope>.geri'); if (!panel) return;
    stilKoy(); panel.classList.add('ctDersli');
    if (!geri || !geri.textContent.trim() || geri.querySelector('[data-ct]')) return;
    var sikM = function (x) { var m = String((s.siklar || {})[x] || '').replace(/\s+/g, ' ').trim(); return m.length > 90 ? m.slice(0, 88) + '…' : m; };
    var sec = k.querySelector('.sik.yanlis'), h = sec ? sec.dataset.h : '';
    var dogruMu = geri.classList.contains('ok'), sure = geri.querySelector('.sureCip');
    geri.innerHTML = (dogruMu ? '✅ <b>Doğru.</b> ' : h ? '❌ <b>Yanlış.</b> ' : '🤷 <b>Bilmiyorum dedin.</b> ') + 'Doğru cevap <b class="dogruSik" data-ct="1">' + esc(s.dogru) + ') ' + esc(sikM(s.dogru)) + '</b>'
      + (sure ? sure.outerHTML : '') + (h ? '<div class="secimNot">Senin seçimin: ' + esc(h) + ') ' + esc(sikM(h)) + '</div>' : '');
  }
  function karta(k, s) {
    liste().then(function (L) {
      var ad = L && s && L[s.id]; if (!ad || !/^[\w.-]+$/.test(ad)) return;
      sade(k, s);
      return dersHazirla(ad).then(function (p) {
        var h = secilenYanlis(k, s); return yanlisHazirla(ad, p.ders, h).then(function (yan) { return { p: p, yan: yan }; });
      }).then(function (r) {
        var p = r.p, yan = r.yan;
        var panel = k.querySelector('.panel'); if (!panel || panel.querySelector('.ctCagri')) return;
        stilKoy();
        var vsn = yan ? yan.sn + (p.hiz && p.hiz.coz ? hizalamaKur(p.hiz.coz).son : 0) : p.sn, vsu   /* 20.12: yanlış şıktan sonra çözüm de çalar → süre şık + çözüm */ = Math.floor(vsn / 60) + ':' + ('0' + Math.round(vsn % 60)).slice(-2);
        var vbas = yan && !p.ders.yanlis_sonda ? (s.siklar && s.siklar[yan.h] != null ? esc(yan.h) + ') ' + esc(s.siklar[yan.h]) + ' nereden geldi?' : esc(yan.h) + ' şıkkı') : esc(s.konu || 'Çözüm');
        var cg = el('div', 'ctCagri', '<button type="button" class="ctAc ctVid" aria-label="' + (yan && !p.ders.yanlis_sonda ? 'Nöbetçi anlatsın: ' + esc(yan.h) + ' şıkkını neden seçtin, ' : 'Nöbetçi soruyu çözsün, ') + vsu + '">' +
          '<span class="ctVOn" aria-hidden="true"><i>' + vbas + '</i><span class="ctVOy">▶</span><span class="ctVSu">' + vsu + '</span></span>' +
          '<span class="ctVYa"><span class="ctVEt">NÖBETÇİ ANLATIYOR · SESLİ TAHTA</span>' +
          '<span class="ctVAd">' + (yan && !p.ders.yanlis_sonda ? esc(yan.h) + ' şıkkını neden seçtin?' : 'Bu soruyu tahtada çözelim') + '</span>' +
          '<span class="ctVAl">' + (yan ? (p.ders.yanlis_sonda ? 'Önce soruyu çözer, en sonda ' + esc(yan.h) + ' cevabına bakar' : 'Önce hatanı gösterir, sonra soruyu adım adım çözer') : 'Kalemle çizerek, adım adım') + '</span></span></button>' +
          '<button type="button" class="ctSz ctSzK"><span aria-hidden="true">🔇</span><span>Sessiz izle <small>· yavaş başlar (0,5×)</small></span></button>');
        // doğru/yanlış sonucunun hemen altına (sonuç önce okunur), yoksa panelin başına
        var yer = panel.querySelector(':scope>.geri') || panel.querySelector(':scope>.tutamac');   // panel flex + order: aynı order ile hemen arkasına
        if (yer) { panel.insertBefore(cg, yer.nextSibling); cg.style.order = getComputedStyle(yer).order; } else panel.insertBefore(cg, panel.firstChild);
        try { var yz = yaziKur(p.ders, s, yan ? yan.h : ''); if (yz) { panel.insertBefore(yz, cg.nextSibling); yz.style.order = cg.style.order; } } catch (e) { if (window.console) console.warn('yazılı çözüm kurulamadı', e); }
        [['.ctAc', null], ['.ctSz', { sus: true }]].forEach(function (x) {
          cg.querySelector(x[0]).addEventListener('click', function () {
            try { oynaticiAc(ad, p.ders, p.hiz, s.konu, function () { cg.remove(); }, s, yan, x[1]); }
            catch (e) { if (window.console) console.warn('canlı tahta açılamadı', e); cg.remove(); }
          });
        });
      });
    }).catch(function (e) { if (window.console) console.warn('canlı tahta: ders yok/inmedi, eski çözüm kalır', e && e.message); });
  }
  function soru(i) { try { return typeof SORULAR !== 'undefined' ? SORULAR[i] : null; } catch (e) { return null; } } // eslint-disable-line no-undef
  function tara() {
    document.querySelectorAll('.kart.cevaplandi').forEach(function (k) {
      if (k.dataset.ctBakildi) { var pn = k.querySelector('.panel.ctDersli'), g = pn && pn.querySelector(':scope>.geri'); if (g && g.textContent.trim() && !g.querySelector('[data-ct]')) { var s0 = soru(+k.dataset.i); if (s0) sade(k, s0); } return; }
      k.dataset.ctBakildi = '1';
      var s = soru(+k.dataset.i); if (s) karta(k, s);
    });
  }
  function basla() {
    if (window.__ctUye) return;   /* 17.12: üye sayfasında soru-dersi.js yükledi; örnek listesi aranmaz, yalnız api.uyeAc kullanılır */
    liste();
    if (/\/vitrin\/ornek-sgs/.test(location.pathname)) { var ko = document.createElement('script'); ko.src = 'konu/konu-ogren.js?v=8'; ko.defer = true; document.head.appendChild(ko); }   /* 24.12 Cem: örnek soruda "Konuyu baştan öğren" */
    new MutationObserver(function () { tara(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    tara();
  }
  api.ac = function (i, harf, ayar) {   // harf: denemede seçilmiş şık (ölçüm için)
    var s = soru(i); var k = document.querySelector('.kart[data-i="' + i + '"]'); return liste().then(function (L) { var ad = L[s && s.id]; if (!ad) throw new Error('listede yok'); return dersHazirla(ad).then(function (p) { return yanlisHazirla(ad, p.ders, harf && harf !== s.dogru ? harf : '').then(function (yan) { return oynaticiAc(ad, p.ders, p.hiz, s.konu, null, s, yan, ayar); }); }); }); };
  // 16.12 Cem ("konu olmayan sorulara kartlardan konu dersi yaz"): soruya bağlı OLMAYAN konu dersi (tahta/konu-*.json).
  // Soru okunmaz, şık yok; doğru halkaları dersin kendi dogru:true alanından boyanır. ornek-sesli.js video kartı çağırır.
  api.konuAc = function (ad, konu, ayar) { if (ayar && ayar.acik) KOK = TABAN;   /* 25.12: konu.html'de ücretsiz ders (acik-dersler.js); dosyalar kaydir/vitrin/tahta/ */
    return dersHazirla(ad).then(function (p) { return oynaticiAc(ad, p.ders, p.hiz, konu, null, null, null, ayar); }); };
  // 17.12 Cem ("hepsini aynı anda, sabaha kadar"): ÜYE SORU DERSİ. Ders verisi paralı içeriktir: soru_dersi_getir (paket kapılı RPC)
  // veri.tahta = { ders, hiz: { bolum: { t: metin, s: [başlangıç ms], e: son ms } } }; ses cizim-ses-paket kovasından imzalı adresle
  // (soru-dersi.js imzalar, buraya bölüm → adres verir). Kapanış ("Şimdi sıra sende") her derste aynı: herkese açık ortak dosya.
  function hizAc(h) {
    var c = Array.from(h.t), st = h.s.map(function (x) { return x / 1000; }), en = st.slice(1).concat([h.e / 1000]);
    return { alignment: { characters: c, character_start_times_seconds: st, character_end_times_seconds: en } };
  }
  var TABAN = (function () { try { return new URL('kaydir/vitrin/tahta/', document.currentScript ? document.currentScript.src : location.href).href; } catch (e) { return KOK; } })();
  api.uyeAc = function (t, ses, harf, ayar, soruN) {
    var ders = t.ders, hiz = {}; Object.keys(t.hiz || {}).forEach(function (b) { hiz[b] = hizAc(t.hiz[b]); });
    var yol = {}; for (var k in ses) yol[k] = ses[k]; if (hiz.kapx && !yol.kapx) yol.kapx = TABAN + '_ortak__kapx.mp3';
    var temel = {}; BOLUMLER.forEach(function (b) { if (hiz[b] && yol[b]) temel[b] = hiz[b]; });
    var yan = null, yb = 'yanlis-' + harf;
    if (harf && harf !== soruN.dogru && ders.yanlis && ders.yanlis[harf] && hiz[yb] && yol[yb]) yan = { b: yb, h: harf, hiz: hiz[yb], sn: hizalamaKur(hiz[yb]).son };
    var a2 = {}; for (var j in (ayar || {})) a2[j] = ayar[j]; a2.ses = yol;
    return oynaticiAc(soruN.id.replace('/', '__'), ders, temel, soruN.konu, null, soruN, yan, a2);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
