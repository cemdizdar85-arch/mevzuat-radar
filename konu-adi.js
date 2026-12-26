/* konu-adi.js — KONU ADININ EKRANDA GÖRÜNEN HÂLİ (26.12.2026, dış rapor 123: karnede "denklem cozme" yazıyordu)
 * Kasadaki konu adlarının bir bölümü Türkçe harfsiz kayıtlı ("yontemleri", "ic kontrol"). Kasadaki ad anahtar olarak kullanıldığı
 * için (konu süzgeci, tekrar kutusu, kayıtlar) DEĞİŞTİRİLMEZ; yalnız ekrana yazılırken düzeltilir. ttKonuAdi(ham) → görünen ad.
 * Kelimeler 26.12'de kasadaki 2.725 konu adının bütün harfsiz kelimeleri okunarak seçildi (arac/konu-adi-sinavi.js sınar).
 * 🚫 GÖRMEZ: 26.12'den sonra kasaya giren yeni harfsiz kelime. */
(function () {
  var K = {};
  ('aktifleşen alınmayacaklar antlaşmalar antlaşmaları aşamaları bağdaşan bağışları bağlaç başabaş başarısızlıkta bilançosu bileşenleri birleşmeleri ' +
   'bölmesinde bölümleri bölünebilme bozukluğu buluşma bütçeleme çerçeveler çevrimi cezaları çözme dosyası düzleştirmesi esası eşitsizliği faktörleri ' +
   'farklılaştırması faydaları fonksiyonları formatları görevlerin göstergeleri gruplaması güvenceler güvenceleri hiyerarşisi hızları iddiaları ' +
   'inkılaplar inkılapları işaretleri işleticileri kâğıtları kaldırılması kapanışı kavramı kavramları kırılması köklü kolaylıkları kümeler kuramları ' +
   'kurumları mükellefleri ödünleşimler ögeleri öğrenen ölçüleri önyargılar organları özdeşlikler özellikleri padişahları planlaması poliçesi ' +
   'raporlaması safhaları sakıncaları sınıflandırması sınırlamaları sınırları sözcükte statüsü suçları sürdürülebilirliği sürekliliği sürekliliğin ' +
   'tanımları teşvikleri türleri üçgeni unsurları üslü yaklaşımları yansıması yaptırma yardımcıları yasakları yöntemleri yürürlük')
    .split(' ').forEach(function (k) { K[harfsiz(k)] = k; });
  K['kârliligi'] = 'kârlılığı'; K['kâri'] = 'kârı'; K['kapaniş'] = 'kapanış'; K['kağıtları'] = 'kâğıtları';
  K.ic = 'iç'; K.on = 'ön'; K.oz = 'öz'; K.is = 'iş'; K['i̇s'] = 'iş';
  ('ab bddk bds bm bobi capm ebob ekok frs gds gkgds gm gsyh gsyih gug gvk ias ifrs ihs iyuk kdv kgk kkeg kks kvk mdv modv msugt sgk smm smmm seddk spk tbk tbmm tfrs tms tmsf tsrs ttk vuk ymm')
    .split(' ').forEach(function (k) { K[k] = k.replace(/i/g, 'I').toUpperCase(); });
  K.iyuk = 'İYUK'; K.bobi = 'BOBİ'; K.gsyih = 'GSYİH'; K.ii = 'II';
  function harfsiz(s) { return s.replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a'); }
  window.ttKonuAdi = function (ham) {
    var t = String(ham == null ? '' : ham).trim(); if (!t) return '';
    t = t.replace(/(^|[^A-Za-z])is([ -])lm(?![a-z])/gi, '$1IS$2LM');
    t = t.replace(/^i\. /, 'I. ');
    t = t.replace(/[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]+/g, function (w) {
      if (w === 'IS' || w === 'LM' || (w.length > 1 && w === w.toLocaleUpperCase('tr-TR'))) return w;
      var k = w.toLocaleLowerCase('tr-TR'), y = Object.prototype.hasOwnProperty.call(K, k) ? K[k] : '';
      if (!y) return w;
      return w.charAt(0) !== k.charAt(0) ? y.charAt(0).toLocaleUpperCase('tr-TR') + y.slice(1) : y;
    });
    return t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1);
  };
})();
