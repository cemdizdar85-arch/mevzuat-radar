#!/usr/bin/env node
/* KONUYU BAŞTAN ÖĞREN — yazılı konu dersi (kasa/konu-dersi/yazili/<ders>/ders.html) → kaydir/vitrin/konu/<ad>.json   24.12.2026
 * Cem 24.12: "5 soruyu böyle değiştir siteden, ben ordan bakayım" + "hiç bilmeyen anlamalı": örnek sorudan sonra konu 1. bölümden açılır.
 * Oynatan: kaydir/vitrin/konu/konu-ogren.js. Sınıf adları sayfayla (.sik, .kart …) çakışmasın diye "ko-" öneki alır.
 * 🚫 GÖRMEZ: dersin içerik doğruluğu (onu yazili/_ortak/kalip.js ve iki okuyucu gözü denetler).
 * Kullanım: node arac/konu-ogren-uret.js */
'use strict';
const fs = require('fs'), path = require('path');
const Y = path.join(process.env.TT_KASA || 'C:/Users/cemdi/OneDrive/Masaüstü/mevzuat işi/_yerel-veri-kasasi', 'konu-dersi/yazili');
const C = path.join(__dirname, '../kaydir/vitrin/konu');
// soru kimliği → [ders klasörü, kısa ad, "burada takıldım" adımı]
const S = {
  'sgs-c5-fmuh-kolay-r2-3/kp-06': ['sgs-fm-gelecek-donem-ve-tahakkuklar', 'gelecek-donem', '6.2'],
  'sgs-t3-maliyet-kolay/kp-04': ['sgs-maliyet-satislarin-maliyeti-tablosu', 'satislarin-maliyeti', '5.1'],
  'sgs-t1-ticaret-zor/kp-09': ['sgs-borclar-haksiz-fiil-ve-kusursuz-sorumluluk', 'haksiz-fiil', '3.5'],
  'sgs-k13-vergi-kolay/kp-02': ['sgs-vergi-kurumlar-vergisi', 'kurumlar-vergisi', '7.1'],
  'sgs-c5-ticaret-kolay-r1/kp-08': ['sgs-ticaret-police-ve-bono', 'police-bono', '4.3'],
};
const AD = { 'gelecek-donem': 'Gelecek dönem ve tahakkuklar', 'satislarin-maliyeti': 'Satışların maliyeti', 'haksiz-fiil': 'Haksız fiil', 'kurumlar-vergisi': 'Kurumlar vergisi', 'police-bono': 'Poliçe ve bono' };
// "Sen A dedin, çünkü…": kasadaki soru dersi metninin (sgs-cozum-toplu/<id>.json siklar) rakamla yazılmış hâli. Sesli tahtası olan soruda gerekmez.
const YANLIS = {
 "sgs-t3-maliyet-kolay/kp-04": {
  "A": "iki stokun yönünü ters çevirdin: 175.000 + 37.350 − 47.350 = 165.000. Doğrusu: dönem başı mamul stoku eklenir, dönem sonu mamul stoku çıkarılır: 175.000 + 47.350 − 37.350 = 185.000.",
  "B": "üretilen mamul maliyetini doğrudan satılan mamul maliyeti saydın, mamul stoklarındaki değişimi atladın. Bu tutar bir ara toplamdır; başta olan eklenir, sonda kalan çıkarılır: 175.000 + 47.350 − 37.350 = 185.000.",
  "D": "dönem başı mamul stokunu ekledikten sonra durdun: 175.000 + 47.350 = 222.350. Bu, satışa hazır mamullerin maliyetidir. Dönem sonunda kalan mamul satılmadığı için düşülür: 222.350 − 37.350 = 185.000.",
  "E": "iki stoku da ekledin: 175.000 + 47.350 + 37.350 = 259.700. Dönem sonu mamul stoku satılmadan kalan mamuldür, eklenmez, çıkarılır: 175.000 + 47.350 − 37.350 = 185.000."
 },
 "sgs-c5-fmuh-kolay-r2-3/kp-06": {
  "A": "Ocak ayını da 2026’ya saydın: 5 ay × 10.000 = 50.000; 60.000 − 50.000 = 10.000. Doğrusu: Ocak ve Şubat 2027’ye aittir. 2026’ya Eylül’den Aralık’a 4 ay, 40.000 TL düşer; fazla gösterilen 20.000 TL’dir.",
  "C": "tutarı doğru buldun ama yönü ters kurdun. Gelecek yılın 20.000 TL’si bu yılın gelir hesabında fazladan duruyor. Gelir olduğundan fazla görünürse, giderler değişmediği için kâr da fazla görünür, eksik değil.",
  "D": "kiranın başladığı Eylül ayını saymadın: 3 ay × 10.000 = 30.000; 60.000 − 30.000 = 30.000. Doğrusu: kira 1 Eylül’de başladı, o ay da sayılır. Bu yıla 4 ay, 40.000 TL düşer; fark 20.000 TL’dir.",
  "E": "iki yanlışı birlikte yaptın. Birincisi, Eylül’ü saymayıp bu yıla 3 ay, 30.000 TL ayırdın. İkincisi, yönü ters kurup kârı eksik sandın. Doğrusu: bu yıla 4 ay, 40.000 TL düşer; gelirde fazladan kalan 20.000 TL kârı fazla gösterir."
 },
 "sgs-k13-vergi-kolay/kp-02": {
  "A": "yalnız bir önceki yılın zararını indirilebilir saydın, dört yıl önceki zararı da süre dışı sandın. Dört yıl, beş yılı aşmaz; o zarar da indirilir: 131.700 + 58.900 = 190.600.",
  "B": "yalnız dört yıl önceki zararı aldın, bir önceki yılın zararını atladın. O zarar da geçmiş yıl beyannamesinde yer alır ve beş yılı aşmaz: 131.700 + 58.900 = 190.600.",
  "D": "altı yıl önceki zararla dört yıl önceki zararı topladın: 94.300 + 131.700 = 226.000. İki hata var: altı yıl önceki zarar beş yılı aştığı için indirilemez; atladığın bir önceki yılın zararı ise indirilir. Doğrusu: 131.700 + 58.900 = 190.600.",
  "E": "üç zararı da topladın, süreye bakmadın: 94.300 + 131.700 + 58.900 = 284.900. Beş yıldan fazla nakledilmiş zarar indirilemez; altı yıl önceki zarar toplama girmez. Doğrusu: 131.700 + 58.900 = 190.600."
 },
 "sgs-c5-ticaret-kolay-r1/kp-08": {
  "A": "ciroyu kendi adına doldurmanın bir devir yolu olmadığını sandın. Doğrusu: beyaz ciroyla senet alan kişi ciroyu kendi adına da başkasının adına da doldurabilir. Bu ifade kurala uygun, aranan yanlış ifade değil.",
  "B": "beyaz ciroyla alınan senedin bir daha ciroyla devredilemeyeceğini sandın. Doğrusu: M senedi yeniden yalnız imzasıyla ya da K’nın adını yazarak ciro edebilir. İfade kurala uygun.",
  "C": "her devirde senede yeni bir imza gerektiğini sandın. Doğrusu: M beyaz ciroyu doldurmadan, imza da atmadan senedi yalnız elden teslim ederek devredebilir. İfade kurala uygun.",
  "E": "beyaz cironun yalnız kendi adına doldurulabileceğini sandın. Doğrusu: M ciroyu senedi alacak K’nın adına da doldurabilir. İfade kurala uygun."
 }
};
fs.mkdirSync(C, { recursive: true });
const liste = {};
for (const [id, [d, ad, adim]] of Object.entries(S)) {
  let h = fs.readFileSync(path.join(Y, d, 'ders.html'), 'utf8');
  h = h.replace(/class="([^"]+)"/g, (m, x) => 'class="' + x.split(/\s+/).map(c => 'ko-' + c).join(' ') + '"').replace(/id="([^"]+)"/g, 'id="ko-$1"').replace(/href="#([^"]+)"/g, 'href="#ko-$1"');
  const bolum = [...h.matchAll(/<section id="ko-([^"]+)">([\s\S]*?)<\/section>/g)].map(m => ({ id: m[1], ad: (m[2].match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1].replace(/<[^>]+>/g, ''), html: m[2].replace(/<small>BÖLÜM[^<]*<\/small>/, '') }));
  const hedef = 'ko-a' + adim.replace('.', '-');
  if (bolum.length < 9 || !bolum.some(b => b.html.includes('id="' + hedef + '"'))) throw new Error(id + ': bölüm ya da adım yok');
  if (/style=|<script|on\w+="/.test(bolum.map(b => b.html).join(''))) throw new Error(id + ': satır içi stil ya da betik');
  fs.writeFileSync(path.join(C, ad + '.json'), JSON.stringify({ ad: AD[ad], baslik: h.match(/<h1>([\s\S]*?)<\/h1>/)[1], bolum }));
  liste[id] = { ders: ad, ad: AD[ad], adim: hedef, yanlis: YANLIS[id] };
  console.log(ad, bolum.length + ' bölüm', Math.round(fs.statSync(path.join(C, ad + '.json')).size / 1024) + ' KB');
}
fs.writeFileSync(path.join(C, 'liste.json'), JSON.stringify(liste, null, 1) + '\n');
