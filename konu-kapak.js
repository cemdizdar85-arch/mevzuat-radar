/* konu-kapak.js — KONUYA ÖZEL KAPAKLAR (25.12.2026, Cem "35 kapağı yayına al")
 *
 * Tek kaynak: index.html (sesli ders rafı), konular.html (konu listesi) ve konu.html (ders kartları) buradan okur. Resimler gorsel/konu/:
 *   <ad>.webp         640x360, üstünde ders ve konu adı yazılı (raf)
 *   <ad>-kucuk.webp   480x270, yazısız (konu listesi ve konu sayfası; ad zaten yanında yazıyor)
 * Burada olmayan konu dersin ortak kapağını (gorsel/ders/) gösterir. Ad, ders havuzundaki konu adıyla birebir aynıdır.
 * 🚫 GÖRMEZ: konu adı havuzda değişirse kapak sessizce ders kapağına döner (arac/acik-ders-sinavi.js yakalar).
 */
window.TT_KONU_KAPAK = {
  smmm: {
    'Amortisman': 'amortisman',
    'KDV kayıtları ve mahsubu': 'kdv-mahsubu',
    'Ticari mal alış ve satış kayıtları': 'ticari-mal',
    'Gelecek dönemlere ait gelir-giderler ve tahakkuklar': 'pesin-gelir-gider',
    'Bilanço ve gelir tablosu düzenleme': 'bilanco-gelir-tablosu',
    'Faaliyet (devir hızı) oranları': 'devir-hizi',
    'GVK › Yıllık beyan ve gelir vergisi hesabı': 'yillik-beyan',
    'Menkul kıymet işlemleri ve değerlemesi': 'menkul-kiymet',
    'Dönem kârı vergi karşılığı ve peşin ödenen vergiler': 'vergi-karsiligi',
    'Çek ve senet işlemleri': 'cek-senet',
    'Alış ve satış iadeleri, iskontoları': 'iade-iskonto',
    'Safha (evre) maliyet sistemi': 'safha-maliyeti',
    'Banka kredileri ve faiz tahakkuku': 'banka-kredisi',
    'Likidite oranları': 'likidite',
    'Şüpheli ve değersiz alacaklar': 'supheli-alacak',
    'Mali yapı oranları': 'mali-yapi',
    'Kârlılık oranları': 'karlilik',
    'Döviz işlemleri ve kur değerlemesi': 'doviz',
    'Sayım ve tesellüm farkları': 'sayim-farki',
    'Ücret tahakkuku ve bordro': 'bordro',
    'Maddi duran varlıkların elden çıkarılması': 'mdv-cikarma',
    'Mevduat faizi ve stopajı': 'mevduat-faizi',
    'Maddi duran varlık edinimi ve sonradan yapılan harcamalar': 'mdv-edinim',
    'GVK › Gayrimenkul sermaye iradı': 'kira-geliri',
    'Verilen ve alınan avanslar': 'avanslar',
    'Dönem sonu stok / SMM hesabı': 'donem-sonu-stok',
    'Genel üretim giderlerinin mamullere yüklenmesi': 'gug-yukleme',
    'Disiplin cezaları ve gerektiren haller': 'disiplin-cezalari',
    'Kira ve serbest meslek ödemelerinde stopaj': 'stopaj-kira',
    'İştirakler ve bağlı ortaklıklar': 'istirakler'
  },
  sgs: {
    'Peşin gelir, peşin gider ve tahakkuklar': 'sgs-pesin',
    'Gelecek aylara/yıllara ait gelir-gider ve gelir-gider tahakkukları': 'sgs-pesin',
    'Satılan mamul maliyeti': 'satilan-mamul-maliyeti',
    'Hukuka uygunluk sebepleri': 'hukuka-uygunluk',
    'Geçmiş yıl zararları': 'gecmis-yil-zarari',
    'Poliçede ciro': 'police-ciro'
  }
};
/* kapak adresi ya da '' */
window.TT_KAPAK = function (sinav, konu, kucuk) {
  /* ?v: resim aynı adla değişince artar */ var k = window.TT_KONU_KAPAK[sinav] || {}; return Object.prototype.hasOwnProperty.call(k, konu) ? 'gorsel/konu/' + k[konu] + (kucuk ? '-kucuk' : '') + '.webp?v=3' : '';
};
