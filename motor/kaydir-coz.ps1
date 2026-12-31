# KAYDIR-ÇÖZ — cevap kalıbı BUILDER (05.09.2026 KİLİTLENDİ, şartname: STANDART-CEVAP-KALIBI.md). Cache'ten HTML basar, API yok, bedel 0.
# Başlangıç 03.09 prototip (Cem "a yap prototip göster"): 5 soru, tam ekran kart, yukari kaydir = sonraki,
# tutari sola surukle = BORC, saga = ALACAK. Cache'ten (sgs-fmuh-30 + sgs-bosluk), API yok, bedel 0.
param([string]$SadeceId='',[string]$Cikti='KAYDIR-COZ.html',[string]$SecimDosya='')   # SadeceId: tek soru; SecimDosya: sgs30-secim.json (etiket/id/ders listesi)
$script:T0=Get-Date; function Sure([string]$ad){ "[süre] $ad`: $([int]((Get-Date)-$script:T0).TotalSeconds) sn" }   # 04.09: basım 250 sn, darboğaz ölçümü
$kok=Split-Path $PSScriptRoot -Parent   # depo kökü (motor/'un üstü)
# 05.09 depoya taşındı: seçim listeleri depoda (elle yazılır), önbellekler veri/fabrika altında (gitignore), çıktı sql-yerel/ (gitignore)
$SECIM_DIR=Join-Path $kok 'veri\sinav\kaydir-secim'; $ONB_DIR=Join-Path $kok 'veri\fabrika\kaydir-onbellek'; New-Item -ItemType Directory -Force $ONB_DIR | Out-Null
$aday=New-Object System.Collections.Generic.List[object]
foreach($et in @('sgs-fmuh-30','sgs-bosluk-finansalmuhasebe')){
  $cf=Join-Path $kok "veri\fabrika\kalip-parti-$et.json"; if(-not (Test-Path $cf)){ continue }
  $c=Get-Content $cf -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach($pp in $c.PSObject.Properties){
    $v=$pp.Value; if(-not $v.soru -or "$($v.hakem.karar)" -ne 'EVET' -or "$($v.hakem.konu_uyum)" -eq 'KONU-DISI'){ continue }
    if(-not ($v.sema -and "$($v.sema.tur)" -eq 'yevmiye')){ continue }
    $kyt=@(); if($v.sema.kayitlar){ $kyt=@($v.sema.kayitlar) } elseif($v.sema.ogeler){ $kyt=@(,([pscustomobject]@{baslik='';ogeler=$v.sema.ogeler})) }
    if($kyt.Count -ne 1){ continue }   # prototip: tek kayitli sorular (surukleme oyunu tek tablo)
    $ky=$kyt[0]; if(-not ($ky.ogeler.borc -and $ky.ogeler.alacak)){ continue }
    if(@($ky.ogeler.borc).Count + @($ky.ogeler.alacak).Count -gt 4){ continue }
    $aday.Add([pscustomobject]@{ et=$et; id=$pp.Name; v=$v; ky=$ky; donem=[int]$v.donem })
  }
}
"aday: $($aday.Count)"
$sec=@($aday | Sort-Object @{e='donem';Descending=$true} | Select-Object -First 5)
if($SadeceId){ $sec=@($aday | Where-Object { "$($_.et)/$($_.id)" -eq $SadeceId }); "tek soru: $SadeceId -> $($sec.Count) bulundu" }
# Cem 04.09 "30'luk SGS seti": secim dosyasindan (etiket/id/ders); yevmiyesiz sorular da alinir (oyun yalniz kayitlilarda)
if($SecimDosya){
  $secimYol=if(Test-Path $SecimDosya){ $SecimDosya } else { Join-Path $SECIM_DIR $SecimDosya }; $liste=@((Get-Content $secimYol -Raw -Encoding UTF8 | ConvertFrom-Json)); $sec=@(); $cacheOn=@{}
  foreach($l in $liste){
    if(-not $cacheOn.ContainsKey($l.etiket)){ $cf=Join-Path $kok "veri\fabrika\kalip-parti-$($l.etiket).json"; $cacheOn[$l.etiket]=if(Test-Path $cf){ Get-Content $cf -Raw -Encoding UTF8 | ConvertFrom-Json } else { $null } }
    $c=$cacheOn[$l.etiket]; if(-not $c -or -not $c.PSObject.Properties[$l.id]){ "  YOK: $($l.etiket)/$($l.id)"; continue }
    $v=$c.($l.id); $ky=$null; $kyAll=@()
    # 14.09 BİTİRME SON KAPI (Cem: "ben siteye yanlış bir soru girmesini istemiyorum onu engelle"): seçim dosyası elle de yazılabiliyor
    # (smmm-gm-p1-secim.json kör ✗ p1 Vergi'yi taşıyordu). smmm-* sorusu burada yayın şartından BİR KEZ DAHA geçer; geçmeyen basılmaz.
    if("$($l.etiket)" -like 'smmm-*'){
      if(-not $smmmYuklu){ . (Join-Path $kok 'arac\smmm-yayin-sarti.ps1'); $smmmOnayH=SmmmOnayHarita $kok; $smmmYuklu=$true }
      $smmmSart=SmmmYayinSarti "$($l.etiket)/$($l.id)" $v $smmmOnayH
      if(-not $smmmSart.gecer){ "  SON KAPI RED (basılmadı): $($l.etiket)/$($l.id) — $($smmmSart.neden)"; continue }
    }
    if($v.sema -and "$($v.sema.tur)" -eq 'yevmiye'){ $kyt=@(); if($v.sema.kayitlar){ $kyt=@($v.sema.kayitlar) } elseif($v.sema.ogeler){ $kyt=@(,([pscustomobject]@{baslik='';ogeler=$v.sema.ogeler})) }
      $kyAll=@($kyt | Where-Object { $_.ogeler -and $_.ogeler.borc -and $_.ogeler.alacak })
      # 07.09 Cem "yarım kayıt": VUK 328 sorusunda şema İKİ kayıt taşıyordu (kıst amortisman + satış), ekrana yalnız ilki çıkıyordu.
      # Oyun/T-hesabı kaydı = çözüm tablosunun SONUCUNU içeren kayıt (45.000 → satış kaydı), yoksa ilki; kayıtların tümü sayfaya 'kayitlar' olarak gider.
      if($kyAll.Count){ $ky=$kyAll[0]
        if($kyAll.Count -gt 1 -and $v.cozum_tablo -and $v.cozum_tablo.satirlar){ $sonSat=@(@($v.cozum_tablo.satirlar)[-1]); $sonDeg=("$($sonSat[-1])" -replace '[^\d,]','')
          if($sonDeg){ foreach($kk in $kyAll){ $tutlar=@(@($kk.ogeler.borc)+@($kk.ogeler.alacak) | ForEach-Object { "$($_.tutar)" -replace '[^\d,]','' }); if($tutlar -contains $sonDeg){ $ky=$kk; break } } } } } }
    $DERS_TR=@{'Borclar Hukuku'='Borçlar Hukuku';'Is ve Sosyal Guvenlik Hukuku'='İş ve Sosyal Güvenlik Hukuku';'Vergi Hukuku'='Vergi Hukuku';'Ticaret Hukuku'='Ticaret Hukuku'}
    $dersAd="$($l.ders)"; if($DERS_TR.ContainsKey($dersAd)){ $dersAd=$DERS_TR[$dersAd] }
    # 01.11 (bitirme, arac/smmm-konu-baslik.ps1): secim satiri konuHam=true tasiyorsa (karttan gelen, dogru Turkce baslik) konu TurkceOnar'dan
    #   GECMEZ - kisaltma acimi "Stok maliyet yontemleri (FIFO vb.)" basligini "(ilk giren ilk cikar (FIFO) vb.)" yapiyordu. Alan yoksa (SGS/KGK) davranis AYNEN.
    # 25.09 (Cem "gm onerilerini yap"): secim satirinda konu varsa (arac/havuz-kur.ps1 veri/sinav/sgs-ders-duzelt.json konu duzeltmesi) ekranda o gorunur; yoksa parti konusu.
    $sec+=[pscustomobject]@{ et=$l.etiket; id=$l.id; v=$v; ky=$ky; kyAll=$kyAll; donem=[int]$v.donem; ders=$dersAd; konuSecim=$(if($l.PSObject.Properties['konu'] -and "$($l.konu)".Trim()){ "$($l.konu)" } else { '' }); konuHam=($l.PSObject.Properties['konuHam'] -and $l.konuHam -eq $true) }
  }
  "secim dosyasi: $($liste.Count) istendi -> $($sec.Count) bulundu"
}
Sure 'soru seçimi'
# --- TURKCE ONARIM (Cem 03.09 "1. resim Turkce harf sikintisi"; bedel 0): adim/aciklama metinleri ASCII yazilmis.
# Sozluk, elimizdeki DOGRU Turkce metinlerden (tum cache'lerdeki soru/sik/hap/taktik alanlari) kurulur:
# katlanmis kelime -> en sik gorulen Turkce yazim. ASCII bicimi de gercek kelime olarak korpusta yasiyorsa
# (kasa, ve, bu...) DOKUNULMAZ; Turkce bicim en az 3 kat sikse degistirilir.
# ---- turkce-onar  (03.10.2026: Katla + TurkceOnar + korumalar TEK YERDE. arac/turkce-onar-sinavi.ps1 bu bölgeyi AYNEN yükler —
#      kopya YOK; işaretleri silme/yeniden adlandırma, sınav KÖR kalır. Bölge yalnız işlev ve sabit tanımlar; $SOZ/$ENF/$IVAR dışarıda kurulur.)
# 03.10 YAMA (Cem, sitedeki kasada görüldü): sözlük her ASCII kelimeyi korpustaki en sık Türkçe biçimle değiştiriyordu; üç sınıf HATA üretti:
#   (1) kesmeden sonraki ek: 'çocuk'tur → 'çocuk'tür (ek kökün ünlüsüne uyar, sözlükle yazılamaz)  → kesmeden sonraki kelimeye dokunulmaz
#   (2) İngilizce metin: WHICH → WHİCH                                                               → İngilizce kelime/parça/dizeye dokunulmaz
#   (3) anlamı belirsiz kelime: Esasi → Esası (Kanun-i Esasi), bol → böl, hala → hâlâ                  → $TURKCE_ONAR_KORU listesi
# 🚫 GÖRMEZ (03.10 ölçümünde kalan): tırnaksız, İngilizce işlev sözcüğü taşımayan kısa İngilizce parça ("going concern", tek kelime "Sure");
#    kesmesiz yazılmış ek ("KDV nin"); listede olmayan belirsiz kelime (alim/alım, katip/katıp, iste/işte); büyük harf kısaltmanın küçük
#    yazımı sözlükte ı'lı biçime gider (iii → ııı, iasb → ıasb, fifo → fıfo — sözlük kurulumunun kusuru, bu yama dokunmadı);
#    I ile başlayıp ı taşıyan kelime (Isı → İsı).
function Katla([string]$s){ ("$s" -creplace 'İ','i' -creplace 'I','i' -creplace 'ı','i' -creplace 'Ğ','g' -creplace 'ğ','g' -creplace 'Ü','u' -creplace 'ü','u' -creplace 'Ş','s' -creplace 'ş','s' -creplace 'Ö','o' -creplace 'ö','o' -creplace 'Ç','c' -creplace 'ç','c' -creplace 'Â','a' -creplace 'â','a' -creplace 'Î','i' -creplace 'î','i' -creplace 'Û','u' -creplace 'û','u').ToLowerInvariant() }
# (3) KORUNAN KELİMELER — ASCII biçimi kendi başına GEÇERLİ ve FARKLI anlamlı Türkçe kelime; sözlük hangisinin kastedildiğini bilemez,
#     dokunulmaz (küçük/büyük/TÜMÜ BÜYÜK hepsi). Yeni kelime YALNIZ buraya, gerekçesiyle eklenir. 03.10 ölçümü: eşdeğerlik provası
#     (2.491 parti) eski işlevin yaptığı dönüşümler içinden seçildi.
$TURKCE_ONAR_KORU=@{
  'tur'   = 'tur (gezi, devre) / tür; ayrıca ek: ''çocuk''tur'
  'bol'   = 'bol (çok) / böl'
  'hala'  = 'hala (akraba) / hâlâ'
  'asli'  = 'asli (esasa ilişkin: asli unsur, asli edim) / aslı'
  'esasi' = 'Kanun-i Esasi, esasi (temel) / esası'
  'asil'  = 'asil (asil üye, asil borçlu) / asıl'
  'ucu'   = 'ucu (uç) / üçü'
  'ucun'  = 'ucun (uç) / üçün'
  'ucunu' = 'ucunu (uç) / üçünü'
  'kara'  = 'kara (kara para, kara yolu) / kâra'
  'kati'  = 'kati (katî: kesin hüküm) / katı'
  # 06.10 (SGS oturumu bildirdi): Roma rakamı bent (iii, vii, viii) sözlükte ı'lı biçime gidiyordu (iii → ııı). 2 harfliler (ii, iv, vi)
  # zaten 3 harf altı, x'liler [wqx] kuralıyla korunuyor. 'kar' EKLENMEDİ: ASCII metinde çoğunlukla 'kâr' (kâr payı) kastedilir.
  'iii'   = 'Roma rakamı bent (iii) / ııı'
  'vii'   = 'Roma rakamı bent (vii)'
  'viii'  = 'Roma rakamı bent (viii)'
  # 09.11 (S20 D2 yayın ölçümü, Cem "gm önerilerini yap"): Hukuk sorusunda "iki katip üye" sitede "iki katıp üye" basıldı.
  'katip' = 'katip (kâtip: kâtip üye, zabıt katibi) / katıp (katmak)'
}
# (3b) TÜMÜ BÜYÜK KISALTMA — yalnız BİREBİR büyük harfli biçim korunur; küçük biçim onarılmaya devam eder (ASCII metinde 'bes' çoğunlukla 'beş').
#     09.11 (S20 D2): "BES irat tutarı" (Bireysel Emeklilik Sistemi) sitede "BEŞ irat tutarı" basıldı.
$TURKCE_ONAR_KORU_BUYUK=New-Object 'System.Collections.Generic.HashSet[string]'; foreach($kb in 'BES'){ [void]$TURKCE_ONAR_KORU_BUYUK.Add($kb) }   # sıralı (büyük/küçük duyarlı) karşılaştırma
# (2) İNGİLİZCE — KESİN: Türkçede kelime olarak geçmeyen İngilizce işlev sözcükleri. Bu kelimeye hiçbir yerde dokunulmaz (WHICH → WHİCH olmaz)
#     ve parça/dize sayımında "kesin" İngilizce kanıtı sayılır. BELİRSİZ: Türkçede de kelime (is≈iş, an, it, be, has, her, on, in, at, not...);
#     yalnız sayıma katılır, tek başına kanıt değildir.
$TURKCE_ONAR_EN_KESIN=New-Object 'System.Collections.Generic.HashSet[string]' ([string[]]@('the','of','and','to','which','that','for','with','was','are','by','will','would','should','have','could','been','were','this','these','those','from','what','who','whom','whose','when','where','why','how','they','them','their','there','she','you','your','we','our','my','its','him','does','did','didn','doesn','isn','aren','wasn','weren','won','since','until','because','about','into','than','then','also','only','must','might','shall','being','having','very','more','most','some','any','each','every','other','such','while','or','if')),([StringComparer]::OrdinalIgnoreCase)
$TURKCE_ONAR_EN_BELIRSIZ=New-Object 'System.Collections.Generic.HashSet[string]' ([string[]]@('is','an','it','be','has','had','her','his','he','on','in','at','as','not','no','so','but','do','can','may','am','me','a','yes','don')),([StringComparer]::OrdinalIgnoreCase)
# parça = cümle ya da tırnak içi; ayırıcı . ! ? ; : satır sonu " “ ” « » ( ) [ ] ve kelime arasında OLMAYAN ' ’ ‘ (KDV'nin içindeki kesme ayırıcı değil)
# ⚠ PS tek tırnaklı dizede ’ ‘ de TIRNAK sayılır (dizeyi kapatır): tipografik işaretler bu yüzden [char] kodu / \u kaçışıyla yazılır
$TURKCE_ONAR_KESME="'"+[char]0x2019+[char]0x2018                                        # ' ’ ‘
$TURKCE_ONAR_TIRNAK='"'+[char]0x201C+[char]0x201D+[char]0x00AB+[char]0x00BB+$TURKCE_ONAR_KESME   # " “ ” « » ' ’ ‘
$TURKCE_ONAR_PARCA_RX=[regex]'(?:[^.!?;:\r\n"\u201C\u201D\u00AB\u00BB()\[\]''\u2018\u2019]|(?<=[\p{L}\d])[''\u2018\u2019](?=\p{L}))+'
# T\u00fcrk\u00e7e KANITI: T\u00fcrk\u00e7e harfli kelime \u00b7 s\u00f6zl\u00fc\u011f\u00fcn T\u00fcrk\u00e7e bildi\u011fi ASCII kelime ($SOZ anahtar\u0131: cumle, ozne, sanip) \u00b7 ASCII T\u00fcrk\u00e7e i\u015flev s\u00f6zc\u00fc\u011f\u00fc.
# 03.10 e\u015fde\u011ferlik provas\u0131: yaln\u0131z \u0130ngilizce say\u0131m\u0131yla yabanc\u0131 dil A\u00c7IKLAMALARI ("Because/since SEBEP bildirir; cumlede ...") \u0130ngilizce
# say\u0131ld\u0131, 636 do\u011fru onar\u0131m (ozne \u2192 \u00f6zne, cumle \u2192 c\u00fcmle) kayboluyordu. Par\u00e7a art\u0131k T\u00fcrk\u00e7e kan\u0131t\u0131 \u0130ngilizceden fazlaysa \u0130ngilizce say\u0131lmaz.
$TURKCE_ONAR_TR_ISLEV=New-Object 'System.Collections.Generic.HashSet[string]' ([string[]]@('ve','bir','bu','ile','olarak','da','de','ki','ise','gibi','veya','ama','ya','en','daha','olan','olur','sonra','kadar','hem','ancak','yani','sadece','icin','degil','cunku')),([StringComparer]::OrdinalIgnoreCase)
$TURKCE_ONAR_EN_ORAN=0.25   # yo\u011funluk e\u015fi\u011fi: \u0130ngilizce d\u00fczyaz\u0131da bu listeler kelimelerin ~%40'\u0131
function TurkceOnarEnSay([string]$p){ $enTop=0; $enKesin=0; $kelN=0; $trKanit=0
  foreach($km in [regex]::Matches($p,'\p{L}+')){ $kelN++; $kv=$km.Value
    if($TURKCE_ONAR_EN_KESIN.Contains($kv)){ $enTop++; $enKesin++ } elseif($TURKCE_ONAR_EN_BELIRSIZ.Contains($kv)){ $enTop++ }
    elseif($kv -cmatch '[\u00e7\u011f\u0131\u00f6\u015f\u00fc\u00c7\u011e\u0130\u00d6\u015e\u00dc\u00e2\u00ee\u00fb]' -or $TURKCE_ONAR_TR_ISLEV.Contains($kv) -or ($SOZ -and $SOZ.ContainsKey($kv.ToLowerInvariant()))){ $trKanit++ } }
  return @($enTop,$enKesin,$kelN,$trKanit) }
# par\u00e7a \u0130ngilizce mi: en az 1 kesin s\u00f6zc\u00fck \u00b7 en az 2 \u0130ngilizce s\u00f6zc\u00fck (t\u0131rna\u011fa biti\u015fik par\u00e7ada 1 yeter) \u00b7 kelimelerin >=%25'i \u00b7 T\u00fcrk\u00e7e kan\u0131t\u0131
#   \u0130ngilizcenin yar\u0131s\u0131n\u0131 a\u015fmaz (t\u0131rna\u011fa biti\u015fik k\u0131sa par\u00e7ada: \u0130ngilizceyi a\u015fmaz). 03.10 ikinci prova: '<= \u0130ngilizce' ile
#   "Bosluga 'who is' veya 'who has' koyup cumle anlamli oluyor mu?" 4'e 4 \u0130ngilizce say\u0131l\u0131yor, T\u00fcrk\u00e7esi onar\u0131lm\u0131yordu.
function TurkceOnarEnMi($say,[bool]$tirnakli){ return ($say[1] -ge 1 -and $say[0] -ge $(if($tirnakli){1}else{2}) -and $say[0] -ge $TURKCE_ONAR_EN_ORAN*$say[2] -and $say[3] -le $(if($tirnakli){$say[0]}else{$say[0]/2})) }
# \u0130ngilizce say\u0131lan aral\u0131klar [ba\u015f,son): (a) D\u0130ZE \u0130ngilizceyse dizenin tamam\u0131; (b) de\u011filse her PAR\u00c7A (c\u00fcmle / t\u0131rnak aras\u0131) ayr\u0131 \u00f6l\u00e7\u00fcl\u00fcr \u2014
# T\u00fcrk\u00e7e a\u00e7\u0131klamadaki tek \u0130ngilizce \u00f6rnek c\u00fcmle korunur, T\u00fcrk\u00e7e c\u00fcmleler onar\u0131lmaya devam eder.
function TurkceOnarEnAralik([string]$t){ $enAr=New-Object 'System.Collections.Generic.List[int[]]'
  if(-not $t -or $t -cnotmatch '[A-Za-z]{2}'){ return ,$enAr }
  if(TurkceOnarEnMi (TurkceOnarEnSay $t) $false){ $enAr.Add([int[]]@(0,$t.Length)); return ,$enAr }
  foreach($pm in $TURKCE_ONAR_PARCA_RX.Matches($t)){ $ps=TurkceOnarEnSay $pm.Value; if($ps[1] -lt 1){ continue }
    $bas=$pm.Index; $son=$pm.Index+$pm.Length
    $tirnakli=(($bas -gt 0 -and $TURKCE_ONAR_TIRNAK.IndexOf($t[$bas-1]) -ge 0) -or ($son -lt $t.Length -and $TURKCE_ONAR_TIRNAK.IndexOf($t[$son]) -ge 0))
    if(TurkceOnarEnMi $ps $tirnakli){ $enAr.Add([int[]]@($bas,$son)) } }
  return ,$enAr }
function TurkceOnar([string]$t){
  if(-not $t){ return $t }
  $enAraliklar=TurkceOnarEnAralik $t   # aşağıdaki kelime işleyicisi bu değişkeni (ve $t'yi) işlev kapsamından okur
  # kelime siniri Turkce harfleri de kapsar: "çıkarılan" icindeki "kar" parcasi ayri kelime sanilip "kâr" yapilmasin
  $onarilan=[regex]::Replace($t,'[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]{3,}',{ param($m) $w=$m.Value; $ix=$m.Index
      # 03.10 (1) KESME: harf/rakamdan sonra gelen ' ’ ‘ işaretinin hemen ardındaki kelime EKTİR ('çocuk'tur, KDV'nin, 10'uncu) — dokunulmaz
      if($ix -ge 2 -and $TURKCE_ONAR_KESME.IndexOf($t[$ix-1]) -ge 0 -and [char]::IsLetterOrDigit($t[$ix-2])){ return $w }
      # 03.10 (3) KORUNAN kelime
      $kucukW=$w.ToLowerInvariant(); if($TURKCE_ONAR_KORU.ContainsKey($kucukW)){ return $w }
      if($TURKCE_ONAR_KORU_BUYUK.Contains($w)){ return $w }
      # 03.10 (2) İNGİLİZCE: kesin işlev sözcüğü · Türk alfabesinde olmayan harf (w q x: WHICH, QUIZ) · İngilizce aralık içi
      if($TURKCE_ONAR_EN_KESIN.Contains($w)){ return $w }
      if($w -match '[wqx]'){ return $w }
      foreach($ea in $enAraliklar){ if($ix -ge $ea[0] -and $ix -lt $ea[1]){ return $w } }
      # bas harfi buyuk I olan kelime (Iptal, Isletme): korpusta 'i' ile baslayan bicimi varsa İ yapilir
      if($w -cmatch '^I[a-zçğıöşü]'){ $k0=Katla $w; if($IVAR.ContainsKey($k0)){ $w='İ'+$w.Substring(1)
          # 03.10: gövde ASCII ise sözlükteki i'li biçimle tamamlanır (Isletme → İşletme; önceden yarım kalıyordu: İsletme)
          if($w.Substring(1) -cnotmatch '[çğıöşüÇĞİÖŞÜâîû]' -and $SOZ.ContainsKey($k0) -and $SOZ[$k0].StartsWith('i')){ return ('İ'+$SOZ[$k0].Substring(1)) } } }
      if($w -cmatch '[çğıöşüÇĞİÖŞÜâîû]'){ return $w }; $k=$w.ToLowerInvariant()
      # TAMAMEN BUYUK kelime (HISSE, IPTAL, SENEDI): korpustaki en sik kucuk bicim tr-TR ile buyutulur -> HİSSE, İPTAL, SENEDİ
      if($w.Length -ge 3 -and $w -ceq $w.ToUpperInvariant() -and $ENF.ContainsKey($k)){ return [cultureinfo]::GetCultureInfo('tr-TR').TextInfo.ToUpper($ENF[$k]) }
      if(-not $SOZ.ContainsKey($k)){ return $w }; $y=$SOZ[$k]
      # buyuk harf Turkce kurala gore (tr-TR: i->İ, ı->I); invariant kultur 'ı'yi buyutmuyordu ("KARLARı")
      $TI=[cultureinfo]::GetCultureInfo('tr-TR').TextInfo
      if($w -ceq $TI.ToUpper($w)){ return $TI.ToUpper($y) }
      if($w.Substring(0,1) -ceq $TI.ToUpper($w.Substring(0,1))){ return ($TI.ToUpper($y.Substring(0,1))+$y.Substring(1)) }
      return $y })
  # 05.09 (kalıp-1): üretici terim onarımı "lehte (olumlu)" → "olumlu (olumlu)dur" bırakmıştı; aynı kelimenin parantez tekrarı silinir
  $onarilan=[regex]::Replace($onarilan,'(?i)\b(\p{L}+)\s*\(\1\)','$1')
  # 06.09 (kalıp-4): sınav dili kısaltma açımı — sınav "dönem başı yarı mamul", "ilk giren ilk çıkar" der; DB YM / GÜG / FIFO demez
  foreach($cf in @(@('\bDB\s+YM\b','dönem başı yarı mamul'),@('\bDS\s+YM\b','dönem sonu yarı mamul'),@('\bYM\b','yarı mamul'),@('\bGÜG\b','genel üretim gideri'),@('\bDİMM\b','direkt ilk madde ve malzeme'),@('\bDİG\b','direkt işçilik gideri'),@('\bFIFO yöntemi(ni|nde|yle)?\b','ilk giren ilk çıkar yöntemi$1'),@("\bFIFO'(da|nda|ya)\b","ilk giren ilk çıkar yönteminde"),@('\bFIFO\b','ilk giren ilk çıkar (FIFO)'))){ $onarilan=[regex]::Replace($onarilan,('(?:'+$cf[0]+')(?![''\u2019])'),$cf[1]) }   # 03.10: kısaltmadan hemen sonra kesme varsa AÇILMAZ ("GÜG'ün" → "genel üretim gideri'ün" sitede ~80 yerde görüldü)
  $onarilan=[regex]::Replace($onarilan,'(?<=[.!?]\s|^)dönem başı yarı mamul','Dönem başı yarı mamul')
  return [regex]::Replace($onarilan,'(?i)\b(\p{L}+),?\s+yani\s+(?=\1)','')   # "olumlu yani olumlu" → "olumlu"
}
# ---- /turkce-onar
# ---- sik-karne  (31.10.2026, Cem "evet": şık karnesi etiketi KÖK YÖNÜ + ANAHTARDAN; THP tanımında UYGULAMA NOTU korunur.
#      arac/sik-karne-sinavi.ps1 bu bölgeyi AYNEN yükler — kopya YOK; işaretleri silme/yeniden adlandırma, sınav KÖR kalır.)
# NİYE: şık karnesi (tablo "Karar" sütunu · karar rozeti · hücre rengi · "Önce sen karar ver") yalnız adımın "karar" alanını
#   okuyordu ("y" ile başlıyorsa YANLIŞ ifade). Kökün yönü okunmuyordu: olumsuz kökte üretici kararı "bu şık cevap mı" diye
#   ters yazınca öğrenci ters etiket gördü (Ajan 22 ölçümü 31.10: sitede 25 SMMM sorusu; bitirmede elle düzeltildi).
# KURAL: kök yönü kesinse etiket ANAHTARDAN türer — olumsuz kökte doğru şık "YANLIŞ ifade", öteki dördü "doğru ifade";
#   olumlu kökte tersi. Adımın kararı buna uymuyorsa sayfaya giden karar anahtara göre yazılır ve yayın günlüğüne SAYILIR
#   (ambara yazılmaz). Yön belirsizse ("aykırı/yasak", "… değil, … -dır?" ya da ";" ile iki yönlü kök, "hangileri" öncül
#   birleşimi, "kaç" sayma sorusu, hata soran kök "yazım yanlışı/anlatım bozukluğu", kökte hem doğru hem yanlış, olumsuzluk eki
#   taşıyan ama olumsuz bitmeyen kök, Türkçe/yabancı dil dersi) karar alanı AYNEN kullanılır, günlüğe NOT düşer.
# ÖLÇÜLDÜ 31.10 (ambar, şık adımlı 4.098 soru): ilk kalıp 87 soruda etiket değiştirdi; okununca 4'ü yanlış alarmdı ("kaç yıl
#   geçmedikçe … seçilemez?" ×3, "girdisidir; … olmaz?" ×1), 7'si Türkçe dersiydi ("yazım yanlışı yoktur" — şık bir cümle) → belirsiz; kalan 76.
# 01.11 (Ajan 37 ölçtü, Ajan 40 düzeltti) İKİ YANLIŞ ALARM DAHA → belirsiz:
#   (1) ŞIKLAR ROMA RAKAMLI ÖNCÜL KÜMESİ ("Yalnız II", "I ve III"; 5 şıktan en az 4'ü): KURAL2710_ONCUL (motor/kalip-parti-uret.ps1)
#       şık adımını "Şık C (I ve II): doğru öncüllerin tamamı bu mu?" diye kurdurur — karar "bu küme cevap mı?" sorusunun cevabıdır,
#       kökün "yanlıştır"ı öncüllere aittir, şık kümesine değil. Ör. sgs-e16-ekonomi-zor/kp-08 ("Yukarıdakilerden hangisi yanlıştır?",
#       adım "Yanlış olan yalnız II mi?" → B doğru) eski kalıpla B'yi "YANLIŞ ifade" basıyordu. Karar AYNEN.
#   (2) "henüz … -mamıştır / -memiştir / -maz / -mayan … hangisi?" kökü: sorulan bir DURUM ("süresi henüz dolmamış"); şık o durumu
#       taşıyan şeydir, yanlış ifade değildir. Ambarın tamamında (18.983 soru) son cümlesi bu kalıpta 3 kök, 1'i şık adımlı
#       (smmm-olc2-b-vergi/kp-30, üretici anahtarı "doğru" yazmış). Tek vakadan yön (olumlu) çıkarılmaz → belirsiz, karar AYNEN.
# 🚫 GÖRMEZ: anlamca olumsuz ama eki olmayan kök ("hangisi istisnadır?") olumlu sayılır · kökün son cümlesi dışındaki olumsuzluk ·
#   adım ANLATIMININ kendisi (rozet düzelir, "bu ifade doğrudur" diyen metin aynen kalır) · karar alanı boş şık ('?' kalır) ·
#   öncül kümesi sorusunda karar HİÇ denetlenmez (ters yazılmış küme kararı da aynen basılır) · "henüz"süz anlamca olumlu
#   olumsuz kök ("hangisinin süresi dolmamıştır?") olumsuz sayılır.
$SIK_KOK_BELIRSIZ=@(
  '(aykırı|yasak)',                                                   # aykırıdır / yasaktır / aykırı olduğu: yön belirsiz
  '(değil|değildir|\S+m[ae]z|\S+m[ae]y[ae]n|\S+m[ae]d[ıi]ğ\S*|yanlış\S*)\s*,',   # iki yönlü: "… değil, … -dır?" / "SAYILMAYAN, … hangisidir?"
  'hangileri', 'kaç\s', 'kaçı',                                          # öncül birleşimi / sayma ("kaç yıl geçmedikçe … seçilemez?"): şık bir ifade değil
  ';',                                                                   # iki yönlü: "… girdisidir; hiçbir aşamanın çıktısı olmaz?" (31.10 eşdeğerlikte ölçüldü)
  '(yanlışı|yanlışlığı|bozukluğ|hatası)',                                # hata soruluyor ("yazım yanlışı yoktur", "anlatım bozukluğu"): şık bir cümle, ifade değil
  'doğru.*yanlış', 'yanlış.*doğru',                                      # iki yön birden
  'henüz\s.*?\S+m[ae](m[ıiuü]şt[ıiuü]r|m[ae]kt[ae]d[ıi]r|z|y[ae]n\s+(\S+\s+){0,3}hangisi(dir)?)\s*\?$'   # 01.11: "henüz dolmamıştır?" — sorulan bir durum, olumsuz kök değil
)
# 01.11: şık metni Roma rakamlı öncül kümesi mi ("Yalnız I", "I ve II", "I, II ve III"; büyük harf duyarlı — "V. Murat" gibi ad tutmaz)
$SIK_ONCUL_KUME='^\s*(?:[Yy]aln[ıi]z\s+)?[IVX]+(?:\s*(?:,|ve|ile|-|–)\s*[IVX]+)*\s*\.?\s*$'
function SikOnculKumesi($sikMetin){
  if($null -eq $sikMetin){ return $false }; $n=0
  foreach($h in 'A','B','C','D','E'){ $t=$(if($sikMetin -is [Collections.IDictionary]){ $sikMetin[$h] } else { $sikMetin.$h }); if("$t" -cmatch $SIK_ONCUL_KUME){ $n++ } }
  return ($n -ge 4)
}
$SIK_DIL_DERSI='(^|-)(genel-)?(turkce|ingilizce|yabanci|yabancidil)(-|$)'   # dil dersinde şık bir CÜMLEDİR; "doğru/yanlış ifade" cümlenin kendisiyle karışır → belirsiz
$SIK_KOK_OLUMSUZ=@(
  '(değildir|değil midir|yanlıştır|hatalıdır|söylenemez|olamaz|yoktur|sayılmaz|\S+m[ae]z|\S+m[ae]m[ıi]şt[ıi]r|\S+m[ae]m[uü]şt[uü]r|\S+m[ae]mektedir|\S+m[ae]maktadır)\s*\?$',
  '\S+m[ae]y[ae]n\s+(\S+\s+){0,3}hangisi(dir)?\s*\?$',                 # "… -mayan / -meyen … hangisidir?"
  'yanlış\s+olan\S*\s+(\S+\s+){0,3}hangisi(dir)?\s*\?$',
  'yanlış\s+\S+(m[ıi]şt[ıi]r|m[uü]şt[uü]r)\s*\?$',                     # "… yanlış verilmiştir?"
  '(yanlış|hatalı|olmadığı|uyuşmadığı|uymadığı)\s+(olduğu\s+)?soru(luyor|lmaktadır)\s*[.?]$'
)
$SIK_KOK_OLUMSUZLUK='(değil|yanlış|hatalı|geçersiz|eksik|hariç|dışında|olmaksızın|\S+m[ae]z\b|\S+m[ae]y[ae]n\b|\S+m[ae]d[ıi]ğ|\S+m[ae]m[ıiuü]ş|\S+m[ae]m[ae]k|\S+m[ae]m[ae]l[ıi])'
function SikKokCumle([string]$soru){ $t=("$soru" -replace '\s+',' ').Trim(); $m=[regex]::Match($t,'([^.?!]{6,}[?.])\s*$'); if($m.Success){ return $m.Groups[1].Value.Trim() }; if($t.Length -gt 160){ return $t.Substring($t.Length-160) }; return $t }
function SikKokYonu([string]$soru){
  $k=(SikKokCumle $soru).ToLower([Globalization.CultureInfo]::GetCultureInfo('tr-TR'))
  foreach($r in $SIK_KOK_BELIRSIZ){ if($k -match $r){ return 'belirsiz' } }
  foreach($r in $SIK_KOK_OLUMSUZ){ if($k -match $r){ return 'olumsuz' } }
  if($k -match '\?\s*$' -and $k -notmatch $SIK_KOK_OLUMSUZLUK){ return 'olumlu' }
  return 'belirsiz'
}
# Şık adımlarının kararını kök yönü + anahtara göre denetler; çelişen kararı (yalnız sayfaya giden kopyada) anahtara göre yazar.
# Dönüş: @{ yon; sik (karar taşıyan şık adımı); celiski (yeniden yazılan şık); oncul }. Yön belirsizse hiçbir şeye dokunmaz.
# $sikMetin: şık metinleri (A–E; hashtable ya da nesne). Roma rakamlı öncül kümesiyse yön belirsiz (01.11).
function SikKarneDuzelt($adimlar,[string]$dogru,[string]$soru,[string]$etiket='',$sikMetin=$null){
  $sonuc=@{ yon=''; sik=0; celiski=0; oncul=$false }
  $sikA=@($adimlar | Where-Object { $_ -is [hashtable] -and $_.ContainsKey('sik') -and "$($_.sik)".Trim() -match '^[A-Ea-e]$' -and $_.ContainsKey('karar') -and "$($_.karar)".Trim() })
  $d="$dogru".Trim().ToUpperInvariant()
  if(-not $sikA.Count -or $d -notmatch '^[A-E]$'){ return $sonuc }
  $sonuc.sik=$sikA.Count; $sonuc.oncul=(SikOnculKumesi $sikMetin)
  $yon=$(if("$etiket" -match $SIK_DIL_DERSI){ 'belirsiz' } elseif($sonuc.oncul){ 'belirsiz' } else { SikKokYonu $soru }); $sonuc.yon=$yon
  if($yon -eq 'belirsiz'){ return $sonuc }
  foreach($a in $sikA){ $h="$($a.sik)".Trim().ToUpperInvariant()
    $beklenenDogru=$(if($yon -eq 'olumsuz'){ $h -ne $d } else { $h -eq $d }); $simdiDogru=-not ("$($a.karar)" -match '^(?i)y')
    if($simdiDogru -ne $beklenenDogru){ $a.karar=$(if($beklenenDogru){ 'doğru' } else { 'yanlış' }); $sonuc.celiski++ } }
  return $sonuc
}
# THP tanımı 340 karakterde kesilir; sondaki "(gg.aa.yyyy UYGULAMA NOTU: …)" kesimde DÜŞÜYORDU (31.10: THP 122/137/322/337/422,
# 652→657 / 647 notu sitede görünmüyordu). Not ayrılır, kalan metin eski kuralla kesilir, not sona eklenir. Not yoksa çıktı eskisiyle AYNI.
function ThpTanimKes([string]$m){
  $not=''; $nm=[regex]::Match($m,'\s*\((?:[^()]|\([^()]*\))*?UYGULAMA NOTU(?:[^()]|\([^()]*\))*\)')
  if($nm.Success){ $not=$nm.Value.Trim(); $m=$m.Remove($nm.Index,$nm.Length).Trim() }
  if($m.Length -gt 340){ $kes=$m.LastIndexOf('. ',340); if($kes -gt 120){ $m=$m.Substring(0,$kes+1) } else { $m=$m.Substring(0,340)+'…' } }
  if($not){ $m=$m.TrimEnd()+' '+$not }
  return $m
}
# ---- /sik-karne
# 07.09 Cem: "oran her yerde YÜZDE" kuralı (şartname 3) tablo HÜCRESİNE uygulanmıyordu — Maliyet ortak maliyet sorusunda
# "Dağıtım Oranı 0,3333 / 0,6667 / 1" çıktı. Kalem adı 'oran' içeren ve BÜTÜN değerleri (0,1] aralığında olan satır yüzdeye çevrilir
# ("Cari oran 1,5" gibi 1'i aşan satırlara dokunulmaz). Formül tarafı JS oranYuzde'de (4 haneli ondalık + "0,3333 (%33,33)" katlama).
function YuzdeYaz([string]$hane){ $hane=$hane.PadRight(2,'0'); $tam=[int]$hane.Substring(0,2); $kes=$hane.Substring(2).TrimEnd('0'); if($kes){ "%$tam,$kes" } else { "%$tam" } }
function OranYuzdeSatir($sat){
  $sat=@($sat); if($sat.Count -lt 2 -or (Katla "$($sat[0])") -notmatch 'oran'){ return ,$sat }
  $degerler=@($sat[1..($sat.Count-1)] | ForEach-Object { "$_".Trim() } | Where-Object { $_ -and $_ -ne '-' -and $_ -ne '?' })
  if(-not $degerler.Count){ return ,$sat }
  $hepsiBirAlti=$true; $kesirVar=$false
  foreach($dg in $degerler){ if($dg -match '^0,\d{1,4}$'){ $kesirVar=$true } elseif($dg -match '^1(,0+)?$'){ } else { $hepsiBirAlti=$false } }
  if(-not ($hepsiBirAlti -and $kesirVar)){ return ,$sat }
  $yeni=@("$($sat[0])"); foreach($c in $sat[1..($sat.Count-1)]){ $t="$c".Trim(); if($t -match '^0,(\d{1,4})$'){ $yeni+=(YuzdeYaz $matches[1]) } elseif($t -match '^1(,0+)?$'){ $yeni+='%100' } else { $yeni+="$c" } }
  return ,$yeni
}
$SAY=@{}   # katlanmis -> @{ 'yazim'=adet }
# 04.09 ÖLÇÜLDÜ: sözlük kurulumu 100 sn (36 cache, yüz binlerce kelime × Katla). Sözlük diske yazılır; cache'lerden
# ⚠ 03.10 YENİDEN ÖLÇÜLDÜ (ÖLÇEK: 2.491 parti, 344.340 metin): PS döngüsüyle sayım 3.587 sn (60 dk) - bulutta önbellek her
#   yayında yeni olduğu için her yayında; yerelde 70 soruluk vitrin 2 saatte bitmedi. Sayım artık arac/sozluk-hizli.ps1 ([TtSozluk]::Ekle,
#   derlenmiş C#): 72,8 sn. Eşdeğerlik ambarın TAMAMINDA: SOZ+ENF+IVAR bayt bayt aynı (arac/sozluk-hizli-prova.ps1; mutasyon yakalıyor).
# yeni bir dosya yoksa oradan yüklenir (SOZ + ENF en sık biçim + IVAR i/İ ile başlayan biçim var mı).
# 03.10 (madde 1): önbellek SEKMELİ METİN + C# okuma/yazma (eski JSON + PS döngüsü ders başına 18 sn; 15 derste ~4 dk).
#   Sözlükler yalnız ARANIR (dolaşılmaz) -> yükleme sırası sonucu değiştirmez. Eşdeğerlik: JSON'dan yüklenen = TSV'den yüklenen (03.10 ölçüldü).
. (Join-Path $kok 'arac\sozluk-hizli.ps1')
$SOZ_YOL=Join-Path $ONB_DIR 'turkce-sozluk-onbellek.tsv'; $SOZ=@{}; $ENF=@{}; $IVAR=@{}; $sozYuklendi=$false
$cacheDosyalar=@(Get-ChildItem (Join-Path $kok 'veri\fabrika\kalip-parti-*.json'))
if(Test-Path $SOZ_YOL){ $enYeni=($cacheDosyalar | Measure-Object LastWriteTime -Maximum).Maximum; if((Get-Item $SOZ_YOL).LastWriteTime -gt $enYeni){ try{ [TtSozluk]::Yukle($SOZ_YOL,$SOZ,$ENF,$IVAR); $sozYuklendi=$true }catch{ $SOZ=@{}; $ENF=@{}; $IVAR=@{}; $sozYuklendi=$false } } }
if(-not $sozYuklendi){
foreach($cf in $cacheDosyalar){
  try{ $c=Get-Content $cf.FullName -Raw -Encoding UTF8 | ConvertFrom-Json }catch{ continue }
  foreach($pp in $c.PSObject.Properties){
    $v=$pp.Value; $metinler=@("$($v.soru)","$($v.hap)","$($v.sinav_taktigi)","$($v.notlandirici)","$($v.konu)")
    if($v.siklar){ foreach($h in 'A','B','C','D','E'){ $metinler+="$($v.siklar.$h)" } }
    # 04.09: açıklama + adım anlatımları da korpusa (İş-SGK partisinin hap/tuzak satırları ASCII'ydi, sözlük bu biçimleri tanımıyordu)
    if($v.aciklama){ foreach($h in 'A','B','C','D','E'){ if($v.aciklama.PSObject.Properties[$h] -and $v.aciklama.$h -is [string]){ $metinler+="$($v.aciklama.$h)" } } }
    foreach($a0 in @($v.adimlar)){ if($a0 -and $a0.PSObject.Properties['anlatim']){ $metinler+="$($a0.anlatim)" } }
    if($v.sade){ $metinler+="$($v.sade.dogru)"; foreach($kv0 in @($v.sade.kavramlar)){ if($kv0){ $metinler+="$($kv0.tanim)" } } }
    foreach($mt in $metinler){ [TtSozluk]::Ekle($SAY,$mt) }   # 03.10: eski PS iç döngüsünün birebir C# karşılığı (Katla + tr-TR küçültme + aynı karşılaştırıcı)
  }
}
foreach($k in $SAY.Keys){
  # DİKKAT: PS harf ayırmaz - '$enF' yazılırsa $ENF sözlüğünü EZER (04.09'da 17.847 hata üretti). Kısa ad yok.
  $h=$SAY[$k]; $enIyi=$null; $enIyiN=0; $asciiN=0; $enSikBicim=$null; $enSikSayi=0
  foreach($y in $h.Keys){ if($h[$y] -gt $enSikSayi){ $enSikBicim=$y; $enSikSayi=$h[$y] }; if($y.StartsWith('i') -or $y.StartsWith('İ')){ $IVAR[$k]=$true }; if($y -eq $k){ $asciiN=$h[$y] } elseif($h[$y] -gt $enIyiN){ $enIyi=$y; $enIyiN=$h[$y] } }
  if($enSikBicim){ $ENF[$k]=$enSikBicim }
  if($enIyi -and $enIyiN -ge 2 -and $enIyiN -ge 3*$asciiN){ $SOZ[$k]=$enIyi }
}
[TtSozluk]::Yaz($SOZ_YOL,$SOZ,$ENF,$IVAR)
}
# 05.09: korpusta yeterince geçmeyen sık maliyet/muhasebe kelimeleri (tabloda "yuklenir", "kismi", "Bos" kalıyordu) — sabit yedek
$SABIT_SOZ=@{ yuklenir='yüklenir'; yuklenen='yüklenen'; yuklenecek='yüklenecek'; yukleme='yükleme'; kismi='kısmı'; kisim='kısım'; bos='boş'; uretim='üretim'; degisken='değişken'; kullanim='kullanım'; orani='oranı'; gideri='gideri'; toplami='toplamı'; kapasite='kapasite'; calismayan='çalışmayan'; sapmasi='sapması'; farki='farkı'; esdeger='eşdeğer'; birim='birim'; dagitim='dağıtım'; dagitimi='dağıtımı'; sonucu='sonucu'; tutari='tutarı'; hesabi='hesabı'; maliyeti='maliyeti'; isci='işçi'; iscilik='işçilik'; iscilik_='işçilik'; hammadde='hammadde'; malzeme='malzeme'; yari='yarı'; mamul='mamul'; satilan='satılan'; satis='satış'; satislar='satışlar'; donem='dönem'; donemi='dönemi'; gelir='gelir'; kar='kâr'; kari='kârı'; zarar='zarar'; zarari='zararı'; olcek='ölçek'; olcum='ölçüm'; yontemi='yöntemi'; yontem='yöntem'; oran='oran'; oranla='oranla'; carpim='çarpım'; bolum='bölüm'; eksik='eksik'; fazla='fazla'; yuk='yük'; sabit='sabit'; gercek='gerçek'; gerceklesen='gerçekleşen'; buyuk='büyük'; kucuk='küçük'; ucret='ücret'; ucreti='ücreti'; ayrilan='ayrılan'; ayrilmis='ayrılmış'; islem='işlem'; isletme='işletme'; sirket='şirket'; ortak='ortak'; urun='ürün'; urunler='ürünler'; urunu='ürünü'; agirlik='ağırlık'; agirlikli='ağırlıklı'; fiili='fiili'; butce='bütçe'; butcelenen='bütçelenen'; standart='standart'; olculen='ölçülen' }
foreach($k0 in $SABIT_SOZ.Keys){ if(-not $SOZ.ContainsKey($k0)){ $SOZ[$k0]=$SABIT_SOZ[$k0] } }
# 25.12.2026 ÖĞRENİLEN İKİ YANLIŞ: sözlük metinlerden öğrenildiği için kosu 655'te "pes etmez" 3 soruda "peş etmez" oldu, 3 konu adı "dönem ayirici" kaldı. Kelime kesin:
$SOZ.Remove('pes'); $ENF['pes']='pes'; $SOZ['ayirici']='ayırıcı'
"turkce sozluk: $($SOZ.PSBase.Count) kelime (en sık biçim $($ENF.PSBase.Count) kök)$(if($sozYuklendi){ ' · önbellekten' } else { ' · yeniden kuruldu' })"
"deneme: " + (TurkceOnar 'Simdi farki hesapliyoruz: satis hasilati sermaye payini gecerse artan kisim kar sayilir. 100 KASA (BORC) 130.000 TL')
# 04.09 Cem "@{ne_soruluyor=...} bu ne?": model açıklamayı bazen YAPILI nesne döndürüyor; string'e çevrilince PS
# hashtable dökümü ekrana düşüyordu. Üreticideki AciklamaDuz'un aynısı: alanlardan okunur metin derlenir.
function AciklamaDuz($a){
  if($null -eq $a){ return '' }
  if($a -is [string]){ return $a }
  $p=New-Object System.Collections.Generic.List[string]
  if($a.PSObject.Properties['ne_soruluyor'] -and $a.ne_soruluyor){ $p.Add("Ne soruluyor: $($a.ne_soruluyor)") }
  if($a.PSObject.Properties['kural'] -and $a.kural){ $p.Add("Kural: $($a.kural)") }
  if($a.PSObject.Properties['tuzak'] -and $a.tuzak){ $p.Add("$($a.tuzak)") }
  if($a.PSObject.Properties['hesap'] -and $a.hesap){ $p.Add("Hesap: $($a.hesap)") }
  if($a.PSObject.Properties['dogrusu'] -and $a.dogrusu){ $p.Add("Doğrusu: $($a.dogrusu)") }
  if($p.Count -eq 0){ foreach($pr in $a.PSObject.Properties){ $p.Add("$($pr.Value)") } }
  return ($p -join ' ')
}
# 06.10.2026: tuzak adı ayırıcı arac/tuzak-ayir.ps1'e taşındı (kalıntı koruması + öz-sınav; 'Ne soruluyor' başlık olmasın). Eski kural TuzakAyirHam'da aynen.
. (Join-Path $kok 'arac\tuzak-ayir.ps1')
# yapılı yanlış-şık açıklamasında tuzak metni 'tuzak' alanındadır ("[Genel Üretim Gideri İhmali] Tuzağı: ..."); ad oradan alınır,
# "Ne soruluyor" satırı tuzak adı sanılmaz (04.09 kp-28'de görüldü)
function TuzakMetin($a){
  if($null -eq $a){ return '' }
  if($a -is [string]){ return $a }
  if($a.PSObject.Properties['tuzak'] -and $a.tuzak){ $t="$($a.tuzak)"; if($a.PSObject.Properties['dogrusu'] -and $a.dogrusu){ $t+=" Doğrusu: $($a.dogrusu)" }; return $t }
  return (AciklamaDuz $a)
}
# 12.09: sayıya çevrilemeyen doldur hücreleri — sessiz atlanmaz, sonda sayılıp yazılır (kör kalma kuralı).
$script:DOLDUR_SAYISIZ=New-Object System.Collections.Generic.List[object]
$script:SIK_CELISKI=New-Object System.Collections.Generic.List[string]; $script:SIK_BELIRSIZ=New-Object System.Collections.Generic.List[string]   # 31.10 şık karnesi yön sayımı (yayın günlüğü)
# 25.12 SAYFA_SABIT: parti kaydındaki sayfa_sabit nesnesi, basımın sonunda sorunun aynı adlı sayfa alanının üstüne yazılır (elle düzeltilmiş anahtar /
#   oyunBonus / hesaplar gibi basımda yeniden hesaplanan alanlar). Kimlik, kök, şık, doğru harf, ders, dönem ve ölçüm buradan DEĞİŞMEZ (hakem partideki metni okur).
#   GÖRMEZ: parti sonradan onarılırsa sabit eski metinde kalır; onarım sayfa_sabit'i de yenilemeli ya da silmeli.
$SAYFA_SABIT=@{}; $SAYFA_SABIT_YASAK=@('id','soru','siklar','dogru','ders','donem','olcum')
$sorular=@()
foreach($x in $sec){
  $v=$x.v; $d="$($v.dogru)"; $acD=AciklamaDuz $v.aciklama.$d
  $kural=''; $olay=''
  $m=[regex]::Match($acD,'(?s)Kural:\s*(.*?)(?=(Hesap:|Bu olayda:|Doğrusu:|Dogrusu:|$))'); if($m.Success){ $kural=$m.Groups[1].Value.Trim() }
  $m2=[regex]::Match($acD,'(?s)(Hesap:|Bu olayda:)\s*(.*?)(?=(Doğrusu:|Dogrusu:|$))'); if($m2.Success){ $olay=$m2.Groups[2].Value.Trim() }
  if(-not $kural){ $kural=$acD }
  $tz=@{}; foreach($h in 'A','B','C','D','E'){ if($h -ne $d -and $v.aciklama.$h){ $tz[$h]=TuzakAyir (TuzakMetin $v.aciklama.$h) } }
  $kayit=@(); if($x.ky){ foreach($og in @($x.ky.ogeler.borc)){ $kayit+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='B' } }; foreach($og in @($x.ky.ogeler.alacak)){ $kayit+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='A' } } }
  # 07.09: şemadaki BÜTÜN kayıtlar (başlıklarıyla) tablonun altına; tek kayıtsa boş kalır, JS $kayit'i kullanır
  $kayitlar=@(); if($x.PSObject.Properties['kyAll'] -and @($x.kyAll).Count -gt 1){ foreach($kk in @($x.kyAll)){ $satirK=@(); foreach($og in @($kk.ogeler.borc)){ $satirK+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='B' } }; foreach($og in @($kk.ogeler.alacak)){ $satirK+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='A' } }; $kayitlar+=@{ baslik=(TurkceOnar ("$($kk.baslik)" -replace '^\d+\)\s*','')); kayit=$satirK } } }
  $siklar=@{}; foreach($h in 'A','B','C','D','E'){ if($v.siklar.$h){ $siklar[$h]="$($v.siklar.$h)" } }
  # ogretmen anlatimli adimlar (genc dili) + cozum tablosu + soruda verilen hucreler
  $adimlar=@(); foreach($a in @($v.adimlar)){ if(-not $a){ continue }
    $fm="$($a.formul)".Trim(); $an=TurkceOnar "$($a.anlatim)"
    # 04.09 Cem'e gösterilen İş-SGK sorusunda 4 adımın başlığı boştu: başlık yoksa anlatımın ilk cümlesi başlık olur
    if(-not $fm){ $fm=(($an -split '(?<=[.!?])\s+')[0]); if($fm.Length -gt 110){ $fm=$fm.Substring(0,108)+'…' } }
    $fmT=TurkceOnar $fm
    # 05.09 (kalıp-2 pilotu): model sonuç adımını iki kez yazdı (adım 6 ve 7 aynı ad, aynı sonuç). Ad ve sonuç önceki adımla
    # aynıysa yeni adım açılmaz, anlatımı öncekine eklenir.
    $adAyni=$false
    if($adimlar.Count){ $onc=$adimlar[$adimlar.Count-1].formul; $adK={ param($f) $p=@("$f" -split '\s=\s'); @(($p[0] -replace '\s+',' ').Trim().ToLowerInvariant(), ($p[-1] -replace '\s*\([^)]*\)','' -replace '\s+',' ').Trim().ToLowerInvariant()) }
      $k1=& $adK $onc; $k2=& $adK $fmT; if($k1[0] -eq $k2[0] -and $k1[1] -eq $k2[1] -and $k1[0] -notmatch '^(verilen|soruda ne var|yanlış yol)'){ $adAyni=$true } }
    if($adAyni){ $adimlar[$adimlar.Count-1].anlatim=($adimlar[$adimlar.Count-1].anlatim+' '+$an).Trim(); "    adım birleştirildi (tekrar): $fmT"; continue }
    # ⛔ 12.09.2026 — TEK SORU BÜTÜN YAYINI ÖLDÜRÜYORDU. c5 sonrası iki yayın koşusu
    #   "Cannot convert value "Verilen" to type "System.Int32"" ile düştü; ~500 ödenmiş
    #   soru siteye çıkamadı. Sebep: `doldur` ögesi normalde [satır,sütun] ÇİFTİ, ama
    #   model bir soruda (kalip-parti-sgs-c5-fmuh-kolay-r1 / kp-19) ÜÇÜNCÜ öge olarak
    #   hücrenin DEĞERİNİ yazmış ('Verilen', '60-50', '10+5', '15/50', '%30'). Üçüncü öge
    #   ne burada ne aşağıda ne de sayfadaki JS'te okunuyor (hepsi yalnız p[0]/p[1]) —
    #   yani tamamen ölü yüktü, ama `[int]` onu da çevirmeye kalkıp koşuyu öldürüyordu.
    #   ⭐ ÖLÇÜLDÜ (647 parti, 17.835 doldur ögesi): yeni ifade eskisiyle 17.830 ögede
    #     BİREBİR aynı sonucu veriyor, 0 fark; yalnız eskinin çöktüğü 5 hücreyi kurtarıyor.
    #     İlk denememde `[int]::TryParse` yazmıştım: boş/null ögede eski `0`, yeni `""`
    #     veriyordu -> 7.384 sapma. Prova onu yakaladı. Doğru biçim `try{[int]}catch{metin}`:
    #     eski ne yapıyorsa aynen o, sadece çökmüyor.
    $adimH=@{ anlatim=$an; formul=$fmT; doldur=@(@($a.doldur) | ForEach-Object { ,@(@($_ | ForEach-Object { try{ [int]$_ }catch{ [void]$script:DOLDUR_SAYISIZ.Add("$($x.id): '$_'"); "$_" } })) }) }
    foreach($fx in 'sik','karar','paragraf'){ if($a.PSObject.Properties[$fx] -and "$($a.$fx)".Trim()){ $adimH[$fx]="$($a.$fx)".Trim() } }   # 07.09 Ö56: teori dersi şık adımları
    $adimlar+=$adimH }
  # 31.10 ŞIK KARNESİ YÖNÜ (# ---- sik-karne): kök yönü kesinse şık kararı anahtarla denetlenir; çelişen karar sayfaya anahtara göre gider
  $skd=SikKarneDuzelt $adimlar $d "$($v.soru)" "$($x.et)" $siklar
  if($skd.celiski){ [void]$script:SIK_CELISKI.Add("$($x.et)/$($x.id) ($($skd.celiski) şık, kök $($skd.yon))"); "    şık karnesi karar anahtarla çelişti [$($x.id)]: $($skd.celiski) şık anahtara göre basıldı (kök $($skd.yon))" }
  elseif($skd.sik -and $skd.yon -eq 'belirsiz'){ [void]$script:SIK_BELIRSIZ.Add("$($x.et)/$($x.id)") }
  # 04.09 FAZ S: sade Doğrusu + sınav dili + yanlış şık sade nedeni + anahtar kavramlar (üretici cache'inden; yoksa null)
  $sade=$null
  if($v.PSObject.Properties['sade'] -and $v.sade -and $v.sade.dogru){
    $ss=@{}; if($v.sade.siklar){ foreach($p in $v.sade.siklar.PSObject.Properties){ $ss[$p.Name]=(TurkceOnar "$($p.Value)") } }
    # kaynak künyesi ambar adıyla gelir ("VUK (213 s.K.) m.275 - İmal edilen emtia"); öğrenciye sınav diliyle gösterilir
    $KaynakAdSade={ param($ka) $x="$ka" -replace '\s+-\s.*$',''
      $x=$x -replace '^VUK\b','Vergi Usul Kanunu' -replace '^TTK\b','Türk Ticaret Kanunu' -replace '^TBK\b','Türk Borçlar Kanunu' -replace '^GVK\b','Gelir Vergisi Kanunu' -replace '^KVK\b','Kurumlar Vergisi Kanunu' -replace '^İş K\.','İş Kanunu' -replace '^KDVK\b','Katma Değer Vergisi Kanunu'
      $x=$x -replace '\s*\(\d+ s\.K\.\)','' -replace '\bm\.(\d+)(/\w+)?','$1$2. madde' -replace '\bp\.(\d+)','paragraf $1' -replace '^THP (\d+)','Tekdüzen Hesap Planı $1' -replace '\s*\[\d+/\d+\]',''
      $x.Trim() }
    $kvL=@(); foreach($kv in @($v.sade.kavramlar)){ if($kv -and $kv.ad){ $kvL+=@{ ad=(TurkceOnar "$($kv.ad)"); tanim=(TurkceOnar "$($kv.tanim)"); kaynak=(& $KaynakAdSade $kv.kaynak) } } }
    $sade=@{ dogru=(TurkceOnar "$($v.sade.dogru)"); sinav=(TurkceOnar "$($v.sade.sinav)"); siklar=$ss; kavramlar=$kvL }
  }
  $kural=TurkceOnar $kural; $olay=TurkceOnar $olay
  # Cem 03.09 "öğretmen kısmı yok": üretici tablosuz soruya adım yazmamış -> adımlar eldeki kural + kayıttan
  # OTOMATİK kurulur (verilenler → kural → borç → alacak → denklik). Model çağrısı yok; içerik cache'ten.
  if($adimlar.Count -eq 0 -and $kayit.Count){
    $tutarlar=@($kayit | ForEach-Object { $_.tutar } | Select-Object -Unique)
    $adimlar+=@{ anlatim="Soru bize şunları vermiş: $($tutarlar -join ' TL, ') TL. Bunları biz bulmadık, soru verdi. Önce hangi işlem olduğunu anlayalım: $(($v.konu -replace '\s+',' '))."; formul="Verilen tutar = $($tutarlar -join ' / ') (soruda verilen)"; doldur=@() }
    $adimlar+=@{ anlatim=$kural; formul="Kural: $((TurkceOnar "$($v.konu)"))"; doldur=@() }
    foreach($r in ($kayit | Where-Object { $_.taraf -eq 'B' })){ $adimlar+=@{ anlatim="Önce borç tarafı. $($r.hesap) hesabı artıyor, o yüzden borç yazıyoruz. Dikkat: tarafı yanlış seçersen kayıt denk görünse de yanlıştır."; formul="$($r.hesap) (BORÇ) $($r.tutar) (soruda verilen)"; doldur=@() } }
    foreach($r in ($kayit | Where-Object { $_.taraf -eq 'A' })){ $adimlar+=@{ anlatim="Şimdi alacak tarafı. $($r.hesap) hesabına alacak yazıyoruz; borcun karşılığı budur."; formul="$($r.hesap) (ALACAK) $($r.tutar) (soruda verilen)"; doldur=@() } }
    $bT=[decimal]0; $aT=[decimal]0; foreach($r in $kayit){ $s=("$($r.tutar)" -replace '(?i)\s*tl\s*','' -replace '[^\d\.,]',''); if($s){ try{ $n=[decimal]::Parse($s,[Globalization.CultureInfo]::GetCultureInfo('tr-TR')); if($r.taraf -eq 'B'){ $bT+=$n } else { $aT+=$n } }catch{} } }
    $adimlar+=@{ anlatim="Son kontrol: borç toplamı alacak toplamına eşit, kayıt denk. Şimdi aynı kaydı sen sürükleyerek yap."; formul="Borç toplamı $($bT.ToString('N0',[cultureinfo]::GetCultureInfo('tr-TR'))) = Alacak toplamı $($aT.ToString('N0',[cultureinfo]::GetCultureInfo('tr-TR'))) → denk"; doldur=@() }
    "    adım sentezlendi ($($adimlar.Count)): $($v.konu)"
  }
  foreach($h in @($tz.Keys)){ $tz[$h]=@{ ad=(TurkceOnar $tz[$h].ad); metin=(TurkceOnar $tz[$h].metin) } }
  # 05.09 Cem: tablo hücreleri ASCII kalıyordu ("Degisken", "Bos kapasite") → Türkçe onarım hücrelere de
  $tablo=$null; if($v.cozum_tablo -and $v.cozum_tablo.satirlar){ $tablo=@{ basliklar=@($v.cozum_tablo.basliklar | ForEach-Object { TurkceOnar "$_" }); satirlar=@(@($v.cozum_tablo.satirlar) | ForEach-Object { ,(OranYuzdeSatir @(@($_) | ForEach-Object { TurkceOnar "$_" })) }) } }
  elseif(-not $kayit.Count -and $adimlar.Count){
    # teori sorusu: ureticinin KAVRAM TABLOSU (Ne soruluyor / Kural / Bu olayda / Dogru sik) — adimlarin doldur hedefi
    # 06.09 Cem (kalıp-6): üreticinin "Ne soruluyor" cümlesi ayırt edici olguyu yazıp cevabı ele veriyordu ("az gösterilmesi riski…")
    # → satır artık sorunun KENDİ KÖKÜ (soru işaretiyle biten son cümle); kök cevabı ele veremez.
    $satT=@(); $kokM=[regex]::Match("$($v.soru)",'((?:\d\.(?=\d|\s+[a-zçğıöşü])|[^.?!\n]){8,}\?)\s*$'); $neSor=$(if($kokM.Success){ $kokM.Groups[1].Value.Trim() } else { $neT=[regex]::Match($acD,'(?s)Ne soruluyor:\s*(.*?)(?=Kural:|Hesap:|Bu olayda:|Doğrusu:|Dogrusu:|$)'); if($neT.Success){ $neT.Groups[1].Value.Trim() } else { '' } }); if($neSor){ $satT+=,@('Ne soruluyor',(TurkceOnar $neSor)) }
    if($kural){ $satT+=,@('Kural',$kural) }; if($olay){ $satT+=,@('Bu olayda',$olay) }; $satT+=,@('Doğru şık',"$d) $($siklar[$d])")
    if($satT.Count -ge 2){ $tablo=@{ basliklar=@('Adım','İçerik'); satirlar=$satT } }
    # 07.09 Ö56 ŞIK KARNESİ: adımlar "sik" alanı taşıyorsa ("bir olay, beş karar" dersi) kavram tablosu yerine beş satırlık şık karnesi:
    # şık · kaynak paragrafı · karar (doğru/YANLIŞ ifade); her şık adımı kendi satırını açar, öğrenci dersin dolduğunu görür
    $sikAd=@($adimlar | Where-Object { $_.ContainsKey('sik') -and $_.sik })
    if($sikAd.Count -ge 3){ $satK=@()
      foreach($hh in 'A','B','C','D','E'){ if(-not $siklar.ContainsKey($hh)){ continue }; $st=@($sikAd | Where-Object { "$($_.sik)".ToUpperInvariant() -eq $hh } | Select-Object -First 1)
        $kr=$(if($st.Count -and $st[0].ContainsKey('karar')){ "$($st[0].karar)" } else { '' }); $pg=$(if($st.Count -and $st[0].ContainsKey('paragraf')){ "$($st[0].paragraf)" } else { '' })
        $kisa="$($siklar[$hh])"; if($kisa.Length -gt 58){ $kisa=$kisa.Substring(0,56)+'…' }
        $satK+=,@("$hh) $kisa", $(if($pg){ $pg } else { '—' }), $(if($kr -match '^(?i)y'){ 'YANLIŞ ifade' } elseif($kr){ 'doğru ifade' } else { '?' })) }
      $tablo=@{ basliklar=@('Şık','Kaynak','Karar'); satirlar=$satK }; "    şık karnesi [$($x.id)]: $($satK.Count) şık" }
  }
  # 06.09 ölçüldü: verilen çiftleri cache'te hem [r,c] hem {value:[r,c]} biçiminde; eski kod yalnız .value okuyordu, dizi biçimi 0 verilen sayılıyordu
  $verilen=@(); foreach($vv in @($v.verilen)){ $arr=$(if($vv -and $vv.PSObject.Properties['value']){ @($vv.value) } else { @($vv) }); if($arr.Count -ge 2){ $verilen+=,@([int]$arr[0],[int]$arr[1]) } }
  # 07.09 Ö55(3) (Cem TMS 36 ekranı: "Doğru şık" 1. adımda açıktı): TEORİ tablosunu builder kurar, üretici onu hiç görmez; üreticinin
  # doldur/verilen koordinatları ([2,1] = Doğru şık) anlamsızdır. Teori tablosunda hedefler DETERMİNİSTİK: 'Ne soruluyor' verilen ·
  # 'Kural' → ilk "Kural" adımı · 'Bu olayda' + 'Doğru şık' → SONUÇ adımı (Yanlış yol / Ters durum / Senin seçimin'den önceki son adım).
  if($tablo -and "$(@($tablo.basliklar)[0])" -eq 'Adım' -and $adimlar.Count -gt 1){
    $tRows=@($tablo.satirlar); $rowOf={ param($ad) $k=-1; for($q=0;$q -lt $tRows.Count;$q++){ if("$(@($tRows[$q])[0])" -eq $ad){ $k=$q } }; $k }
    for($ai=0;$ai -lt $adimlar.Count;$ai++){ $adimlar[$ai].doldur=@() }
    $verilen=@(); $rN=& $rowOf 'Ne soruluyor'; if($rN -ge 0){ $verilen=@(,@($rN,1)) }
    $kuralI=-1; for($ai=1;$ai -lt $adimlar.Count;$ai++){ if("$($adimlar[$ai].formul)" -match '^\s*Kural'){ $kuralI=$ai; break } }; if($kuralI -lt 0){ $kuralI=[Math]::Min(1,$adimlar.Count-1) }
    $sonucI=-1; for($ai=$adimlar.Count-1;$ai -ge 0;$ai--){ if("$($adimlar[$ai].formul)" -notmatch '^\s*(Yanlış yol|Ters durum|Senin seçimin|En sık hata|Tuzak)'){ $sonucI=$ai; break } }; if($sonucI -lt 0){ $sonucI=$adimlar.Count-1 }
    $rK=& $rowOf 'Kural'; $rO=& $rowOf 'Bu olayda'; $rD=& $rowOf 'Doğru şık'
    if($rK -ge 0){ $adimlar[$kuralI].doldur=@(,@($rK,1)) }
    $dS=@(); if($rO -ge 0){ $dS+=,@($rO,1) }; if($rD -ge 0){ $dS+=,@($rD,1) }; if($dS.Count){ $adimlar[$sonucI].doldur=@($dS) }
    "    teori tablosu [$($x.id)]: Kural -> adım $($kuralI+1) · Doğru şık -> adım $($sonucI+1) (sonuç)"
  }
  elseif($tablo -and "$(@($tablo.basliklar)[0])" -eq 'Şık' -and $adimlar.Count -gt 1){
    # 07.09 Ö56: şık karnesinde her şık adımı kendi satırının kaynak+karar hücrelerini açar; başka hedef yok
    $verilen=@(); for($ai=0;$ai -lt $adimlar.Count;$ai++){ $adimlar[$ai].doldur=@() }
    $tRows=@($tablo.satirlar)
    for($ai=0;$ai -lt $adimlar.Count;$ai++){ if(-not ($adimlar[$ai].ContainsKey('sik') -and $adimlar[$ai].sik)){ continue }; $hh="$($adimlar[$ai].sik)".ToUpperInvariant(); $r=-1; for($q=0;$q -lt $tRows.Count;$q++){ if("$(@($tRows[$q])[0])" -like "$hh)*"){ $r=$q } }
      if($r -ge 0){ $dl=New-Object System.Collections.Generic.List[object]; $dl.Add(@($r,1)); $dl.Add(@($r,2)); $adimlar[$ai].doldur=$dl.ToArray() } }
  }
  # 06.09 VERİLENLER BLOĞU (Cem "1 yap"): tablo VERİLENLER → HESAP → SONUÇ diye kurulur. Sorudaki her sayı kendi satırında
  # (ad + değer; anlam Adım 1'de listelenir). Hesap satırları ve adım koordinatları $kay kadar aşağı kayar; Adım 1 verilen satırlarını açar.
  $verilenler=@(); $VER_N=0
  if($v.PSObject.Properties['verilenler'] -and @($v.verilenler).Count -and $tablo -and $tablo.satirlar){
    $verilenler=@(@($v.verilenler) | ForEach-Object { @{ ad=(TurkceOnar "$($_.ad)"); deger="$($_.deger)"; anlam=(TurkceOnar "$($_.anlam)") } })
    $VER_N=$verilenler.Count; $kay=$VER_N+2; $cols=[Math]::Max(2,@($tablo.basliklar).Count)
    $dolgu=@(); if($cols -gt 2){ $dolgu=@(1..($cols-2) | ForEach-Object { '-' }) }
    $yeniSat=@(); $yeniSat+=,(@('VERİLENLER')+@(1..($cols-1) | ForEach-Object { '-' }))
    foreach($vv in $verilenler){ $yeniSat+=,(@($vv.ad,$vv.deger)+$dolgu) }
    $yeniSat+=,(@('HESAP')+@(1..($cols-1) | ForEach-Object { '-' }))
    foreach($st in @($tablo.satirlar)){ $yeniSat+=,@($st) }
    $tablo=@{ basliklar=$tablo.basliklar; satirlar=$yeniSat }
    # PS 5.1 tuzağı (06.09 ölçüldü): tek çiftli liste düz 2 sayıya iniyor, boru içinde `[int]$_[0]+$kay` Object[] hatası veriyor
    # → çiftler List[object] ile kurulur, tek çift düz gelmişse sarılır, dönüş `,` ile korunur.
    function Kaydir($liste,[int]$k){ $out=New-Object System.Collections.Generic.List[object]; $arr=@($liste); if($arr.Count -eq 2 -and -not ($arr[0] -is [array])){ $arr=@(,$arr) }
      foreach($p in $arr){ $pp=$(if($p -and $p.PSObject.Properties['value']){ @($p.value) } else { @($p) }); if($pp.Count -lt 2){ continue }; $r0=[int]$pp[0]; $c0=[int]$pp[1]; $out.Add(@(($r0+$k),$c0)) }; return ,$out.ToArray() }
    $verilen=Kaydir $verilen $kay; $vl=New-Object System.Collections.Generic.List[object]; foreach($p in @($verilen)){ $vl.Add($p) }; for($q=1;$q -le $VER_N;$q++){ $vl.Add(@($q,1)) }; $verilen=$vl.ToArray()
    for($ai=0;$ai -lt $adimlar.Count;$ai++){ $adimlar[$ai].doldur=Kaydir $adimlar[$ai].doldur $kay }
    if($adimlar.Count -and "$($adimlar[0].formul)" -match '^(Verilen|Soruda ne var)'){ $d0=New-Object System.Collections.Generic.List[object]; for($q=1;$q -le $VER_N;$q++){ $d0.Add(@($q,1)) }; foreach($p in @($adimlar[0].doldur)){ $d0.Add($p) }; $adimlar[0].doldur=$d0.ToArray() }
  }
  # 06.09 Cem "1 ve 2 yap" (GM-2): HEDEFSİZ HESAP HÜCRESİ KAPISI. TMS 40'ta "Birikmiş maliyet / GUD farkı" hücreleri 11. adıma kadar "?" kaldı,
  # çünkü model kayıt adımlarına koordinat yazmamıştı. Hiçbir adımın doldur listesinde olmayan hesap hücresi, DEĞERİNİ (1.300.000) ya da
  # satır ADINI anan ilk hesap adımına bağlanır; hiçbiri anmıyorsa yalnız son adımda açılır ve rapora yazılır. Model çağrısı yok.
  if($tablo -and $tablo.satirlar -and $adimlar.Count -gt 1){
    $hedefli=New-Object 'System.Collections.Generic.HashSet[string]'
    for($ai=0;$ai -lt $adimlar.Count;$ai++){ foreach($p in @($adimlar[$ai].doldur)){ $pp=$(if($p -and $p.PSObject.Properties['value']){ @($p.value) } else { @($p) }); if($pp.Count -ge 2){ [void]$hedefli.Add("$($pp[0]),$($pp[1])") } } }
    foreach($p in @($verilen)){ $pp=$(if($p -and $p.PSObject.Properties['value']){ @($p.value) } else { @($p) }); if($pp.Count -ge 2){ [void]$hedefli.Add("$($pp[0]),$($pp[1])") } }
    $rows=@($tablo.satirlar); $basla=$(if($VER_N){ $VER_N+2 } else { 0 }); $sonIdx=$adimlar.Count-1
    for($r=$basla;$r -lt $rows.Count;$r++){ $st=@($rows[$r]); $ad="$($st[0])".Trim(); if($ad -match '^(VERİLENLER|HESAP)$'){ continue }
      for($c=1;$c -lt $st.Count;$c++){ $key="$r,$c"; if($hedefli.Contains($key)){ continue }; $val="$($st[$c])".Trim(); if(-not $val -or $val -eq '-' -or $val -eq '?'){ continue }
        # hücredeki her sayı (1.550.000 / 1.300.000 / 250.000 gibi çoklu da olur) ayrı aranır; hücre, SON sayısının bulunduğu adımda açılır
        $sayilar=@([regex]::Matches($val,'\d[\d.]*\d') | ForEach-Object { $_.Value -replace '\.','' } | Where-Object { $_.Length -ge 3 })
        $adAnah=(($ad -replace '[:()]',' ') -split '\s+' | Where-Object { $_.Length -ge 4 -and $_ -notmatch '^\d+$' } | Select-Object -First 1)
        $sec=-1
        foreach($sy in $sayilar){ for($ai=1;$ai -lt $sonIdx;$ai++){ $met="$($adimlar[$ai].formul) $($adimlar[$ai].anlatim)"; if($met -match '^(Verilen|Soruda ne var)'){ continue }; $metD=($met -replace '\.(?=\d{3})','')
          if($metD -match ('(?<![\d])'+[regex]::Escape($sy)+'(?![\d])')){ if($ai -gt $sec){ $sec=$ai }; break } } }
        if($sec -lt 0 -and $adAnah){ for($ai=1;$ai -lt $sonIdx;$ai++){ $met="$($adimlar[$ai].formul) $($adimlar[$ai].anlatim)"; if($met -match ('(?i)'+[regex]::Escape($adAnah))){ $sec=$ai; break } } }
        if($sec -ge 0){ $dl=New-Object System.Collections.Generic.List[object]; foreach($p in @($adimlar[$sec].doldur)){ $pp=$(if($p -and $p.PSObject.Properties['value']){ @($p.value) } else { @($p) }); if($pp.Count -ge 2){ $dl.Add(@([int]$pp[0],[int]$pp[1])) } }; $dl.Add(@($r,$c)); $adimlar[$sec].doldur=$dl.ToArray(); [void]$hedefli.Add($key)
          Write-Host "  hedefsiz hücre bağlandı [$($x.id)]: '$ad' = $val -> adım $($sec+1)" -ForegroundColor DarkGray }
        else { Write-Host "  HEDEFSİZ HÜCRE [$($x.id)]: '$ad' = $val hiçbir adımda anılmıyor, yalnız son adımda açılır" -ForegroundColor Yellow }
      }
    }
  }
# --- OYUN SORUSU (Cem 04.09 "kaydı sen yap kısmında soru farklı sorsak"): ikiz varsa ikiz; yoksa AYNI OLAY, YENİ TUTARLAR
  # (tüm tutarlar aynı katsayıyla ölçeklenir; oranlar, günler, yıllar dokunulmaz - doğrusal kayıtlarda geçerli)
  $oyun=$null
  # 06.09 Cem (VUK 328 kâr sorusu ekranı: "iki kolon var, bir sürü kayıt atmam lazım"): oyun tipi SORU TİPİNİ izler. Sınav kâr TUTARI soruyorsa
  # "Sen yap" = ikiz tabloyu doldur; yevmiye şeması olsa da kayıt oyunu öne geçmez. Kayıt oyunu yalnız kayıt sorusunda (ya da tablo ikizi yoksa).
  $hesaplamaMi=($v.cozum_tablo -and $v.cozum_tablo.satirlar -and $v.ikiz -and $v.ikiz.PSObject.Properties['tablo'] -and $v.ikiz.tablo -and $v.ikiz.tablo.satirlar)
  if(-not $hesaplamaMi -and $v.ikiz -and $v.ikiz.ikiz_soru -and $v.ikiz_sema -and "$($v.ikiz_sema.tur)" -eq 'yevmiye'){
    $ik=@(); if($v.ikiz_sema.kayitlar){ $ik=@($v.ikiz_sema.kayitlar) } elseif($v.ikiz_sema.ogeler){ $ik=@(,([pscustomobject]@{baslik='';ogeler=$v.ikiz_sema.ogeler})) }
    if($ik.Count -eq 1 -and $ik[0].ogeler.borc -and $ik[0].ogeler.alacak){ $ok=@(); foreach($og in @($ik[0].ogeler.borc)){ $ok+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='B' } }; foreach($og in @($ik[0].ogeler.alacak)){ $ok+=@{ hesap=(TurkceOnar "$($og.hesap)"); tutar="$($og.tutar)"; taraf='A' } }; $oyun=@{ tur='ikiz'; soru=(TurkceOnar "$($v.ikiz.ikiz_soru)"); kayit=$ok; not='İkiz soru: aynı yöntem, yeni rakamlar.' } }
  }
  if(-not $oyun -and -not $hesaplamaMi -and $kayit.Count){
    $kat=[decimal]2; $tr=[cultureinfo]::GetCultureInfo('tr-TR')
    $olcek={ param($t) [regex]::Replace("$t",'\d{1,3}(?:\.\d{3})+(?:,\d+)?',{ param($m) try{ $n=[decimal]::Parse($m.Value,$tr); ($n*$kat).ToString('N0',$tr) }catch{ $m.Value } }) }
    $ok=@(); foreach($r in $kayit){ $ok+=@{ hesap=$r.hesap; tutar=(& $olcek $r.tutar); taraf=$r.taraf } }
    $oyun=@{ tur='olcek'; soru=(& $olcek "$($v.soru)"); kayit=$ok; not='Aynı olay, tutarlar değişti: kaydı yeni rakamlarla sen yap.' }
  }
  # Cem 04.09 "Sen çöz kaldırılmış; bir soru verip aynısını çözdürüyorduk": tablolu (hesaplama) sorularda ikiz = TABLO DOLDURMA
  # (üretici ikiz.tablo + verilen + bosluk üretir). Aday boş hücreleri yazar, hücre hücre ölçülür.
  if(-not $oyun -and $v.ikiz -and $v.ikiz.PSObject.Properties['tablo'] -and $v.ikiz.tablo -and $v.ikiz.tablo.satirlar){
    # 06.09: cache'te çift iki biçimde: [r,c] ya da {value:[r,c],Count:2} (PS boru sargısı ConvertTo-Json'da böyle yazılır) - ikisi de okunur
    $cift={ param($l) $o=New-Object System.Collections.Generic.List[object]; foreach($p in @($l)){ $arr=$(if($p -and $p.PSObject.Properties['value']){ @($p.value) } else { @($p) }); if($arr.Count -ge 2){ $o.Add(@([int]$arr[0],[int]$arr[1])) } }; ,$o.ToArray() }
    $itb=@{ basliklar=@(@($v.ikiz.tablo.basliklar) | ForEach-Object { TurkceOnar "$_" }); satirlar=@(@($v.ikiz.tablo.satirlar) | ForEach-Object { ,(OranYuzdeSatir @(@($_) | ForEach-Object { TurkceOnar "$_" })) }) }
    $oyun=@{ tur='tablo'; soru=(TurkceOnar "$($v.ikiz.ikiz_soru)"); hedef=(TurkceOnar "$($v.ikiz.hedef_cumle)"); tablo=$itb; verilen=(& $cift $v.ikiz.verilen); bosluk=(& $cift $v.ikiz.bosluk); not='İkiz soru: aynı yöntem, yeni rakamlar. Boş hücreleri sen doldur.' }
  }
  # 06.09 Cem (eksiler #2): hesaplama sorusunda yevmiye şeması BONUS oyun olur — tablo oyunu bitince "Bonus: kaydını da yap" (zorunlu değil, ikinci seviye)
  $oyunBonus=$null
  if($hesaplamaMi -and $kayit.Count){
    $katB=[decimal]2; $trB=[cultureinfo]::GetCultureInfo('tr-TR')
    $olcekB={ param($t) [regex]::Replace("$t",'\d{1,3}(?:\.\d{3})+(?:,\d+)?',{ param($m) try{ $n=[decimal]::Parse($m.Value,$trB); ($n*$katB).ToString('N0',$trB) }catch{ $m.Value } }) }
    $okB=@(); foreach($r in $kayit){ $okB+=@{ hesap=$r.hesap; tutar=(& $olcekB $r.tutar); taraf=$r.taraf } }
    $oyunBonus=@{ tur='olcek'; soru=(& $olcekB "$($v.soru)"); kayit=$okB; not='Bonus: aynı olay, tutarlar değişti; kâr tutarını buldun, şimdi kaydını da yap.' }
  }
  # 06.09 (Cem "geç"): konu girişi kartı (FAZ G) - Nöbetçi'nin 0. adımı
  $konuGiris=$null; if($v.PSObject.Properties['konu_giris'] -and $v.konu_giris -and $v.konu_giris.nedir){ $konuGiris=@{ nedir=(TurkceOnar "$($v.konu_giris.nedir)"); sinavda=(TurkceOnar "$($v.konu_giris.sinavda)"); yontemler=(TurkceOnar "$($v.konu_giris.yontemler)"); ornek=$(if($v.konu_giris.PSObject.Properties['ornek']){ TurkceOnar "$($v.konu_giris.ornek)" } else { '' }) }
    # 07.09 Ö54 iki katman: panel (nedir + panel_ornek) · Nöbetçi 0. adım (harita + terimler + desen)
    foreach($fx in 'panel_ornek','harita','desen'){ if($v.konu_giris.PSObject.Properties[$fx] -and "$($v.konu_giris.$fx)".Trim()){ $konuGiris[$fx]=(TurkceOnar "$($v.konu_giris.$fx)") } }
    if($v.konu_giris.PSObject.Properties['terimler'] -and $v.konu_giris.terimler){ $konuGiris['terimler']=@(@($v.konu_giris.terimler) | Where-Object { $_ -and $_.ad } | ForEach-Object { $tr=$_; @{ ad=(TurkceOnar "$($tr.ad)"); tanim=(TurkceOnar "$($tr.tanim)"); kim=$(if($tr.PSObject.Properties['kim']){ TurkceOnar "$($tr.kim)" } else { '' }); kaynak=$(if($tr.PSObject.Properties['kaynak']){ TurkceOnar "$($tr.kaynak)" } else { '' }) } }) } }
  # 07.09 KAPI-Ç: yanlış şıkların YANLIŞ YOLU ("950.000 - 845.000 = 105.000 (tazminatı kattın)") → panelde beş şık listesine
  $celY=$null; if($v.PSObject.Properties['celdirici_yol'] -and $v.celdirici_yol){ $celY=@{}; foreach($pc in $v.celdirici_yol.PSObject.Properties){ if("$($pc.Value)".Trim()){ $celY[$pc.Name]=(TurkceOnar "$($pc.Value)") } } }
  # 07.09 Ö54 TEŞHİS: her şık için ne sanıyorsun / aslında / nereden anlarsın / paragraf (üretici FAZ A, kural 12)
  $teshis=$null; if($v.PSObject.Properties['teshis'] -and $v.teshis){ $teshis=@{}; foreach($pt in $v.teshis.PSObject.Properties){ $o=$pt.Value; if(-not $o){ continue }; $teshis[$pt.Name]=@{ yanilgi=(TurkceOnar "$($o.yanilgi)"); gercek=(TurkceOnar "$($o.gercek)"); ayirt=(TurkceOnar "$($o.ayirt)"); paragraf="$($o.paragraf)" } } }
  if($adimlar.Count -and "$($adimlar[0].formul)" -match '^(Verilen|Soruda ne var|Soru bize)'){ $adimlar[0].verilenAdim=$true }
  # 06.09 (Cem "bu beşi geç" #4 öğrenci katmanı + #1 karne): üretici ölçümleri sayfaya taşınır — sim (öğretti mi), hesap kodu, aritmetik, pencere
  $simB=$null; foreach($sa in 'simulasyon_sonnet','simulasyon'){ if(-not $simB -and $v.PSObject.Properties[$sa] -and $v.$sa -and $v.$sa.PSObject.Properties['dogru_mu']){ $simB=@{ dogru=[bool]$v.$sa.dogru_mu; tur=$(if($v.$sa.PSObject.Properties['tur']){ "$($v.$sa.tur)" } else { 'hesap' }) } } }   # 10.10 Cem: model adı yayına (sayfa/kasa) girmez
  $olcum=@{ sim=$simB; hesapKod=$(if($v.PSObject.Properties['hesap_kod']){ @($v.hesap_kod).Count } else { $null }); aritmetik=$(if($v.PSObject.Properties['aritmetik']){ @($v.aritmetik).Count } else { $null }); sonDonem=$(if($v.PSObject.Properties['son_donem']){ [int]$v.son_donem } else { $null }); pencere=$(if($v.PSObject.Properties['pencere']){ [int]$v.pencere } else { $null }); capa=$(if($v.PSObject.Properties['capa_kaynak']){ "$($v.capa_kaynak)" } else { '' }); hakem=$(if($v.hakem -and $v.hakem.karar){ "$($v.hakem.karar)" } else { '' }) }
  # 06.09 ölçüm: VUK 328 kâr sorusu yevmiye şeması taşıdığı için 'kayit' sayılıyordu → çözüm tablosu varsa HESAP, yalnız kayıt varsa KAYIT
  $tipB=$(if($v.cozum_tablo -and $v.cozum_tablo.satirlar){ 'hesap' } elseif($kayit.Count){ 'kayit' } else { 'teori' })
  # 06.09 Cem "3 yap": çapa (pencerenin gerçek çıkmış sorusu) giriş kartında "Sınavda böyle çıktı" olarak, cevapsız
  # 25.09 Cem ("TESMER eski sınav sorularını kullanıyor demesinler"): çapa KAYNAĞI (hangi çıkmış soru örnek alındı)
  # sayfaya YAZILMAZ - ekranda kullanılmıyordu ama kaynak kodda her soruda "SGS 2026/2 Soru 56" gibi duruyordu. Üreticide kalır.
  $capaB=$null; if($v.PSObject.Properties['capa_metin'] -and "$($v.capa_metin)".Trim()){ $capaB=@{ kaynak=$(if($v.PSObject.Properties['capa_kaynak']){ "$($v.capa_kaynak)" } else { 'çıkmış soru' }); metin=(TurkceOnar "$($v.capa_metin)") } }
  if($v.PSObject.Properties['sayfa_sabit'] -and $v.sayfa_sabit){ $SAYFA_SABIT["$($x.et)/$($x.id)"]=$v.sayfa_sabit }
  $sorular+=@{ id="$($x.et)/$($x.id)"; konu=$(if($x.PSObject.Properties['konuHam'] -and $x.konuHam -and $x.konuSecim){ "$($x.konuSecim)" } else { (TurkceOnar $(if($x.PSObject.Properties['konuSecim'] -and $x.konuSecim){ "$($x.konuSecim)" } else { "$($v.konu)" })) }); donem=$x.donem; oyun=$oyun; verilenler=$verilenler; konuGiris=$konuGiris; olcum=$olcum; tip=$tipB; capa=$null; oyunBonus=$oyunBonus; ders=$(if($x.PSObject.Properties['ders'] -and $x.ders){ "$($x.ders)" } else { 'Finansal Muhasebe' }); soru="$($v.soru)"; siklar=$siklar; dogru=$d; tuzak=$tz; kural=$kural; olay=$olay; hap=(TurkceOnar "$($v.hap)"); sade=$sade; taktik="$($v.sinav_taktigi)"; kayit=$kayit; kayitlar=$kayitlar; kayitBaslik="$($x.ky.baslik)"; dayanak="$($v.dayanak)"; adimlar=$adimlar; tablo=$tablo; verilen=$verilen; teshis=$teshis; celdiriciYol=$celY; teori=$(if($tablo -and (@('Adım','Şık') -contains "$(@($tablo.basliklar)[0])")){ $true } else { $false }) }
  "  $($x.et) $($x.id) · $($v.konu) · $($x.donem) donem · kayit satiri $($kayit.Count)"
}
Sure 'sözlük + soru kurulumu'
# --- HESAP SOZLUGU (Cem 03.09: "yanlis cevaptan konuyu hic bilmeyene anlatir gibi ogretelim; 645 yerine 521 neden?")
# Siklarda ve kayitta gecen her 3 haneli hesap kodunun TEKDUZEN HESAP PLANI tanimi ambardan cekilir (bedel 0).
$KEY=$env:SUPABASE_SERVICE_KEY; $SBH=@{ apikey=$KEY; Authorization="Bearer $KEY"; 'User-Agent'='mevzuat-radar-robot/1.0' }
# --- AMBAR ÖNBELLEĞİ (Cem 04.09 "1 yap": basım 60 sn → 346 sn, ambar sorguları yavaşladı) ---------------------------
# Her sorgunun ilk kaydı (kaynak_ad, metin) diske yazılır (ambar-onbellek.json); 14 gün taze sayılır. Sayım + süre loglanır.
$ONB_YOL=Join-Path $ONB_DIR 'ambar-onbellek.json'; $ONB=@{}
if(Test-Path $ONB_YOL){ try{ $oj=Get-Content $ONB_YOL -Raw -Encoding UTF8 | ConvertFrom-Json; foreach($p in $oj.PSObject.Properties){ $ONB[$p.Name]=$p.Value } }catch{ $ONB=@{} } }
$script:ONB_SORGU=0; $script:ONB_ISABET=0; $script:ONB_SN=[double]0; $script:ONB_KIRLI=$false
function AmbarGetir([string]$u,[string]$anahtar){
  # dönüş: @{kaynak_ad;metin} ya da $null (kayıt yok da önbelleğe yazılır: 'YOK')
  if($ONB.ContainsKey($anahtar)){ $e=$ONB[$anahtar]; $ts=[datetime]::MinValue; try{ $ts=[datetime]::ParseExact("$($e.ts)",'yyyy-MM-dd',$null) }catch{}
    if(((Get-Date)-$ts).TotalDays -le 14){ $script:ONB_ISABET++; if("$($e.durum)" -eq 'YOK'){ return $null }; return @{ kaynak_ad="$($e.kaynak_ad)"; metin="$($e.metin)" } } }
  $script:ONB_SORGU++; $t0=Get-Date; $son=$null
  try{ $w=Invoke-WebRequest -UseBasicParsing -Uri $u -Headers $SBH -TimeoutSec 60; $c=$w.Content; if($c -is [byte[]]){ $c=[Text.Encoding]::UTF8.GetString($c) }; $r=@(($c | ConvertFrom-Json)); if($r.Count){ $son=@{ kaynak_ad="$($r[0].kaynak_ad)"; metin="$($r[0].metin)" } } }catch{ $script:ONB_SN+=((Get-Date)-$t0).TotalSeconds; return $null }
  $script:ONB_SN+=((Get-Date)-$t0).TotalSeconds
  $ONB[$anahtar]=$(if($son){ @{ ts=(Get-Date -Format 'yyyy-MM-dd'); durum='VAR'; kaynak_ad=$son.kaynak_ad; metin=$son.metin } } else { @{ ts=(Get-Date -Format 'yyyy-MM-dd'); durum='YOK' } }); $script:ONB_KIRLI=$true
  return $son
}
function AmbarKaydet(){ if($script:ONB_KIRLI){ [IO.File]::WriteAllText($ONB_YOL,(ConvertTo-Json -InputObject $ONB -Depth 4 -Compress),[Text.UTF8Encoding]::new($false)) }; "ambar: $($script:ONB_SORGU) sorgu ($([math]::Round($script:ONB_SN)) sn) · $($script:ONB_ISABET) önbellekten · dosya $([math]::Round((Get-Item $ONB_YOL -ErrorAction SilentlyContinue).Length/1KB)) KB" }
$THP=@{}
function ThpTanim([string]$kod){
  if($THP.ContainsKey($kod)){ return $THP[$kod] }
  # ⛔ 12.09: order= YOKTU. 'THP <kod> %' deseni birden cok belgeye uyabilir ve
#    sirasiz limit=1 onlardan RASTGELE birini alir - ayni hesap kodu icin her
#    basimda BASKA tanim gelebilirdi, sessizce. Tuzak Nobetcisi yakaladi.
$u='https://bjrleanjpyujtajmazxn.supabase.co/rest/v1/dokumanlar?select=kaynak_ad,metin&kaynak_ad=ilike.'+[uri]::EscapeDataString("THP $kod %")+'&order=kaynak_ad.asc&limit=1'
  $son=$null
  try{ $g=AmbarGetir $u ("THP|"+$kod); $r=@(); if($g){ $r=@($g) }   # @($null).Count 1 döner - PS 5.1 tuzağı
    if($r.Count){ $ad=("$($r[0].kaynak_ad)" -replace '^THP\s*\d{3}\s*-\s*','').Trim(); $m="$($r[0].metin)" -replace '\s+',' '; $m=$m -replace '^MSUGT.*?Tekduzen Hesap Plani\s*-\s*',''; $m=$m -replace ('^'+$kod+'\s+[^:]{1,80}:\s*',''); $m=($m -replace '\s*\(\d{2}\.\d{2}\s+eklendi[^)]*\)','').Trim(); $m=ThpTanimKes $m; $son=@{ ad=$ad; tanim=$m } } }catch{}
  $THP[$kod]=$son; return $son
}
for($i=0;$i -lt $sorular.Count;$i++){
  $s=$sorular[$i]; $kodlar=New-Object System.Collections.Generic.HashSet[string]
  # 06.10 (Cem "1.2.3", SGS oturumu; site oturumu bıraktı): muhasebe dışı derste şıktaki 3 haneli SONUÇ (ekonomi 102/122/152, matematik 180)
  #   THP kodu sanılıp soruya hesap sözlüğü ekleniyordu → vitrin KAPI-HK ile düşüyordu (sgs-c5-ekonomi-cokzor-r2/kp-08). Soruda/şıkta "hesab" geçerse yine taranır.
  #   Kayıt/tablo yolu aynen. Eşdeğerlik (kasa 8.886, paket_soru.veri): hesaplar değişen SGS 103 (Ekonomi 13 · Matematik 90), muhasebe dersleri 0, bitirme 0, KGK 0.
  $sikKodYok=("$($s.ders)" -match '^(Ekonomi|Matematik|\^?Maliye\$?|T[uü]rk[cç]e|Yabanc[ıi] Dil|Atat[uü]rk.*)$') -and -not (("$($s.soru) "+(@($s.siklar.Values) -join ' ')) -match '(?i)hesab')
  if(-not $sikKodYok){ foreach($h in $s.siklar.Keys){ foreach($m in [regex]::Matches($s.siklar[$h],'(?<![\d.,])(\d{3})(?![\d.,]|\s*(?:TL|%|adet|gün|yıl|ay))')){ [void]$kodlar.Add($m.Groups[1].Value) } } }
  foreach($r in $s.kayit){ $m=[regex]::Match($r.hesap,'^\d{3}'); if($m.Success){ [void]$kodlar.Add($m.Value) } }
  # 05.09 Cem: tablo hücresinde "680 hesap" gibi çıplak kod → sınav dili "680 Çalışmayan Kısım Gider ve Zararları hesabı"
  $tabloKod=@(); if($s.tablo){ foreach($st in $s.tablo.satirlar){ foreach($c in $st){ foreach($m in [regex]::Matches("$c",'(?<![\d.,])([1-7]\d{2})\s+hesa(?:p|bı|bına)\b')){ [void]$kodlar.Add($m.Groups[1].Value); $tabloKod+=$m.Groups[1].Value } } } }
  $hs=@{}; foreach($k in $kodlar){ $t=ThpTanim $k; if($t){ $hs[$k]=$t } }
  if($tabloKod.Count -and $s.tablo){ $yeni=@(); foreach($st in $s.tablo.satirlar){ $yeni+=,@(@($st) | ForEach-Object { $c="$_"; foreach($kod in ($tabloKod | Select-Object -Unique)){ if($hs[$kod]){ $c=[regex]::Replace($c,'(?<![\d.,])'+$kod+'\s+hesa(?:p|bı|bına)\b',("$kod "+$hs[$kod].ad+' hesabı')) } }; $c }) }; $sorular[$i].tablo.satirlar=$yeni }
  # ikiz (oyun) tablosu da aynı onarımdan geçer: Türkçe harf + hesap adı
  if($s.oyun -and $s.oyun.tur -eq 'tablo' -and $s.oyun.tablo){ $yeniO=@(); foreach($st in $s.oyun.tablo.satirlar){ $yeniO+=,@(@($st) | ForEach-Object { $c=TurkceOnar "$_"; foreach($m in [regex]::Matches($c,'(?<![\d.,])([1-7]\d{2})\s+hesa(?:p|bı|bına)\b')){ $kod=$m.Groups[1].Value; $t2=ThpTanim $kod; if($t2){ $c=[regex]::Replace($c,'(?<![\d.,])'+$kod+'\s+hesa(?:p|bı|bına)\b',("$kod "+$t2.ad+' hesabı')) } }; $c }) }; $sorular[$i].oyun.tablo.satirlar=$yeniO }
  $sorular[$i].hesaplar=$hs
  "  hesap sozlugu [$($s.konu)]: $($hs.PSBase.Count)/$($kodlar.Count) kod bulundu"
}
Sure 'hesap sözlüğü'
# --- 1. SEN ANLAT anahtar kavramlar (ucretsiz surum): hap + kural + adimlardan ayirt edici kokler + dogru siktaki hesap kodlari
$STOPK='^(olarak|olan|olup|için|ile|gibi|daha|sonra|önce|bunun|bunları|hesap|hesabı|hesabına|hesaplar|soruda|verilen|dönem|dönemin|dönemde|dönemi|kayıt|kaydı|kaydedilir|kaydedilerek|yazılır|yapılır|edilir|ettirilir|tarafı|tarafına|tutar|tutarı|toplam|toplamı|şimdi|dikkat|çünkü|yüzden|olduğu|olduğunu|değil|ancak|zaten|henüz|bütün|hangi|nedir|neden|işletme|işletmenin|işlem|işlemin)$'
for($i=0;$i -lt $sorular.Count;$i++){
  $s=$sorular[$i]; $metin=(@("$($s.hap)","$($s.kural)") + @($s.adimlar | ForEach-Object { $_.anlatim })) -join ' '
  $say=@{}; foreach($m in [regex]::Matches($metin,'[A-Za-zÇĞİÖŞÜçğıöşü]{6,}')){ $w=$m.Value.ToLowerInvariant() -creplace 'I','ı'; if($w -match $STOPK){ continue }; $k=$w.Substring(0,[Math]::Min(6,$w.Length)); if(-not $say.ContainsKey($k)){ $say[$k]=@{ n=0; ornek=$w } }; $say[$k].n++ }
  $anahtar=@($say.GetEnumerator() | Sort-Object { $_.Value.n } -Descending | Select-Object -First 6 | ForEach-Object { @{ kok=$_.Key; ornek=$_.Value.ornek } })
  foreach($m in [regex]::Matches("$($s.siklar[$s.dogru])",'(?<![\d.,])([1-7]\d{2})(?![\d.,]|\s*(?:TL|%|adet|gün|yıl|ay))')){ $anahtar+=@{ kok=$m.Groups[1].Value; ornek=$m.Groups[1].Value } }
  $sorular[$i].anahtar=$anahtar
}
Sure 'sen anlat'
# --- 2. SINAVDA NASIL CIKTI: cikmis arsiv metinlerinde konu koklerini tasiyan cumleler (yil + kisa alinti)
# 07.09 Cem "bu bir seferlik değil, tüm sınavlarda geçerli": dönem listesi, pencere ve alıntı arşivi SORUNUN SINAVINA göre seçilir
# (etiket öneki: sgs- / smmm- / kgk-); eskiden yalnız sgs-analiz.json ve sgs-arsiv okunuyordu, yeterlilik ve KGK sorularında künye boş kalırdı.
$SINAVLAR=@('sgs','smmm','kgk'); $ARSIV_SINAV=@{}; $ANALIZ_SINAV=@{}; $TUMDON_SINAV=@{}   # PS harf ayırmaz: $ANALIZ ile döngüdeki $analiz çakıştı (07.09), o yüzden uzun ad
# dönem etiketi SGS/yeterlilikte "2026/2", KGK'da "29 Haziran 2019" — ikisini de zamana çeviren anahtar (yeniden eskiye sıralama için)
function DonemAnahtar([string]$d){ if($d -match '^(\d{4})/(\d)$'){ return [int]$matches[1]*10+[int]$matches[2] }; try{ return [int]([datetime]::Parse($d,[Globalization.CultureInfo]::GetCultureInfo('tr-TR'))).ToString('yyyyMMdd') }catch{ return 0 } }
foreach($sv in $SINAVLAR){ $d=Join-Path $kok "veri\$sv-arsiv"; $ARSIV_SINAV[$sv]=@(if(Test-Path $d){ Get-ChildItem $d -Recurse -File | Where-Object { $_.Name -match '\.duz\.txt$' } } else { @() })
  $an=$null; try{ $an=Get-Content (Join-Path $kok "veri\$sv-analiz.json") -Raw -Encoding UTF8 | ConvertFrom-Json }catch{}; $ANALIZ_SINAV[$sv]=$an
  $TUMDON_SINAV[$sv]=@(if($an){ @($an.donemler) | ForEach-Object { "$($_.donem)" } | Sort-Object { DonemAnahtar $_ } -Descending } else { @() }) }
function SinavKodu([string]$id){ $on=(("$id" -split '/')[0] -split '-')[0].ToLowerInvariant(); if($SINAVLAR -contains $on){ $on } else { 'sgs' } }
$arsivDosya=@($SINAVLAR | ForEach-Object { $ARSIV_SINAV[$_] })
# 04.09 ÖLÇÜLDÜ: bu bölüm 158 sn — her soruda 65 kitapçık yeniden okunup gevşek regex (.{0,120}) tüm arşivde koşuyordu.
# Metinler BİR KEZ belleğe alınır; dönem etiketi olmayan soruda gevşek arama yalnız ilk 12 kitapçıkta.
$arsivMetin=@{}; function ArsivMetin($f){ if(-not $arsivMetin.ContainsKey($f.FullName)){ $arsivMetin[$f.FullName]=[IO.File]::ReadAllText($f.FullName) }; return $arsivMetin[$f.FullName] }   # tembel: yalnız gerekince okunur
# 04.09 (Cem "1 yap"): SINAVDA ÖNBELLEĞİ — konu → dönemler + alıntılar diske yazılır (sinavda-onbellek.json). Damga =
# kitapçık sayısı + en yeni kitapçık tarihi + analiz güncelleme; damga değişirse önbellek sıfırlanır (yeni kitapçık gelince).
$SIN_YOL=Join-Path $ONB_DIR 'sinavda-onbellek.json'; $SIN=@{}; $script:SIN_KIRLI=$false
$sinDamga="$($arsivDosya.Count)|$(if($arsivDosya.Count){ ($arsivDosya | Measure-Object LastWriteTime -Maximum).Maximum.ToString('yyyyMMddHHmm') } else { '' })|$(($SINAVLAR | ForEach-Object { try{ (Get-Item (Join-Path $kok "veri\$_-analiz.json")).LastWriteTime.ToString('yyyyMMddHHmm') }catch{ '' } }) -join ',')"
if(Test-Path $SIN_YOL){ try{ $sj=Get-Content $SIN_YOL -Raw -Encoding UTF8 | ConvertFrom-Json; if("$($sj.damga)" -eq $sinDamga){ foreach($p in $sj.konular.PSObject.Properties){ $SIN[$p.Name]=$p.Value } } }catch{ $SIN=@{} } }
$script:SIN_ISABET=0
# Cem 04.09 "7 dönem yazıyor, bir dönem vermiş": dönem listesi KONU ETİKETİNDEN (veri/sgs-analiz.json konuSayim,
# köprünün 7'sinin kaynağı); alıntılar o dönemlerin kitapçıklarından aranır.
# 07.09 Ö55(1): künye "Son 7 dönemde 4 kez" derken liste 2020/1, 2019/3… (pencere dışı) yazıyordu — sayı pencereden, liste toplam sayımdan.
# Pencerenin dönem listesi sayfaya gider; builder iki ölçümü ayrı yazar. Analiz/arşiv sorunun sınavına göre (SinavKodu).
for($i=0;$i -lt $sorular.Count;$i++){
  $s=$sorular[$i]; $konuHam="$($sec[$i].v.konu)".ToLowerInvariant(); $sinavK=SinavKodu "$($s.id)"; $analiz=$ANALIZ_SINAV[$sinavK]; $tumDon=$TUMDON_SINAV[$sinavK]; $arsivDosya=$ARSIV_SINAV[$sinavK]; $sinKey="$sinavK|$konuHam"
  $penN=0; try{ if($s.olcum -and $s.olcum.pencere){ $penN=[int]$s.olcum.pencere } }catch{}; $penDon=@(); if($penN -gt 0){ $penDon=@($tumDon | Select-Object -First $penN) }
  if($SIN.ContainsKey($sinKey)){ $e0=$SIN[$sinKey]; $script:SIN_ISABET++; $sorular[$i].cikmis=@{ donemler=@(@($e0.donemler) | ForEach-Object { "$_" }); pencereDonemler=$penDon; ornekler=@(@($e0.ornekler) | ForEach-Object { @{ yil="$($_.yil)"; alinti="$($_.alinti)" } }); kopru=$s.donem }; continue }
  # 05.09: analiz konu adları ASCII ("sapmasi"), cache Türkçe ("sapması") → dönem 0 çıkıyordu; Türkçe harf katlanarak eşlenir
  $konuKat=Katla $konuHam
  $donemler=@(); if($analiz){ foreach($dn in @($analiz.donemler)){ if($dn.konuSayim){ foreach($k in $dn.konuSayim.PSObject.Properties){ if((Katla ($k.Name -replace '^[^|]*\|','')) -eq $konuKat){ $donemler+="$($dn.donem)"; break } } } } }
  $donemler=@($donemler | Select-Object -Unique | Sort-Object { DonemAnahtar $_ } -Descending)   # yeniden eskiye; JS yeniden sıralamaz (KGK tarih etiketleri)
  $kokler=@(($konuHam -split '\s+') | Where-Object { $_.Length -ge 4 -and $_ -notmatch '^(tms|tfrs|bds)$' } | ForEach-Object { if($_.Length -ge 7){ $_.Substring(0,$_.Length-2) } else { $_ } })
  $bul=@()
  if($kokler.Count){
    $rxGovde=($kokler | ForEach-Object { [regex]::Escape($_) }) -join '[^?.\n]{0,60}'
    $rxGevsek=($kokler | ForEach-Object { [regex]::Escape($_) }) -join '.{0,120}'
    # once etiketli donemlerin kitapciklari (varsa), yoksa tum arsiv; once soru govdesi, bulamazsa gevsek
    $hedefDosya=@($arsivDosya | Where-Object { $ad=$_.Name; @($donemler | Where-Object { $ad -match ('_'+($_ -replace '/','_')+'_') }).Count -gt 0 })
    $etiketli=[bool]$hedefDosya.Count; if(-not $hedefDosya.Count){ $hedefDosya=$arsivDosya }
    $gevsekSayac=0
    foreach($f in $hedefDosya){ $t=ArsivMetin $f; $m=[regex]::Match($t,"(?i)[^?.\n]{0,220}$rxGovde[^?\n]{0,220}\?"); $al=''
      if($m.Success){ $al=$m.Value }
      elseif($etiketli -or $gevsekSayac -lt 12){ $gevsekSayac++; $m=[regex]::Match($t,"(?is)$rxGevsek"); if($m.Success){
          # eslesme siklardaysa, hemen ONCEKI soru cumlesini al ("... hangisidir?"): geriye dogru son '?' ve ondan onceki cumle basi
          $bas=[Math]::Max(0,$m.Index-700); $onceki=$t.Substring($bas,$m.Index-$bas); $q=$onceki.LastIndexOf('?')
          if($q -gt 0){ $govde=$onceki.Substring(0,$q+1); $cs=[Math]::Max($govde.LastIndexOf(".`n"),[Math]::Max($govde.LastIndexOf("`n`n"),$govde.LastIndexOf('. '))); if($cs -gt 0 -and $govde.Length-$cs -lt 420){ $govde=$govde.Substring($cs+1) } elseif($govde.Length -gt 420){ $govde=$govde.Substring($govde.Length-420) }; $al=$govde } else { $al=$t.Substring([Math]::Max(0,$m.Index-180),[Math]::Min(360,$t.Length-[Math]::Max(0,$m.Index-180))) } } }
      if($al){ $yil=[regex]::Match($f.Name,'(\d{4})_(\d)').Value -replace '_','/'; $al=($al -replace '\s+',' ').Trim(); if($al.Length -gt 320){ $al='…'+$al.Substring($al.Length-318) }; $bul+=@{ yil=$yil; alinti=$al } } }
  }
  $ornekler=@($bul | Sort-Object { $_.yil } -Descending | Select-Object -First 3)
  $sorular[$i].cikmis=@{ donemler=$donemler; pencereDonemler=$penDon; ornekler=$ornekler; kopru=$s.donem }
  $SIN[$sinKey]=@{ donemler=$donemler; ornekler=$ornekler }; $script:SIN_KIRLI=$true
  "  sinavda [$sinavK]: $konuHam -> etiketli $($donemler.Count) dönem ($($donemler -join ', ')) · köprü $($s.donem) · alıntı $($bul.Count)"
}
if($script:SIN_KIRLI){ [IO.File]::WriteAllText($SIN_YOL,(ConvertTo-Json -InputObject @{ damga=$sinDamga; konular=$SIN } -Depth 5 -Compress),[Text.UTF8Encoding]::new($false)) }
"sinavda önbellek: $($script:SIN_ISABET) konu önbellekten · $($sorular.Count-$script:SIN_ISABET) tarandı · damga $sinDamga"
Sure 'sınavda (arşiv tarama)'
# --- 3. KAYNAGI GOSTER (Cem 04.09 son bakis): ambardan gercek madde/hesap metni, hakemin alintiladigi cumle isaretli
for($i=0;$i -lt $sorular.Count;$i++){
  $v=$sec[$i].v; $kl=@()
  foreach($ka in (@($v.kaynak_adlar) | Where-Object { "$_" -notmatch ' p\.0 -' } | Select-Object -First 2)){
    $u='https://bjrleanjpyujtajmazxn.supabase.co/rest/v1/dokumanlar?select=kaynak_ad,metin&kaynak_ad=eq.'+[uri]::EscapeDataString("$ka")+'&limit=1'
    try{ $g=AmbarGetir $u ("KAYNAK|"+$ka); $r=@(); if($g){ $r=@($g) }; if($r.Count){ $m="$($r[0].metin)" -replace '\s+',' '; $m=$m -replace '^MSUGT.*?Tekduzen Hesap Plani\s*-\s*',''; if($m.Length -gt 1600){ $m=$m.Substring(0,1600)+'…' }; if("$($r[0].kaynak_ad)" -match '^TEORI'){ $m=TurkceOnar $m }   # 05.09: teori notları ASCII yazılmıştı ("BIRLESIK MALIYET"), ekrana öyle düşüyordu
        $kl+=@{ ad="$($r[0].kaynak_ad)"; metin=$m } } }catch{}
  }
  $alinti=''; $ma=[regex]::Match("$($v.hakem.gerekce)","['‘’""“”]([^'‘’""“”]{20,})['‘’""“”]"); if($ma.Success){ $alinti=$ma.Groups[1].Value.Trim() }
  $sorular[$i].kaynak=@{ liste=$kl; alinti=$alinti; hakem="$($v.hakem.gerekce)" }
  "  kaynak: $($sorular[$i].konu) -> $($kl.Count) metin · alıntı $([bool]$alinti)"
}
Sure 'kaynak'
foreach($sabitSoru in $sorular){ $sabitNesne=$SAYFA_SABIT["$($sabitSoru.id)"]; if($sabitNesne){ foreach($sabitAlan in $sabitNesne.PSObject.Properties){ if($SAYFA_SABIT_YASAK -notcontains $sabitAlan.Name){ $sabitSoru[$sabitAlan.Name]=$sabitAlan.Value } } } }
"sayfa_sabit: $($SAYFA_SABIT.PSBase.Count) soru"
$json=ConvertTo-Json -InputObject $sorular -Compress -Depth 20
Sure 'json'
$html=@'
<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light dark"><title>Tetikte · Kaydır-Çöz</title>
<style>
/* 09.09 AÇIK TEMA — Cem 30.08 "site rengini beyaz yaptık, burası siyah kalmış", 09.09 "bas: açık tema".
   Varsayılan = sitenin açık paleti (stil-acik.css değerleri; stil.css BAĞLANMAZ: .kart/.sik/.btn/.kutu seçicileri çakışır).
   Zemin SAF BEYAZ (Cem 09.09 "soru kısımlarını beyaz yapacaktık"; UWorld/Becker ölçümü beyaz), kart/panel beyaz + çizgi, ikincil yüzey --bg2 kâğıt tonu. 24.09 Cem: VARSAYILAN KOYU ("sitenin rengi bu olsun"); beyaz yalnız düğmeyle (kc_tema=light) ya da ?tema=acik ile; işletim sistemi izlenmez, site de izlemiyor. */
/* 04.10 (Cem: kart ekranı da sitenin görsel dilinde): yazı lacivert (eski #16191d), ikincil lacivert-gri (eski #4b5563), vurgu laciverte çekildi (eski parlak mavi #1d4ed8), altın = site amberi (eski #a04a08). Zemin SAF BEYAZ kalır (09.09 Cem). */
:root{--bg:#ffffff;--bg2:#f4f2ee;--kart:#ffffff;--cizgi:#e6e2da;--yazi:#0f1b2d;--metin:#0f1b2d;--dim:#3d4b63;--mavi:#1f3b73;--yesil:#146f35;--kirmizi:#b91c1c;--altin:#8a6224;--ustYazi:#ffffff}
:root[data-theme="dark"]{--bg:#141518;--bg2:#0f1013;--kart:#1e2026;--cizgi:#2e3138;--yazi:#e9e9ec;--metin:#e9e9ec;--dim:#9aa1ad;--mavi:#78b4ff;--yesil:#8fc98f;--kirmizi:#e07b7b;--altin:#e0a458;--ustYazi:#0f1013}
.evB{position:fixed;left:52px;bottom:10px;z-index:45;height:34px;display:inline-flex;align-items:center;gap:6px;padding:0 12px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:700 14px/1 inherit;text-decoration:none}:root[data-vitrin] .evB{display:none}
.temaB{position:fixed;left:10px;bottom:10px;z-index:45;width:34px;height:34px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:inherit;font-size:15px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.18)}
:root[data-vitrin] .temaB{display:none}
/* 13.09 Cem: "nöbetçi çöz dediğinde sadece ekrandaki soru çözsün, başka alt alta soru olmasın."
   ?tek=1 = ana sayfa çerçevesi: YALNIZ #s=<sıra> kartı görünür, akış kaydırılamaz,
   "Sonraki" ve "yukarı kaydır" ipucu gizlenir (sonraki kart yokken yanıltır). */
:root[data-tek] #akis{overflow:hidden;scroll-snap-type:none}
:root[data-tek] #akis>*:not(.tekKart){display:none}
:root[data-tek] .bSonraki,:root[data-tek] .ipucu{display:none}
/* tek kartta dizi göstergeleri yanıltır: ilerleme noktaları, "10 / 10" sayacı, hazırlık skoru ve yanlış kutusu çipleri gizli. */
:root[data-tek] .noktalar,:root[data-tek] .ustSag{display:none}
/* 13.09 Cem: "renk koyu olsa, site rengi". Ana sayfa çerçevesi koyu açılır (tema=koyu);
   koyu temanın MAVİ vurgusu yalnız çerçevede sitenin BRONZUNA çevrilir. Ürünün kendi
   teması değişmez - kural data-tek'e bağlı, normal Kaydır-Çöz'e dokunmaz. */
:root[data-tek][data-theme="dark"]{--mavi:#e3b877}
/* 13.09 Cem onayı: akran satırı ("👥 9 adayın %89'u senin gibi B dedi") çerçevede gizli.
   Örneklem küçükken ilk kez gelen ziyaretçi "sitede 9 kişi var" diye okur. Üründe durur. */
:root[data-tek] .akranNot{display:none}
/* Aynı akran verisi şıkların üstüne de basılıyor (.sikYuzde: "B) 1,50 %89", "C) 1,67 %0").
   Öğrenci turunda görüldü: doğru cevabın yanında %0, ilk gelene "site bozuk mu" dedirtiyor. */
:root[data-tek] .sikYuzde{display:none}
/* 13.09 Cem seçimi (tek tek gidildi): Alarm rozeti (kişisel ustalık seviyesi, ilk gelene
   anlamsız ve kırmızı "Alarm" hata gibi okunuyor) ile cevap sonrası ikinci "Kâğıdım" düğmesi
   (üstteki "Kâğıt" aynı işi yapıyor) çerçevede gizli. "Daha fazla" ve "Sen çöz" KALDI. */
:root[data-tek] .seviye,:root[data-tek] .cKagit{display:none}
/* 13.09 Cem: "Hata bildir'i sil". Vitrinden gelen bildirim gerçek adayların bildirimleriyle
   aynı kutuya düşerdi; ana sayfa ziyaretçisine hata düğmesi de güven vermez. Üründe durur. */
/* Özgüllük: ürünün ".cipler.acikEk .cip2.ek{display:inline-block}" kuralı (0,4,0) "Daha fazla"
   açılınca ":root[data-tek] .cHata"yı (0,3,0) eziyordu - ölçüldü. Seçici (0,5,0)'a çıkarıldı, !important yok. */
:root[data-tek] .cipler .cip2.cHata{display:none}
/* 03.10 (Cem "Nöbetçi kartına sen bak"): tek kartta Kâğıt düğmesi alttan sağ üste - telefonda çerçeve kısa, soru/şık metninin
   üstüne biniyordu (canlı 390 px ölçüldü); üst köşe tek kipte boş (sayaç ve çipler gizli). Düğme kalır (13.09 Cem seçimi). */
:root[data-tek] .kagitAc{bottom:auto;top:8px;right:8px;padding:5px 10px;font-size:.78em}
/* 27.10 SADE KİP (Cem: "kullanım zor mu … büyük rakipler gibi yapalım"). ÖLÇÜLDÜ 27.10: ödeyen 38 üyenin 20'si toplam <20 soru çözdü,
   17'si tek gün girdi, 10'u paketli sayfayı hiç açmadı; telefonda soru ekranında cevaptan önce 13, sonra 8 düğme + 141 kelimelik
   açıklama vardı. Rakip deseni: tek ekranda tek iş + altta tek büyük "devam" (Duolingo), soru + şık şık açıklama (UWorld).
   Varsayılan SADE (data-sade); "⋯ Daha fazla → Ayrıntılı görünüm" bugünkü ekrana döner (kc_gorunum). HİÇBİR özellik silinmedi:
   gizlenenler araç satırı (İşaretle/Notum/Nöbetçi'ye sor), şık eleme ✕, ilerleme noktaları, 🎯/📥 çipleri, seviye rozeti, kaydırma
   ipucu; "Sen çöz" ve "Kâğıdım" "Daha fazla"ya indi. Cevap paneli sırası: sonuç → aslında/doğrusu → düğmeler → konu özeti → bölümler.
   🚫 GÖRMEZ (ölçülmedi): üyenin sade kipte daha çok soru çözüp çözmediği — gcOlay "gorunum/…" + 27.10 tabanı (yukarıdaki üç sayı) ile ölçülecek. */
:root[data-sade] .noktalar,:root[data-sade] .ustCip,:root[data-sade] .seviye,:root[data-sade] .soruArac,:root[data-sade] .sikCiz,:root[data-sade] .ipucu,:root[data-sade] .cipler .bSonraki{display:none}
:root[data-sade] .sik{padding-right:14px}
:root[data-sade] .kart.cevaplandi .kagitAc{display:none}
:root[data-sade] .cipler .bOyun,:root[data-sade] .cipler .cKagit{display:none}
:root[data-sade] .cipler.acikEk .bOyun,:root[data-sade] .cipler.acikEk .cKagit{display:inline-block}
:root[data-sade] .panel.acik{display:flex;flex-direction:column}
:root[data-sade] .panel>.tutamac{order:0}:root[data-sade] .panel>.geri{order:1}:root[data-sade] .panel>.ozet{order:2}:root[data-sade] .panel>.cipler{order:3}:root[data-sade] .panel>.konuK{order:4}:root[data-sade] .panel>.hap{order:5}:root[data-sade] .panel>.sek{order:6}:root[data-sade] .panel>.panelBas{order:7}:root[data-sade] .panel>.sadeSonraki{order:9}
.sadeSonraki{display:none}
:root[data-sade] .panel.acik>.sadeSonraki{display:block;position:sticky;bottom:0;margin:12px -2px 0 var(--sonSol,40px);width:calc(100% + 2px - var(--sonSol,40px));min-height:52px;border:0;border-radius:14px;background:var(--mavi);color:var(--ustYazi);font:inherit;font-size:1.05em;font-weight:800;cursor:pointer}
:root[data-sade][data-tek] .panel.acik>.sadeSonraki{display:none}
/* 26.12: "Cevaba dön" ile "Sonraki soru" aynı yere yapışıyordu, basınca öteki soruya geçiyordu; yukarıda durur */
:root[data-sade]:not([data-tek]) .panel.acik>.panelBas{bottom:64px}
.moralNot{margin-top:8px}.moralB{font:inherit;font-weight:700;color:var(--yesil);background:color-mix(in srgb,var(--yesil) 10%,transparent);border:1px solid color-mix(in srgb,var(--yesil) 40%,transparent);border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}
/* 27.10 canlı ölçüm (375 px): tema düğmesi bottom:76px'e alınınca açıklama metninin üstüne bindi; düğme sol altta kalır,
   "Sonraki soru" soldan 40px boşluk bırakır (tema düğmesi 10+34 px). */
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;height:100%;background:var(--bg);color:var(--yazi);font-family:-apple-system,"Segoe UI",system-ui,Roboto,Arial,sans-serif;overflow:hidden}
#akis{height:100%;overflow-y:auto;scroll-snap-type:y mandatory;scroll-behavior:smooth}
/* 16.12 Cem ("sorular alt alta, kaydırdıkça geliyor" -> "evet"): BİLGİSAYARDA (fare) ekranda tek soru; tekerlek akışı kaydırmaz.
   Sonraki soruya "Sonraki soru" düğmesi, sağ kenardaki ▲▼ ya da klavye okları (YouTube Shorts bilgisayar düzeni). Telefon/dokunmatik aynı kalır. */
.akisOk{display:none}
@media (min-width:900px) and (hover:hover) and (pointer:fine){
  :root:not([data-tek]) #akis{overflow-y:hidden}
  .ipucu{display:none!important}
  .akisOk{display:flex;position:fixed;right:14px;top:50%;transform:translateY(-50%);flex-direction:column;gap:10px;z-index:44}
  .akisOk button{width:76px;padding:8px 4px 7px;border-radius:16px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:inherit;font-size:17px;line-height:1.1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.15);display:flex;flex-direction:column;align-items:center;gap:3px}
  .akisOk button small{font-size:11.5px;font-weight:700;letter-spacing:.1px}
  .akisOk button.akisSon{background:var(--mavi);border-color:var(--mavi);color:#fff;padding:12px 4px 10px}
  .akisOk button.akisSon small{font-size:12.5px}   /* 16.12 Cem: "diğer soruya geç diyecek bir işaret" -> okların altında yazı */
  .akisOk button:disabled{opacity:.3;cursor:default}
  :root:not([data-tek]) .kart{padding-right:112px}
  :root[data-tek] .akisOk{display:none}
}
.kart{height:100%;scroll-snap-align:start;scroll-snap-stop:always;position:relative;display:flex;flex-direction:column;padding:14px 14px 0;max-width:560px;margin:0 auto}
.ust{display:flex;justify-content:space-between;align-items:center;font-size:.78em;color:var(--dim);margin-bottom:8px}
.noktalar{display:flex;gap:5px}.noktalar i{width:8px;height:8px;border-radius:50%;background:var(--cizgi);display:block}.noktalar i.ok{background:var(--yesil)}.noktalar i.yan{background:var(--kirmizi)}.noktalar i.bos{background:var(--dim)}.noktalar i.simdi{outline:2px solid var(--mavi);outline-offset:1px}
.noktalar.cok{gap:3px;flex-wrap:wrap;max-width:58%;justify-content:center}.noktalar.cok i{width:5px;height:5px}
.tt.teori td:first-child{white-space:nowrap;font-weight:700;color:var(--dim);width:1%}
.sinavDil{font:inherit;font-size:.78em;color:var(--mavi);background:transparent;border:1px solid var(--cizgi);border-radius:999px;padding:1px 8px;margin-left:6px;cursor:pointer}
.sinavDilM{margin-top:6px;font-size:.86em;color:var(--dim);border-left:2px solid var(--cizgi);padding-left:8px}
.govde{flex:1;overflow-y:auto;padding-bottom:90px}
.rozet{display:inline-block;font-size:.72em;color:var(--altin);border:1px solid color-mix(in srgb,var(--altin) 50%,transparent);border-radius:20px;padding:2px 9px;margin-bottom:8px}
.soru{font-weight:600;font-size:1.02em;line-height:1.45;margin:0 0 12px}
/* 04.10 🖍 İşaretle + 📝 Notum (Cem "beş maddeyi yapalım"; rakip UWorld / Becker) */
.soruArac{display:flex;gap:6px;justify-content:flex-end;margin:-2px 0 4px}
.soruArac .arac{all:unset;box-sizing:border-box;cursor:pointer;font-size:.76em;font-weight:700;color:var(--dim);border:1px solid var(--cizgi);border-radius:999px;padding:4px 10px;min-height:28px;display:inline-flex;align-items:center}
.soruArac .arac.acik{color:var(--yazi);border-color:var(--altin)}
.vurguKip .soru{cursor:text;outline:1px dashed var(--altin);outline-offset:4px;border-radius:4px}
.soru mark{background:color-mix(in srgb,var(--altin) 35%,transparent);color:inherit;border-radius:3px;padding:0 1px}
.notumKutu[hidden]{display:none}.notumKutu{margin:0 0 12px}
.notumAlan{width:100%;box-sizing:border-box;font:inherit;font-size:.9em;border:1px solid var(--cizgi);border-radius:10px;padding:8px 10px;background:var(--kart);color:var(--yazi);resize:vertical}
.notumDurum{font-size:.74em;color:var(--dim);margin-top:2px;min-height:1em}
.bilmiyorum{display:block;margin:10px 0 0;background:none;border:1px dashed var(--cizgi);color:var(--dim);border-radius:12px;padding:10px 13px;width:100%;font:inherit;font-size:.9em;cursor:pointer}
.kutuNot{margin-top:6px;font-size:.88em;color:var(--dim)}
.rovansNot{margin-top:8px;font-size:.92em;color:var(--yazi);border:1px solid var(--cizgi);border-radius:10px;padding:8px 10px}
.rovansB{font:inherit;font-weight:700;border:0;border-radius:999px;padding:8px 14px;margin-top:6px;background:var(--mavi);color:var(--ustYazi);cursor:pointer;min-height:44px}
.rovansRozet{font-weight:700;color:var(--mavi);white-space:nowrap}
.tekrarUyari{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:60;background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:12px;padding:10px 12px;font-size:.92em;display:flex;align-items:center;gap:8px;max-width:calc(100% - 24px);box-shadow:0 8px 24px color-mix(in srgb,var(--yazi) 18%,transparent)}
.tekrarUyari .tuMetin{flex:1 1 auto;min-width:0;line-height:1.45}
.tekrarUyari{width:min(560px,calc(100% - 24px));box-sizing:border-box}
.setSay{white-space:nowrap}
.setOzet{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:color-mix(in srgb,var(--yazi) 45%,transparent)}:root[data-theme="dark"] .setOzet{background:color-mix(in srgb,var(--bg2) 80%,transparent)}
.setX{position:sticky;flex:none;align-self:flex-end;top:-14px;margin:-14px -10px -40px 0;z-index:2;border-radius:999px;width:44px;height:44px;border:0;background:var(--kart);color:var(--yazi);font:20px/1 system-ui,sans-serif;cursor:pointer}.setKutu{position:relative;background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:16px;padding:22px 18px;width:min(420px,100%);box-sizing:border-box;text-align:center;display:flex;flex-direction:column;gap:10px}
.setEtk{font-size:.85em;font-weight:800;color:var(--dim)}.setSkor{font-size:2.4em;font-weight:900;color:var(--mavi);line-height:1.1}.setSkor small{font-size:.4em;color:var(--dim);font-weight:600}.setKutu p{margin:0;color:var(--dim);font-size:.92em}.setKutu p.setKonu{color:var(--yazi)}.setRapor{width:min(560px,100%);text-align:left;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto}   /* 24.11 ✕ denetimi: iPhone 100vh görünen alandan büyük; ✕ yapışık (aşağı kaydırınca kaybolmuyordu) */.setRapor .setEtk{letter-spacing:.08em}.srUst{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.srHalka{flex:none;width:104px;height:104px;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(closest-side,var(--kart) 78%,transparent 79% 100%),conic-gradient(var(--r) calc(var(--o)*1%),var(--cizgi) 0)}.srHalka b{font-size:1.7em;line-height:1}.srHalka small{font-size:.75em;color:var(--dim)}.srSay{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;min-width:200px}.srSay>div{border:1px solid var(--cizgi);border-radius:10px;padding:8px;text-align:center}.srSay b{display:block;font-size:1.35em}.srSay span{font-size:.78em;color:var(--dim)}.srSay .srPuan{grid-column:1/-1;display:flex;align-items:baseline;justify-content:center;gap:8px}.srSay .srPuan b{display:inline;color:var(--mavi)}.srFark{grid-column:1/-1;font-size:.85em;font-weight:800;color:var(--dim);text-align:center}.srFark.art{color:var(--yesil)}.srFark.eks{color:var(--kirmizi)}.srYorum{border-left:4px solid var(--mavi);background:color-mix(in srgb,var(--mavi) 8%,transparent);border-radius:0 10px 10px 0;padding:10px 12px}.srYorum span{font-size:.8em;font-weight:800;color:var(--mavi)}.srYorum p{margin:4px 0 0!important;color:var(--yazi)!important;font-size:.95em!important;line-height:1.5}.srTablo{width:100%;border-collapse:collapse;font-size:.9em}.srTablo th{text-align:left;font-size:.75em;color:var(--dim);text-transform:uppercase;letter-spacing:.05em;padding:4px 6px;border-bottom:1px solid var(--cizgi)}.srTablo td{padding:7px 6px;border-bottom:1px solid var(--cizgi)}.srS{text-align:right;white-space:nowrap}.srEt{font-size:.8em;font-weight:800;padding:2px 8px;border-radius:99px}.srEt.iyi{color:var(--yesil);background:color-mix(in srgb,var(--yesil) 12%,transparent)}.srEt.orta{color:var(--altin);background:color-mix(in srgb,var(--altin) 15%,transparent)}.srEt.kotu{color:var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 12%,transparent)}.srNot{font-size:.85em!important}.srHedef{margin:0!important;font-size:.95em!important;color:var(--yazi)!important;background:color-mix(in srgb,var(--altin) 12%,transparent);border-radius:10px;padding:8px 12px}.srDug{display:flex;flex-direction:column;gap:8px}.konuSerit a.tuAc{text-decoration:none;border-radius:8px;border:1px solid var(--mavi);padding:5px 10px;white-space:nowrap}
.tekrarUyari button{font:inherit;border-radius:8px;border:1px solid var(--cizgi);background:var(--bg2);color:var(--yazi);padding:5px 10px;cursor:pointer}
.tekrarUyari .tuAc{background:var(--mavi);color:var(--ustYazi);border-color:var(--mavi)}
.sik{display:block;width:100%;text-align:left;background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:12px;padding:12px 13px;margin:7px 0;font-size:.95em;cursor:pointer;transition:transform .08s}.sik:active{transform:scale(.985)}
.sik b{color:var(--dim);margin-right:6px}.sik.dogru{border-color:var(--yesil);background:color-mix(in srgb,var(--yesil) 12%,transparent)}.sik.yanlis{border-color:var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 12%,transparent)}.sik:disabled{cursor:default}
.ipucu{position:absolute;left:0;right:0;bottom:14px;text-align:center;color:var(--dim);font-size:.8em;pointer-events:none;animation:zipla 1.6s ease-in-out infinite}
@keyframes zipla{0%,100%{transform:translateY(0);opacity:.6}50%{transform:translateY(-6px);opacity:1}}
/* alt panel: cevap */
.panel{position:absolute;left:0;right:0;bottom:0;max-height:78%;background:var(--kart);border-top:1px solid var(--cizgi);border-radius:18px 18px 0 0;transform:translateY(105%);transition:transform .28s ease;overflow-y:auto;padding:12px 14px 20px;box-shadow:0 -10px 30px rgba(0,0,0,.45)}
.panel.acik{transform:translateY(0)}.tutamac{width:38px;height:4px;border-radius:4px;background:var(--cizgi);margin:0 auto 10px}
/* Cem 03.09 "gorunum boyle geliyor": KAPALI panel kartin altina (105%) kayiyor ve SONRAKI KARTIN ustune biniyordu.
   Kapaliyken gorunmez + kart tasan iceriği kirpar. */
.panel{visibility:hidden;transition:transform .28s ease,visibility 0s linear .28s}.panel.acik{visibility:visible;transition:transform .28s ease,visibility 0s}
.kart{overflow:hidden}
.geri{border-left:4px solid var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 8%,transparent);padding:9px 11px;border-radius:0 10px 10px 0;margin:6px 0 10px;font-size:.95em}.geri.ok{border-color:var(--yesil);background:color-mix(in srgb,var(--yesil) 8%,transparent)}.geri b{margin-right:4px}
.et{color:var(--mavi);font-weight:800;font-size:.75em;letter-spacing:.3px;text-transform:uppercase;margin-top:8px}.panel p{margin:3px 0 6px;font-size:.95em;line-height:1.45}
.hap{border-left:4px solid var(--altin);background:color-mix(in srgb,var(--altin) 8%,transparent);padding:8px 11px;border-radius:0 10px 10px 0;font-weight:600;font-size:.93em;margin:8px 0}
/* tek ekran paneli: uc satir + cipler; bolumler dokununca */
.ozet{font-size:.93em;margin:0 0 8px;line-height:1.45}.ozet b{color:var(--yesil)}
.ayrB{display:none}:root[data-sade] .panel>.ayrB{display:block;order:2;margin:2px 0 8px;font:inherit;font-size:.9em;font-weight:700;color:var(--mavi);background:none;border:1px solid var(--cizgi);border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}
@media(max-width:899px){:root[data-sade] .panel.kisa .ayrK,:root[data-sade] .panel.kisa .kutuNot,:root[data-sade] .panel.kisa .akranNot,:root[data-sade] .panel.kisa .sinavDil,:root[data-sade] .panel.kisa .sinavDilM,:root[data-sade] .panel.kisa>.konuK,:root[data-sade] .panel.kisa>.hap{display:none!important}}
@media(min-width:900px){:root[data-sade] .panel>.ayrB{display:none}}
:root[data-sade] .panel>.hesapOzet{order:2}.hesapOzet{margin:4px 0 10px}.hesapOzet .et{margin:6px 0 4px}
.hesapT{width:100%;border-collapse:collapse;font-size:.92em}.hesapT td{padding:6px 8px;border-bottom:1px solid var(--cizgi);vertical-align:top}.hesapT td.hDeger{text-align:right;white-space:nowrap;font-weight:700;font-variant-numeric:tabular-nums}
.hesapT .hFormul{font-size:.82em;color:var(--dim);margin-top:2px}.hesapT tr.hSonuc td{border-bottom:0;background:color-mix(in srgb,var(--yesil) 12%,transparent);color:var(--yesil);font-weight:800}.hesapT tr.hSonuc .hFormul{color:var(--yesil);opacity:.85}
.akildaTut{margin-top:10px;border-left:4px solid var(--altin);background:color-mix(in srgb,var(--altin) 10%,transparent);padding:8px 11px;border-radius:0 10px 10px 0;line-height:1.5;font-size:.95em}
.dogruSik{color:var(--yesil)}.secimNot{font-size:.88em;color:var(--dim);margin-top:3px}:root[data-sade] .ozet{line-height:1.55}:root[data-sade] .ozet b{color:var(--yazi)}:root[data-sade] .ozet br+b,:root[data-sade] .ozet>b:first-child{display:inline-block;margin-top:6px}
.cipler{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 4px}
.cip2{background:var(--bg);color:var(--yazi);border:1px solid var(--cizgi);border-radius:20px;padding:7px 12px;font-size:.84em;cursor:pointer}.cip2.acik{border-color:var(--mavi);color:var(--mavi)}.cip2.ana{background:var(--yesil);color:var(--ustYazi);font-weight:800;border:0;margin-left:auto}
.cip2.birincil{background:var(--mavi);color:var(--ustYazi);font-weight:800;border:0;padding:9px 14px;font-size:.9em}
.cip2.ek{display:none}.cipler.acikEk .cip2.ek{display:inline-block}.cipler.acikEk .bDaha{color:var(--dim)}
.cipler .bDaha{border-style:dashed;color:var(--dim)}
.sek{display:none;margin-top:8px}.sek.acik{display:block;animation:gir .2s ease}
.panel{overscroll-behavior:contain}
.kavramL{margin:4px 0 8px;padding-left:18px}.kavramL li{margin:3px 0}.kavramL i{color:var(--dim);font-style:normal;font-size:.85em}
.panelBas{position:sticky;bottom:4px;display:block;margin:10px 0 0 auto;padding:7px 13px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:inherit;font-size:.84em;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .2s;box-shadow:0 4px 14px color-mix(in srgb,var(--bg) 70%,transparent)}
.panelBas.gor{opacity:1;pointer-events:auto}
.inceleNot{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 10px;padding:8px 12px;border:1px solid var(--cizgi);border-radius:10px;background:var(--bg2);color:var(--yazi);font-size:.94em;line-height:1.4}.inceleNot span{flex:1 1 180px}.inceleNot button{font:inherit;font-weight:700;min-height:44px;padding:0 14px;border:1px solid var(--mavi);border-radius:10px;background:transparent;color:var(--mavi);cursor:pointer}
.diger{font-size:.88em;color:var(--dim)}.diger div{margin:6px 0}
/* yanlis kutusu + hazirlik skoru */
.ustSag{display:flex;align-items:center;gap:6px}
.seviye{font-size:.72em;border:1px solid var(--cizgi);border-radius:12px;padding:1px 8px;margin-left:6px;white-space:nowrap;color:var(--yazi);background:var(--kart)}
.seviye.sv-alarm{border-color:var(--kirmizi)}.seviye.sv-nobet{border-color:var(--altin)}.seviye.sv-isinma{border-color:var(--yesil)}
.ilerleme{height:3px;background:color-mix(in srgb,var(--cizgi) 60%,transparent);margin:0 0 6px}.ilerleme i{display:block;height:100%;background:var(--mavi);transition:width .3s}.ustCip{background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:14px;padding:2px 8px;font-size:.85em;cursor:pointer}.ustCip.hazir{border-color:var(--yesil);color:var(--yesil)}
.kutuEkran{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;z-index:2147480500;align-items:flex-end;justify-content:center}.kutuEkran.acik{display:flex}
.kutuIc .basl{position:sticky;top:-14px;z-index:2;background:var(--kart);padding-top:6px}#kutuKapat{min-width:44px;min-height:44px}
.kutuIc{background:var(--kart);width:min(100%,640px);max-height:88vh;max-height:88dvh;overflow-y:auto;border-radius:18px 18px 0 0;padding:14px 18px 22px;border:1px solid var(--cizgi)}
@media(min-width:900px){.kutuEkran{align-items:center}.kutuIc{border-radius:18px}}
.kutuIc .basl{display:flex;justify-content:space-between;align-items:center;font-weight:800;margin-bottom:6px}
.skorBuyuk{font-size:3em;font-weight:900;color:var(--yesil);line-height:1}
.dersSat{display:grid;grid-template-columns:1fr 2fr auto;gap:10px;align-items:center;margin:8px 0;font-size:.92em}.dersSat .bar{height:8px;background:var(--cizgi);border-radius:4px;overflow:hidden}.dersSat .bar i{display:block;height:100%;background:var(--yesil)}
.kutuListe{scroll-margin-top:66px}.kutuSat .btn{flex:none;min-height:44px}.kutuGor{border:1px solid var(--cizgi);border-radius:10px;background:var(--bg2);padding:12px;margin:-2px 0 10px;font-size:.95em;line-height:1.5}.kutuGor p{margin:0 0 10px}.kutuGor .kgS{display:block;padding:7px 10px;margin:5px 0;border:1px solid var(--cizgi);border-radius:9px;background:var(--kart)}.kutuGor .kgS.dogru{border-color:var(--yesil);font-weight:700}.kutuGor .btn{min-height:44px}
.konuSerit{display:flex;align-items:center;gap:2px;margin:0 0 12px;padding:4px 2px 4px 10px;border:1px solid var(--cizgi);border-radius:12px;background:var(--bg2);font-size:.86em}.konuSerit .ksM{flex:1 1 0;min-width:0;line-height:1.35;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}.konuSerit a{flex:none;white-space:nowrap;display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:var(--mavi);font-weight:700;text-decoration:none}.konuSerit button{flex:none;width:44px;height:44px;border:0;background:none;color:var(--yazi);font:16px/1 system-ui,sans-serif;cursor:pointer}
.kutuSat{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid var(--cizgi);border-radius:10px;padding:8px 11px;margin:6px 0;font-size:.92em}
/* kaynak metni */
.kaynakAd{color:var(--mavi);font-weight:800;font-size:.85em;margin:8px 0 4px}.kaynakMetin{font-size:.9em;line-height:1.55;max-height:260px;overflow-y:auto;background:var(--bg);border:1px solid var(--cizgi);border-radius:10px;padding:8px 11px}.kaynakMetin mark{background:color-mix(in srgb,var(--altin) 35%,transparent);color:var(--yazi);padding:1px 2px;border-radius:3px}
/* sen anlat / t-hesabi / sinavda */
.ipnot{font-size:.84em;color:var(--dim);margin:2px 0 8px}
.anlatK{width:100%;background:var(--bg2);color:var(--yazi);border:1px solid var(--cizgi);border-radius:10px;padding:9px 11px;font-size:.95em;font-family:inherit;resize:vertical}
.anlatSonuc{font-size:.92em;margin-top:8px;line-height:1.5}.anlatPuan{font-weight:800;font-size:1.05em;margin-bottom:4px}.anlatOrnek{margin-top:8px;border-left:4px solid var(--altin);padding:6px 10px;background:color-mix(in srgb,var(--altin) 8%,transparent);border-radius:0 8px 8px 0}
.tKutular{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:600px){.tKutular{grid-template-columns:1fr 1fr}}
.tHesap{background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;padding:10px 12px}.tAd{font-weight:800;text-align:center;margin-bottom:6px;font-size:.92em}
.tGovde{display:grid;grid-template-columns:1fr 1fr;border-top:2px solid var(--yazi);min-height:88px}.tSol{border-right:2px solid var(--yazi);padding:6px 8px}.tSag{padding:6px 8px;text-align:right}
.tBaslik{font-size:.75em;color:var(--dim);text-transform:uppercase;letter-spacing:.3px;margin-bottom:4px}
.tTutar{font-weight:800;color:var(--altin);font-variant-numeric:tabular-nums;transition:opacity .5s,transform .5s}.tTutar.gizliT{opacity:0;transform:translateY(-14px)}.tTutar.gelir{opacity:1;transform:none}
.tBakiye{text-align:center;font-size:.85em;color:var(--yesil);font-weight:700;margin-top:6px;min-height:18px;opacity:0;transition:opacity .5s}.tBakiye.gelir{opacity:1}
.cikmisK{border:1px solid var(--cizgi);border-radius:10px;padding:8px 11px;margin:6px 0;font-size:.88em;color:var(--dim);line-height:1.45}.cikmisK .yil{display:inline-block;background:color-mix(in srgb,var(--mavi) 15%,transparent);color:var(--mavi);font-weight:800;border-radius:6px;padding:1px 7px;margin-right:6px;font-size:.85em}
/* hic bilmeyene: hesap tanimlari */
.ogret{margin:4px 0 6px}.thpNot{font-size:.85em;color:var(--dim);margin:2px 0 8px}
.hesapK{border:1px solid var(--cizgi);border-radius:10px;padding:8px 11px;margin:6px 0;font-size:.9em;line-height:1.45}.hesapK.yan{border-color:color-mix(in srgb,var(--kirmizi) 60%,transparent)}.hesapK.dog{border-color:color-mix(in srgb,var(--yesil) 60%,transparent)}
.hesapK .rol{font-size:.78em;color:var(--dim);margin-left:6px}.hesapK.yan .rol{color:var(--kirmizi)}.hesapK.dog .rol{color:var(--yesil)}.hesapK div{color:var(--yazi);margin-top:3px}
.neden{font-size:.93em;border-left:4px solid var(--yesil);padding:6px 10px;margin:6px 0}
.oyun .soruMini{font-size:.86em;color:var(--dim);background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;padding:8px 11px;margin-bottom:10px;max-height:26%;overflow-y:auto;line-height:1.45}.oyun .soruMini b{color:var(--yazi)}
.btnrow{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}.btn{background:var(--bg);color:var(--yazi);border:1px solid var(--cizgi);border-radius:10px;padding:9px 12px;font-size:.9em;cursor:pointer}.btn.ana{background:var(--yesil);color:var(--ustYazi);font-weight:800;border:0}.btn.mavi{border-color:var(--mavi);color:var(--mavi)}
/* surukleme oyunu */
/* Cem 03.09: "ekranlar tam sigmiyor" - tam ekran katmanlar karta degil PENCEREYE sabitlenir (fixed) */
.oyun{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,560px);background:var(--bg);display:none;flex-direction:column;padding:14px;z-index:65;overflow-y:auto}.oyun.acik{display:flex}
.oyun{right:auto}#kutuKapat,.bDersKapat,.tekrarUyari .tuKapat,.kagitKapat{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}.oyunX{position:sticky;top:0;align-self:flex-end;flex:0 0 auto;width:44px;height:44px;margin:-8px -6px -36px 0;z-index:2;border:0;border-radius:50%;background:var(--bg);color:var(--yazi);font:20px/1 system-ui,sans-serif;cursor:pointer}
#akis,.govde,.tabloSar,.serit,.panel,.oyun{scrollbar-width:none}#akis::-webkit-scrollbar,.govde::-webkit-scrollbar,.tabloSar::-webkit-scrollbar,.serit::-webkit-scrollbar,.panel::-webkit-scrollbar,.oyun::-webkit-scrollbar{display:none}
.oyun h3{margin:4px 0 2px;font-size:1em}.oyun .alt{color:var(--dim);font-size:.82em;margin-bottom:10px}
.satir{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch;margin:8px 0;position:relative}
.hesapAd{grid-column:1/3;font-weight:600;font-size:.9em;margin-bottom:2px}
.kutu{border:2px dashed var(--cizgi);border-radius:12px;min-height:56px;display:flex;align-items:center;justify-content:center;color:var(--dim);font-size:.8em;position:relative}.kutu.borc{border-color:color-mix(in srgb,var(--mavi) 50%,transparent)}.kutu.alacak{border-color:color-mix(in srgb,var(--altin) 50%,transparent)}
.kutu.dolu{border-style:solid}.kutu.dog{border-color:var(--yesil);background:color-mix(in srgb,var(--yesil) 12%,transparent)}.kutu.yan{border-color:var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 12%,transparent)}
.cip{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:var(--altin);color:var(--ustYazi);font-weight:800;padding:10px 16px;border-radius:30px;touch-action:none;cursor:grab;user-select:none;box-shadow:0 6px 16px rgba(0,0,0,.4);z-index:3;white-space:nowrap}.cip.tasiniyor{transition:none;cursor:grabbing}.cip.yerlesti{position:static;transform:none;box-shadow:none;padding:8px 14px}
/* 06.09 Cem "hepsini yapsın, yanlış yapsın": tutar havuzu + serbest sürükleme + çeldirici */
.cipHavuz{display:flex;flex-wrap:wrap;gap:8px;min-height:54px;padding:8px 10px;border:1px dashed var(--cizgi);border-radius:12px;margin:6px 0 10px;align-items:center}.cip.havuzda{position:static;transform:none;box-shadow:none;padding:9px 14px}.cip.ucuyor{position:fixed;z-index:60;pointer-events:none;transform:none;box-shadow:0 10px 24px rgba(0,0,0,.5);opacity:.95}
.kutu.hedefAday{background:color-mix(in srgb,var(--mavi) 18%,transparent);border-style:solid}.cip.artan{opacity:.4}.kutu .kutuEt[hidden]{display:none}
.oyun .toplam{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;font-weight:800;font-size:.9em}.oyun .toplam div{text-align:center;padding:6px;border-top:2px solid var(--mavi)}
.oyun .msj{margin-top:10px;font-weight:800;min-height:24px}
.satir .neden{grid-column:1/3;font-size:.86em;color:var(--yazi);border-left:4px solid var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 8%,transparent);padding:6px 10px;border-radius:0 8px 8px 0;margin-top:2px;line-height:1.45}.satir .neden b{color:var(--kirmizi)}
.ok{color:var(--yesil)}.hata{color:var(--kirmizi)}
/* ogretmen: adim adim yatay kaydirici */
.ders{position:fixed;top:0;bottom:0;left:50%;right:auto;transform:translateX(-50%);width:min(100%,560px);background:var(--bg);display:none;flex-direction:column;padding:12px 0 0;z-index:66}.ders.acik{display:flex}
.ders .basl{display:flex;justify-content:space-between;align-items:center;padding:0 14px 6px;font-size:.85em;color:var(--dim)}
.ders .tabloSar{padding:0 14px;overflow:auto;max-height:44%;flex:0 0 auto}
/* Cem 03.09: "521 kaplama tam kapanmiyor" - hucre hucre outline yerine SATIR cercevesi (ic golge; tablo
   koseleri kirpmaz, hucre araliklari cerceveyi bolmez) */
.tt tr.kayit.vurguS td{background:color-mix(in srgb,var(--altin) 18%,transparent);box-shadow:inset 0 2px 0 var(--altin),inset 0 -2px 0 var(--altin)}
.tt tr.kayit.vurguS td:first-child{box-shadow:inset 2px 2px 0 var(--altin),inset 2px -2px 0 var(--altin),inset 0 2px 0 var(--altin),inset 0 -2px 0 var(--altin)}
.tt tr.kayit.vurguS td:last-child{box-shadow:inset -2px 2px 0 var(--altin),inset -2px -2px 0 var(--altin),inset 0 2px 0 var(--altin),inset 0 -2px 0 var(--altin)}
.tt td.vurgu{outline:none;box-shadow:inset 0 0 0 2px var(--altin)}
.serit{min-height:0}.adimK{min-height:120px}
.tt{width:100%;border-collapse:collapse;font-size:.86em;background:var(--kart);border-radius:10px;overflow:hidden}
.tt th{color:var(--yesil);text-align:left;padding:6px 9px;border-bottom:2px solid var(--yesil);font-size:.82em}.tt td{padding:6px 9px;border-bottom:1px dotted var(--cizgi)}
.tt td.ver{border-left:3px solid var(--mavi)}.tt tr.sonuc td{background:color-mix(in srgb,var(--yesil) 12%,transparent);font-weight:800}.tt td.vurgu{outline:2px solid var(--altin);outline-offset:-2px;background:color-mix(in srgb,var(--altin) 18%,transparent)}
.tt tr.ara th{color:var(--mavi);border-bottom:2px solid var(--mavi);padding-top:10px}.tt tr.kayit{display:none}.tt tr.kayit.goster{display:table-row}.tt td.tutar{text-align:right;color:var(--altin);font-weight:700}.tt td.al{padding-left:28px}
/* tek kartli, animasyonlu adim (Cem 03.09: "geri donme/kaydirma daha profesyonel olsun") */
.serit{flex:1;min-height:0;position:relative;padding:10px 14px 4px;touch-action:pan-y;overflow:hidden}
.adimK{position:absolute;inset:10px 14px 4px;background:var(--kart);border:1px solid var(--altin);border-radius:14px;padding:12px 14px;overflow-y:auto;animation:gir .28s ease both}
.adimK.geri{animation-name:girGeri}@keyframes gir{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}@keyframes girGeri{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
.adimK .say{color:var(--altin);font-weight:800;font-size:.78em;display:flex;justify-content:space-between}.adimK .say .baslik{color:var(--yazi);font-weight:700}
.adimK code{display:block;background:var(--bg2);padding:12px 14px;border-radius:10px;margin:10px 0;white-space:pre-wrap;font-size:1.02em;line-height:1.8;color:var(--mavi);font-family:ui-monospace,Consolas,monospace}.adimK code .esit{color:var(--dim)}.adimK code .satir{display:block}.adimK p{margin:0;font-size:.95em;line-height:1.55}
.adimK code.mat0{background:transparent;padding:0;margin:6px 0;font-family:inherit;line-height:1.5;color:var(--metin)}
.mat{background:var(--bg2);border-radius:10px;padding:10px 14px;margin:8px 0;font-variant-numeric:tabular-nums;font-size:1.04em}
.matAd{color:var(--dim);font-size:.82em;letter-spacing:.02em;margin-bottom:6px}.matSatir{display:flex;align-items:center;gap:12px;flex-wrap:wrap;row-gap:10px}
.mat .esit{color:var(--dim);font-size:1.2em;padding:0 2px}.matSonuc{font-weight:900;font-size:1.12em}
.kesir{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle}.kesir .pay{border-bottom:2px solid var(--metin);padding:0 10px 2px}.kesir .payda{padding:2px 10px 0}
.sutun{display:inline-grid;grid-template-columns:auto auto auto;column-gap:10px;row-gap:3px;align-items:baseline}.sutun .op{color:var(--dim);text-align:right;min-width:12px}.sutun .deg{text-align:right}.sutun .not{color:var(--dim);font-size:.78em;font-style:italic}
.sutun .deg:nth-last-of-type(1){}.matSatir .sutun{padding-bottom:6px;border-bottom:2px solid var(--metin);margin-right:4px}
.notI{color:var(--dim);font-size:.78em;font-style:italic;font-weight:400}.kesir i{color:var(--dim);font-size:.78em;font-style:italic}
.soruIsaret{font-family:inherit;font-size:.98em;line-height:1.6;color:var(--metin);white-space:normal}.soruIsaret .et{font-size:.74em;letter-spacing:.06em;color:var(--dim);text-transform:uppercase;margin-bottom:6px}
.verilenSatir{font-size:.84em;color:var(--dim);margin:2px 0 6px 4px}
.mat.gizliMat{opacity:0;transform:translateY(8px);max-height:0;padding-top:0;padding-bottom:0;margin:0;overflow:hidden}.mat{transition:opacity .35s ease,transform .35s ease}.mat.geldi{animation:matGel .4s ease}@keyframes matGel{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.ucan{position:fixed;z-index:9999;pointer-events:none;font-weight:900;color:var(--altin);background:color-mix(in srgb,var(--altin) 22%,transparent);border:1px solid var(--altin);border-radius:8px;padding:2px 8px;transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .6s;will-change:transform}
.tt td.bekliyor{color:transparent}.tt td.indi{animation:indi .7s ease}@keyframes indi{0%{background:color-mix(in srgb,var(--altin) 60%,transparent);transform:scale(1.15)}100%{background:transparent;transform:scale(1)}}
.matEt{display:inline-block;color:var(--dim);font-size:.82em;margin-right:8px;padding:1px 7px;border:1px solid var(--cizgi);border-radius:999px}.kesir .kesir{margin:0 4px}
.adimK{display:flex;flex-direction:column}.adimK .say,.adimK code,.adimK p{flex:0 0 auto}
.yol{margin-top:auto;padding-top:10px;border-top:1px dashed var(--cizgi)}
.yolCip{display:flex;align-items:center;flex-wrap:wrap;gap:0;font-size:.8em}.yc{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;border-radius:999px;border:1px solid var(--cizgi);color:var(--dim);padding:0 7px;cursor:pointer;user-select:none;transition:transform .12s}.yc:hover{transform:scale(1.15);border-color:var(--metin);color:var(--metin)}
.yc.gecti{border-color:var(--yesil);color:var(--yesil)}.yc.simdi{background:var(--metin);color:var(--kart);border-color:var(--metin);font-weight:800}.yc.hedef{border-color:var(--altin);color:var(--altin)}
.ycb{width:10px;height:1px;background:var(--cizgi)}.yolAd{margin-left:10px;color:var(--metin);font-weight:700;font-size:1.05em}
.tabloSarO{overflow-x:auto;margin:8px 0}.tt.oyunT td.bosH{padding:3px 4px}.tt.oyunT td.bosH input{width:96px;max-width:100%;font:inherit;font-size:.95em;padding:6px 8px;border-radius:8px;border:1px solid var(--mavi);background:var(--bg2);color:var(--metin);text-align:right}
.hucreSar{display:inline-flex;align-items:center;gap:4px}.ipucuB{font:inherit;font-size:.8em;width:22px;height:22px;border-radius:999px;border:1px solid var(--cizgi);background:transparent;color:var(--dim);cursor:pointer}.ipucuB:hover{border-color:var(--altin);color:var(--altin)}.ipucuB:disabled{opacity:.4;cursor:default}
.ipucuM{font-size:.8em;color:var(--altin);margin-top:4px;text-align:right}
.ders.ikizden .basl{flex-wrap:wrap}.ikizBant{order:3;flex:1 0 100%;margin-top:8px;color:var(--yazi);padding:8px 12px;border-radius:10px;border:1px solid var(--mavi);background:color-mix(in srgb,var(--mavi) 10%,transparent);font-size:.92em;line-height:1.4}.ikizBant small{display:block;color:var(--dim)}
.sorB{font:inherit;font-size:.85em;width:24px;height:22px;border-radius:6px;border:1px solid var(--kirmizi);background:transparent;cursor:pointer;padding:0}.sorB:hover{background:color-mix(in srgb,var(--kirmizi) 18%,transparent)}
.tt.oyunT td.dog input{border-color:var(--yesil);background:color-mix(in srgb,var(--yesil) 15%,transparent)}.tt.oyunT td.yan input{border-color:var(--kirmizi);background:color-mix(in srgb,var(--kirmizi) 15%,transparent)}.tt.oyunT td.goster input{border-color:var(--altin);background:color-mix(in srgb,var(--altin) 18%,transparent)}
.yol .neden{margin-top:8px;font-size:.88em;color:var(--metin);background:color-mix(in srgb,var(--altin) 10%,transparent);border-left:3px solid var(--altin);padding:5px 10px;border-radius:0 8px 8px 0}
.adimK.sonAdim{border-color:var(--yesil)}
.adimBar{display:flex;gap:4px;padding:0 14px 6px}.adimBar i{flex:1;height:5px;border-radius:3px;background:var(--cizgi);display:block;cursor:pointer}.adimBar i.gecti{background:color-mix(in srgb,var(--altin) 55%,transparent)}.adimBar i.simdi{background:var(--altin)}
.ders .altc{display:flex;justify-content:space-between;align-items:center;padding:8px 14px 14px;font-size:.82em;color:var(--dim);gap:10px}
@media(max-width:760px){:root:not([data-vitrin]) .ders .altc{padding-left:54px}:root[data-sade] .panel>.cipler{padding-left:40px}}   /* 27.10: sade panelde "Nöbetçi anlatsın" da tema düğmesinin altında kalıyordu */   /* 04.10 telefon turu: sol alttaki tema düğmesi "◀ Geri"nin üstüne biniyordu */
.ders .altc .btn{min-width:64px}.ders .altc .btn:disabled{opacity:.3}
.tt td.gizliH{color:transparent;position:relative}.tt td.gizliH::after{content:'?';color:var(--dim);position:absolute;left:0;right:0;text-align:right;padding-right:9px;font-weight:700}
.tt td.acildi{animation:yan .5s ease}@keyframes yan{from{background:color-mix(in srgb,var(--altin) 50%,transparent)}to{background:transparent}}
.tt td.kaynakH{outline:2px solid var(--mavi);outline-offset:-2px;background:color-mix(in srgb,var(--mavi) 16%,transparent);color:var(--mavi);font-weight:700}
.adimK code .kSayi{color:var(--mavi);font-weight:800;background:color-mix(in srgb,var(--mavi) 14%,transparent);border-radius:4px;padding:0 3px}
.adimK code .sSayi{color:var(--altin);font-weight:900;background:color-mix(in srgb,var(--altin) 16%,transparent);border-radius:4px;padding:0 3px}
.lejant{font-size:.78em;color:var(--dim);margin:6px 2px 0}.lejant i{display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:-1px;margin:0 3px 0 8px}.lejant i.m{background:var(--mavi)}.lejant i.a{background:var(--altin)}
/* MASAUSTU (Cem 03.09: "ikisine de farkli goruntu"): genis sutun, ogretmen ekraninda tablo solda adimlar sagda */
@media (min-width:900px){
  /* Cem 03.09: "sik tiklayinca cok asagida kaliyor" - masaustunde ALT PANEL YOK; iki kolon: sol soru+siklar,
     sag cevap paneli (UWorld/Becker duzeni). Telefon alt panelde kalir. */
  .kart{max-width:1360px;padding:22px 32px 0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);column-gap:28px}
  .ust{grid-column:1/3}.govde{grid-column:1;grid-row:2;padding-bottom:24px}.ipucu{left:32px;right:auto;width:calc(50% - 46px);bottom:10px}
  .soru{font-size:1.08em}.sik{font-size:1em;padding:13px 16px}
  .panel{position:static;grid-column:2;grid-row:2;max-height:calc(100vh - 92px);width:auto;left:auto;right:auto;transform:none;border:1px solid var(--cizgi);border-radius:16px;padding:16px 22px 24px;box-shadow:none;transition:opacity .28s ease}
  .panel:not(.acik){visibility:hidden;opacity:0}.panel.acik{visibility:visible;opacity:1;transform:none}
  .tutamac{display:none}.cip2.ana{margin-left:auto}
  .ders,.oyun{width:min(100%,1100px)}
  .ders{display:none;padding:18px 0 0;height:100vh;height:100dvh;overflow:hidden}.ders.acik{display:grid;grid-template-columns:1.1fr 1fr;grid-template-rows:auto minmax(0,1fr) auto;column-gap:18px}
  .ders .basl{grid-column:1/3}.ders .tabloSar{grid-column:1;grid-row:2;max-height:none;min-height:0;padding-left:22px}
  .ders .serit{grid-column:2;grid-row:2;padding:0 22px 0 0;min-height:0}.adimK{inset:0 22px 0 0}.ders .altc{grid-column:1/3}
  .ders .altc .adimBar{flex:1;max-width:520px;margin:0 auto}
  .oyun{padding:22px 28px}.satir{grid-template-columns:1fr 1fr;gap:12px}.kutu{min-height:64px}
  /* hesap kâğıdı masaüstü: cevaptan önce sağ kolon (panelin yeri), cevaptan sonra çiple açılan üst katman */
  /* özgüllük .kart .kagit: temel .kagit kuralı bu bloktan SONRA yazılı, aynı özgüllükte sonraki kazanırdı (06.09 tarayıcıda görüldü) */
  .kart .kagit{position:static;grid-column:2;grid-row:2;transform:none;visibility:visible;height:auto;min-height:0;max-height:calc(100vh - 92px);border:1px dashed var(--cizgi);border-radius:16px;padding:14px 18px 16px;transition:none}
  .kart .kagitGovde{min-height:240px}
  .kart:not(.cevaplandi) .kagitKapat,.kart .kagitAc{display:none}
  .kart.cevaplandi .kagit{display:none}.kart.cevaplandi .kagit.acik{display:flex;position:absolute;top:60px;right:32px;bottom:20px;width:min(46%,640px);z-index:7;background:var(--kart);border-style:solid}
  /* 26.11 Cem ("telefonda zor görünüyor olabilir mi, Amazon/YouTube gibi" -> "önce 1 ve 2'yi yap"): YALNIZ 5 örnek soru sayfasında
     (data-ornek) cevaptan önce tek sütun, ortada; boş çizgili hesap kâğıdı sağ kolonu kaplamaz, "✏️ Kâğıt" düğmesiyle açılır
     (açılınca eski iki kolon). Cevaptan sonra 03.09 düzeni aynen: solda soru, sağda cevap paneli. Ders sayfaları değişmez. */
  :root[data-ornek] .kart:not(.cevaplandi):not(:has(.kagit.acik)){grid-template-columns:minmax(0,1fr);max-width:880px}
  :root[data-ornek] .kart:not(.cevaplandi):not(:has(.kagit.acik)) .ust{grid-column:1/-1}
  :root[data-ornek] .kart:not(.cevaplandi):not(:has(.kagit.acik)) .ipucu{width:calc(100% - 64px)}
  :root[data-ornek] .kart:not(.cevaplandi) .panel{display:none}
  :root[data-ornek] .kart:not(.cevaplandi) .kagit:not(.acik){display:none}
  :root[data-ornek] .kart:not(.cevaplandi):not(:has(.kagit.acik)) .kagitAc{display:inline-flex}
  :root[data-ornek] .kart:not(.cevaplandi) .kagit.acik .kagitKapat{display:inline-flex}
}
/* 06.09 HESAP KÂĞIDI (Cem "yan tarafa kâğıt kalem", "1.2.3 yap, telefona uysun"): TESMER SGS kılavuzu hesap makinesini ve
   müsvedde kâğıdını sınava sokmayı yasaklıyor → kâğıt HESAPLAMAZ, kitapçık kenarı gibidir. Telefon: alt sayfa, parmakla çizim + yazı
   sekmeleri, varsayılan kapalı (✏️ düğmesi). Masaüstü: cevaptan önce sağ kolonda açık, cevaptan sonra "✏️ Kâğıdım" çipiyle üstte açılır.
   Soru başına yerelde saklanır (kc_kagit); kutudan dönen aday eski kâğıdını görür. */
.kagit{position:absolute;left:0;right:0;bottom:0;height:74%;background:var(--kart);border-top:1px solid var(--cizgi);border-radius:18px 18px 0 0;transform:translateY(105%);visibility:hidden;transition:transform .28s ease,visibility 0s linear .28s;display:flex;flex-direction:column;padding:10px 12px 12px;z-index:6}
.kagit.acik{transform:none;visibility:visible;transition:transform .28s ease,visibility 0s}
.kagitUst{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:.8em;color:var(--dim);margin-bottom:6px}.kagitUst b{color:var(--yazi);font-size:1.05em}
.kagitSek{margin-left:auto;display:flex;gap:4px}.kagitSek button{font:inherit;font-size:.82em;background:var(--bg);color:var(--yazi);border:1px solid var(--cizgi);border-radius:14px;padding:4px 10px;cursor:pointer}.kagitSek button.acik{border-color:var(--mavi);color:var(--mavi)}
.kagitGovde{flex:1;min-height:0;position:relative}
.kagitYaz{width:100%;height:100%;resize:none;background:var(--bg);color:var(--yazi);border:1px dashed var(--cizgi);border-radius:10px;padding:8px 12px;font:inherit;font-size:1.02em;line-height:27px;background-image:repeating-linear-gradient(transparent 0 26px,var(--cizgi) 26px 27px);background-attachment:local;outline:none}
.kagitCiz{width:100%;height:100%;display:block;background:var(--bg);border:1px dashed var(--cizgi);border-radius:10px;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.kagit[data-sek="ciz"] .kagitYaz,.kagit[data-sek="yaz"] .kagitCiz{display:none}
.kagitAc{position:absolute;right:14px;bottom:44px;z-index:5;background:var(--kart);color:var(--yazi);border:1px solid var(--cizgi);border-radius:20px;padding:8px 12px;font:inherit;font-size:.86em;cursor:pointer}.kagitAc.var{border-color:var(--altin);color:var(--altin)}
.kagitNot{font-size:.78em;color:var(--altin);margin-top:4px;min-height:1em}
.tt td.kagitVar::after{content:'✏️';font-size:.72em;margin-left:5px;opacity:.9}
/* 06.09 tahmin kapısı + konu girişi */
.tahminSor{background:var(--kart);border:1px dashed var(--altin);border-radius:12px;padding:14px 16px;margin:10px 0}.tahminSor p{margin:6px 0 10px;line-height:1.5}.tahminGir{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tahminI{font:inherit;font-size:1.1em;padding:9px 12px;border:1px solid var(--cizgi);border-radius:10px;background:var(--bg);color:var(--yazi);width:160px}.tahminNot{font-size:.78em;color:var(--dim);margin-top:8px}
.tahminSonuc{border-radius:10px;padding:8px 12px;margin-bottom:8px;font-size:.95em}.tahminSonuc.ok{background:color-mix(in srgb,var(--yesil) 14%,transparent);color:var(--yesil)}.tahminSonuc.hata{background:color-mix(in srgb,var(--kirmizi) 14%,transparent);color:var(--kirmizi)}.tahminSonuc b{color:var(--yazi)}
.pufK{padding:4px 0}.pufK .et{margin-top:8px}.pufK p{margin:4px 0 0;line-height:1.55;font-size:1.05em}.pufCevap b{color:var(--yesil)}
details.konuTani,details.soruGoster{margin:12px 0 0;border:1px solid var(--cizgi);border-radius:10px;padding:0 12px}details.konuTani>summary,details.soruGoster>summary{cursor:pointer;font-weight:700;color:var(--mavi);padding:10px 0;min-height:24px;list-style-position:inside}details.konuTani[open],details.soruGoster[open]{padding-bottom:10px}
.girisK{padding:4px 0}.girisK .et{margin-top:10px}.girisK p{margin:4px 0 0;line-height:1.55;font-size:1.02em}.girisK .girisOrnek{border-left:3px solid var(--altin);padding-left:10px;color:var(--yazi)}
.kuralKart{background:var(--kart);border:1px solid var(--cizgi);border-left:4px solid var(--altin);border-radius:12px;padding:12px 16px;margin:6px 0 10px}.kuralKart p{margin:4px 0 0;font-size:1.12em;line-height:1.55;font-weight:600}
.tahminT{width:100%;font:inherit;font-size:1em;padding:9px 12px;border:1px solid var(--cizgi);border-radius:10px;background:var(--bg);color:var(--yazi);resize:vertical}
/* 07.09 Ö54/Ö56 teori paneli + bir olay beş karar dersi */
.kararRozet{display:inline-block;font-weight:700;padding:4px 10px;border-radius:8px;margin:0 0 8px}.kararRozet.dog{background:color-mix(in srgb,var(--yesil) 16%,transparent);color:var(--yesil)}.kararRozet.yan{background:color-mix(in srgb,var(--kirmizi) 16%,transparent);color:var(--kirmizi)}
.teshisK{border-left:3px solid var(--altin);padding:6px 12px;margin:10px 0;background:color-mix(in srgb,var(--altin) 8%,transparent);border-radius:8px}.teshisK p{margin:4px 0;line-height:1.5}.teshisK .et{margin-bottom:4px}
.konuK{display:none;font-size:.95em;line-height:1.5;margin:0 0 8px;padding:8px 12px;border-radius:10px;background:color-mix(in srgb,var(--mavi) 10%,transparent)}.konuK .ornekK{color:var(--dim)}
.tt td.kararH{font-weight:700;white-space:nowrap}.tt td.kararH.yan:not(.gizliH){color:var(--kirmizi)}.tt td.kararH.dog:not(.gizliH){color:var(--yesil)}
.terimKim{color:var(--dim);font-size:.9em}
.yanlisYol{color:var(--kirmizi);font-size:.9em;margin:2px 0 4px;font-variant-numeric:tabular-nums}
.tt td.haricH{text-decoration:line-through;color:var(--dim)}.mat.haric .matAd{color:var(--kirmizi)}.haricListe{display:flex;flex-direction:column;gap:4px}.haricKalem{text-decoration:line-through;color:var(--dim)}
body:has(.kagit.acik) #temaB,body:has(.kagit.acik) #evB{display:none}   /* 31.12: kâğıdın sol altına biniyordu; yazarken el değince sayfadan çıkarıyordu */
.kart .kagit.acik.ustte{z-index:30}   /* 07.09: Nöbetçi (z 21) üstünde hesap kâğıdı */
.terimT{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin:4px 0}.terimT td{padding:5px 6px;border-bottom:1px solid var(--cizgi);vertical-align:top;line-height:1.35}.terimT .tOp{width:1.4em;color:var(--dim);text-align:right;font-weight:700}.terimT .tIf{color:var(--dim);font-style:italic}.terimT .tIf:nth-child(3){color:var(--yazi);font-style:normal}.terimT .tDeg{text-align:right;white-space:nowrap;font-weight:700}.terimT .tToplam td{border-bottom:0;padding-top:8px}   /* 07.09 terim tablosu (çarpımların toplamı) */
.tahminSoru{margin:6px 0 10px;font-size:.92em}.tahminSoru summary{cursor:pointer;color:var(--mavi)}.tahminSoru p{margin:6px 0 0;color:var(--dim);line-height:1.5}
.tt td.eksiH,.tt .eksiH{color:var(--kirmizi);font-weight:600}.tt tr.lejantSatir td{font-size:.78em;color:var(--dim);padding-top:4px;border:0}
/* 07.09 Cem "yazılar hemen geliyor, okurcasına gelse": giriş kartı blok blok belirir (harf harf değil; yarım saniye arayla) */
.girisK>*{opacity:0;animation:girisBlok .45s ease forwards}.girisK>:nth-child(1){animation-delay:.05s}.girisK>:nth-child(2){animation-delay:.35s}.girisK>:nth-child(3){animation-delay:.65s}.girisK>:nth-child(4){animation-delay:.95s}.girisK>:nth-child(5){animation-delay:1.25s}.girisK>:nth-child(6){animation-delay:1.55s}.girisK>:nth-child(7){animation-delay:1.85s}.girisK>:nth-child(8){animation-delay:2.15s}
@keyframes girisBlok{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.girisK>*{animation:none;opacity:1}}
.tt.karne{table-layout:fixed;width:100%}.tt.karne th:first-child,.tt.karne td:first-child{width:58%;white-space:normal!important;font-weight:400;font-size:.92em;line-height:1.35}.tt.karne td.kararH{white-space:normal}
/* 06.09 rakip dersi (UWorld/Becker: şık eleme): şıkkın sağındaki ✕ şıkkı çizer, seçmez; sınavda kâğıtta yapılanın karşılığı */
.sik{position:relative;padding-right:40px}.sikCiz{position:absolute;right:10px;top:50%;transform:translateY(-50%);color:var(--dim);font-size:.85em;padding:4px 6px;border-radius:8px;opacity:.55}.sik:hover .sikCiz{opacity:1}.sik.cizili{opacity:.45}.sik.cizili .sikMetin{text-decoration:line-through}.sik.cizili .sikCiz{color:var(--kirmizi);opacity:1}
.sureCip{font-size:.8em;color:var(--dim);margin-left:8px}
/* 06.09 R1 akran yüzdesi: şıkkın sağ altında küçük yüzde; yanlış şıkta %40+ ise "çoğunluk tuzağı" vurgusu */
.sikYuzde{position:absolute;right:34px;top:50%;transform:translateY(-50%);font-size:.72em;color:var(--dim)}
/* 27.10 (Cem): uzun şıkta "%60" yazının üstüne biniyordu → yüzde gelen şıkta metne sağdan yer açılır, yüzde dikeyde ortalanır */
.sik.yuzdeli{padding-right:78px}:root[data-sade] .sik.yuzdeli{padding-right:58px}:root[data-sade] .sikYuzde{right:12px}.sik.akranCok .sikYuzde{color:var(--kirmizi);font-weight:700}.sik.dogru .sikYuzde{color:var(--yesil)}
.akranNot{font-size:.84em;color:var(--dim);margin-top:6px}
/* 06.09 VERİLENLER → HESAP → SONUÇ blokları */
.tt tr.blok th{text-align:left;font-size:.72em;letter-spacing:.08em;color:var(--dim);background:var(--bg);padding:7px 8px;cursor:pointer;user-select:none}.tt tr.blok .blokSay{color:var(--altin)}.tt tr.blok .blokAcKapa{float:right;color:var(--mavi)}
.tt tr.vblok.katli{display:none}.tabloSar.acikBlok tr.vblok.katli{display:table-row}
.verilenListe{margin:10px 0 0;padding:0;list-style:none;font-size:.9em}.verilenListe li{padding:6px 0;border-top:1px solid var(--cizgi);line-height:1.45}.verilenListe b{color:var(--mavi)}.verilenListe i{color:var(--dim);font-style:normal}
/* 06.09 GM-2: telefonda rakam klavyesi (inputmode=decimal) işleç vermez → işleç tuş şeridi; yalnız dokunmatikte ve Yaz sekmesinde */
.kagitTus{display:none;gap:4px;flex-wrap:wrap;margin:0 0 6px}.kagitTus button{font:inherit;font-size:1.05em;min-width:36px;height:34px;background:var(--bg);color:var(--yazi);border:1px solid var(--cizgi);border-radius:9px;cursor:pointer}.kagitTus .kagitSatirTus{font-size:.82em;padding:0 10px}
@media (pointer:coarse){ .kagit[data-sek="yaz"] .kagitTus{display:flex} }
.kagitOzet{font-size:.8em;color:var(--dim);margin:6px 2px 0;line-height:1.5}.kagitOzet b{color:var(--yazi)}.kagitYanlis{color:var(--kirmizi);font-weight:700}
.son{justify-content:center;text-align:center}.son .buyuk{font-size:2.6em;font-weight:900;margin:8px 0}.son .seri{font-size:1.1em;color:var(--altin);font-weight:800}
.paylas{background:var(--kart);border:1px solid var(--cizgi);border-radius:14px;padding:14px;margin:14px auto;max-width:320px;text-align:left;font-size:.9em}
</style><script src="../../paket-kapisi.js"></script><script src="../../konu-adi.js"></script><script src="../../cizerek-coz.js?v=10" defer></script></head><body>
<div id="akis"></div><button id="temaB" class="temaB" type="button" aria-label="Koyu temaya geç">☾</button><a id="evB" class="evB" href="../../sorular.html" aria-label="Derslere dön">← Dersler</a><script>/* 24.11 Cem "çok kolay girilen çok kolay çıkılan site": ders sayfasında menü yoktu, tarayıcının geri tuşundan başka çıkış yoktu (✕ denetimi). Konu çalışmasında konu ekranına, yoksa sınavın ders listesine döner. */try{var evm=location.pathname.match(/\/kaydir\/(sgs|smmm|kgk)\/([a-z0-9-]+)\.html/),evB=document.getElementById('evB');if(/\/vitrin\/ornek-/.test(location.pathname)){evB.href='../../index.html?ana=1';evB.innerHTML='⌂ <b>tetikte</b>';evB.setAttribute('aria-label','Tetikte ana sayfa');}/* 26.11: 5 örnek soru sayfası ana sayfaya döner (24.11 C22 elle sayfaya yazılmıştı, şablona taşındı) */if(evm){if(evm[1]==='smmm'){evB.href='../../konular.html?ders='+evm[2];evB.textContent='← Konular';evB.setAttribute('aria-label','Konulara dön');}else evB.href='../../sorular.html#'+evm[1];}/* 26.12: telefonda bu düğme "Sonraki soru"nun sol ucuna biniyordu; Sonraki, düğmenin bittiği yerden başlar */var evO=function(){var r=evB.getBoundingClientRect(),d=document.documentElement.style;if(r.width&&innerWidth<900)d.setProperty('--sonSol',Math.ceil(r.right+2)+'px');else d.removeProperty('--sonSol');};evO();addEventListener('resize',evO);addEventListener('load',evO);if(window.ResizeObserver)new ResizeObserver(evO).observe(evB);}catch(e){}</script>
<script>
// 09.09 tema + vitrin: varsayılan açık (site), koyu yalnız düğmeyle; ?tema=koyu|acik zorlar; ?vitrin=1 = ana sayfa vitrini
// (düğme gizli, kasaya cevap/kâğıt YAZMAZ ki "en çok yanıltan soru" ölçümü vitrin tıklamasıyla kirlenmesin).
const VITRIN=/[?&]vitrin=1/.test(location.search);
const TEK=/[?&]tek=1/.test(location.search);
/* 15.10 KONU ÇALIŞMASI (Cem "1.2.3" madde 2): ?konu=<ad> → kasa-yukle.js sırayı o konuya indirir ve window.__KASA_KONU yazar.
   Yazmadıysa (ad tutmadı, eski önbellek, kasa dışı sayfa) bütün ders açılır ve şerit çıkmaz. Ad karşılaştırması kasa-yukle.js konuNrm ile AYNI. */
const KONU_AKTIF=String(window.__KASA_KONU||'');
const konuNrm=t=>String(t||'').toLocaleLowerCase('tr-TR').replace(/\s+/g,' ').trim();
/* 15.10 GOATCOUNTER OLAYI (Cem "1.2.3" madde 3): ders sayfasında sayaç yoktu. Betik ilk olayda ve sayfa açılışını SAYMADAN (no_onload)
   yüklenir → ziyaretçi hunisi değişmez, yalnız set-kutusu/… ve konu-calis/… olayları düşer. Yol: <olay>/<sınav>/<ders sayfası>/<eylem>.
   🚫 GÖRMEZ: reklam/izleyici engelleyicisi olan tarayıcı · uygulama içi (localhost) açılış — GoatCounter yerel adresi saymaz. */
const GC_YOL=(/\/smmm\//.test(location.pathname)?'yeterlilik':/\/sgs\//.test(location.pathname)?'sgs':/\/kgk\//.test(location.pathname)?'kgk':'diger')+'/'+String(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
const GC_KUYRUK=[]; let gcYukleniyor=false;
function gcOlay(yol,baslik){ try{ const gc=window.goatcounter; if(gc&&typeof gc.count==='function'){ gc.count({path:yol,title:baslik,event:true}); return; }
  GC_KUYRUK.push([yol,baslik]); if(gcYukleniyor) return; gcYukleniyor=true;
  const s=document.createElement('script'); s.async=true; s.src='//gc.zgo.at/count.js'; s.setAttribute('data-goatcounter','https://mevzuatradar.goatcounter.com/count'); s.setAttribute('data-goatcounter-settings','{"no_onload":true}');
  s.onload=()=>{ try{ GC_KUYRUK.splice(0).forEach(o=>window.goatcounter.count({path:o[0],title:o[1],event:true})); }catch(e){} }; document.head.appendChild(s); }catch(e){} }
(function(){ const d=document.documentElement; const q=(location.search.match(/[?&]tema=(koyu|acik)/)||[])[1]; let t=null; try{ t=localStorage.getItem('kc_tema'); }catch(e){}
  if(q==='koyu') t='dark'; else if(q==='acik') t='light';
  if(t==='dark') d.setAttribute('data-theme','dark'); else d.removeAttribute('data-theme');   /* 04.10 Cem (V2 madde 21): varsayılan AÇIK, site ile aynı (tema-bas.js); 24.09 'koyu' kararının yerine */
  if(VITRIN) d.setAttribute('data-vitrin','1');
  if(/\/vitrin\/ornek-/.test(location.pathname)){ d.setAttribute('data-ornek','1');   /* 26.11: 5 örnek soru sayfası (masaüstü tek sütun) */
    const ct=document.createElement('script'); ct.src='../../canli-tahta.js?v=38'; ct.defer=true; document.head.appendChild(ct); }   /* 10.12 Cem: canlı tahta (sesli ders + sesle çizilen tahta) YALNIZ 5 örnek soru sayfasında; dersi olmayan soruda eski çözüm */
  if(TEK) d.setAttribute('data-tek','1');
  { let g=null; try{ g=localStorage.getItem('kc_gorunum'); }catch(e){} if(g!=='ayrintili') d.setAttribute('data-sade','1'); }   /* 27.10 SADE KİP varsayılan (CSS notu) */
  document.addEventListener('DOMContentLoaded',()=>{ const b=document.getElementById('temaB'); if(!b) return;
    const ikon=()=>{ const koyu=d.getAttribute('data-theme')==='dark'; b.textContent=koyu?'☀':'☾'; b.setAttribute('aria-label',koyu?'Açık temaya geç':'Koyu temaya geç'); };
    ikon(); b.addEventListener('click',()=>{ const y=d.getAttribute('data-theme')==='dark'?'light':'dark'; if(y==='dark') d.setAttribute('data-theme','dark'); else d.removeAttribute('data-theme'); try{ localStorage.setItem('kc_tema',y); }catch(e){} ikon(); }); });
})();
const SORULAR=__JSON__;
/* 05.10 SEVİYEYE GÖRE SIRA (Cem: "bu derste iyi değilsen kolaydan başlıyoruz; siteyi böyle kuralım").
   Seviye testinin son sonucu (cihazda: SGS sv_sonuclar, Yeterlilik sv_sonuclar_yet) bu dersin oranını verir:
   <%50 → kolay → zor → çok zor · ≥%75 → çok zor → zor → kolay · arası → sıra değişmez. Zorluk sorunun kimliğinden
   (-kolay- / -zor- / -cokzor-), bilinmeyen 'orta'. Kararlı sıralama (aynı zorlukta yayın sırası korunur).
   SGS'de testte bir dersten 1-2 soru düşer → dersin soru sayısı 3'ten azsa dersin GRUBUNUN oranı kullanılır.
   Vitrin (?vitrin=1) ve test hiç çözülmemişse sıra değişmez; test yoksa davet satırı çıkar.
   GÖRMEZ: başka cihazda çözülmüş test (cihazda saklanıyor) · konu bazında seviye. */
const SIRA_NOTU=(function(){ try{
  if(/[?&]vitrin=1/.test(location.search)||!SORULAR.length) return null;
  const yet=/\/smmm\//.test(location.pathname); const ders=String(SORULAR[0].ders||'');
  let g=[]; try{ g=JSON.parse(localStorage.getItem(yet?'sv_sonuclar_yet':'sv_sonuclar')||'[]'); }catch(e){}
  const son=Array.isArray(g)&&g.length?g[g.length-1]:null;
  /* 18.10 Cem ("30 soruyu kaldırdık; ölçüm onların aldığı puan üzerinden olsun"): ÖNCE bu dersteki kendi son 30 cevabı (kc_kayit;
     üyede hesaptan da iner). En az 10 cevap varsa oran oradan; yoksa eski seviye testi; o da yoksa sıra değişmez ve DAVET ÇIKMAZ.
     kasa-yukle.js seviyeSirala AYNI kural. */
  let kd=[]; try{ kd=(JSON.parse(localStorage.getItem('kc_kayit')||'[]')||[]).filter(x=>x&&String(x.ders||'')===ders).slice(-30); }catch(e){}
  const kendi=kd.length>=10;
  if(!son&&!kendi) return null;
  let d=kendi?{dogru:kd.filter(x=>!!x.dogru).length,soru:kd.length}:((son.dersler&&son.dersler[ders])||null), ad=ders;
  if(!d&&son){ const x=(son.gruplar||[]).find(x=>x.ad===ders); if(x) d={dogru:x.dogru,soru:x.soru}; }
  if(d&&d.soru<3&&d.grup&&son){ const x=(son.gruplar||[]).find(y=>y.ad===d.grup); if(x&&x.soru>=3){ d={dogru:x.dogru,soru:x.soru}; ad=d.grup||x.ad; } }
  if(!d||!d.soru) return null;
  const oran=d.dogru/d.soru; const zr=s=>{ const m=String(s.id||'').match(/-(kolay|orta|zor|cokzor)(?=[-\/]|$)/); return (s.zorluk||(m&&m[1])||'orta'); };
  const SIRA=oran<0.5?{kolay:0,orta:1,zor:2,cokzor:3}:(oran>=0.75?{cokzor:0,zor:1,orta:2,kolay:3}:null);
  /* 11.10: __KASA_SIRALI = kasa-yukle.js fihristi AYNI kuralla zaten sıraladı (setli yükleme) → burada yeniden sıralanmaz. */
  window.__siraSira=(SIRA&&!window.__KASA_SIRALI)?(s=>SIRA[zr(s)]):null;   /* 07.10 parça yükleme (__kasaEkle) aynı ölçütle sıralar */
  if(SIRA&&!window.__KASA_SIRALI){ const s2=SORULAR.map((s,i)=>({s,i})).sort((a,b)=>(SIRA[zr(a.s)]-SIRA[zr(b.s)])||(a.i-b.i)).map(x=>x.s); SORULAR.splice(0,SORULAR.length,...s2); }
  return {tur:oran<0.5?'kolay':(oran>=0.75?'zor':'karma'),dogru:d.dogru,soru:d.soru,ad,yet,kendi};
}catch(e){ return null; } })();
/* 07.10 PARÇA PARÇA YÜKLEME (Cem "1 yap": Finansal Muhasebe 1.100 soru × ~14 KB tek seferde iniyordu). kasa-yukle.js ilk parçayla
   açar (window.__KASA_DEVAM), kalanı tek seferde __kasaEkle'ye verir. Seviye sırası varsa ilk parçadan yalnız en öncelikli zorluk
   gösterilir; kalanı (KASA_BEKLEYEN) gelenlerle birlikte aynı ölçütle sıralanıp sona eklenir → tam yüklemedeki sıranın aynısı. */
const KASA_BEKLEYEN=[];
if(window.__KASA_DEVAM&&window.__siraSira){ const R=window.__siraSira, ilk=SORULAR.filter(s=>R(s)===0), geri=SORULAR.filter(s=>R(s)!==0);
  if(geri.length){ KASA_BEKLEYEN.push(...geri); SORULAR.splice(0,SORULAR.length,...ilk); } }
setTimeout(()=>{ try{ if(!SIRA_NOTU||SIRA_NOTU.tur==='davet'||KONU_AKTIF||/\/vitrin\/ornek-/.test(location.pathname)) return; /* 08.10: 5 örnek soruda "dersi sıralayalım" daveti ilk sorunun üstüne biniyordu, anlamsız */ const u=document.createElement('div'); u.className='tekrarUyari'; u.style.bottom='auto'; u.style.top='64px';
  const t=SIRA_NOTU.tur==='davet' ? '🎯 <b>Bu dersi sana göre sıralayalım:</b> 30 soruda seviyeni ölç, zayıfsan kolaydan başlatalım. <a href="../../seviye-testi.html'+(SIRA_NOTU.yet?'?sinav=yeterlilik':'')+'">Seviyeni ölç →</a>'
        : SIRA_NOTU.tur==='kolay' ? '🎯 '+(SIRA_NOTU.kendi?'Bu dersteki son '+SIRA_NOTU.soru+' cevabında '+SIRA_NOTU.dogru+' doğru':'Seviye testinde bu dersten '+SIRA_NOTU.dogru+'/'+SIRA_NOTU.soru+' doğru')+': <b>kolay sorulardan başlıyoruz</b>, sonra zorlaşıyor.'
        : SIRA_NOTU.tur==='zor' ? '🎯 '+(SIRA_NOTU.kendi?'Bu dersteki son '+SIRA_NOTU.soru+' cevabında '+SIRA_NOTU.dogru+' doğru':'Seviye testinde bu dersten '+SIRA_NOTU.dogru+'/'+SIRA_NOTU.soru+' doğru')+': <b>zor sorulardan başlıyoruz</b>.'
        : '🎯 '+(SIRA_NOTU.kendi?'Bu dersteki son '+SIRA_NOTU.soru+' cevabında '+SIRA_NOTU.dogru+' doğru':'Seviye testinde bu dersten '+SIRA_NOTU.dogru+'/'+SIRA_NOTU.soru+' doğru')+': kolay ve zor sorular karışık geliyor.';
  /* 08.10 Cem ("telefonda güzel görünmüyor"): metin tek parçada - flex kutuda her metin/kalın/bağlantı ayrı sütun olup kelime kelime kırılıyordu */
  u.innerHTML='<span class="tuMetin">'+t+'</span><button type="button" class="tuKapat" aria-label="Kapat">✕</button>'; document.body.appendChild(u);
  u.querySelector('.tuKapat').addEventListener('click',()=>u.remove()); setTimeout(()=>{ try{ u.remove(); }catch(e){} },12000); }catch(e){} },700);
// 06.09 seviye: ölçümden türer (bkz. kart kurulumu). k = sınıf anahtarı, ad = ekran adı (Nöbet dili: Isınma / Nöbet / Alarm), neden = ipucu.
function seviyeHesapla(s){
  const o=s.olcum||{}; const tip=s.tip||'teori'; const ders=String(s.ders||'');
  if(o.sim&&o.sim.dogru===false) return {k:'alarm',ad:'🔴 Alarm',neden:'Nöbetçi öğrencisi bu anlatımla ikizi çözemedi; dikkat ister'};
  if(tip==='hesap'&&/Maliyet|Mali Tablolar/.test(ders)) return {k:'alarm',ad:'🔴 Alarm',neden:'Ölçüm: Maliyet ve Mali Tablolar hesap soruları sınavın en zorları'};
  if(tip==='teori') return {k:'isinma',ad:'🟢 Isınma',neden:'Teori sorusu: kuralı bil, olayı eşle'};
  return {k:'nobet',ad:'🟡 Nöbet',neden:(tip==='kayit'?'Kayıt sorusu: hesap ve taraf seçimi':'Hesap sorusu: verilenleri sırayla işle')};
}
const akis=document.getElementById('akis');
const durum={cevap:{},dogru:0,seri:0,ok:{}};   /* ok[i]: true/false — set noktaları + set özeti (10.10) */
try{ durum.seri=parseInt(localStorage.getItem('kc_seri')||'0')||0; }catch(e){}
// ===== YANLIS KUTUSU + HAZIRLIK SKORU (Cem 04.09 "1 yap goreyim") — Surgent ReadySCORE + Duolingo Mistakes Hub =====
const GUN=86400000; const ARALIK=[1,3,7,21];   /* 16.12 aralıklı tekrar: gün */ const KUTU={ kayit:[], kutu:[], oyun:[], ileri:0 };   // ileri: demo icin "zaman ileri sarma" (ms)
try{ KUTU.kayit=JSON.parse(localStorage.getItem('kc_kayit')||'[]'); KUTU.kutu=JSON.parse(localStorage.getItem('kc_kutu')||'[]'); KUTU.oyun=JSON.parse(localStorage.getItem('kc_oyun')||'[]'); KUTU.ileri=parseInt(localStorage.getItem('kc_ileri')||'0')||0; }catch(e){}
const simdi=()=>Date.now()+KUTU.ileri;
/* 04.10 📝 NOTUM: cihazda (kc_not) + giriş yapmışsa hesapta (soru_not; her üye yalnız kendi notunu görür - RLS) */
function notKaydet(id,metin,durumEl,dugme){ metin=String(metin||'').slice(0,1000); let o={}; try{ o=JSON.parse(localStorage.getItem('kc_not')||'{}'); }catch(e){}
  if(metin.trim()) o[id]=metin; else delete o[id]; try{ localStorage.setItem('kc_not',JSON.stringify(o)); }catch(e){}
  if(dugme) dugme.textContent=metin.trim()?'📝 Notum ✓':'📝 Notum';
  const sb=window.__pkSb; if(!sb||!sb.auth){ if(durumEl) durumEl.textContent='Bu cihazda saklandı.'; return; }
  sb.auth.getSession().then(r=>{ const ss=r&&r.data&&r.data.session; if(!ss){ if(durumEl) durumEl.textContent='Bu cihazda saklandı. Giriş yaparsan hesabına da kaydedilir.'; return; }
    const q=metin.trim() ? sb.from('soru_not').upsert({ user_id:ss.user.id, soru_id:id, metin:metin, guncel:new Date().toISOString() }) : sb.from('soru_not').delete().eq('soru_id',id);
    q.then(x=>{ if(durumEl) durumEl.textContent=(x&&x.error)?'Bu cihazda saklandı (hesaba yazılamadı).':'Hesabına kaydedildi.'; }, ()=>{ if(durumEl) durumEl.textContent='Bu cihazda saklandı.'; }); }); }
function notlariCek(){ const sb=window.__pkSb; if(!sb||!sb.auth) return; sb.auth.getSession().then(r=>{ const ss=r&&r.data&&r.data.session; if(!ss) return;
  sb.from('soru_not').select('soru_id,metin').limit(5000).then(x=>{ if(!x||x.error||!Array.isArray(x.data)) return; let o={}; try{ o=JSON.parse(localStorage.getItem('kc_not')||'{}'); }catch(e){}
    x.data.forEach(n=>{ o[n.soru_id]=n.metin; }); try{ localStorage.setItem('kc_not',JSON.stringify(o)); }catch(e){}
    document.querySelectorAll('.notumAlan').forEach(t=>{ const v=o[t.dataset.id]; if(v&&!t.value){ t.value=v; const g=t.closest('.govde'), b=g&&g.querySelector('.bNotum'); if(b) b.textContent='📝 Notum ✓'; } }); }, ()=>{}); }); }
setTimeout(notlariCek,2500);   /* paket-kapisi.js oturumu kurduktan sonra hesaptaki notlar bu cihaza iner */
function kutuKaydet(){ try{ localStorage.setItem('kc_kayit',JSON.stringify(KUTU.kayit.slice(-500))); localStorage.setItem('kc_kutu',JSON.stringify(KUTU.kutu)); localStorage.setItem('kc_oyun',JSON.stringify(KUTU.oyun.slice(-500))); localStorage.setItem('kc_ileri',String(KUTU.ileri)); }catch(e){} }
// 05.09 Cem "ipucu sayısını Hazırlık Skoru'na yansıt": Sen çöz sonucu kaydedilir — tam (ipuçsuz) = +0,25 ustalık,
// ipuçlu = +0,12, doğruları göster = 0. Yanlış Kutusu'na girmez; yalnız skora işler.
function oyunKaydet(s,sonuc){ KUTU.oyun.push({id:s.id,sonuc:sonuc,t:simdi()}); kutuKaydet(); skorCiz(); }
function cevapKaydet(s,dogruMu){
  KUTU.kayit.push({id:s.id,konu:s.konu,ders:s.ders,donem:s.donem,dogru:dogruMu,t:simdi()});
  const k=KUTU.kutu.find(x=>x.id===s.id);
  /* 16.12 ARALIKLI TEKRAR (Cem "ikisinide onaylıyorum kur"): yanlış → 1 gün; vadesinde doğru → 3 → 7 → 21 gün; 4. tekrarı da doğruysa kutudan çıkar.
     Yanlışta başa (1 gün) döner. Vadesi gelmeden doğru bilinen soru ilerlemez (tarih aynı kalır). Eski kayıt (tur 1-2, 2/7 gün) aynı alanla okunur.
     🚫 GÖRMEZ: eski uygulama sürümü (1.9.x) eski kuralı uygular, 2. turdan sonra doğruda soruyu kutudan çıkarır. */
  if(!dogruMu){ if(k){ k.tur=1; k.due=simdi()+ARALIK[0]*GUN; k.yanlis=(k.yanlis||0)+1; } else { KUTU.kutu.push({id:s.id,konu:s.konu,ders:s.ders,donem:s.donem,tur:1,due:simdi()+ARALIK[0]*GUN,yanlis:1}); } }
  else if(k&&k.due<=simdi()){ if(k.tur>=ARALIK.length){ KUTU.kutu=KUTU.kutu.filter(x=>x.id!==s.id); } else { k.due=simdi()+ARALIK[k.tur]*GUN; k.tur=k.tur+1; } }
  kutuKaydet(); skorCiz();
}
function skorHesapla(){
  // konu ustaligi: kutuda -> 0,3 (tur2: 0,6); son cevap dogru ve kutuda degil -> 1; hic cozulmemis -> 0. Agirlik = konunun cikmis donem sayisi (sinav DNA'si).
  // 11.10: setli yüklemede henüz inmemiş sorular da sayılsın diye dersin içeriksiz fihristi (window.__KASA_FIHRIST) esas alınır.
  const konular={}; (window.__KASA_FIHRIST||SORULAR).forEach(s=>{ konular[s.id]={ders:s.ders,w:Math.max(1,parseInt(s.donem,10)||1),u:0,cozuldu:false}; });
  KUTU.kayit.forEach(r=>{ const k=konular[r.id]; if(k){ k.cozuldu=true; k.u=r.dogru?1:0; } });
  KUTU.kutu.forEach(x=>{ const k=konular[x.id]; if(k){ k.u=x.tur>=2?0.6:0.3; } });   /* 16.12: 2.-4. tekrar 0,6 */
  const sonOyun={}; KUTU.oyun.forEach(o=>{ sonOyun[o.id]=o.sonuc; }); let oyTam=0,oyIp=0;
  Object.entries(konular).forEach(([id,k])=>{ const o=sonOyun[id]; if(o==='tam'){ k.u=Math.min(1,k.u+0.25); oyTam++; } else if(o==='ipuclu'){ k.u=Math.min(1,k.u+0.12); oyIp++; } });
  const ders={}; let tw=0,tu=0,cz=0; Object.values(konular).forEach(k=>{ if(!ders[k.ders]) ders[k.ders]={w:0,u:0,n:0,c:0}; ders[k.ders].w+=k.w; ders[k.ders].u+=k.w*k.u; ders[k.ders].n++; if(k.cozuldu){ ders[k.ders].c++; cz++; } tw+=k.w; tu+=k.w*k.u; });
  return { toplam: tw?Math.round(tu/tw*100):0, cozulen:cz, n:SORULAR.length, oyunTam:oyTam, oyunIpuclu:oyIp, ders:Object.entries(ders).map(([ad,d])=>({ad,yuzde:d.w?Math.round(d.u/d.w*100):0,cozulen:d.c,n:d.n})) };
}
function skorCiz(){ const sk=skorHesapla(); const vade=KUTU.kutu.filter(x=>x.due<=simdi()).length; const azVeri=KUTU.kayit.length<5; document.querySelectorAll('.skorCip').forEach(el=>{ el.textContent=azVeri?'🎯 —':('🎯 %'+sk.toplam); el.title=azVeri?'Hazırlık skoru 5 sorudan sonra görünür':'Hazırlık skoru'; }); /* 05.09: ilk yanlıştan sonra "%4" görmek caydırıcı; 5 cevaptan önce yüzde yok */ document.querySelectorAll('.kutuCip').forEach(el=>{ el.textContent='📥 '+KUTU.kutu.length+(vade?' ·'+vade+' hazır':''); el.classList.toggle('hazir',vade>0); }); }
/* 16.12 ARALIKLI TEKRAR — RÖVANŞ (Cem "ikisinide onaylıyorum kur"; deneme sayfasındaki "Rövanş sorusu" düzeni).
   Bu ders sayfasında üst üste 4 yeni soru cevaplanınca, vadesi gelmiş bir kutu sorusu varsa cevap panelinde "Rövanş sorusu" düğmesi çıkar ve
   "Sonraki" o soruya götürür; rövanş çözülünce "Kaldığın yere dön" (__DONUS) eski yere getirir. Tek cevap kuralı aynen: rövanş, aynı sorunun
   günler sonra yeniden sorulmasıdır. Sıra: çıkmış dönem sayısı (donem) büyük olan önce, eşitse en eski vade. Ders başına günde en çok 10 (kc_rovans).
   Sayım: gcOlay rovans/teklif · rovans/tikla · rovans/dogru · rovans/yanlis. Vitrin, tek kart ve örnek sayfada yok.
   🚫 GÖRMEZ: düğmeye basmadan kaydırarak geçen rövanşı o an atlar (soru kutuda bekler, 4 soru sonra yeniden önerilir). */
const ROVANS_TAVAN=10, ROVANS_ARA=4; let rovansYeni=0;
function rovansGun(){ const d=new Date(simdi()); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function rovansSayac(){ let o={}; try{ o=JSON.parse(localStorage.getItem('kc_rovans')||'{}'); }catch(e){} if(o.g!==rovansGun()) o={g:rovansGun(),n:{}}; return o; }
function rovansAday(simdiId){
  const t=simdi(), fih=new Set((window.__KASA_FIHRIST||[]).map(f=>f.id));
  const l=KUTU.kutu.filter(x=>x.due<=t&&x.id!==simdiId).map(x=>{ const j=SORULAR.findIndex(q=>q.id===x.id); return {x,j}; })
    .filter(({x,j})=>(j>=0&&durum.cevap[j]===undefined)||(j<0&&fih.has(x.id)));
  l.sort((a,b)=>((parseInt(b.x.donem,10)||0)-(parseInt(a.x.donem,10)||0))||(a.x.due-b.x.due));
  return l[0]||null;
}
function rovansSay(k,s,i,dogruMu,geri){
  if(VITRIN||TEK||/\/vitrin\//.test(location.pathname)) return;
  if(k.dataset.rovans){ const o=rovansSayac(), d=String(s.ders||''); o.n[d]=(o.n[d]||0)+1; try{ localStorage.setItem('kc_rovans',JSON.stringify(o)); }catch(e){} rovansYeni=0;
    gcOlay('rovans/'+(dogruMu?'dogru':'yanlis')+'/'+GC_YOL,'Rövanş sorusu: '+(dogruMu?'doğru':'yanlış')); return; }
  if(++rovansYeni<ROVANS_ARA) return;
  const o=rovansSayac(); if((o.n[String(s.ders||'')]||0)>=ROVANS_TAVAN) return;
  const a=rovansAday(s.id); if(!a) return;
  rovansYeni=0; window.__ROVANS={from:i,geri:i+1,j:a.j,id:a.x.id};
  const d=document.createElement('div'); d.className='rovansNot';
  d.innerHTML='🔁 <b>Rövanş zamanı:</b> daha önce yanlış yaptığın bir soru seni bekliyor. <button type="button" class="rovansB">Rövanş sorusuna geç →</button>';
  geri.appendChild(d); gcOlay('rovans/teklif/'+GC_YOL,'Rövanş sorusu: teklif');
  d.querySelector('.rovansB').addEventListener('click',()=>{ const rv=window.__ROVANS; if(rv&&rv.from===i){ window.__ROVANS=null; rovansAc(rv); } });
  const sb=k.querySelector('.sadeSonraki'); if(sb) sb.textContent='Rövanş sorusuna geç →';
}
/* 26.12 DERS DİLİ (dış rapor B09): "doğru kayıt neden böyle?", "bugünün mevzuatıyla" ve "bulduğumuz değer" İngilizce/Tarih/Türkçe sorusunda da yazıyordu.
   Muhasebe kaydı olan soruda metin eskisi gibi; kalanında derse göre. 🚫 GÖRMEZ: soru verisinin kendi içindeki anlatım metni. */
function dersDili(s){ const d=String(s.ders||''), dil=/^Yabancı Dil/.test(d), tarih=/^Atatürk/.test(d), tr=/^Türkçe/.test(d), mat=/^Matematik/.test(d), genel=dil||tarih||tr||mat;
  const m=dil?['doğru seçenek neden bu? İpucunu veren kelimeyi de söyle.','Örnek: although zıtlık kurar; ikinci cümle beklenenin tersini söylüyor…']
    :tarih?['doğru cevap neden bu? Olayın nedenini ya da sonucunu da söyle.','Örnek: bu gelişme şundan kaynaklandı, sonucunda da…']
    :tr?['doğru cevap neden bu? Dayandığın kuralı ya da ipucunu da söyle.','Örnek: bu cümlede kural şu, öteki seçeneklerde ise…']
    :mat?['bu sonuca neden böyle ulaşılır?','Örnek: önce şunu buldum, çünkü…']
    :(s.kayit&&s.kayit.length)?['doğru kayıt neden böyle?','Örnek: gider bu döneme ait, faturası gelmediği için…']
    :['doğru cevap neden bu?','Örnek: kural şunu söylüyor, bu soruda da…'];
  return {soru:m[0],ornek:m[1],cikmis:genel?'Bizim soru aynı konuyu yeni bir soruyla soruyor.':'Bizim soru aynı konuyu bugünün mevzuatıyla soruyor.',bulgu:s.teori&&!mat?'öğrendiğimiz bilgi':'bulduğumuz değer'}; }
function rovansAc(rv){
  gcOlay('rovans/tikla/'+GC_YOL,'Rövanş sorusu: tıklandı');
  const git=n=>{ const h=akis.children[n]; if(!h) return; if(durum.cevap[n]!==undefined) kartSifirla(n);
    h.dataset.rovans='1'; if(!h.querySelector('.rovansRozet')){ const r=document.createElement('span'); r.className='rovansRozet'; r.textContent='🔁 Rövanş sorusu'; const u=h.querySelector('.ust'); if(u) u.insertBefore(r,u.children[1]||null); }
    window.__DONUS=(n!==rv.geri)?{j:n,geri:rv.geri}:null; const sb=h.querySelector('.sadeSonraki'); if(sb&&window.__DONUS) sb.textContent='Kaldığın yere dön →';
    h.scrollIntoView({behavior:'smooth'}); };
  if(rv.j>=0) return git(rv.j);
  if(window.__kasaIdGetir) window.__kasaIdGetir(rv.id).then(n=>{ if(n>=0) git(n); });
}
function kartSifirla(i){ const k=akis.children[i]; if(!k) return; delete durum.cevap[i]; delete durum.ok[i];k.querySelectorAll('.sik').forEach(x=>{ x.disabled=false; x.classList.remove('dogru','yanlis'); }); const p=k.querySelector('.panel'); p.classList.remove('acik'); k.querySelectorAll('.sek').forEach(x=>x.classList.remove('acik')); k.querySelectorAll('.cip2').forEach(x=>x.classList.remove('acik')); k.querySelector('.ipucu').style.display=''; document.querySelectorAll('.noktalar i[data-j="'+i+'"]').forEach(n=>{ n.classList.remove('ok','yan'); }); k.scrollIntoView({behavior:'smooth'}); }
function kutuEkraniAc(){
  let e=document.getElementById('kutuEkran'); if(!e){ e=document.createElement('div'); e.id='kutuEkran'; e.className='kutuEkran'; document.body.appendChild(e); }
  const sk=skorHesapla(); const t=simdi();
  /* 07.10 (Cem "1 yap"): gün farkı saatten ceil ile hesaplanıyordu -> aynı gün akşam vadesi gelen soru "1 gün sonra" yazıyordu.
     Artık TAKVİM günü (simdi() = kc_ileri dahil), calisma-ozet.js tarihYazi ile aynı hesap: bugün HH:MM sonrası / yarın / N gün sonra. */
  const gunStr=ms=>{ if(ms<=t) return '<b style="color:var(--yesil)">şimdi hazır</b>';
    const g0=new Date(t); g0.setHours(0,0,0,0); const g1=new Date(ms); g1.setHours(0,0,0,0); const d=Math.round((g1-g0)/GUN);
    if(d<=0){ const s=new Date(ms-KUTU.ileri); return 'bugün, saat '+('0'+s.getHours()).slice(-2)+':'+('0'+s.getMinutes()).slice(-2)+' sonrası'; }
    return d===1?'yarın':(d+' gün sonra'); };
  /* 07.10 (Cem "1 yap"): kutu bütün dersleri listeliyordu, "Şimdi çöz" yalnız bu sayfadaki soruda çıkıyordu. Artık bu dersin
     satırları + öteki dersler tek satır özet (Yanlışlarım'a bağlantı). Başlıktaki sayı bu dersinki. */
  // 11.10 setli yükleme: bu dersin henüz inmemiş sorusu da "bu ders" sayılır (fihristte var); "Şimdi çöz" onu tek başına getirir (i=-1).
  const fihSet=new Set((window.__KASA_FIHRIST||[]).map(f=>f.id));
  const buDers=[], diger={}; KUTU.kutu.forEach(x=>{ const i=SORULAR.findIndex(s=>s.id===x.id); if(i>=0) buDers.push({x,i}); else if(fihSet.has(x.id)) buDers.push({x,i:-1}); else { const d=x.ders||'Diğer'; diger[d]=(diger[d]||0)+1; } });
  const digerAd=Object.keys(diger).sort((a,b)=>diger[b]-diger[a]);
  /* 26.12 Cem ("sgs ve yeterlilikte aç"): paketli SGS/Yeterlilik dersinde liste Yanlışlarım'da soru soru açılır (aynı konu adı alt alta yazıyordu); KGK, örnek ve önizleme eskisi gibi. */
  const YENI=window.__kasaIdGetir?(/\/kaydir\/sgs\//.test(location.pathname)?'sgs':/\/kaydir\/smmm\//.test(location.pathname)?'yeterlilik':''):'', bugunN=buDers.filter(b=>b.x.due<=t).length;
  e.innerHTML='<div class="kutuIc"><div class="basl"><span>🎯 Hazırlık skoru ve yanlış kutusu</span><button class="btn" id="kutuKapat" style="padding:5px 10px">✕</button></div>'
   +'<div class="skorBuyuk">%'+sk.toplam+'</div><div class="ipnot">Sınav DNA’sı ağırlıklı: çok çıkan konudaki yanlış daha çok düşürür. Çözülen '+sk.cozulen+' / '+sk.n+' konu · Sen çöz: '+sk.oyunTam+' ipuçsuz (tam puan) · '+sk.oyunIpuclu+' ipuçlu (yarım puan).</div>'
   +sk.ders.map(d=>'<div class="dersSat"><span>'+esc(d.ad)+'</span><div class="bar"><i style="width:'+d.yuzde+'%"></i></div><b>%'+d.yuzde+'</b></div>').join('')
   +'<div class="et kutuListe" style="margin-top:14px">📥 Bu dersin yanlış kutusu ('+buDers.length+')</div>'
   +(YENI&&buDers.length?'<p style="margin:8px 0 12px">'+(bugunN?'Bugün <b>'+bugunN+'</b> sorunun sırası. ':'')+'Verdiğin cevabı, doğrusunu ve nerede yanıldığını soru soru gör; istediğini yeniden çöz.</p><a class="btn mavi" style="display:inline-flex;align-items:center;min-height:44px;text-decoration:none" href="../../yanlislarim.html?sinav='+YENI+'&ders='+encodeURIComponent(buDers[0].x.ders||'')+(bugunN?'#basla':'')+'">'+(bugunN?'Tekrara başla →':'Yanlışlarımı aç →')+'</a>':buDers.length?buDers.map(({x,i})=>'<div class="kutuSat"><div><b>'+esc(kad(x.konu))+'</b> <span class="ipnot" style="display:inline">· '+(Math.min(x.tur||1,ARALIK.length))+'. tekrar'+' · '+gunStr(x.due)+'</span></div>'+(x.due<=t?'<button class="btn mavi kutuCoz" data-i="'+i+'" data-id="'+esc(x.id)+'">Şimdi çöz</button>':'<button class="btn kutuBak" aria-expanded="false" data-id="'+esc(x.id)+'">Soruyu gör</button>')+'</div>').join(''):'<p class="ipnot">'+(KUTU.kutu.length?'Bu derste kutuda soru yok.':'Kutu boş. Yanlış yaptığın her soru buraya düşer ve ertesi gün geri gelir.')+'</p>')
   +(digerAd.length?'<p class="ipnot" style="margin-top:8px">Diğer dersler: '+digerAd.map(d=>esc(d)+' '+diger[d]).join(', ')+' · <a href="../../yanlislarim.html">Yanlışlarım →</a></p>':'')
   +'<p class="ipnot">Nasıl çalışır: yanlış → kutuya girer, ertesi gün geri gelir; doğru bildikçe 3, 7 ve 21 gün sonra yeniden gelir. Dördünü de bilirsen kutudan çıkar ve ustalık tam sayılır; arada yanlış yaparsan ertesi güne döner. Ders sayfasında her 4 yeni sorudan sonra sırası gelen bir soru “Rövanş sorusu” olarak araya girer.</p></div>';
  e.classList.add('acik');
  e.querySelector('#kutuKapat').addEventListener('click',()=>e.classList.remove('acik'));
  e.onclick=ev=>{ if(ev.target===e) e.classList.remove('acik'); };   /* 24.11 ✕ denetimi: boşluğa dokununca ve Esc ile de kapanır */
  if(!window.__kutuEsc){ window.__kutuEsc=1; document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') document.querySelectorAll('.kutuEkran.acik').forEach(k=>k.classList.remove('acik')); }); }
  if(e.querySelector('#kutuIleri')) e.querySelector('#kutuIleri').addEventListener('click',()=>{ KUTU.ileri+=2*GUN; kutuKaydet(); kutuEkraniAc(); skorCiz(); });
  if(e.querySelector('#kutuSifirla')) e.querySelector('#kutuSifirla').addEventListener('click',()=>{ if(confirm('Skor, kutu ve seri sıfırlansın mı?')){ KUTU.kayit=[]; KUTU.kutu=[]; KUTU.ileri=0; kutuKaydet(); location.reload(); } });
  /* 25.12 Cem ("yanlışlarını kolay şekilde görebilsin"): sırası gelmemiş yanlış da aynı gün açılır: soru, doğru şık, nedeni. Bakmak kayda yazılmaz, tekrar günü değişmez. */
  e.querySelectorAll('.kutuBak').forEach(b=>b.addEventListener('click',async()=>{ const sat=b.closest('.kutuSat'), v=sat.nextElementSibling;
    if(v&&v.classList.contains('kutuGor')){ v.remove(); b.textContent='Soruyu gör'; b.setAttribute('aria-expanded','false'); return; }
    const bul=()=>SORULAR.findIndex(s=>s.id===b.dataset.id); let ix=bul();
    if(ix<0&&window.__kasaIdGetir){ b.disabled=true; b.textContent='Açılıyor…'; try{ await window.__kasaIdGetir(b.dataset.id); }catch(x){} b.disabled=false; ix=bul(); }
    const g=document.createElement('div'); g.className='kutuGor'; const s=SORULAR[ix];
    if(!s) g.innerHTML='<p style="margin:0">Soru şu an açılamadı. Biraz sonra yeniden dene.</p>';
    else { const td=s.teshis&&s.teshis[s.dogru], neden=(td&&td.gercek)||(s.sade&&s.sade.dogru)||s.kural||'';
      g.innerHTML='<p><b>'+esc(s.soru)+'</b></p>'+Object.keys(s.siklar).sort().map(h=>'<span class="kgS'+(h===s.dogru?' dogru':'')+'">'+(h===s.dogru?'✓ ':'')+h+') '+esc(s.siklar[h])+'</span>').join('')
        +(neden?'<p style="margin-top:10px"><b>Neden '+s.dogru+'?</b> '+esc(neden)+'</p>':'')+'<button type="button" class="btn mavi">Yeniden çöz</button>';
      g.querySelector('.btn').addEventListener('click',()=>{ e.classList.remove('acik'); kartSifirla(ix); }); }
    sat.after(g); b.textContent='Gizle'; b.setAttribute('aria-expanded','true'); }));
  e.querySelectorAll('.kutuCoz').forEach(b=>b.addEventListener('click',()=>{ e.classList.remove('acik'); const ix=parseInt(b.dataset.i);
    if(ix>=0) return kartSifirla(ix);
    if(window.__kasaIdGetir) window.__kasaIdGetir(b.dataset.id).then(n=>{ if(n>=0) kartSifirla(n); }); }));
}
// 03.10 (Cem, V2 madde 11): sayfa acilinca bu derste vadesi gelen kutu sorusu varsa tek satir uyari; tiklayinca kutu acilir
/* 15.10 konu çalışması şeridi: hangi konuda olduğunu ve bütün derse dönüşü söyler; bankanın/konunun soru sayısı yazılmaz (10.10 gizlilik). */
if(KONU_AKTIF&&!TEK) setTimeout(()=>{ try{ gcOlay('konu-calis/'+GC_YOL+'/ac','Konu çalışması açıldı'); /* 25.12: şerit sorunun üstünü örtüyordu; artık ilk kartın içinde, sorunun üstünde yer kaplar */ const u=document.createElement('div'); u.className='konuSerit';
  u.innerHTML='<span class="ksM">🎯 <b>Konu çalışması:</b> '+esc(kad(KONU_AKTIF))+' · önce çözmediklerin geliyor</span>'+(/\/kaydir\/smmm\//.test(location.pathname)?'<a href="../../konu.html?ders='+location.pathname.split('/').pop().replace('.html','')+'&konu='+encodeURIComponent(KONU_AKTIF)+'">▶ Konu dersi</a>':'')+'<a href="'+esc(location.pathname)+'">Tüm ders</a><button type="button" aria-label="Kapat">✕</button>';
  const gv=document.querySelector('#akis .kart .govde'); if(gv){ gv.prepend(u); u.querySelector('button').addEventListener('click',()=>u.remove()); } }catch(e){} },300);
setTimeout(()=>{ try{ if(VITRIN||KONU_AKTIF||/\/vitrin\/ornek-/.test(location.pathname)) return; /* 26.11 Cem: örnek sayfaya gelen ziyaretçiye üye uyarısı ("Bugün tekrar zamanı") çıkmaz */ const ids=new Set((window.__KASA_FIHRIST||SORULAR).map(s=>s.id)); const v=KUTU.kutu.filter(x=>x.due<=simdi()&&ids.has(x.id)).length; if(!v) return;
  const u=document.createElement('div'); u.className='tekrarUyari'; u.innerHTML='<span class="tuMetin">🔁 <b>Bugün tekrar zamanı:</b> bu derste '+v+' soru</span><button type="button" class="tuAc">Şimdi çöz</button><button type="button" class="tuKapat" aria-label="Kapat">✕</button>';
  document.body.appendChild(u); u.querySelector('.tuAc').addEventListener('click',()=>{ u.remove(); kutuEkraniAc(); }); u.querySelector('.tuKapat').addEventListener('click',()=>u.remove()); }catch(e){} },1200);
const esc=s=>String(s||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const kad=t=>window.ttKonuAdi?window.ttKonuAdi(t):String(t||'');   /* 26.12 konu adının ekranda görünen hâli (konu-adi.js); eşleme anahtarı kasadaki ad kalır */
const nrm=t=>String(t||'').toLowerCase().replace(/tl/g,'').replace(/[.\s]/g,'').replace(',','.').trim();
const say=t=>{const n=parseFloat(nrm(t));return isNaN(n)?0:n;};
const fmt=n=>n.toLocaleString('tr-TR');
// 13.09 (Cem "3 yap"): 991 soruluk sayfada her kart 992 nokta çiziyordu -> 983 bin öğe, ilk tepki 5,5 sn. 12 soruya kadar çıktı AYNI; üstünde kart yalnız kendi çevresindeki 15 noktayı çizer.
/* 10.10 SET (Cem "1. yap · sorular gizlensin, biz sürekli soru basacağız"): ders 20'lik setlere bölünür; sayaç "Set 3 · 12/20" yazar,
   bankanın toplamı çözme ekranında görünmez (önce ilk 40 kart "x / 40" yazıp 41. kartta "41 / 1.100"e sıçrıyordu). Son setin boyu
   ancak bütün sorular gelince (__KASA_DEVAM false) bilinir; o ana dek 20 yazar, __kasaEkle sayaçları tazeler. Set bitince ara özet. */
const SET=(()=>{ const m=location.search.match(/[?&]adet=(5|10|15|20)(?!\d)/); return m?+m[1]:20; })();   /* 24.11 Cem "bir anda 20 soru değil, kişiye soralım 5 mi 10 mu": konu ekranı ?adet= ile gelir, set o boyda, sonunda set raporu */
/* 11.10: setli yüklemede dersin toplamı fihristten bilinir (window.__KASA_TOPLAM) → son setin boyu baştan doğru; ekranda yazılmaz. */
function setBilgi(i){ const T=window.__KASA_TOPLAM||0, N=T||SORULAR.length, a=Math.floor(i/SET)*SET, son=T?a+SET>=T:(!window.__KASA_DEVAM&&a+SET>=N), b=son?N:a+SET; return {no:a/SET+1,a:a,b:b,j:i-a+1,boy:b-a,son:son,cok:N>SET||!!window.__KASA_DEVAM}; }
function sayacYazi(i){ const t=setBilgi(i); return (t.cok?'Set '+t.no+' · ':'')+'Soru '+t.j+'/'+t.boy; }
function noktalar(i){ if(i<0) return '<div class="noktalar"></div>'; const t=setBilgi(i); let h=''; for(let j=t.a;j<t.b;j++){ const c=[j===i?'simdi':'',durum.ok[j]===undefined?'':(durum.ok[j]?'ok':(durum.cevap[j]===''?'bos':'yan'))].filter(Boolean).join(' '); h+='<i data-j="'+j+'" class="'+c+'"></i>'; } return '<div class="noktalar'+(t.boy>12?' cok':'')+'">'+h+(t.son?'<i data-j="son"></i>':'')+'</div>'; }
function sayacTazele(){ akis.querySelectorAll(':scope > .kart').forEach(k=>{ const i=parseInt(k.dataset.i,10); if(!(i>=0)) return; const t=setBilgi(i), s=k.querySelector('.setSay'), il=k.querySelector('.ilerleme'), n=k.querySelector('.noktalar');
  if(s) s.textContent=sayacYazi(i); if(il){ il.title='Set ilerlemesi: '+t.j+' / '+t.boy; if(il.firstElementChild) il.firstElementChild.style.width=Math.round(t.j/t.boy*100)+'%'; } if(n) n.outerHTML=noktalar(i); }); }
/* 27.12 (dış rapor): "Sonraki soru"ya çift dokununca ikinci dokunuş, kayan yeni sorunun şıkkına denk gelip görülmemiş soruyu cevaplıyordu → akış kayarken ve durduktan sonraki 0,25 sn şık alınmaz. */ function kayiyor(){ return !TEK&&Date.now()-(window.__AKIS_T||0)<250; } const SET_GORULEN={};
/* 18.10 SET RAPORU (Cem: "ilk 20 soru gelsin, orada kaç puan aldı, neleri eksik göstersin, canlı bir hoca gibi ama rapor
   profesyonel olsun, sonra 2. sete geçsin"). 15.10 set kutusunun yerine: skor halkası · doğru/yanlış/boş · Yeterlilik'te sınav puanı
   karşılığı ((D − Y÷4) × 100 ÷ set boyu, baraj 50; SGS'de bağıl puan olduğu için puan YAZILMAZ) · önceki sete göre değişim ·
   konu konu tablo (eksik önce) · kurallı Nöbetçi yorumu (model yok, metin sabit kurallardan) · Sonraki set / Bu konuyu çalış /
   Yanlışlarım. Rapor bu cihazda kc_set_rapor'a yazılır (son 60; Hesabım ileride okur). Set geçişinde bir kez açılır (✕ ile kapanır).
   🚫 GÖRMEZ: "Bilmiyorum" ayrı sayılmaz (yanlış) · puan karşılığı yaklaşık (gerçek sınav 20 soru, set boyu farklıysa oranlanır). */
const SET_SONUC={}, SET_BEKLER={};
/* 26.12 (dış rapor A04-A05): rapor yalnız setin BÜTÜN soruları cevaplanınca açılır ("Bilmiyorum" da cevaptır). Önce sonraki sete her geçişte açılıyor,
   "kolay soru dene" öbür sete atlayınca görülmemiş sorular boş sayılıp hesaba yazılıyordu. Eksikse bir kez kısa hatırlatma çıkar; kayıt yazılmaz. */
function setBekler(no,a,b){ if(SET_BEKLER[no]) return; setTimeout(()=>{ try{ if(SET_BEKLER[no]||window.__DONUS||Math.round(akis.scrollTop/akis.clientHeight)!==b) return;
  const L=[]; for(let j=a;j<b;j++) if(durum.ok[j]===undefined) L.push(j); if(!L.length) return; SET_BEKLER[no]=1;
  const u=document.createElement('div'); u.className='konuSerit setBekler'; u.innerHTML='<span class="ksM"><b>Set '+(no+1)+' raporun hazır değil:</b> '+L.length+' soru cevap bekliyor</span><a href="#" class="setDon">'+(L[0]-a+1)+'. soruya dön</a><button type="button" aria-label="Kapat">✕</button>';
  const gv=akis.children[b].querySelector('.govde'); if(!gv) return; gv.prepend(u); u.querySelector('button').addEventListener('click',()=>u.remove()); u.querySelector('.setDon').addEventListener('click',e=>{ e.preventDefault(); u.remove(); const h=akis.children[L[0]]; if(h) h.scrollIntoView({behavior:'smooth'}); }); }catch(e){} },900); }
function setOzet(no){   /* no: biten set (0 tabanlı); hiç cevap yoksa ya da bir kez gösterildiyse açılmaz */
  if(SET_GORULEN[no]||TEK) return; const a=no*SET, b=Math.min(a+SET,SORULAR.length), boy=b-a; let c=0,ok=0;
  for(let j=a;j<b;j++){ if(durum.ok[j]!==undefined){ c++; if(durum.ok[j]) ok++; } }
  if(!c) return; if(c<boy){ setBekler(no,a,b); return; } SET_GORULEN[no]=1;
  let bil=0; for(let j=a;j<b;j++){ if(durum.ok[j]===false&&durum.cevap[j]==='') bil++; }   /* 21.12 sınav kuralı: "Bilmiyorum" = boş bırakma; yanlış sayılmaz, net düşürmez (TESMER 2026/3 kılavuzu: yalnız yanlış 0,25 götürür) */
  const yan=c-ok-bil, bos=boy-c+bil, oran=Math.round(100*ok/c), yet=/\/smmm\//.test(location.pathname);
  SET_SONUC[no]={ok:ok,c:c,oran:oran}; const sonSet=!window.__KASA_DEVAM&&b>=SORULAR.length;   /* 27.12: ardından set yok */
  const onc=no>0&&SET_SONUC[no-1]?SET_SONUC[no-1]:null, fark=onc?oran-onc.oran:null;
  /* konu konu: setteki her konunun doğru/toplamı; eksik (yanlışı olan) önce, sonra çok sorulu */
  const K={}, ks=[]; for(let j=a;j<b;j++){ if(durum.ok[j]===undefined) continue; const kn=String((SORULAR[j]||{}).konu||'').trim()||'Diğer'; if(!K[kn]){ K[kn]={t:0,d:0}; ks.push(kn); } K[kn].t++; if(durum.ok[j]) K[kn].d++; }
  ks.sort((x,y)=>((K[y].t-K[y].d)-(K[x].t-K[x].d))||(K[y].t-K[x].t));
  const eksik=ks.filter(k=>K[k].d<K[k].t), guclu=ks.filter(k=>K[k].d===K[k].t&&K[k].t>=2);
  const zayif=KONU_AKTIF?'':(eksik[0]&&eksik[0]!=='Diğer'?eksik[0]:'');
  const konuB=!!(zayif&&!VITRIN&&window.__KASA_FIHRIST&&window.__KASA_FIHRIST.filter(s=>konuNrm(s.konu)===konuNrm(zayif)).length>=3);
  const puan=yet?Math.max(0,Math.round((ok-yan/4)*100/boy*10)/10):null;
  /* 18.10 madde 2 HEDEF: sonraki set için ulaşılabilir küçük adım = bu setin oranı + 5, 5'in katına yuvarlı, en çok 90 (≥%90'da "koru") */
  const hedef=Math.min(90,Math.ceil((oran+5)/5)*5);
  /* Nöbetçi yorumu: sabit kurallar */
  let yorum=oran>=80?'Çok iyi bir set. Bu düzeyi korursan bu dersten sınavda rahat edersin.'
    :oran>=60?'İyi gidiyorsun; birkaç konuyu toparlarsan güçlü bölgeye geçersin.'
    :oran>=40?'Temel var ama eksikler sonucu aşağı çekiyor. Önce aşağıdaki konuları kapatalım.'
    :'Bu derste temeli birlikte kuralım; acele etme, her yanlışın anlatımını aç.';
  if(zayif) yorum+=' En çok '+(K[zayif].t-K[zayif].d>1?(K[zayif].t-K[zayif].d)+' soruyu ':'')+'<b>'+esc(kad(zayif))+'</b> konusunda kaçırdın; '+(konuB?(sonSet?'o konudan kısa bir çalışma yapmanı öneririm.':'o konudan kısa bir çalışma yapıp sonra sıradaki sete geçmeni öneririm.'):(sonSet?'bu konuya yeniden bak.':'sıradaki sette bu konuya dikkat et.'));
  if(fark!==null&&fark>=10) yorum+=' Bir önceki sete göre belirgin ilerleme var.';
  if(fark!==null&&fark<=-10) yorum+=' Bir önceki sete göre düşüş var; yorulduysan kısa bir ara iyi gelir.';
  if(yet&&puan!==null) yorum+=puan>=50?' Bu performans barajın (50) üstünde.':' Baraj 50; aradaki farkı yanlış sayını azaltarak kapatırsın, çünkü her 4 yanlış 1 doğruyu götürür.';
  try{ const L=JSON.parse(localStorage.getItem('kc_set_rapor')||'[]')||[]; L.push({sinav:(/\/smmm\//.test(location.pathname)?'smmm':/\/kgk\//.test(location.pathname)?'kgk':'sgs'),ders:String((SORULAR[a]||{}).ders||''),set:no+1,dogru:ok,yanlis:yan,bos:bos,boy:boy,puan:puan,eksik:eksik.slice(0,5),t:Date.now()}); localStorage.setItem('kc_set_rapor',JSON.stringify(L.slice(-60))); }catch(e){}
  /* 18.10 madde 2: rapor HESABA da (ogrenci_sonuc tur='set', 2026-10-18-ogrenci-sonuc-set.sql; RLS yalnız kendi satırı, user_id
     varsayılan auth.uid()). Girişsiz / vitrin / ağ yok -> sessiz, cihazdaki kayıt kalır. Okuyan: Hesabım ders detayı "set gelişimi". */
  try{ const sb=window.__pkSb; if(sb&&sb.auth&&sb.from&&!VITRIN) sb.auth.getSession().then(s=>{ if(!(s&&s.data&&s.data.session)) return;
    const sn=/\/smmm\//.test(location.pathname)?'smmm':/\/kgk\//.test(location.pathname)?'kgk':'sgs', sy=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
    sb.from('ogrenci_sonuc').upsert([{tur:'set',sinav:sn,anahtar:('set-'+sy).slice(0,50)+'-'+(no+1)+'-'+Date.now().toString(36),
      veri:{ders:String((SORULAR[a]||{}).ders||''),set:no+1,dogru:ok,yanlis:yan,bos:bos,boy:boy,puan:puan,eksik:eksik.slice(0,5).map(k=>String(k).slice(0,80)),tarih:new Date().toISOString()}}],
      {onConflict:'user_id,tur,anahtar',ignoreDuplicates:true}).then(()=>{},()=>{}); },()=>{}); }catch(e){}
  gcOlay('set-kutusu/'+GC_YOL+'/goster','Set kutusu gösterildi');   if(KONU_AKTIF) gcOlay('konu-set/bitti/'+SET+'/'+(c===boy?'tam':'yarim'),'Konu seti bitti ('+SET+' soru)');   /* 24.11 Cem 'sayacı ekle': konu ekranındaki 5/10/20 seçiminden sonra set bitiyor mu */
  const renk=oran>=70?'var(--yesil)':oran>=50?'var(--altin)':'var(--kirmizi)';
  /* 26.12 (dış rapor 123): tablo yalnız ilk 6 konuyu yazıyordu, toplam 20'yi tutmuyordu; kalanlar "Tüm konular" ile açılır. Tek soruluk konuda "Tamam" denmez. */
  const satir=ks.map((k,n)=>{ const r=K[k], tam=r.d===r.t; return '<tr'+(n>5?' class="srFazla" hidden':'')+'><td>'+esc(kad(k))+'</td><td class="srS">'+r.d+' / '+r.t+'</td><td class="srS"><span class="srEt '+(tam?'iyi':r.d?'orta':'kotu')+'">'+(tam?(r.t>1?'Tamam':'Doğru'):r.d?'Eksik var':r.t>1?'Eksik':'Kaçırdın')+'</span></td></tr>'; }).join('');
  const d=document.createElement('div'); d.className='setOzet'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','Set '+(no+1)+' raporu');
  d.innerHTML='<div class="setKutu setRapor"><button type="button" class="setX" aria-label="Kapat">✕</button>'
    +'<div class="setEtk">SET '+(no+1)+' RAPORU · '+esc(String((SORULAR[a]||{}).ders||''))+'</div>'
    +'<div class="srUst"><div class="srHalka" style="--o:'+oran+';--r:'+renk+'"><b>%'+oran+'</b><small>doğru</small></div>'
    +'<div class="srSay"><div><b>'+ok+'</b><span>doğru</span></div><div><b>'+yan+'</b><span>yanlış</span></div><div><b>'+bos+'</b><span>boş</span></div>'
    +(puan!==null?'<div class="srPuan"><b>'+String(puan).replace('.',',')+'</b><span>puan karşılığı · baraj 50</span></div>':'')
    +(fark!==null?'<div class="srFark '+(fark>0?'art':fark<0?'eks':'')+'">'+(fark>0?'+':fark<0?'−':'±')+Math.abs(fark)+' puan önceki sete göre</div>':'')+'</div></div>'
    +'<div class="srYorum"><span>🧑‍🏫 Nöbetçi</span><p>'+yorum+'</p></div>'
    +(satir?'<table class="srTablo"><tr><th>Konu</th><th class="srS">Doğru</th><th class="srS">Durum</th></tr>'+satir+'</table>'+(ks.length>6?'<button type="button" class="btn srTumu" aria-expanded="false">Tüm konular ('+ks.length+')</button>':''):'')
    +(guclu.length&&!eksik.length?'':(guclu.length?'<p class="srNot">Tam yaptığın: '+guclu.slice(0,3).map(k=>esc(kad(k))).join(', ')+'</p>':''))
    +((yan+bil)?'<p class="srNot">'+(yan+bil)+' soru kutuna girdi ('+(yan?yan+' yanlış':'')+(yan&&bil?', ':'')+(bil?bil+' boş bıraktığın':'')+'); yarın yeniden karşına çıkar.</p>':'')
    +(sonSet?'':'<p class="srHedef">🎯 Set '+(no+2)+' hedefin: <b>'+(oran>=90?'%90 üstünü koru':'%'+hedef)+'</b>'+(oran>=90?'':' · bu setten '+(hedef-oran)+' puan yukarı')+'</p>')
    +'<div class="srDug"><button type="button" class="btn ana setDevam">'+(sonSet?'Toplam sonucumu gör ▶':'Sonraki sete geç · Set '+(no+2)+' ▶')+'</button>'+(konuB?'<button type="button" class="btn mavi setKonuB">🎯 Önce bu konuyu çalış</button>':'')+(yan?'<button type="button" class="btn mavi setTekrarB">🔁 Bu setin '+yan+' yanlışını yeniden çöz</button><button type="button" class="btn setKutuB">📥 Yanlışlarıma bak</button>':'')+'</div></div>';
  const kapat=()=>{ d.remove(); document.removeEventListener('keydown',esc_); }, esc_=e=>{ if(e.key==='Escape'){ gcOlay('set-kutusu/'+GC_YOL+'/kapat','Set kutusu: kapat'); kapat(); } };
  d.addEventListener('click',e=>{ if(e.target===d||(e.target.closest&&e.target.closest('.setX'))){ gcOlay('set-kutusu/'+GC_YOL+'/kapat','Set kutusu: kapat'); kapat(); } }); d.querySelector('.setDevam').addEventListener('click',()=>{ gcOlay('set-kutusu/'+GC_YOL+'/devam','Set kutusu: sonraki set'); kapat(); if(sonSet) return;
    try{ const u=document.createElement('div'); u.className='tekrarUyari'; u.style.bottom='auto'; u.style.top='64px'; u.innerHTML='<span class="tuMetin">🎯 <b>Set '+(no+2)+' başladı.</b> '+(oran>=90?'Hedefin %90 üstünü korumak.':'Hedefin %'+hedef+' doğru (önceki set %'+oran+').')+'</span><button type="button" class="tuKapat" aria-label="Kapat">✕</button>'; document.body.appendChild(u); u.querySelector('.tuKapat').addEventListener('click',()=>u.remove()); setTimeout(()=>{ try{ u.remove(); }catch(e){} },8000); }catch(e){} });
  const st=d.querySelector('.srTumu'); if(st) st.addEventListener('click',()=>{ const ac=st.getAttribute('aria-expanded')!=='true'; d.querySelectorAll('.srFazla').forEach(x=>{ x.hidden=!ac; }); st.setAttribute('aria-expanded',String(ac)); st.textContent=ac?'Daha az göster':'Tüm konular ('+ks.length+')'; });
  const kb=d.querySelector('.setKutuB'); if(kb) kb.addEventListener('click',()=>{ gcOlay('set-kutusu/'+GC_YOL+'/yanlislarim','Set kutusu: yanlışlarım'); kapat(); kutuEkraniAc(); });
  /* 18.10 madde 3 "Bu setin yanlışlarını yeniden çöz": kartSifirla ile yanlış kartlar yeniden cevaplanabilir olur (yanlış kutusu
     kaydı silinmez; doğru yaparsan kutu kendi kuralıyla ilerler). window.__TK = sıra; "Sonraki" bu sırada ilerler, bitince Set n+2. */
  const tb=d.querySelector('.setTekrarB'); if(tb) tb.addEventListener('click',()=>{ gcOlay('set-kutusu/'+GC_YOL+'/tekrar','Set kutusu: yanlışları yeniden çöz'); kapat();
    const L=[]; for(let j=a;j<b;j++){ if(durum.ok[j]===false) L.push(j); } if(!L.length) return;
    window.__TK={liste:L,son:b}; L.slice().reverse().forEach(j=>kartSifirla(j));
    try{ const u=document.createElement('div'); u.className='tekrarUyari'; u.style.bottom='auto'; u.style.top='64px'; u.innerHTML='<span class="tuMetin">🔁 <b>'+L.length+' yanlışını yeniden çözüyorsun.</b> "Sonraki" seni bir sonraki yanlışa götürür; bitince '+(sonSet?'toplam sonucun gelir':'Set '+(no+2)+' başlar')+'.</span><button type="button" class="tuKapat" aria-label="Kapat">✕</button>'; document.body.appendChild(u); u.querySelector('.tuKapat').addEventListener('click',()=>u.remove()); setTimeout(()=>{ try{ u.remove(); }catch(e){} },9000); }catch(e){} });
  const kk=d.querySelector('.setKonuB'); if(kk) kk.addEventListener('click',()=>{ gcOlay('set-kutusu/'+GC_YOL+'/konu','Set kutusu: bu konuyu çalış'); kk.disabled=true; setTimeout(()=>{ location.href=location.pathname+'?konu='+encodeURIComponent(zayif); },200); });
  document.addEventListener('keydown',esc_); document.body.appendChild(d); d.querySelector('.setDevam').focus(); }
function kartKur(s,i){   /* 07.10: döngü gövdesi fonksiyon - parça yüklemede sonradan gelen kartlar da aynı kurulumla */
  const k=document.createElement('section'); k.className='kart'; k.dataset.i=i;
  // 06.09 (Cem "bu beşi geç" #4): SEVİYE etiketi ölçümden türer, elle yazılmaz — teori 🟢 Isınma · kayıt/hesap 🟡 Nöbet · Maliyet-MTA hesabı ya da
  // öğrenci simülasyonunun çözemediği soru 🔴 Alarm (sınav anatomisi 02.09: zorluk derse göre, Maliyet en zor). Akran yüzdesi 5+ cevapta gelince o kazanır.
  const sv=seviyeHesapla(s);
  k.innerHTML='<div class="ust"><span>'+esc(kad(s.konu))+'</span><span class="seviye sv-'+sv.k+'" title="'+esc(sv.neden)+'">'+sv.ad+'</span>'+noktalar(i)+'<span class="ustSag"><button class="ustCip skorCip" title="Hazırlık skoru">🎯</button><button class="ustCip kutuCip" title="Yanlış kutusu">📥</button><span class="setSay">'+sayacYazi(i)+'</span></span></div><div class="ilerleme" title="Set ilerlemesi: '+setBilgi(i).j+' / '+setBilgi(i).boy+'"><i style="width:'+Math.round(setBilgi(i).j/setBilgi(i).boy*100)+'%"></i></div>'
   +'<div class="govde"><div class="soruArac"><button class="arac bVurgu" type="button" title="Kelimeye dokun ya da metni seç; sarıya boyanır, yeniden dokununca silinir">🖍 İşaretle</button><button class="arac bNotum" type="button">📝 Notum</button></div><p class="soru">'+esc(s.soru)+'</p><div class="notumKutu" hidden><textarea class="notumAlan" data-id="'+esc(s.id)+'" maxlength="1000" rows="3" placeholder="Bu soruya notun: yalnız sen görürsün"></textarea><div class="notumDurum"></div></div><div class="siklar">'
   +Object.keys(s.siklar).sort().map(h=>'<button class="sik" data-h="'+h+'"><b>'+h+')</b><span class="sikMetin">'+esc(s.siklar[h])+'</span><span class="sikCiz" title="Bu şıkkı ele (çiz)">✕</span></button>').join('')+'</div><button class="bilmiyorum" type="button">Bilmiyorum</button></div>'
   +'<div class="ipucu">▲ cevapla, sonra yukarı kaydır</div>'
   +'<div class="kagit" data-sek="yaz"><div class="kagitUst"><b>✏️ Hesap kâğıdı</b><span>sınavda hesap makinesi yok; kâğıda yazar gibi</span><div class="kagitSek"><button class="kagitSekYaz acik">Yaz</button><button class="kagitSekCiz">Çiz</button><button class="kagitTemizle" title="Bu sayfayı temizle">Temizle</button><button class="kagitKapat" title="Kapat">✕</button></div></div><div class="kagitTus"><button data-t="+">+</button><button data-t="−">−</button><button data-t="×">×</button><button data-t="/">/</button><button data-t="=">=</button><button data-t="%">%</button><button data-t="(">(</button><button data-t=")">)</button><button data-t=".">.</button><button data-t=",">,</button><button data-t="&#10;" class="kagitSatirTus">↵ satır</button></div><div class="kagitGovde"><textarea class="kagitYaz" spellcheck="false" inputmode="decimal" placeholder="Ara sonuçlarını satır satır yaz; tabloyla eşleşenler cevaptan sonra işaretlenir.&#10;Hesabı sen yaparsın, kâğıt yapmaz."></textarea><canvas class="kagitCiz"></canvas></div><div class="kagitNot"></div></div>'
   +'<button class="kagitAc" title="Hesap kâğıdı">✏️ Kâğıt</button>'
   +'<div class="panel"><div class="tutamac"></div><div class="konuK"></div><div class="geri"></div><div class="ozet"></div><div class="hap">💡 '+esc(s.hap)+'</div>'
   +'<div class="cipler"><button class="cip2 bDers">🎬 Nöbetçi anlatsın</button><button class="cip2 bOyun">'+(s.oyun&&s.oyun.tur==='tablo'?'⚖️ Sen çöz':'⚖️ Sen yap')+'</button><button class="cip2 cKagit" title="Hesap kâğıdın">✏️ Kâğıdım</button><button class="cip2 bDaha" title="Daha fazla">⋯ Daha fazla</button><button class="cip2 ana bSonraki">Sonraki ▲</button>'
   +'<button class="cip2 ek cKaynak">📜 Kaynağı göster</button><button class="cip2 ek cOgret">📘 Hesaplar</button><button class="cip2 ek cKural">Kural</button><button class="cip2 ek cAnlat">🧠 Sen anlat</button><button class="cip2 ek cThesap">📒 T-hesabı</button><button class="cip2 ek cCikmis">📈 Sınavda</button><button class="cip2 ek bDiger">Diğer şıklar</button><button class="cip2 ek cHata">🚩 Hata bildir</button><button class="cip2 ek cGorunum">'+(document.documentElement.hasAttribute('data-sade')?'🔧 Ayrıntılı görünüm':'✨ Sade görünüm')+'</button></div>'
   +'<div class="sek kaynakS"><div class="et">📜 Kaynak metni</div><div class="kaynakIc"></div></div>'
   +'<div class="sek ogret"></div><div class="sek kuralK"><div class="et">Kural</div><p>'+esc(s.kural)+'</p>'+(s.olay?'<div class="et">Bu olayda</div><p>'+esc(s.olay)+'</p>':'')+((s.konuGiris&&s.konuGiris.yontemler)?'<div class="et">Yöntemler, hangisi ne zaman?</div><p>'+esc(s.konuGiris.yontemler)+'</p>':'')+'</div><div class="sek diger"></div>'
   +'<div class="sek anlat"><div class="et">🧠 Sen anlat</div><p class="ipnot">Kendi kelimelerinle tek cümle: '+esc(dersDili(s).soru)+' Nöbetçi anahtar kavramlara bakar.</p><textarea class="anlatK" rows="3" placeholder="'+esc(dersDili(s).ornek)+'"></textarea><div class="btnrow"><button class="btn mavi bAnlatGoster">Nöbetçi’ye göster</button></div><div class="anlatSonuc"></div></div>'
   +'<div class="sek thesap"><div class="et">📒 T-hesabı canlansın</div><p class="ipnot">Kayıt defterde böyle görünür: sol taraf borç, sağ taraf alacak.</p><div class="tKutular"></div><div class="btnrow"><button class="btn bThesapOynat">↺ Tekrar oynat</button></div></div>'
   +'<div class="sek cikmis"><div class="et">📈 Bu konu sınavda nasıl çıktı</div><div class="cikmisIc"></div></div></div>'
   +'<div class="ders"><div class="basl"><span>🎬 Nöbetçi anlatıyor · '+esc(kad(s.konu))+'</span><button class="btn bDersKapat" style="padding:5px 10px">✕</button></div><div class="tabloSar"></div><div class="serit"></div><div class="altc"><button class="btn bOnce">◀ Geri</button><div class="adimBar"></div><button class="btn bSonra">İleri ▶</button></div></div>'
   +'<div class="oyun"><button type="button" class="oyunX" aria-label="Kapat">✕</button><div class="soruMini"><b>'+(s.oyun&&(s.oyun.tur==='ikiz'||s.oyun.tur==='tablo')?'İkiz soru':'Yeni tutarlarla')+':</b> '+esc(s.oyun?s.oyun.soru:s.soru)+'<div class="ipnot" style="margin:6px 0 0">'+esc(s.oyun?s.oyun.not:'')+'</div></div><h3>⚖️ '+esc(s.kayitBaslik||'Kaydı sen yap')+'</h3><div class="alt">Havuzdaki tutarları hesapların <b>BORÇ</b> ya da <b>ALACAK</b> kutusuna sürükle; fazladan tutar var, hepsini kullanma. Bitince <b>Kontrol et</b>.</div><div class="satirlar"></div><div class="toplam"><div>Borç <span class="tb">—</span></div><div>Alacak <span class="ta">—</span></div></div><div class="msj"></div><div class="btnrow"><button class="btn bOyunKapat">← Karta dön</button><button class="btn bTekrar">↺ Tekrar</button></div></div>';
  akis.insertBefore(k, akis.querySelector(':scope > .kart.son'));   /* son kart varsa ondan önce (parça yükleme) */
  const panel=k.querySelector('.panel'); const geri=k.querySelector('.geri');
  // 06.09 Cem: "649 yarım görünüyor, geriye dönemiyorum" — scrollIntoView bütün kartı (#akis) kaydırıyordu, cevap ekran dışına çıkıyordu.
  // Kaydırma yalnız PANELİN içinde yapılır; kart yerinden oynamaz. Sticky "cevaba dön" düğmesi panel 160px kayınca görünür.
  const panelKaydir=(el,orta)=>{ if(!el) return; const pr=panel.getBoundingClientRect(); const er=el.getBoundingClientRect(); let hedefTop=panel.scrollTop+(er.top-pr.top)-10; if(orta) hedefTop-= (pr.height-er.height)/2; panel.scrollTo({top:Math.max(0,hedefTop),behavior:'smooth'}); };
  const panelBas=document.createElement('button'); panelBas.type='button'; panelBas.className='panelBas'; panelBas.textContent='▲ Cevaba dön'; panel.appendChild(panelBas);
  panelBas.addEventListener('click',()=>panel.scrollTo({top:0,behavior:'smooth'}));
  // 27.10 SADE KİP: panelin altında sabit, tam genişlik "Sonraki soru" (yalnız sade kipte görünür; işi mevcut .bSonraki yapar)
  { const sS=document.createElement('button'); sS.type='button'; sS.className='sadeSonraki'; sS.textContent='Sonraki soru →'; panel.appendChild(sS);
    sS.addEventListener('click',()=>{ const b=k.querySelector('.bSonraki'); if(b) b.click(); }); }
  panel.addEventListener('scroll',()=>panelBas.classList.toggle('gor',panel.scrollTop>160),{passive:true});
  // 06.09 rakip dersi: şık eleme (✕) — seçmeden çizer; sınavda kâğıtta yapılan eleme burada da yapılır, cevap anında kayda geçer
  k.querySelectorAll('.sikCiz').forEach(x=>x.addEventListener('click',e=>{ e.stopPropagation(); if(durum.cevap[i]!==undefined) return; x.closest('.sik').classList.toggle('cizili'); }));
  // 06.09 rakip dersi: soru süresi — kart görünür olunca başlar, cevapta durur; cevap satırında gösterilir, kasaya gider
  if(!durum.t0) durum.t0={}; if(!durum.sn) durum.sn={};
  // 03.10 (Cem, V2 madde 8): cevap isleyicisi tek fonksiyon - sik tiklamasi cevapla(b,harf), "Bilmiyorum" cevapla(null,'').
  // Bos dize = bos birakildi: yanlis sayilir, kutuya duser, dogrusu ve aciklama gosterilir.
  // 26.12: incele = Yanlışlarım'dan "Ayrıntılı çözüm" ile gelindi: çözüm cevaplanmış hâliyle açılır, HİÇBİR ŞEY kaydedilmez (kutu, skor, set, kasa).
  const cevapla=(b,h,incele)=>{
    if(durum.cevap[i]!==undefined) return; durum.cevap[i]=h;
    { const bm=k.querySelector('.bilmiyorum'); if(bm) bm.style.display='none'; }
    if(durum.t0[i]){ durum.sn[i]=Math.round((Date.now()-durum.t0[i])/1000); }
    const elenen=[...k.querySelectorAll('.sik.cizili')].map(x=>x.dataset.h);
    k.querySelectorAll('.sik').forEach(x=>{ x.disabled=true; if(x.dataset.h===s.dogru) x.classList.add('dogru'); });
    const dogruMu=(h===s.dogru); const t=s.tuzak[h]||{};
    // TELEFONDA TEK EKRAN (Cem 03.09): panelde uc satir - tuzak (tek cumle) / dogru hesap tek satir / hap; gerisi ciplerde
    // Cem 03.09 "yarım kalmış": kesme yok - ilk cümle (nokta/noktalı virgül) TAM gösterilir
    const ilkCumle=m=>{ const x=String(m||'').split(/Doğrusu:|Dogrusu:/)[0].trim(); const c=x.split(/(?<=[.!?;])\s+/)[0].trim(); return c.length>40?c:x; };
    const dogruK0=[...new Set([...String(s.siklar[s.dogru]||'').matchAll(/(?<![\d.,])(\d{3})(?![\d.,]|\s*(?:TL|%|adet|gün|yıl|ay))/g)].map(x=>x[1]))];
    const hs0=s.hesaplar||{}; const dogruAd=dogruK0.filter(x=>hs0[x]).map(x=>x+' '+hs0[x].ad).join(', ');
    // 04.09 FAZ S (Cem "herkesin anlayacağı dil"): sade katman varsa tuzak ve Doğrusu sade cümleyle; sınav dili tıklayınca açılır
    const sd=s.sade||null; const sdSik=sd&&sd.siklar?sd.siklar[h]:'';
    const sureH=(durum.sn[i]!==undefined)?'<span class="sureCip">⏱ '+(durum.sn[i]>=60?Math.floor(durum.sn[i]/60)+' dk '+(durum.sn[i]%60)+' sn':durum.sn[i]+' sn')+(elenen.length?' · elediğin: '+elenen.join(', '):'')+'</span>':'';
    // 07.09 Ö54 PANEL = TEŞHİS: konu iki cümle + gencin örneği (konuGiris.panel_ornek) · "senin seçimin: ne sanıyorsun → aslında → nereden anlarsın" (teshis) · doğrusu
    const thAll=s.teshis||null; const thS=thAll?thAll[h]:null; const thD=thAll?thAll[s.dogru]:null;
    const kk=k.querySelector('.konuK'); if(kk&&s.konuGiris&&s.konuGiris.panel_ornek){ kk.innerHTML='<b>📌 Konu:</b> '+esc(s.konuGiris.nedir||'')+' <span class="ornekK">'+esc(s.konuGiris.panel_ornek)+'</span>'; kk.style.display='block'; }
    if(dogruMu){ if(!incele) durum.dogru++; geri.className='geri ok'; geri.innerHTML='✅ <b>Doğru.</b> '+esc(thD&&thD.gercek?thD.gercek:(sd&&sd.dogru?sd.dogru:ilkCumle(s.kural)))+sureH; }
    else if(!h){ geri.className='geri'; geri.innerHTML='🤷 <b>Bilmiyorum dedin.</b> Tahmin etmekten iyidir; doğrusu ve nedeni aşağıda.'+sureH; }
    else { if(b) b.classList.add('yanlis'); geri.className='geri'; geri.innerHTML=(thS&&thS.yanilgi)?('❌ <b>Senin seçimin '+h+'.</b> Ne sanıyorsun: '+esc(thS.yanilgi)+sureH):('❌ <b>'+esc(t.ad||'Tuzak')+':</b> '+esc(sdSik?sdSik:ilkCumle(t.metin))+sureH); }
    // dogruda tekrar satiri yok (sik zaten yesil); yanlista tek satir "Dogrusu"
    const nedenKisa=(t.metin||'').split(/Doğrusu:|Dogrusu:/)[1]; const oz=k.querySelector('.ozet'); if(dogruMu){ oz.style.display='none'; }
    else if(thS&&thS.gercek){ oz.innerHTML='<b>Aslında:</b> '+esc(thS.gercek)+(thS.paragraf?' <i>('+esc(thS.paragraf)+')</i>':'')+(thS.ayirt?'<br><b>Nereden anlarsın:</b> '+esc(thS.ayirt):'')+'<br>✅ <b>Doğrusu '+s.dogru+':</b> '+esc(thD&&thD.gercek?thD.gercek:(sd&&sd.dogru?sd.dogru:(nedenKisa?nedenKisa.trim():String(s.siklar[s.dogru])))); }
    else { oz.innerHTML='✅ <b>Doğrusu '+s.dogru+':</b> '+esc(sd&&sd.dogru?sd.dogru:(nedenKisa?nedenKisa.trim():(dogruAd?dogruAd:String(s.siklar[s.dogru])))); }
    // 27.10 SADE CEVAP SIRASI (Cem "yurt dışı incele, cevaplar karışık mı"): UWorld/Khan/Duolingo kalıbı = önce hüküm + doğru cevap,
    //   sonra doğrunun gerekçesi, sonra seçtiğin şık neden yanlış, en sonda kısa ipucu. Eski sıra "Ne sanıyorsun → Aslında → Nereden
    //   anlarsın → Doğrusu" doğru cevabı 4. bloğa itiyordu; telefonda açılan bölme şıkları da örttüğü için hangi şıkkın doğru olduğu
    //   görünmüyordu → hüküm satırı şık metnini de yazar. "(Teori-Formül)" gibi iç etiketler sadede yok. Ayrıntılı görünüm eski düzende.
    if(document.documentElement.hasAttribute('data-sade')&&!dogruMu){
      const sikM=x=>{ const m=String(s.siklar[x]||'').replace(/\s+/g,' ').trim(); return m.length>90?m.slice(0,88)+'…':m; };
      const kucukBas=m=>/^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(m)?m.charAt(0).toLocaleLowerCase('tr')+m.slice(1):m;   // "Oysa Dönem" → "Oysa dönem"; "TMS"/"VUK" kısaltmalarına dokunmaz
      const dogruGer=thD&&thD.gercek?thD.gercek:(sd&&sd.dogru?sd.dogru:(nedenKisa?nedenKisa.trim():''));
      geri.innerHTML=(h?'❌ <b>Yanlış.</b> ':'🤷 <b>Bilmiyorum dedin.</b> ')+'Doğru cevap <b class="dogruSik">'+s.dogru+') '+esc(sikM(s.dogru))+'</b>'+sureH
        +(h?'<div class="secimNot">Senin seçimin: '+h+') '+esc(sikM(h))+'</div>':'');
      let oh=dogruGer?'<b>Neden '+s.dogru+'?</b> '+esc(dogruGer):'';
      const yanM=thS&&thS.yanilgi?esc(thS.yanilgi)+(thS.gercek?' <b>Oysa</b> '+esc(kucukBas(thS.gercek)):''):(h?esc(sdSik?sdSik:ilkCumle(t.metin)):'');
      if(h&&yanM) oh+='<span class="ayrK">'+(oh?'<br>':'')+'<b>'+h+' neden yanlış?</b> '+yanM+'</span>';
      if(thS&&thS.ayirt) oh+='<span class="ayrK">'+(oh?'<br>':'')+'💡 <b>Bir dahakine:</b> '+esc(thS.ayirt)+'</span>';
      oz.innerHTML=oh||('✅ <b>Doğrusu '+s.dogru+'.</b>'); oz.style.display='';
    }
    if(sd&&sd.sinav){ const sdEl=dogruMu?geri:oz; sdEl.innerHTML+=' <button class="sinavDil">sınav dili</button><div class="sinavDilM" hidden>📝 '+esc(sd.sinav)+'</div>'; sdEl.querySelector('.sinavDil').addEventListener('click',e=>{ const m=sdEl.querySelector('.sinavDilM'); m.hidden=!m.hidden; e.target.textContent=m.hidden?'sınav dili':'gizle'; }); }
    // 28.10 HESAP TABLOSU + AKILDA TUT (Cem "yapalım görelim"; UWorld ürün içi ölçüm 28.10: açıklama = şema/kural → bu sorunun hesap
    //   tablosu → "Things to remember" özeti). Bizde hesabı görmek için Nöbetçi'nin 6 kartını geçmek gerekiyordu. Veri zaten var: s.tablo
    //   "HESAP" bölümü (değerler) + adımların doldur→formul eşlemesi (satırın nasıl bulunduğu). Yeni üretim yok. Kuram/kayıt sorusunda
    //   tablo yok, yalnız "Akılda tut" (s.hap). Sade kipte eski "💡 Akılda kalsın" (.hap) yerine bu çıkar; ayrıntılı görünüm eski düzende.
    if(document.documentElement.hasAttribute('data-sade')&&!panel.querySelector('.hesapOzet')){
      const hz=document.createElement('div'); hz.className='hesapOzet'; let hh='';
      const tb=s.tablo, teoriTb=!!(s.teori||s.tip==='teori'||(tb&&tb.basliklar&&tb.basliklar[0]==='Adım'));
      if(tb&&tb.satirlar&&tb.satirlar.length&&!teoriTb&&s.tip!=='kayit'){
        const hi=tb.satirlar.findIndex(r=>/^HESAP$/i.test(String(r[0]||'').trim())); const bas=hi>=0?hi+1:0;
        const vSec=new Set((s.verilen||[]).map(p=>p[0]+','+p[1]));
        const formulOf=r=>{ const a=(s.adimlar||[]).find(x=>(x.doldur||[]).some(p=>p[0]===r)); if(!a) return ''; let f=String(a.formul||'').split(/;/)[0].replace(/\s*\((soruda verilen[^)]*|\d+\.\s*adımda bulduk|bizim bildiğimiz kural|bizim bilgimiz)\)/gi,'').replace(/\s{2,}/g,' ').trim();
          const p=f.split(/\s=\s/); f=p.length>=3?p.slice(1,-1).join(' = '):(p.length===2&&/\d/.test(p[0])?p[0]:''); return f.length>90?'':f; };
        // 28.10 (kasa ölçüsü): değer YALNIZ son sütundan alınıyordu → 62 tabloda 212 satırda tutar yerine " TL" / "Ekle" görünüyordu
        //   (tutar ile birim ya da yön ayrı sütunda). Değer = kalemden sonraki dolu hücrelerin hepsi (birimse boşlukla, değilse " · " ile).
        const hucre=r=>r.slice(1).map(c=>String(c==null?'':c).trim()).filter(c=>c&&c!=='-'); const birleş=h=>h.reduce((a,c)=>a?(a+(/^(TL|₺|%|gün|ay|yıl|adet|saat|birim|kg)$/i.test(c)?' ':' · ')+c):c,'');
        const satirlar=tb.satirlar.slice(bas).map((r,k)=>({r:bas+k,ad:String(r[0]||'').trim(),deger:birleş(hucre(r))})).filter(x=>x.ad&&x.deger&&!/^VERİLENLER$/i.test(x.ad));
        // 28.10 (Cem "doğru şekilde, yanlışımız yok"): ÖLÇÜLDÜ bankanın tamamında - 4.233 tablonun 20'sinde SON satır ("Kontrol",
        //   "Sağlama", "Toplam") yanlış bir şıkkın rakamıydı ve yeşil "sonuç" boyanıyordu. Sonuç satırı = değeri DOĞRU şıkla tutan
        //   son satır (%16 = 0,16 = 16 eşdeğer); hiçbir satır tutmazsa tablo HİÇ çizilmez (yalnız Akılda tut). Ölçü: arac/hesap-tablosu-kapisi.js
        const rk=t=>(String(t||'').replace(/\s*(TL|₺)\s*/gi,' ').match(/-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?/g)||[]).map(n=>{ const v=parseFloat(n.replace(/\./g,'').replace(',','.').replace(/^-/,'')); return isNaN(v)?null:v; }).filter(v=>v!==null);
        const dS=rk((s.siklar||{})[s.dogru]); const tutar=x=>rk(x.deger).some(v=>dS.some(d=>[d,d/100,d*100].some(e=>Math.abs(e-v)<1e-6)));
        let sonI=-1; satirlar.forEach((x,ii)=>{ if(tutar(x)) sonI=ii; });
        if(satirlar.length>=2&&satirlar.length<=14&&sonI>=0){ const son=satirlar[sonI];
          hh+='<div class="et">🧮 Hesap</div><table class="hesapT"><tbody>'+satirlar.map(x=>{ const f=vSec.has(x.r+',1')?'':formulOf(x.r); return '<tr'+(x===son?' class="hSonuc"':'')+'><td>'+esc(x.ad)+(f?'<div class="hFormul">'+esc(f)+'</div>':'')+'</td><td class="hDeger">'+esc(x.deger)+'</td></tr>'; }).join('')+'</tbody></table>'; } }
      const hapT=String(s.hap||'').trim(); if(hapT) hh+='<div class="akildaTut">📌 <b>Akılda tut:</b> '+esc(hapT)+'</div>';
      if(hh){ hz.innerHTML=hh; oz.after(hz); const eskiHap=k.querySelector('.hap'); if(eskiHap) eskiHap.style.display='none'; }
    }
    // 27.10 KISA AÇIKLAMA (Cem "karşıdaki kişi yorulmasın" + "160 kelimeyi göremeyecek deme"): telefonda sade kipte ilk görünen
    //   hüküm + "Neden C?" + Sonraki; "B neden yanlış", ipucu, konu özeti, kutu notu, akran yüzdesi, sınav dili SİLİNMEZ,
    //   "Ayrıntılı açıklama ▾" ile aynı yerde açılır. Bir kez açan kişide tercih kalır (kc_aciklama). Bilgisayarda (≥900px) hep açık.
    if(document.documentElement.hasAttribute('data-sade')&&!panel.querySelector('.ayrB')){
      const kisaMi=()=>{ try{ return localStorage.getItem('kc_aciklama')!=='acik'; }catch(e){ return true; } };
      const ab=document.createElement('button'); ab.type='button'; ab.className='ayrB';
      const ciz=()=>{ const kisa=kisaMi(); panel.classList.toggle('kisa',kisa); ab.textContent=kisa?'Ayrıntılı açıklama ▾':'Kısa göster ▴'; ab.setAttribute('aria-expanded',String(!kisa)); };
      ab.addEventListener('click',()=>{ const ac=kisaMi(); try{ localStorage.setItem('kc_aciklama',ac?'acik':'kisa'); }catch(e){}
        document.querySelectorAll('.panel .ayrB').forEach(x=>x.dispatchEvent(new Event('ciz'))); try{ gcOlay('aciklama/'+(ac?'ac':'kapat'),'Ayrıntılı açıklama '+(ac?'açıldı':'kapandı')); }catch(e){} });
      ab.addEventListener('ciz',ciz); (panel.querySelector('.hesapOzet')||oz).after(ab); ciz();
    }
    // Cem 04.09 "akılda kalsın gerekli mi?": hap, kural/dogrusu ile AYNI seyi soyluyorsa gizlenir (uc kez ayni cumle olmasin);
    // yalniz kisa ve farkli bir ezber cumlesiyse kalir. Kalip kilidinde istem "12 kelimelik ezber cumlesi" yazacak.
    const kel=t=>new Set(kat(t).match(/[a-zçğıöşü]{5,}/g)||[]); const hapK=kel(s.hap); const refK=kel(String(s.kural)+' '+String(oz.innerText||'')+' '+String(geri.innerText||''));
    let ortak=0; hapK.forEach(w=>{ if(refK.has(w)) ortak++; }); const oran=hapK.size?ortak/hapK.size:1; const hapEl=k.querySelector('.hap'); if(oran>=0.6||String(s.hap||'').length>140){ hapEl.style.display='none'; } else { hapEl.innerHTML='💡 <b>Akılda kalsın:</b> '+esc(s.hap); }
    // HİÇ BİLMEYENE (Cem 03.09): secilen siktaki hesaplar ile dogru siktaki hesaplarin THP tanimlari yan yana
    const kodlar=m=>[...String(m||'').matchAll(/(?<![\d.,])(\d{3})(?![\d.,]|\s*(?:TL|%|adet|gün|yıl|ay))/g)].map(x=>x[1]);
    const dogruK=[...new Set(kodlar(s.siklar[s.dogru]))], secK=[...new Set(kodlar(s.siklar[h]))]; const yanlisK=secK.filter(x=>!dogruK.includes(x));
    const hs=s.hesaplar||{}; let og='';
    const satir=(kod,rol)=>{ const d=hs[kod]; if(!d) return ''; return '<div class="hesapK '+rol+'"><b>'+kod+' '+esc(d.ad)+'</b> <span class="rol">'+(rol==='yan'?'senin seçtiğin':'doğru hesap')+'</span><div>'+esc(d.tanim)+'</div></div>'; };
    if(!dogruMu&&yanlisK.length){ og+=yanlisK.map(k=>satir(k,'yan')).join(''); }
    // yanlista yalniz FARK gosterilir (ikisinde de olan 100 Kasa gibi hesaplar listeyi sisirmesin); dogruda hepsi
    og+=(dogruMu?dogruK:dogruK.filter(x=>!secK.includes(x))).map(k=>satir(k,'dog')).join('');
    // Cem 03.09 olcumu: cikmis sinav metinlerinde "THP" kisaltmasi 0 kez geciyor -> ogretilmez; hesaplar kod+adiyla tanitilir
    // 04.09 Cem "belirli süreli sözleşmeyi kısa açıklasak": anahtar kavramlar (FAZ S, tanım ambar metninden) hesapların üstünde
    let kvH=''; if(sd&&sd.kavramlar&&sd.kavramlar.length){ kvH='<div class="et">📘 Kavramları tanı</div>'+sd.kavramlar.map(kv=>'<div class="hesapK dog"><b>'+esc(kv.ad)+'</b>'+(kv.kaynak?' <span class="rol">'+esc(kv.kaynak)+'</span>':'')+'<div>'+esc(kv.tanim)+'</div></div>').join(''); }
    // 07.09 Ö54: BEŞ ŞIK BEŞ CÜMLE — her şık: doğru/yanlış ifade + paragraf + kural (teshis.gercek); eleme sorusu dört doğruyu eleyerek çözülür, dördü de görünür
    let sikH=''; if(thAll){ const eleme=/yanlıştır|yanlış olan|değildir|söylenemez|olamaz|uygun değildir/i.test(String(s.soru||'')); sikH='<div class="et">📋 Beş şık, beş cümle</div>'+['A','B','C','D','E'].filter(x=>s.siklar[x]).map(x=>{ const tt=thAll[x]||{}; const st=(s.adimlar||[]).find(a=>a.sik===x); const kr=st?String(st.karar||''):(eleme?(x===s.dogru?'yanlış':'doğru'):(x===s.dogru?'doğru':'yanlış')); const dogruIf=!/^y/i.test(kr); const teoriSoru=!!(s.teori||st); const etD=teoriSoru?'doğru ifade ✓':'doğru cevap ✓', etY=teoriSoru?'yanlış ifade ✗':'yanlış cevap ✗'; const yol=(!dogruIf&&s.celdiriciYol&&s.celdiriciYol[x])?s.celdiriciYol[x]:''; return '<div class="hesapK '+(dogruIf?'dog':'yan')+'"><b>'+x+') '+(dogruIf?etD:etY)+'</b>'+(tt.paragraf?' <span class="rol">'+esc(tt.paragraf)+'</span>':'')+(yol?'<div class="yanlisYol">← '+esc(yol)+'</div>':'')+'<div>'+esc(tt.gercek||'')+'</div></div>'; }).join(''); }
    if(og||kvH||sikH){ const nedenT=(t.metin||'').split(/Doğrusu:|Dogrusu:/)[1]; k.querySelector('.ogret').innerHTML=sikH+kvH+(og?'<div class="et">📘 Hesapları tanı</div>'+og+(nedenT&&!dogruMu?'<p class="neden"><b>Neden bu hesap?</b> '+esc(sdSik?sdSik:nedenT.trim().replace(/THP'de özel olarak /,''))+'</p>':''):''); const cO=k.querySelector('.cOgret'); if(cO&&!og){ cO.textContent=sikH?'📋 Şıklar':'📘 Kavramlar'; } }
    else { const cO=k.querySelector('.cOgret'); if(cO) cO.style.display='none'; }
    if(!incele) durum.ok[i]=dogruMu; if(!incele) document.querySelectorAll('.noktalar i[data-j="'+i+'"]').forEach(n=>n.classList.add(dogruMu?'ok':(h===''?'bos':'yan')));   /* 21.12 Bilmiyorum = boş: gri nokta */
    const kutuOnce=KUTU.kutu.find(x=>x.id===s.id), kutudaydi=!!kutuOnce, vadeliydi=!!(kutuOnce&&kutuOnce.due<=simdi());
    if(!incele) cevapKaydet(s,dogruMu);   // yanlis kutusu + hazirlik skoru
    try{ if(!incele) rovansSay(k,s,i,dogruMu,geri); }catch(e){}   // 16.12 aralıklı tekrar: rövanş sorusu araya girer
    // 03.10 (Cem, V2 madde 11): tekrar sistemi gorunur - cevaptan hemen sonra kutunun ne yaptigi tek satirla yazar
    if(!VITRIN&&!incele){ const kk=KUTU.kutu.find(x=>x.id===s.id); let kn='';
      if(!dogruMu) kn='📥 Bu soru yanlış kutuna düştü; <b>yarın</b> yeniden karşına çıkacak.';
      else if(vadeliydi&&kk) kn='🔁 Tekrarı bildin; <b>'+ARALIK[kk.tur-1]+' gün sonra</b> bir kez daha gelecek.';
      else if(kutudaydi&&!kk) kn='🎓 Dört tekrarı da bildin; soru kutudan çıktı.';
      if(kn){ const d=document.createElement('div'); d.className='kutuNot'; d.innerHTML=kn; geri.appendChild(d); } }
    // 13.09 Cem "1.2.3 yap": ana sayfa cercevesi cevabi duysun (yanlista "kutuna dustu" kancasi). Yalniz vitrin + ayni koken.
    if(VITRIN&&window.parent!==window){ try{ window.parent.postMessage({tetikte:'vitrin-cevap',id:s.id,dogru:!!dogruMu},location.origin); }catch(e){} }
    // TEK ANA DUGME (Cem 03.09 "gencleri sikar mi?"): yanlista Nobetci, dogruda Sen yap birincil; gerisi "Daha fazla"da
    const bDersC=k.querySelector('.bDers'), bOyunC=k.querySelector('.bOyun'); [bDersC,bOyunC].forEach(x=>{ if(x) x.classList.remove('birincil'); });
    const kayitVar=!!(s.kayit&&s.kayit.length); const oyunVar=!!(s.oyun&&(s.oyun.tur==='tablo'||(s.oyun.kayit&&s.oyun.kayit.length)));
    if(!kayitVar){ const el=k.querySelector('.cThesap'); if(el) el.style.display='none'; }
    if(!oyunVar){ const el=k.querySelector('.bOyun'); if(el) el.style.display='none'; }
    // 05.09 (GM ürün incelemesi): Maliyet sorusunda "Kaynağı göster" Vergi Usul Kanunu m.275 + teori notu gösteriyor —
    // maliyet TEKNİĞİNİN kaynağı değil, güven zedeler. MSUGT Sıra No 2 deseni bağlanana dek Maliyet'te ve metin yoksa gizli.
    // 07.09 K6: Maliyet'te kaynak listesi MSUGT Sıra No 2 taşıyorsa "Kaynağı göster" AÇIK (teknik kaynağı bağlandı); yalnız VUK/teori notu ise eskisi gibi gizli
    const msugtVar=!!(s.kaynak&&s.kaynak.liste&&s.kaynak.liste.some(x=>/UYGULAMA GENEL TEBL|MSUGT/i.test(String((x&&x.ad)||x))));
    /* 04.10 (V2 madde 20 + 63 "mevzuat dayanağı görülebiliyor mu"): resmî metin alıntısı yoksa (SGS 0/4.947) düğme gizlenmez,
       sorunun dayanağını (s.dayanak, SGS 4.945/4.947 dolu) gösterir. İkisi de yoksa gizlenir. */
    { const el=k.querySelector('.cKaynak'); const listeVar=!((/maliyet/i.test(String(s.ders||''))&&!msugtVar)||!(s.kaynak&&s.kaynak.liste&&s.kaynak.liste.length)); k.dataset.kaynakListe=listeVar?'1':'';
      if(el){ if(!listeVar&&!String(s.dayanak||'').trim()) el.style.display='none'; else if(!listeVar) el.textContent='📜 Dayanak'; } }
    if((!dogruMu||!oyunVar)&&bDersC){ bDersC.classList.add('birincil'); } else if(bOyunC){ bOyunC.classList.add('birincil'); if(bDersC) bDersC.classList.add('ek'); }
    k.querySelector('.ipucu').style.display='none'; panel.classList.add('acik');
    k.classList.add('cevaplandi'); const kg=k.querySelector('.kagit'); if(kg) kg.classList.remove('acik');   // 06.09: kâğıt kapanır, cevap paneli yerini alır; "✏️ Kâğıdım" ile geri açılır
    // 06.09: kâğıt eşlemesi cevaptan hemen sonra kâğıdın altına + kasaya kayıt (Cem "1 ve 3 yap")
    try{ if(!incele) cevapKasayaYaz(h,dogruMu,durum.sn[i],elenen); akranYuzdesi(); }catch(e){}   // 06.09 R1: cevap kaydı + akran yüzdesi
    try{ const es=kagitEsle(); if(es){ const kn=k.querySelector('.kagitNot'); kn.innerHTML='Tablodan '+es.tabloda.length+'/'+es.tabloN+' değeri bulmuşsun'+(es.eksikTablo.length?'; eksik: <b>'+esc(es.eksikTablo.join(', '))+'</b>':'')+(es.tabloDisi.length?'; tabloda olmayan: <span class="kagitYanlis">'+esc(es.tabloDisi.join(', '))+'</span>':'')+'. Nöbetçi anlatımında ✏️ işaretli hücreler senin bulduklarındır.'; } if(!incele) kagitKasayaYaz(h,dogruMu); }catch(e){}
    // 27.10 KOLAY BENZER SORU (Cem "yanlıştan sonra 'kolay benzer soru' adımını kur"). ÖLÇÜLDÜ 27.10 (kasa_cevap 1.934 cevap): bir cevaptan
    //   sonra 30 dk içinde yeni cevap gelmeme oranı YANLIŞTAN sonra telefonda %14 / bilgisayarda %13 / ikisinde %8, DOĞRUDAN sonra %5 / %7 / %4.
    //   Yanlışta aynı konudan (yoksa aynı dersten) henüz çözülmemiş KOLAY soru varsa tek düğme; o soru çözülünce "Sonraki" kaldığı yere döner.
    //   Örnek/vitrin setinde ve tek kartta yok (havuz yok). Teklif ve tıklama gcOlay ile sayılır. 🚫 GÖRMEZ: henüz yüklenmemiş parçadaki sorular.
    try{ if(!incele&&!dogruMu&&!TEK&&!VITRIN&&!/\/vitrin\//.test(location.pathname)){
      const kn_=t=>kat(String(t||'')).trim(), kolayMi=x=>/-kolay(-|\/|$)/.test(String(x&&x.id||''));
      const aday=(ayni)=>{ for(let j=i+1;j<SORULAR.length&&j<i+400;j++){ const q=SORULAR[j]; if(!q||durum.cevap[j]!==undefined||!akis.children[j]||!kolayMi(q)) continue; if(ayni(q)) return j; } return -1; };
      let j=aday(q=>kn_(q.konu)&&kn_(q.konu)===kn_(s.konu)), tur='konu'; if(j<0){ j=aday(q=>String(q.ders||'')===String(s.ders||'')); tur='ders'; }
      if(j>=0){ const d=document.createElement('div'); d.className='moralNot';
        d.innerHTML='🌱 <button type="button" class="moralB">'+(tur==='konu'?'Aynı konudan kolay bir soru dene':'Bu dersten kolay bir soruyla devam et')+' →</button>';
        geri.appendChild(d); gcOlay('moral/teklif/'+GC_YOL,'Kolay benzer soru: teklif');
        // 28.10 (Cem "kimse kitlenmesin"; kilit sınavında Cem'in hesabında bulundu): kolay soru TAM sıradaki soruysa (j===i+1)
        //   dönüş noktası kendisiydi → "Kaldığın yere dön" kişiyi bulunduğu karta yolluyor, düğme hiçbir şey yapmıyordu.
        //   O durumda özel dönüş kurulmaz; düğme olağan "Sonraki soru" kalır.
        d.querySelector('.moralB').addEventListener('click',()=>{ window.__DONUS=(j>i+1)?{j:j,geri:i+1}:null; gcOlay('moral/tikla/'+GC_YOL,'Kolay benzer soru: tıklandı');
          const hk=akis.children[j]; if(hk){ hk.scrollIntoView({behavior:'smooth'}); const sb=hk.querySelector('.sadeSonraki'); if(sb&&j>i+1) sb.textContent='Kaldığın yere dön →'; } }); } } }catch(e){}
  };
  k.querySelectorAll('.sik').forEach(b=>b.addEventListener('click',e=>{ if(e.isTrusted&&kayiyor()) return; cevapla(b,b.dataset.h); }));
  k.__incele=x=>{ const b=k.querySelector('.sik[data-h="'+x+'"]'); cevapla(b,b?x:'',true); const g=k.querySelector('.geri');
    if(x==='yok') g.innerHTML='Doğru cevap <b class="dogruSik">'+s.dogru+') '+esc(String(s.siklar[s.dogru]||''))+'</b>';
    const d=document.createElement('div'); d.className='inceleNot'; d.innerHTML='<span>'+(b?'Senin cevabın: <b>'+x+'</b> · ':x==='bos'?'Bu soruyu boş bırakmıştın. ':'Hangi şıkkı seçtiğin kayıtlı değil. ')+'Çözüme bakıyorsun, cevap sayılmaz.</span><button type="button">Yeniden çöz</button>'; g.prepend(d);
    d.querySelector('button').addEventListener('click',()=>{ d.remove(); kartSifirla(i); k.classList.remove('cevaplandi'); const bm=k.querySelector('.bilmiyorum'); if(bm) bm.style.display=''; k.querySelectorAll('.sikYuzde').forEach(y=>y.remove()); k.querySelectorAll('.sik.yuzdeli').forEach(y=>y.classList.remove('yuzdeli')); durum.t0[i]=Date.now(); delete durum.sn[i]; try{ history.replaceState(null,'',location.pathname+location.search+'#s='+i); }catch(e){} }); };
  { const bm=k.querySelector('.bilmiyorum'); if(bm) bm.addEventListener('click',e=>{ if(e.isTrusted&&kayiyor()) return; cevapla(null,''); }); }
  // cipler: tek seferde tek bolum acik (akordeon); panel ancak dokununca uzar
  const sekAc=(sinif,cipEl)=>{ const hedef=k.querySelector('.sek.'+sinif); const acikti=hedef.classList.contains('acik'); k.querySelectorAll('.sek').forEach(x=>x.classList.remove('acik')); k.querySelectorAll('.cip2').forEach(x=>x.classList.remove('acik')); if(!acikti){ hedef.classList.add('acik'); cipEl.classList.add('acik'); setTimeout(()=>panelKaydir(hedef),30); } };
  // ===== 🖍 İŞARETLE + 📝 NOTUM (04.10 Cem "beş maddeyi yapalım"; rakip UWorld / Becker) - işaret cihazda (kc_vurgu),
  // not cihazda (kc_not) + giriş yapmışsa hesapta (soru_not, radar-app/sql/2026-10-05-soru-not.sql)
  { const p=k.querySelector('.soru'), bV=k.querySelector('.bVurgu'), bN=k.querySelector('.bNotum'), nK=k.querySelector('.notumKutu'), nA=k.querySelector('.notumAlan'), nD=k.querySelector('.notumDurum');
    if(p&&bV){
      const ham=String(s.soru||''), VK='kc_vurgu';
      const oku=()=>{ try{ return JSON.parse(localStorage.getItem(VK)||'{}'); }catch(e){ return {}; } };
      const yaz=o=>{ try{ const ks=Object.keys(o); if(ks.length>1500) delete o[ks[0]]; localStorage.setItem(VK,JSON.stringify(o)); }catch(e){} };
      const birles=a=>{ a.sort((x,y)=>x[0]-y[0]); const r=[]; a.forEach(x=>{ const l=r[r.length-1]; if(l&&x[0]<=l[1]) l[1]=Math.max(l[1],x[1]); else r.push([x[0],x[1]]); }); return r; };
      const ciz=()=>{ const a=(oku()[s.id]||[]).filter(x=>x[0]>=0&&x[1]<=ham.length&&x[0]<x[1]); let h='',i=0; a.forEach(x=>{ h+=esc(ham.slice(i,x[0]))+'<mark>'+esc(ham.slice(x[0],x[1]))+'</mark>'; i=x[1]; }); p.innerHTML=h+esc(ham.slice(i)); };
      const ofset=(dugum,o)=>{ let t=0; const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(n===dugum) return t+o; t+=n.textContent.length; } return dugum===p?(o>0?ham.length:0):-1; };
      const ekle=(a,b)=>{ if(a<0||b<=a) return; const o=oku(), l=o[s.id]||[]; const ic=l.findIndex(x=>x[0]<=a&&x[1]>=b); if(ic>-1) l.splice(ic,1); else l.push([a,b]); o[s.id]=birles(l); if(!o[s.id].length) delete o[s.id]; yaz(o); ciz(); };
      ciz();
      let secimAni=0; const kel=/[\p{L}\p{N}%'’-]/u; const genislet=(a,b)=>{ while(a>0&&kel.test(ham[a-1])) a--; while(b<ham.length&&kel.test(ham[b])) b++; return [a,b]; };
      bV.addEventListener('click',()=>{ const ac=k.classList.toggle('vurguKip'); bV.classList.toggle('acik',ac); bV.textContent=ac?'🖍 İşaretleme açık':'🖍 İşaretle'; });
      p.addEventListener('mouseup',()=>{ if(!k.classList.contains('vurguKip')) return; const sel=getSelection(); if(!sel||sel.isCollapsed||!p.contains(sel.anchorNode)||!p.contains(sel.focusNode)) return; const r=sel.getRangeAt(0); let a=ofset(r.startContainer,r.startOffset), b=ofset(r.endContainer,r.endOffset); if(a>b){ const t=a; a=b; b=t; } sel.removeAllRanges(); secimAni=Date.now(); const g=genislet(a,b); ekle(g[0],g[1]); });
      p.addEventListener('click',e=>{ if(!k.classList.contains('vurguKip')||Date.now()-secimAni<400) return; const sel=getSelection(); if(sel&&!sel.isCollapsed) return; let dn=null, of=0;
        if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(e.clientX,e.clientY); if(r){ dn=r.startContainer; of=r.startOffset; } }
        else if(document.caretPositionFromPoint){ const c=document.caretPositionFromPoint(e.clientX,e.clientY); if(c){ dn=c.offsetNode; of=c.offset; } }
        if(!dn) return; const o=ofset(dn,of); if(o<0) return; const g=genislet(o,o); ekle(g[0],g[1]); });
    }
    if(bN&&nK&&nA){
      let v=null; try{ v=JSON.parse(localStorage.getItem('kc_not')||'{}')[s.id]; }catch(e){}
      if(v){ nA.value=v; bN.textContent='📝 Notum ✓'; }
      bN.addEventListener('click',()=>{ nK.hidden=!nK.hidden; bN.classList.toggle('acik',!nK.hidden); if(!nK.hidden) nA.focus(); });
      let zam=null; nA.addEventListener('input',()=>{ clearTimeout(zam); nD.textContent='…'; zam=setTimeout(()=>notKaydet(s.id,nA.value,nD,bN),700); });
    }
  }
  { const cG=k.querySelector('.cGorunum'); if(cG) cG.addEventListener('click',()=>{ const d=document.documentElement; const sade=!d.hasAttribute('data-sade');
      if(sade) d.setAttribute('data-sade','1'); else d.removeAttribute('data-sade'); try{ localStorage.setItem('kc_gorunum',sade?'sade':'ayrintili'); }catch(e){}
      document.querySelectorAll('.cGorunum').forEach(x=>{ x.textContent=sade?'🔧 Ayrıntılı görünüm':'✨ Sade görünüm'; }); gcOlay('gorunum/'+(sade?'sade':'ayrintili'),'Görünüm: '+(sade?'sade':'ayrıntılı')); }); }   /* 27.10 SADE KİP anahtarı; sayfa yenilenmez, cevaplar yerinde kalır */
  k.querySelector('.bDaha').addEventListener('click',e=>{ const c=k.querySelector('.cipler'); c.classList.toggle('acikEk'); e.currentTarget.textContent=c.classList.contains('acikEk')?'⋯ Daha az':'⋯ Daha fazla'; });
  // ===== ✏️ HESAP KÂĞIDI (06.09 Cem "1.2.3 yap, telefona uysun") — hesaplamaz (TESMER: hesap makinesi yasak), yazı + parmak çizimi, soru başına saklanır
  const kagit=k.querySelector('.kagit'), kYaz=kagit.querySelector('.kagitYaz'), kCiz=kagit.querySelector('.kagitCiz'), kNot=kagit.querySelector('.kagitNot'), kAc=k.querySelector('.kagitAc');
  const KAG_KEY='kc_kagit'; const kagitOku=()=>{ try{ return JSON.parse(localStorage.getItem(KAG_KEY)||'{}'); }catch(e){ return {}; } };
  let kagitDurum=kagitOku()[s.id]||null, cizimVar=false, kaydetZ=null, cizKur=false;
  const ctx=kCiz.getContext('2d');
  /* 31.12 iPhone: 3x ekranda dolu sayfa PNG'si 250.000 sınırını aşınca çizim SESSİZCE siliniyordu → sığana kadar küçültülür; tarayıcı deposu dolarsa en eski çizimler (yazılar değil) yer açar. */
  const cizimMetni=()=>{ let c=kCiz.toDataURL('image/png'); for(const o of [.67,.5,.33,.25]){ if(c.length<250000) return c; const t=document.createElement('canvas'); t.width=Math.max(1,Math.round(kCiz.width*o)); t.height=Math.max(1,Math.round(kCiz.height*o)); t.getContext('2d').drawImage(kCiz,0,0,t.width,t.height); c=t.toDataURL('image/png'); } return c.length<250000?c:''; };
  const kagitDepola=h=>{ for(;;){ try{ localStorage.setItem(KAG_KEY,JSON.stringify(h)); return; }catch(e){ const eski=Object.keys(h).filter(i=>i!==String(s.id)&&h[i]&&h[i].c).sort((a,b)=>(h[a].t||0)-(h[b].t||0))[0]; if(!eski) throw e; if(h[eski].m) h[eski].c=''; else delete h[eski]; } } };
  const kagitKaydet=()=>{ clearTimeout(kaydetZ); kaydetZ=setTimeout(()=>{ try{ const h=kagitOku(); const c=cizimVar?cizimMetni():((kagitDurum&&kagitDurum.c)||''); if(kYaz.value.trim()||c){ h[s.id]={m:kYaz.value,c:c,t:Date.now()}; } else { delete h[s.id]; } kagitDepola(h); kagitDurum=h[s.id]||null; kAc.classList.toggle('var',!!kagitDurum); }catch(e){} },400); };
  if(kagitDurum){ kYaz.value=kagitDurum.m||''; kAc.classList.add('var'); if(Date.now()-kagitDurum.t>3600000){ const gun=Math.floor((Date.now()-kagitDurum.t)/GUN); kNot.textContent='Geçen seferki kâğıdın ('+(gun>0?gun+' gün önce':'bugün')+'). Nerede takıldığına bak, sonra temizleyip yeniden dene.'; } }
  function kanvasBoyut(){ const r=kCiz.getBoundingClientRect(); if(!r.width||!r.height) return; const dpr=window.devicePixelRatio||1; const eski=cizKur&&cizimVar?kCiz.toDataURL():null; kCiz.width=Math.round(r.width*dpr); kCiz.height=Math.round(r.height*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=2.2; ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--yazi').trim()||'currentColor'; const src=eski||((!cizKur&&kagitDurum&&kagitDurum.c)||null); if(src){ const im=new Image(); im.onload=()=>{ ctx.drawImage(im,0,0,r.width,r.height); }; im.src=src; cizimVar=true; } cizKur=true; }
  /* 31.12 iPhone kalemi: iPhone'da kalem de el de "touch" gelir, tür AYIRT ETMEZ. 21.12'deki "ilk dokunan izlenir" kuralında ekrana dayanan el
     ilk dokunan olunca kalem hiç çizmiyordu (canlıda ölçüldü: 0 piksel). Şimdi: iki dokunuş varsa ÜSTTEKİ kalemdir (el altta durur), alttaki kalkana
     kadar yok sayılır; tek dokunuş 6 px kımıldayınca ya da kalkınca çizer (el dayanırken leke bırakmaz). Gerçek "pen" (iPad) gelince parmak/avuç çizmez. */
  let kalemVar=false; const izler=new Map();
  ['touchstart','touchmove'].forEach(t=>kCiz.addEventListener(t,e=>{ if(e.cancelable) e.preventDefault(); },{passive:false}));   // iPadOS Karalama (Scribble) kalem darbesini sayfadan alıp pointercancel atmasın
  const cizYer=e=>{ const r=kCiz.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  const cizHat=(a,b)=>{ ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); cizimVar=true; };
  const cizBasla=z=>{ z.ciziyor=true; for(let i=1;i<z.bek.length;i++) cizHat(z.bek[i-1],z.bek[i]); z.son=z.bek[z.bek.length-1]; };
  kCiz.addEventListener('pointerdown',e=>{ e.preventDefault(); if(e.pointerType==='mouse'&&e.button!==0) return; const kalem=e.pointerType==='pen', p=cizYer(e); if(kalem) kalemVar=true;
    const z={tur:e.pointerType,bek:[p],son:p,ciziyor:false,avuc:kalemVar&&e.pointerType==='touch'};
    izler.forEach(o=>{ if(o.avuc||z.avuc) return; if(kalem||(o.tur==='touch'&&p[1]<o.son[1])) o.avuc=true; else z.avuc=true; });
    izler.set(e.pointerId,z); try{ kCiz.setPointerCapture(e.pointerId); }catch(x){}
    ctx.strokeStyle=ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--yazi').trim()||'#888'; if(!z.avuc&&(e.pointerType!=='touch'||izler.size>1)) cizBasla(z); });
  kCiz.addEventListener('pointermove',e=>{ const z=izler.get(e.pointerId); if(!z) return; const p=cizYer(e); if(z.avuc){ z.son=p; return; }
    if(z.ciziyor){ cizHat(z.son,p); z.son=p; return; } z.bek.push(p); z.son=p; if(Math.hypot(p[0]-z.bek[0][0],p[1]-z.bek[0][1])>6) cizBasla(z); });
  const cizBitti=e=>{ const z=izler.get(e.pointerId); if(!z) return; izler.delete(e.pointerId); if(z.avuc) return;
    if(e.type==='pointerup'){ if(!z.ciziyor) cizBasla(z); if(z.son===z.bek[0]){ ctx.beginPath(); ctx.arc(z.son[0],z.son[1],1.6,0,7); ctx.fill(); cizimVar=true; } }   // nokta (i, virgül)
    if(cizimVar) kagitKaydet(); }; kCiz.addEventListener('pointerup',cizBitti); kCiz.addEventListener('pointercancel',cizBitti);
  kYaz.addEventListener('input',kagitKaydet);
  // 06.09 GM-2: işleç tuşları imlecin olduğu yere yazar, odak kâğıtta kalır (telefon rakam klavyesinde + − × / yok)
  kagit.querySelectorAll('.kagitTus button').forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); const t=b.dataset.t==='\n'||b.classList.contains('kagitSatirTus')?'\n':b.dataset.t; const a=kYaz.selectionStart||0, z=kYaz.selectionEnd||0; const ek=(t==='\n'||/[()\n.,%]/.test(t))?t:(' '+t+' '); kYaz.value=kYaz.value.slice(0,a)+ek+kYaz.value.slice(z); const c=a+ek.length; kYaz.focus(); try{ kYaz.setSelectionRange(c,c); }catch(x){} kagitKaydet(); }));
  const sekSec=ad=>{ kagit.dataset.sek=ad; kagit.querySelector('.kagitSekYaz').classList.toggle('acik',ad==='yaz'); kagit.querySelector('.kagitSekCiz').classList.toggle('acik',ad==='ciz'); if(ad==='ciz'){ requestAnimationFrame(kanvasBoyut); } };
  kagit.querySelector('.kagitSekYaz').addEventListener('click',()=>{ sekSec('yaz'); setTimeout(()=>kYaz.focus(),120); }); kagit.querySelector('.kagitSekCiz').addEventListener('click',()=>sekSec('ciz'));
  kagit.querySelector('.kagitTemizle').addEventListener('click',()=>{ if(kagit.dataset.sek==='ciz'){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,kCiz.width,kCiz.height); ctx.restore(); cizimVar=false; if(kagitDurum) kagitDurum.c=''; } else { kYaz.value=''; } kNot.textContent=''; kagitKaydet(); });
  const kagitAc=()=>{ kagit.classList.add('acik'); if(kagit.dataset.sek==='ciz') requestAnimationFrame(kanvasBoyut); };
  const kagitKapat=()=>{ kagit.classList.remove('acik'); kagit.classList.remove('ustte'); };
  kagit.querySelector('.kagitKapat').addEventListener('click',kagitKapat); kAc.addEventListener('click',kagitAc);
  const cKg=k.querySelector('.cKagit'); if(cKg) cKg.addEventListener('click',()=>{ if(kagit.classList.contains('acik')) kagitKapat(); else kagitAc(); });
  if(matchMedia('(pointer:coarse)').matches) sekSec('ciz');   // dokunmatik: parmakla çizim varsayılan; masaüstü: yazı
  // 06.09 (Cem "1 yap"): kâğıt ↔ çözüm tablosu eşlemesi. Kâğıttaki rakamlar (yazı sekmesi) tablo değerleriyle karşılaştırılır.
  // Soruda VERİLEN rakamlar "bulmadığın" sayılmaz (onlar hesap değil). Dönüş: {tabloda, eksikTablo, tabloDisi, tabloN}
  const normK=t=>{ const s0=String(t||'').replace(/\s*(TL|₺|kg|adet|saat|ton|br|birim)\s*$/i,'').trim(); return (s0.startsWith('-')?'-':'')+s0.replace(/[^\d,]/g,''); };
  function kagitEsle(){
    const metin=String(kYaz.value||''); if(!metin.trim()) return null;
    const rk=/\d{1,3}(?:\.\d{3})*(?:,\d+)?/g;
    const kagitS=new Set([...metin.matchAll(rk)].map(m=>normK(m[0])).filter(x=>/\d/.test(x)&&x.replace(/\D/g,'').length>=2));
    const soruS=new Set([...String(s.soru||'').matchAll(rk)].map(m=>normK(m[0])));
    const tabloS=new Set(); if(s.tablo){ s.tablo.satirlar.forEach(st=>st.forEach((c,ci)=>{ if(ci>0){ const n=normK(c); if(/\d/.test(n)&&!soruS.has(n)) tabloS.add(n); } })); }
    // 06.09 Cem (VUK 328 kâr sorusu, eksiler #7): hesaplama sorusunda yevmiye tutarları (KDV 64.000 gibi) kâğıt beklentisine girmez; yalnız kayıt sorusunda
    if(s.tip==='kayit'){ (s.kayit||[]).forEach(r=>{ const n=normK(r.tutar); if(/\d/.test(n)&&!soruS.has(n)) tabloS.add(n); }); }
    const fmtK=n=>{ const v=parseFloat(String(n).replace(',','.')); return isNaN(v)?String(n):v.toLocaleString('tr-TR'); };   // "142000" → "142.000"
    const tabloda=[...tabloS].filter(n=>kagitS.has(n)).map(fmtK), eksikTablo=[...tabloS].filter(n=>!kagitS.has(n)).map(fmtK), tabloDisi=[...kagitS].filter(n=>!tabloS.has(n)&&!soruS.has(n)&&n.replace(/\D/g,'').length>=3).map(fmtK);
    // yüzdeler ("%66,67") ve tek-iki haneli katsayılar tabloDisi'ne girmez (oran/katsayı hesap sonucu değil)
    return { tabloda, eksikTablo, tabloDisi, tabloN:tabloS.size, tablodaHam:[...tabloS].filter(n=>kagitS.has(n)) };
  }
  // 06.09 (Cem "3 yap"): kâğıt satırları KASAYA yazılır (kagit_kayit, anon insert; SQL: radar-app/sql/2026-09-06-kagit-kayit.sql).
  // Tablo basılmamışsa istek sessizce düşer (404); prototipte kullanıcı kimliği yok, oturum damgası tarayıcıda üretilir.
  const KAG_SB_URL='https://bjrleanjpyujtajmazxn.supabase.co', KAG_SB_KEY='sb_publishable_kTZpYwrL7skw8Ryj5Vs8_Q_-5_Fhkcg';
  let oturumDamga=''; try{ oturumDamga=localStorage.getItem('kc_oturum')||''; if(!oturumDamga){ oturumDamga=Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem('kc_oturum',oturumDamga); } }catch(e){}
  // 06.09 R1 (Cem "1 yap"): CEVAP KAYDI + AKRAN YÜZDESİ — her cevap cevap_kayit'e (anon insert), sonra sik_yuzdesi ile
  // "bu şıkkı seçenlerin %N'i" (UWorld). SQL: radar-app/sql/2026-09-06-cevap-kayit.sql; basılmadan 404 sessiz, yüzde çıkmaz.
  function cevapKasayaYaz(secH,dogruMu,sn,elenen){ if(VITRIN) return;
    // 11.10: paketli sayfada üye adına arka plan cevap kaydı (kasa-yukle.js __kasaCevap → kasa_cevap_yaz; beklenmez). "Bilmiyorum" = '?'.
    try{ if(window.__kasaCevap) window.__kasaCevap(s.id, secH||'?'); }catch(e){}
    // 08.10: 5 örnek soru sayfası (kaydir/vitrin/ornek-*.html) kendi kaynak adıyla yazar - örnek sorunun dönüşümü ayrı ölçülsün
    try{ const govde={ soru_id:s.id, ders:s.ders, konu:s.konu, secim:secH, dogru:s.dogru, dogru_mu:!!dogruMu, sn:(sn===undefined?null:sn), elenen:elenen||[], tahmin_dogru:0, tahmin_n:0, oturum:oturumDamga, kaynak:(/\/vitrin\/ornek-/.test(location.pathname)?'ornek-soru':'kaydir-coz') };
      fetch(KAG_SB_URL+'/rest/v1/cevap_kayit',{ method:'POST', headers:{ 'Content-Type':'application/json', apikey:KAG_SB_KEY, Authorization:'Bearer '+KAG_SB_KEY, Prefer:'return=minimal' }, body:JSON.stringify(govde) }).catch(()=>{}); }catch(e){}
  }
  function akranYuzdesi(){
    try{ fetch(KAG_SB_URL+'/rest/v1/rpc/sik_yuzdesi',{ method:'POST', headers:{ 'Content-Type':'application/json', apikey:KAG_SB_KEY, Authorization:'Bearer '+KAG_SB_KEY }, body:JSON.stringify({ p_soru_id:s.id }) })
      .then(r=>r.ok?r.json():null).then(rows=>{ if(!rows||!rows.length) return; const say={}; rows.forEach(r=>{ say[String(r.secim)]=(say[String(r.secim)]||0)+Number(r.n||0); });
        /* 21.12 (dış denetim: beş oran toplamı %71): payda yalnız A–E işaretleyenler, toplam %100; "Bilmiyorum" diyen ayrı sayılır */
        const hep=rows.reduce((a,r)=>a+Number(r.n||0),0), top=['A','B','C','D','E'].reduce((a,x)=>a+(say[x]||0),0), bosN=hep-top; if(top<5) return;   // 5 cevaptan az: yüzde yanıltır, gösterme
        k.querySelectorAll('.sik').forEach(b=>{ const h=b.dataset.h; const y=Math.round(100*(say[h]||0)/top); let c=b.querySelector('.sikYuzde'); if(!c){ c=document.createElement('span'); c.className='sikYuzde'; b.appendChild(c); b.classList.add('yuzdeli'); } c.textContent='%'+y; c.title=(say[h]||0)+' / '+top+' aday bu şıkkı seçti (şık işaretleyenler'+(bosN>0?'; '+bosN+' aday boş bıraktı':'')+')'; b.classList.toggle('akranCok',y>=40&&h!==s.dogru); });
        const g=k.querySelector('.geri'); if(g&&!g.querySelector('.akranNot')&&durum.cevap[i]){ const secH=durum.cevap[i]; const n=document.createElement('div'); n.className='akranNot'; const yuzdeEk=y=>{ y=Math.round(y); if(y===100) return '%100\'ü'; if(y===0) return '%0\'ı'; const b=y%10, o=Math.floor(y/10); const ek=b?['','i','si','ü','ü','i','sı','si','i','u'][b]:['','u','si','u','ı','si','ı','i','i','ı'][o]; return '%'+y+'\''+ek; };   // 27.10: "%12'i" → "%12'si" (on iki-si)
          n.textContent='👥 '+top+' adayın '+yuzdeEk(100*(say[secH]||0)/top)+' senin gibi '+secH+' dedi; '+yuzdeEk(100*(say[s.dogru]||0)/top)+' doğruyu buldu.'+(bosN>0?' '+bosN+' aday boş bıraktı.':''); g.appendChild(n); } })
      .catch(()=>{}); }catch(e){}
  }
  function kagitKasayaYaz(secH,dogruMu){ if(VITRIN) return;
    try{ const metin=String(kYaz.value||''); if(!metin.trim()&&!cizimVar) return; const es=kagitEsle()||{tabloda:[],eksikTablo:[],tabloDisi:[],tabloN:0};
      const govde={ soru_id:s.id, konu:s.konu, ders:s.ders, secim:secH, dogru:s.dogru, dogru_mu:!!dogruMu, metin:metin.slice(0,4000), satir_sayisi:metin.split(/\n/).filter(x=>x.trim()).length, cizim_var:!!cizimVar, tabloda:es.tabloda, eksik:es.eksikTablo, tablo_disi:es.tabloDisi, tablo_n:es.tabloN, oturum:oturumDamga, kaynak:'kaydir-coz' };
      fetch(KAG_SB_URL+'/rest/v1/kagit_kayit',{ method:'POST', headers:{ 'Content-Type':'application/json', apikey:KAG_SB_KEY, Authorization:'Bearer '+KAG_SB_KEY, Prefer:'return=minimal' }, body:JSON.stringify(govde) }).then(r=>{ if(!r.ok) console.warn('kagit_kayit',r.status); }).catch(()=>{});
    }catch(e){}
  }
  window.addEventListener('resize',()=>{ if(kagit.dataset.sek==='ciz'&&(kagit.classList.contains('acik')||(matchMedia('(min-width:900px)').matches&&!k.classList.contains('cevaplandi')))) kanvasBoyut(); });
  k.querySelector('.cOgret').addEventListener('click',e=>sekAc('ogret',e.currentTarget));
  // 📜 KAYNAGI GOSTER: ambardaki gercek metin, hakemin dogruladigi cumle sari
  k.querySelector('.cKaynak').addEventListener('click',e=>{ const ic=k.querySelector('.kaynakIc'); if(!ic.innerHTML){ const ky=s.kaynak||{liste:[]}; if(!ky.liste.length||!k.dataset.kaynakListe){ const dy=String(s.dayanak||'').trim(); ic.innerHTML=dy?'<div class="kaynakAd">Dayanak</div><div class="kaynakMetin">'+esc(dy)+'</div><p class="ipnot">Sorunun dayanağı. Resmî metinden alıntı bu soruya henüz eklenmedi.</p>':'<p class="ipnot">Bu soru için ambardan metin çekilemedi.</p>'; } else { ic.innerHTML=ky.liste.map(x=>{ let m=esc(x.metin); if(ky.alinti){ const a=esc(ky.alinti); const i=m.toLowerCase().indexOf(a.toLowerCase()); if(i>=0) m=m.slice(0,i)+'<mark>'+m.slice(i,i+a.length)+'</mark>'+m.slice(i+a.length); } return '<div class="kaynakAd">'+esc(String(x.ad).replace(/^THP\s+/,'Tekdüzen Hesap Planı ').replace(/^VUK \(213 s\.K\.\)/,'Vergi Usul Kanunu').replace(/^TTK \(6102 s\.K\.\)/,'Türk Ticaret Kanunu').replace(/^TBK \(6098 s\.K\.\)/,'Türk Borçlar Kanunu'))+'</div><div class="kaynakMetin">'+m+'</div>'; }).join('')+(ky.alinti?'<p class="ipnot">Sarı işaretli cümle, bağımsız hakemin doğru şık için kaynaktan doğruladığı hükümdür.</p>':'<p class="ipnot">Hakem notu: '+esc(ky.hakem||'')+'</p>'); } } sekAc('kaynakS',e.currentTarget); const mk=k.querySelector('.kaynakIc mark'); if(mk&&k.querySelector('.sek.kaynakS').classList.contains('acik')) setTimeout(()=>panelKaydir(mk,true),250); });
  // 🚩 HATA BILDIR — 13.09.2026 (Cem "1.2.3 yap"): bildirim eskiden YALNIZ tarayıcıda kalıyordu, bize ulaşmıyordu.
  // Artık sitenin form kapısına gider (radar-app/edge/form-al.ts, canlı adı quick-task): Frankfurt kasasına yazılır + Cem'e mail.
  // Kapının kendi korumaları: köken listesi, bal küpü, IP başına 10 dk'da 10 gönderi, alan boy tavanı. Yerel kopya da tutulur.
  k.querySelector('.cHata').addEventListener('click',()=>{ const uyeEposta=()=>{ try{ const a=Object.keys(localStorage).find(x=>/^sb-.+-auth-token$/.test(x)); if(!a) return ''; const u=(JSON.parse(localStorage.getItem(a))||{}).user||{}; const e=String(u.email||'').trim().toLowerCase(); return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e)&&e.length<=254?e:''; }catch(e){ return ''; } }; const eposta=uyeEposta(); const n=prompt('Bu soruda ne yanlış? (kısa yaz)'+(eposta?'\n\nGerekirse hesabındaki e-postadan sana döneriz.':'')); if(!n||!n.trim()) return; const not=n.trim().slice(0,1500); try{ const l=JSON.parse(localStorage.getItem('kc_hata')||'[]'); l.push({id:s.id,konu:s.konu,not:not,t:new Date().toISOString()}); localStorage.setItem('kc_hata',JSON.stringify(l.slice(-50))); }catch(e){} const govde={ subject:'Soru hata bildirimi · '+String(s.ders||'').split('|')[0], from_name:'Kaydır-Çöz', ...(eposta?{email:eposta}:{}), 'Soru kimliği':s.id, 'Ders':String(s.ders||'').split('|')[0], 'Konu':s.konu||'', 'Bildirim':not, 'Soru metni':String(s.soru||'').slice(0,600), 'Doğru şık':s.dogru||'', 'Sayfa':location.pathname+location.hash }; fetch('https://bjrleanjpyujtajmazxn.supabase.co/functions/v1/quick-task',{ method:'POST', headers:{ 'Content-Type':'application/json', apikey:KAG_SB_KEY, Authorization:'Bearer '+KAG_SB_KEY }, body:JSON.stringify(govde) }).then(r=>r.ok?r.json():null).then(j=>{ alert(j&&j.success?'Teşekkürler, bildirimin bize ulaştı. Soruyu inceleyip gerekiyorsa düzelteceğiz.':'Bildirimin bu cihaza kaydedildi ama şu an gönderilemedi. Biraz sonra yeniden dene.'); }).catch(()=>alert('Bildirimin bu cihaza kaydedildi ama şu an gönderilemedi. Biraz sonra yeniden dene.')); });
  // 🧠 SEN ANLAT (Feynman; ucretsiz surum = anahtar kavram kontrolu, model yok)
  k.querySelector('.cAnlat').addEventListener('click',e=>{ sekAc('anlat',e.currentTarget); const ta=k.querySelector('.anlatK'); if(k.querySelector('.sek.anlat').classList.contains('acik')) setTimeout(()=>ta.focus(),200); });
  const kat=t=>String(t||'').replace(/[İI]/g,'i').toLowerCase().replace(/ı/g,'i');   /* 25.12 küçültmeden önce İ/I → i, sonra ı → i: "İşçi", "SINIR", "IASB" iki tarafta aynı biçime iner */
  k.querySelector('.bAnlatGoster').addEventListener('click',()=>{ const y=kat(k.querySelector('.anlatK').value); const so=k.querySelector('.anlatSonuc'); if(y.trim().length<8){ so.innerHTML='<span style="color:var(--kirmizi)">Bir cümle yaz, sonra göster.</span>'; return; }
    const an=(s.anahtar||[]); const var_=[],yok=[]; an.forEach(a=>{ const kk=kat(a.kok); if(y.includes(kk)) var_.push(a.ornek); else yok.push(a.ornek); });
    const oran=an.length?Math.round(var_.length/an.length*100):0; const renk=oran>=60?'var(--yesil)':(oran>=30?'var(--altin)':'var(--kirmizi)');
    so.innerHTML='<div class="anlatPuan" style="color:'+renk+'">Kavram isabeti: '+var_.length+' / '+an.length+'</div>'+(var_.length?'<div>✔ Yakaladın: '+esc(var_.join(', '))+'</div>':'')+(yok.length?'<div>✖ Eksik: '+esc(yok.join(', '))+'</div>':'')+'<div class="anlatOrnek"><b>Nöbetçi böyle anlatırdı:</b> '+esc(s.hap)+'</div>'; });
  // 📒 T-HESABI CANLANSIN: her hesap icin T; borc sola, alacak saga animasyonla iner
  const fmtT=t=>String(t||'');
  function tKur(){ const kutu=k.querySelector('.tKutular'); const hesaplar=[]; s.kayit.forEach(r=>{ let h=hesaplar.find(x=>x.ad===r.hesap); if(!h){ h={ad:r.hesap,b:[],a:[]}; hesaplar.push(h); } (r.taraf==='B'?h.b:h.a).push(r.tutar); });
    kutu.innerHTML=hesaplar.map(h=>'<div class="tHesap"><div class="tAd">'+esc(h.ad)+'</div><div class="tGovde"><div class="tSol"><div class="tBaslik">Borç</div>'+h.b.map(t=>'<div class="tTutar gizliT">'+esc(fmtT(t))+'</div>').join('')+'</div><div class="tSag"><div class="tBaslik">Alacak</div>'+h.a.map(t=>'<div class="tTutar gizliT">'+esc(fmtT(t))+'</div>').join('')+'</div></div><div class="tBakiye"></div></div>').join(''); }
  // Cem 03.09 "T hesaplarinda rakam yok": cip acilinca KENDILIGINDEN canlanir; dugme = tekrar oynat
  const tOynat=()=>{ const ts=[...k.querySelectorAll('.tKutular .tTutar')]; ts.forEach(t=>{ t.classList.add('gizliT'); t.classList.remove('gelir'); }); k.querySelectorAll('.tBakiye').forEach(b=>b.classList.remove('gelir')); ts.forEach((t,i)=>setTimeout(()=>{ t.classList.remove('gizliT'); t.classList.add('gelir'); },350+i*600));
    setTimeout(()=>{ k.querySelectorAll('.tHesap').forEach(h=>{ const say=x=>{const n=parseFloat(String(x||'').replace(/tl/gi,'').replace(/[.\s]/g,'').replace(',','.'));return isNaN(n)?0:n;}; let b=0,a=0; h.querySelectorAll('.tSol .tTutar').forEach(x=>b+=say(x.textContent)); h.querySelectorAll('.tSag .tTutar').forEach(x=>a+=say(x.textContent)); const fark=b-a; h.querySelector('.tBakiye').textContent=fark>0?('Borç bakiyesi '+fark.toLocaleString('tr-TR')):(fark<0?('Alacak bakiyesi '+(-fark).toLocaleString('tr-TR')):'Bakiye 0'); h.querySelector('.tBakiye').classList.add('gelir'); }); },350+ts.length*600+300); };
  k.querySelector('.cThesap').addEventListener('click',e=>{ tKur(); sekAc('thesap',e.currentTarget); if(k.querySelector('.sek.thesap').classList.contains('acik')) setTimeout(tOynat,250); });
  k.querySelector('.bThesapOynat').addEventListener('click',tOynat);
  // 📈 SINAVDA NASIL CIKTI: arsivden yillar + kisa alintilar (bedel 0)
  k.querySelector('.cCikmis').addEventListener('click',e=>{ const ic=k.querySelector('.cikmisIc'); if(!ic.innerHTML){ const c=s.cikmis||{yillar:[],ornekler:[]}; ic.innerHTML='<p>Bu konu çıkmış sınavlarda <b>'+((c.donemler&&c.donemler.length)||s.donem)+' dönemde</b> soruldu'+(c.donemler&&c.donemler.length?': <b>'+esc(c.donemler.join(', '))+'</b>.':'.')+'</p>'+(c.ornekler||[]).map(o=>'<div class="cikmisK"><span class="yil">'+esc(o.yil)+'</span> …'+esc(o.alinti)+'…</div>').join('')+((c.ornekler&&c.ornekler.length)?'<p class="ipnot">Alıntılar gerçek kitapçık metninden, kısaltılmış. '+dersDili(s).cikmis+'</p>':'<p class="ipnot">'+dersDili(s).cikmis+'</p>'); } sekAc('cikmis',e.currentTarget); });
  k.querySelector('.cKural').addEventListener('click',e=>sekAc('kuralK',e.currentTarget));
  k.querySelector('.bDiger').addEventListener('click',e=>{ const d=k.querySelector('.diger'); if(!d.innerHTML){ d.innerHTML=Object.keys(s.tuzak).sort().map(h=>'<div><b>'+h+')</b> <b style="color:var(--kirmizi)">'+esc(s.tuzak[h].ad)+':</b> '+esc(s.tuzak[h].metin)+'</div>').join(''); } sekAc('diger',e.currentTarget); });
  k.querySelector('.bSonraki').addEventListener('click',()=>{ const rv=window.__ROVANS; if(rv&&rv.from===i){ window.__ROVANS=null; return rovansAc(rv); }   /* 16.12 rövanş sorusu */ const dn=window.__DONUS; if(dn&&dn.j===i){ window.__DONUS=null; const sb=k.querySelector('.sadeSonraki'); if(sb) sb.textContent='Sonraki soru →'; const h=akis.children[dn.geri]; if(h){ h.scrollIntoView({behavior:'smooth'}); return; } }   /* 27.10 kolay benzer sorudan kaldığı yere dönüş */
    const tk=window.__TK; if(tk&&tk.liste.indexOf(i)>-1){ const nx=tk.liste.find(x=>x>i&&durum.ok[x]===undefined); if(nx===undefined) window.__TK=null; const h=akis.children[nx!==undefined?nx:tk.son]; if(h){ h.scrollIntoView({behavior:'smooth'}); return; } } const n=akis.children[i+1]; if(n) n.scrollIntoView({behavior:'smooth'}); });   /* 18.10: yeniden çözmede sıradaki yanlışa */
  // --- surukleme oyunu
  const oyun=k.querySelector('.oyun'); const satirlar=oyun.querySelector('.satirlar');
  // 05.09 Cem "1.2 yap": kalem adındaki FORMÜL ipucu ("(100.000×0,80)") hem Nöbetçi tablosundan hem oyundan kalkar;
  // hesap adı ("680 Çalışmayan Kısım … hesabı") kalır. Ayrılan ipucu, oyunda "?" düğmesiyle isteğe bağlı açılır.
  function ipucuAyir(t){ let ad=String(t||'').replace(/\s*\((?:-|\+)\)/g,''); const ipuclari=[]; const kalan=[];
    ad=ad.replace(/\s*\(([^()]*)\)/g,(m,ic)=>{ if(!/\d/.test(ic)) return m; const parcalar=ic.split(/\s*[,;]\s*/); const hesap=parcalar.filter(p=>/hesab/i.test(p)&&!/[×x*\/+\-]\s*\d/.test(p)); const form=parcalar.filter(p=>!hesap.includes(p)); if(form.length) ipuclari.push(form.join(', ')); return hesap.length?' ('+hesap.join(', ')+')':''; });
    return { ad: ad.replace(/\s{2,}/g,' ').trim(), ipucu: ipuclari.join(' · ') }; }
  function tabloOyunKur(){
    // TABLO DOLDURMA (Cem 04.09): ikiz tablo, verilen hücreler dolu, boşluklar giriş kutusu; "Kontrol et" hücre hücre ölçer
    const o=s.oyun;
    // 05.09 Cem "tabloyu sen doldur diyoruz ama yanda bütün cevabı veriyoruz; tahtaya çıkıp kendi hesaplasın":
    // (1) kalem adındaki ipucu parantezleri ("(120.000×0,75)", "(9.000/12.000)") KALDIRILIR; (2) VERİLEN = yalnız ikiz soru
    // metninde geçen rakamlar; ara sonuçlar (%75 gibi) verilen sayılmaz, aday hesaplar.
    const soruSayi=new Set([...String(o.soru||'').matchAll(/\d{1,3}(?:\.\d{3})*(?:,\d+)?/g)].map(m=>m[0].replace(/\./g,'').replace(',','.')));
    const normV=t=>String(t||'').replace(/\s*(TL|₺|kg|adet|%)\s*$/i,'').replace(/^%\s*/,'').replace(/\./g,'').replace(',','.').replace(/[^\d.\-]/g,'');
    const ver=new Set(); const bos=new Set();
    // 05.09 (GM ürün incelemesi): rakam eşleşmesi tek başına SIZDIRIYORDU — B'nin eşdeğer miktarı 3.000, metindeki A fiili
    // miktarı 3.000'e çakışınca "verilen" sayılıp dolu geldi. Kural: hücre verilen = metinde geçer VE üretici de verilen
    // listesine yazmış (kesişim). Üretici listesi boşsa eski davranış (yalnız metin eşleşmesi).
    const uretVer=new Set((o.verilen||[]).map(p=>p[0]+','+p[1]));
    o.tablo.satirlar.forEach((st,r)=>st.forEach((c,ci)=>{ if(ci===0) return; const v=String(c).trim(); if(!v||v==='-') return; const n=normV(v); const key=r+','+ci; if(n&&soruSayi.has(n)&&!/^%/.test(v)&&(!uretVer.size||uretVer.has(key))) ver.add(key); else bos.add(key); }));
    const ipucuSil=t=>ipucuAyir(t).ad;
    oyun.querySelector('h3').textContent='⚖️ Tabloyu sen doldur'; oyun.querySelector('.alt').textContent=o.hedef||'Boş hücreleri doldur, sonra Kontrol et.'; oyun.querySelector('.toplam').style.display='none';
    let h='<div class="tabloSarO"><table class="tt oyunT"><thead><tr>'+(o.tablo.basliklar||[]).map(b=>'<th>'+esc(b)+'</th>').join('')+'</tr></thead><tbody>';
    o.tablo.satirlar.forEach((st,r)=>{ const ay=ipucuAyir(st[0]); h+='<tr>'+st.map((c,ci)=>{ const key=r+','+ci; if(ci===0) return '<td>'+esc(ay.ad)+'</td>'; if(bos.has(key)&&String(c).trim()&&String(c).trim()!=='-') return '<td class="bosH" data-r="'+r+'" data-c="'+ci+'" data-v="'+esc(c)+'"><span class="hucreSar"><input inputmode="decimal" placeholder="?" aria-label="hücre">'+(ay.ipucu?'<button class="ipucuB" data-ip="'+esc(ay.ipucu)+'" title="İpucu iste (seri sayılmaz)">?</button>':'')+'</span></td>'; return '<td class="'+(ver.has(key)?'ver':'')+'">'+esc(c)+'</td>'; }).join('')+'</tr>'; });
    // 07.09 Cem (ikiz ekranı): "çöz ekranına kâğıt koyabilir, aday hesaplaması için" → hesap kâğıdı oyunun (z 20) üstünde açılır (kagit.ustte z 30)
    h+='</tbody></table></div><div class="btnrow"><button class="btn mavi bKontrol">✔ Kontrol et</button><button class="btn bGoster">Doğruları göster</button><button class="btn bKagitAcO" title="Hesap kâğıdını bu ekranın üstüne aç">✏️ Kâğıdı aç</button></div>';
    satirlar.innerHTML=h;
    const bKgO=satirlar.querySelector('.bKagitAcO'); if(bKgO){ bKgO.addEventListener('click',()=>{ const kg=k.querySelector('.kagit'); if(kg){ kg.classList.add('ustte','acik'); if(kg.dataset.sek==='ciz'){ requestAnimationFrame(()=>{ try{ kanvasBoyut(); }catch(e){} }); } } }); }
    // 30.09 (Cem "1.2.3"): eski hâl bütün noktaları siliyordu → öğrencinin yazdığı "0.5" 5 okunuyor, doğru cevap yanlış sayılıyordu.
    // Kural: virgül varsa Türkçe biçim (1.250,5); "96.000" gibi 1-3 hane + üçlü gruplar binliktir; kalan tek nokta ONDALIKtır ("0.5", "2.4").
    const normS=t=>{ const s=String(t||'').replace(/\s*(TL|₺|kg|adet|%)\s*$/i,'').replace(/[^\d.,\-]/g,'');   // önce harf/boşluk atılır ("en az 50.000.000 TL")
      if(s.indexOf(',')>=0) return s.replace(/\./g,'').replace(',','.').replace(/[^\d.\-]/g,'');
      if(/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) return s.replace(/\./g,'').replace(/[^\d\-]/g,'');
      if(/^-?\d*\.\d+$/.test(s)) return s;                     // tek nokta = ondalık ("0.5", "2.4")
      return s.replace(/\./g,'').replace(/[^\d\-]/g,''); };    // tarih "15.03.2023" gibi çok noktalı: eski davranış (noktalar atılır)
    // Cem 04.09 "tekrar tekrar kontrol edince seri yükseliyor": tablo tamamlanınca kilitlenir, seri BİR kez artar;
    // "Doğruları göster"den sonra tamamlansa da seri artmaz (kendi çözmedi). ↺ Tekrar yeni bir deneme açar.
    let bitti=false, gosterildi=false, ipucuAcildi=false;
    const kilitle=()=>{ bitti=true; satirlar.querySelectorAll('td.bosH input').forEach(i=>i.disabled=true); const bk=satirlar.querySelector('.bKontrol'); if(bk){ bk.disabled=true; bk.textContent='✔ Tamamlandı'; } };
    const olcT=()=>{ if(bitti) return; let d=0,n=0,bosN=0; satirlar.querySelectorAll('td.bosH').forEach(td=>{ n++; const g=normS(td.querySelector('input').value), b=normS(td.dataset.v); if(g==='') bosN++; const yuz=/^%/.test(String(td.dataset.v).trim()); const gv=parseFloat(g), bv=parseFloat(b); const ok=g!==''&&(g===b||(!isNaN(gv)&&!isNaN(bv)&&(Math.abs(gv-bv)<0.5||(yuz&&Math.abs(gv*100-bv)<0.5)))); td.classList.toggle('dog',ok); td.classList.toggle('yan',!ok); if(ok) d++; });
      const m=oyun.querySelector('.msj');
      if(d===n){ kilitle();
        // 06.09 Cem (eksiler #2): tablo tamamlanınca BONUS kayıt oyunu teklif edilir (kâr bulundu → "kaydını da yap"); zorunlu değil, ikinci seviye
        if(s.oyunBonus&&s.oyunBonus.kayit&&s.oyunBonus.kayit.length&&!oyun.querySelector('.bBonus')){ const bb=document.createElement('button'); bb.className='btn bBonus'; bb.textContent='🎯 Bonus: kaydını da yap'; bb.title='Aynı olayın yevmiye kaydını yeni tutarlarla sürükleyerek yap'; bb.addEventListener('click',()=>{ s.oyun=s.oyunBonus; const h3=oyun.querySelector('h3'); if(h3) h3.textContent='🎯 Bonus: kaydını yap'; const sm=oyun.querySelector('.soruMini'); if(sm) sm.innerHTML='<b>Bonus, yeni tutarlarla:</b> '+esc(s.oyun.soru)+'<div class="notK">'+esc(s.oyun.not||'')+'</div>'; oyun.querySelector('.msj').textContent=''; oyunKur(); }); const br=satirlar.querySelector('.btnrow'); if(br) br.appendChild(bb); else oyun.appendChild(bb); }
        if(!gosterildi&&!ipucuAcildi){ durum.seri++; try{ localStorage.setItem('kc_seri',String(durum.seri)); }catch(e){} m.className='msj ok'; m.textContent='🏅 Tablo tam doğru! Seri: '+durum.seri+(durum.seri>=3?' 🔥':'')+' · Hazırlık Skoru +'; if(navigator.vibrate) navigator.vibrate([20,40,20]); oyunKaydet(s,'tam'); }
        else if(!gosterildi){ m.className='msj ok'; m.textContent='Tablo tamam; ipucu aldığın için seri sayılmadı, skora yarım puan işlendi. ↺ Tekrar ile ipuçsuz dene.'; oyunKaydet(s,'ipuclu'); }
        else { m.className='msj ok'; m.textContent='Tablo tamam, ama doğruları açtığın için seri ve skor sayılmadı. ↺ Tekrar ile kendin çöz.'; oyunKaydet(s,'gosterildi'); } }
      else { durum.seri=0; try{ localStorage.setItem('kc_seri','0'); }catch(e){} m.className='msj hata'; m.textContent=d+' doğru · '+(n-d-bosN)+' yanlış · '+bosN+' boş. Kırmızı hücrede 🎬 ile o adımı Nöbetçi anlatır; takılırsan "?" ipucu ya da "Doğruları göster".';
        // 05.09 Cem "2 yap" — Nöbetçi'ye sor: yanlış hücrede tek tık, o hücreyi dolduran ADIM açılır (ipucu ile tam çözüm arası kademe)
        satirlar.querySelectorAll('td.bosH.yan').forEach(td=>{ if(td.querySelector('.sorB')) return; const r=parseInt(td.dataset.r), c=parseInt(td.dataset.c); const b=document.createElement('button'); b.className='sorB'; b.title='Bu adımı Nöbetçi anlatsın'; b.textContent='🎬'; b.addEventListener('click',()=>{ gosterildi=true; ikizAdimAc(r,c,td); }); td.querySelector('.hucreSar').appendChild(b); }); } };
    // 26.12: 🎬 ikizin satır numarasını asıl sorunun adımı sanıyordu (yanlış adım) ve kapatınca ikiz kapalı kalıyordu. Artık önce İKİZİN
    // kendi hücresi yazılır; asıl sorudaki aynı ADLI satırın adımı bulunursa o adım, bulunamazsa anlatımın başı açılır; kapanınca ikize dönülür.
    function ikizAdimAc(r,c,td){
      const ad=t=>ipucuAyir(t).ad.replace(/\([^()]*\)/g,' ').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşüâîû ]/g,' ').replace(/\s+/g,' ').trim();
      const ay=ipucuAyir(o.tablo.satirlar[r][0]), ar=ad(o.tablo.satirlar[r][0]); oyun.classList.remove('acik'); dersKur();
      const T=(s.tablo&&s.tablo.satirlar)||[], hr=ar.length>2?T.findIndex(x=>ad(x[0])===ar):-1; let idx=-1;
      if(hr>=0){ idx=s.adimlar.findIndex(a=>(a.doldur||[]).some(p=>p[0]===hr&&p[1]===c)); if(idx<0) idx=s.adimlar.findIndex(a=>(a.doldur||[]).some(p=>p[0]===hr));
        if(idx<0){ const v=normS(T[hr][c]), u=s.adimlar.map((a,q)=>q).filter(q=>{ const f=String(s.adimlar[q].formul||''); return v&&f.includes('=')&&normS(f.split('=').pop())===v; }); if(u.length===1) idx=u[0]; } }
      const bul=idx>=0; adimGoster(bul?idx:0,1); if(bul&&ders.querySelector('.serit .tahminK')) ders.querySelector('.bSonra').click();
      const sut=o.tablo.satirlar[r].length>2&&o.tablo.basliklar&&o.tablo.basliklar[c]?' · '+o.tablo.basliklar[c]:'';
      const bant=document.createElement('div'); bant.className='ikizBant'; bant.innerHTML='<b>İkiz soruda: '+esc(ay.ad+sut)+'</b> → '+(ay.ipucu&&o.tablo.satirlar[r].length===2?esc(ay.ipucu)+' → ':'')+'<b>'+esc(o.tablo.satirlar[r][c])+'</b><small>'+(bul?'Aşağıda asıl sorudaki aynı adım var; rakamları farklı.':'Aşağıda asıl sorunun anlatımı var; rakamları farklı.')+' Kapatınca tablona dönersin.</small>';
      ders.querySelector('.basl').appendChild(bant); ders.classList.add('ikizden','acik');
      const goz=new MutationObserver(()=>{ if(ders.classList.contains('acik')) return; goz.disconnect(); bant.remove(); ders.classList.remove('ikizden'); if(!document.body.contains(td)) return; oyun.classList.add('acik'); const g=td.querySelector('input'); if(g) g.focus(); });
      goz.observe(ders,{attributes:true,attributeFilter:['class']}); }
    satirlar.querySelector('.bKontrol').addEventListener('click',olcT);
    // 05.09 Cem "Doğruları göster sıralı dolsun": hücreler çözüm sırasıyla 350 ms arayla yazılır, Nöbetçi akışıyla aynı ritim
    satirlar.querySelector('.bGoster').addEventListener('click',()=>{ if(bitti) return; gosterildi=true; const tds=[...satirlar.querySelectorAll('td.bosH')].filter(td=>!td.classList.contains('dog')); tds.forEach((td,q)=>setTimeout(()=>{ if(!document.body.contains(td)) return; const inp=td.querySelector('input'); inp.value=td.dataset.v; td.classList.add('goster','indi'); setTimeout(()=>td.classList.remove('indi'),700); },q*350)); oyun.querySelector('.msj').className='msj'; oyun.querySelector('.msj').textContent='Doğrular sırayla yazılıyor (sarı). Nöbetçi anlatımında hangi adımdan geldiğini görebilirsin. Bu deneme seriye sayılmaz.'; });
    satirlar.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',e=>{ if(e.key==='Enter'){ olcT(); } }));
    // 05.09 "ipucu iste": takılan aday tek hücre için formülü açar; o deneme seriye sayılmaz (hocanın fısıldaması)
    satirlar.querySelectorAll('.ipucuB').forEach(b=>b.addEventListener('click',()=>{ if(bitti) return; ipucuAcildi=true; const td=b.closest('td'); if(!td.querySelector('.ipucuM')){ const m=document.createElement('div'); m.className='ipucuM'; m.textContent='💡 '+b.dataset.ip; td.appendChild(m); } b.disabled=true; const msg=oyun.querySelector('.msj'); msg.className='msj'; msg.textContent='İpucu açıldı; bu deneme seriye sayılmaz.'; }));
    const ilk=satirlar.querySelector('input'); if(ilk) setTimeout(()=>ilk.focus(),150);
  }
  function oyunKur(){
    if(s.oyun&&s.oyun.tur==='tablo'){ oyun.querySelector('.msj').textContent=''; tabloOyunKur(); return; }
    // 06.09 Cem: "rakamlar sadece olduğu yere atıyor; öğrenci öğrenmek istiyorsa hepsini yapsın, yanlış yapsın" → TUTARLAR HAVUZDA
    // KARIŞIK, üstüne sorudaki diğer rakamlar ÇELDİRİCİ olarak eklenir. Öğrenci hangi tutarı hangi hesaba, hangi tarafa koyacağına
    // kendi karar verir; "Kontrol et" ile ölçülür, yanlış kutunun altında nedeni yazar. Serbest sürükleme: bırakılan noktadaki kutu hedeftir.
    satirlar.innerHTML=''; oyun.querySelector('.msj').textContent=''; oyun.querySelector('.tb').textContent='—'; oyun.querySelector('.ta').textContent='—';
    const kayitO=(s.oyun&&s.oyun.kayit&&s.oyun.kayit.length)?s.oyun.kayit:s.kayit;
    const hesaplar=[...new Set(kayitO.map(r=>r.hesap))].sort((a,b)=>a.localeCompare(b,'tr'));
    const gercek=kayitO.map(r=>String(r.tutar));
    const metin=String(s.oyun&&s.oyun.soru?s.oyun.soru:s.soru); const gercekN=new Set(gercek.map(t=>nrm(t)));
    const celdirici=[...new Set([...metin.matchAll(/\d{1,3}(?:\.\d{3})+(?:,\d+)?/g)].map(m=>m[0]))].filter(t=>!gercekN.has(nrm(t))&&nrm(t).replace(/\D/g,'').length>=4).slice(0,2);
    const cipler=[...gercek.map(t=>({t,d:0})),...celdirici.map(t=>({t,d:1}))]; for(let i=cipler.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [cipler[i],cipler[j]]=[cipler[j],cipler[i]]; }
    let h='<div class="cipHavuz">'+cipler.map(c=>'<div class="cip havuzda" data-t="'+esc(c.t)+'" data-decoy="'+c.d+'">'+esc(c.t)+'</div>').join('')+'</div>';
    hesaplar.forEach(hs=>{ h+='<div class="satir" data-hesap="'+esc(hs)+'"><div class="hesapAd">'+esc(hs)+'</div><div class="kutu borc"><span class="kutuEt">BORÇ</span></div><div class="kutu alacak"><span class="kutuEt">ALACAK</span></div></div>'; });
    satirlar.innerHTML=h;
    const havuz=satirlar.querySelector('.cipHavuz'); let bittiK=false, kontrolN=0;
    const toplamGuncelle=()=>{ let b=0,a=0; satirlar.querySelectorAll('.kutu.borc .cip').forEach(c=>b+=say(c.dataset.t)); satirlar.querySelectorAll('.kutu.alacak .cip').forEach(c=>a+=say(c.dataset.t)); oyun.querySelector('.tb').textContent=b?fmt(b):'—'; oyun.querySelector('.ta').textContent=a?fmt(a):'—'; };
    const hedefBul=(x,y)=>{ const el=document.elementFromPoint(x,y); const kt=el?el.closest('.kutu'):null; return (kt&&satirlar.contains(kt))?kt:null; };
    const havuzaKoy=cip=>{ const ek=cip.closest('.kutu'); havuz.appendChild(cip); cip.classList.add('havuzda'); cip.classList.remove('yerlesti'); if(ek){ ek.classList.remove('dolu','dog','yan'); const et=ek.querySelector('.kutuEt'); if(et) et.hidden=false; const nd=ek.closest('.satir').querySelector('.neden'); if(nd) nd.remove(); } toplamGuncelle(); };
    const yerlestir=(cip,kutu)=>{ const eski=kutu.querySelector('.cip'); if(eski&&eski!==cip) havuzaKoy(eski); const ek=cip.closest('.kutu'); if(ek&&ek!==kutu){ ek.classList.remove('dolu','dog','yan'); const et0=ek.querySelector('.kutuEt'); if(et0) et0.hidden=false; } kutu.appendChild(cip); cip.classList.remove('havuzda'); cip.classList.add('yerlesti'); kutu.classList.add('dolu'); kutu.classList.remove('dog','yan'); const et=kutu.querySelector('.kutuEt'); if(et) et.hidden=true; const nd=kutu.closest('.satir').querySelector('.neden'); if(nd) nd.remove(); if(navigator.vibrate) navigator.vibrate(10); toplamGuncelle(); };
    let surukle=null;
    satirlar.querySelectorAll('.cip').forEach(cip=>{
      cip.addEventListener('pointerdown',e=>{ if(bittiK) return; e.preventDefault(); const r=cip.getBoundingClientRect(); surukle={cip,dx:e.clientX-r.left,dy:e.clientY-r.top}; cip.classList.add('ucuyor'); cip.style.left=r.left+'px'; cip.style.top=r.top+'px'; cip.style.width=r.width+'px'; cip.setPointerCapture(e.pointerId); });
      cip.addEventListener('pointermove',e=>{ if(!surukle||surukle.cip!==cip) return; cip.style.left=(e.clientX-surukle.dx)+'px'; cip.style.top=(e.clientY-surukle.dy)+'px'; const alt=hedefBul(e.clientX,e.clientY); satirlar.querySelectorAll('.kutu').forEach(q=>q.classList.toggle('hedefAday',q===alt)); });
      const birak=e=>{ if(!surukle||surukle.cip!==cip) return; const alt=hedefBul(e.clientX,e.clientY); cip.classList.remove('ucuyor'); cip.style.left=''; cip.style.top=''; cip.style.width=''; satirlar.querySelectorAll('.kutu').forEach(q=>q.classList.remove('hedefAday')); surukle=null; if(alt){ yerlestir(cip,alt); } else { havuzaKoy(cip); } };
      cip.addEventListener('pointerup',birak); cip.addEventListener('pointercancel',birak);
    });
    oyun.querySelector('.alt').innerHTML='Havuzdaki tutarları hesapların <b>BORÇ</b> ya da <b>ALACAK</b> kutusuna sürükle. Havuzda <b>fazladan</b> tutar var (soruda geçen ama kayda girmeyen); hepsini kullanma. Bitince <b>Kontrol et</b>.';
    let bk=oyun.querySelector('.bKontrolK'); if(!bk){ bk=document.createElement('button'); bk.className='btn mavi bKontrolK'; bk.textContent='✔ Kontrol et'; oyun.querySelector('.btnrow').insertBefore(bk,oyun.querySelector('.bTekrar')); }
    bk.disabled=false; bk.textContent='✔ Kontrol et';
    bk.onclick=()=>{ if(bittiK) return; kontrolN++;
      const bekl={}; kayitO.forEach(r=>{ const key=r.hesap+'|'+r.taraf; bekl[key]=(bekl[key]||0)+say(r.tutar); });
      const kod=h0=>(String(h0).match(/^\d{3}/)||[''])[0];
      const sinifKural=k3=>{ const c=k3.charAt(0), c2=k3.slice(0,2); if(c==='1'||c==='2') return 'varlık hesabı: artınca BORÇ, azalınca alacak'; if(c==='3'||c==='4') return 'yabancı kaynak (borç) hesabı: artınca ALACAK, ödenince borç'; if(c==='5') return 'özkaynak hesabı: artınca ALACAK'; if(c==='6'){ return (['60','64','67'].includes(c2))?'gelir hesabı: gelir doğunca ALACAK':'gider/indirim hesabı: gider doğunca BORÇ'; } if(c==='7') return 'maliyet-gider hesabı: gider doğunca BORÇ'; return ''; };
      let dogru=0,n=0,b=0,a=0;
      satirlar.querySelectorAll('.satir').forEach(sat=>{ const nd=sat.querySelector('.neden'); if(nd) nd.remove(); const hs=sat.dataset.hesap; const k3=kod(hs); const sebep=[];
        ['B','A'].forEach(t=>{ const kutu=sat.querySelector(t==='B'?'.kutu.borc':'.kutu.alacak'); const beklenen=bekl[hs+'|'+t]||0; const cip=kutu.querySelector('.cip'); const varT=cip?say(cip.dataset.t):0; if(t==='B') b+=varT; else a+=varT;
          if(!beklenen&&!cip){ kutu.classList.remove('dog','yan'); return; } n++; const ok=Math.abs(beklenen-varT)<0.5; if(ok) dogru++; kutu.classList.toggle('dog',ok); kutu.classList.toggle('yan',!ok);
          if(!ok){ if(cip&&cip.dataset.decoy==='1') sebep.push('<b>'+esc(cip.dataset.t)+'</b> soruda geçiyor ama bu kayda girmez (çeldirici).'); else if(cip&&!beklenen) sebep.push('Bu hesabın <b>'+(t==='B'?'borç':'alacak')+'</b> tarafına kayıt yok; '+esc(k3+' '+sinifKural(k3))+'.'); else if(!cip&&beklenen) sebep.push('<b>'+(t==='B'?'Borç':'Alacak')+'</b> tarafı boş kaldı; buraya <b>'+fmt(beklenen)+'</b> gelmeli ('+esc(sinifKural(k3))+').'); else sebep.push('<b>'+(t==='B'?'Borç':'Alacak')+'</b> tarafına '+fmt(beklenen)+' gelmeli, sen '+fmt(varT)+' koydun.'); } });
        if(sebep.length){ const d=(s.hesaplar||{})[k3]; const isl=d&&(d.tanim.match(/İşleyişi?\s*:?\s*([^]*)/i)||[])[1]; const el=document.createElement('div'); el.className='neden'; el.innerHTML=sebep.join(' ')+(isl?' <i>'+esc(isl.split(/(?<=[.!?])\s+/)[0].replace(/\.+$/,''))+'.</i>':''); sat.appendChild(el); } });
      toplamGuncelle(); const m=oyun.querySelector('.msj'); const denk=(b===a&&b>0);
      if(dogru===n){ bittiK=true; bk.disabled=true; bk.textContent='✔ Tamamlandı'; satirlar.querySelectorAll('.cip.havuzda').forEach(c=>c.classList.add('artan'));
        if(kontrolN===1){ durum.seri++; try{ localStorage.setItem('kc_seri',String(durum.seri)); }catch(e){} m.className='msj ok'; m.textContent='🏅 Kayıt tam doğru, ilk denemede! Seri: '+durum.seri+(durum.seri>=3?' 🔥':'')+' · Hazırlık Skoru +'; if(navigator.vibrate) navigator.vibrate([20,40,20]); oyunKaydet(s,'tam'); }
        else { m.className='msj ok'; m.textContent='Kayıt doğru; '+kontrolN+'. denemede tamamlandı, skora yarım puan işlendi.'; oyunKaydet(s,'ipuclu'); } }
      else { durum.seri=0; try{ localStorage.setItem('kc_seri','0'); }catch(e){} m.className='msj hata'; m.textContent=dogru+' / '+n+' kutu doğru'+(denk?' (toplamlar denk ama yerler yanlış)':' (borç ve alacak toplamı denk değil)')+'. Kırmızı kutunun altında neden yazıyor; tutarı sürükleyip düzelt, tekrar kontrol et.'; } };
  }
  function olc(){ /* 06.09: kayıt oyunu artık Kontrol et ile ölçülür (bKontrolK) */ }
  k.querySelector('.bOyun').addEventListener('click',()=>{ oyunKur(); oyun.classList.add('acik'); });
  oyun.querySelector('.bOyunKapat').addEventListener('click',()=>oyun.classList.remove('acik')); oyun.querySelector('.oyunX').addEventListener('click',()=>oyun.classList.remove('acik'));
  oyun.querySelector('.bTekrar').addEventListener('click',oyunKur);
  // --- OGRETMEN: adim adim yatay kaydirici (Cem 03.09: "ogretmen seklinde kaydirici da iyiydi, onu yapalim")
  const ders=k.querySelector('.ders'); const bDers=k.querySelector('.bDers');
  if(bDers){
    const tabloSar=ders.querySelector('.tabloSar'), serit=ders.querySelector('.serit'), adimBar=ders.querySelector('.adimBar');
    // Cem 03.09 "kalıp gibi olmasın, konuyu öğretelim": üreticinin adım yazmadığı sorularda anlatım, ambardaki
    // GERÇEK hesap tanımlarından (Tekdüzen Hesap Planı metni), sorunun kendi kuralından ve tuzağından kurulur.
    if((!s.adimlar||!s.adimlar.length)&&!(s.kayit&&s.kayit.length)){
      // TEORI sorusu, uretici adim yazmamis: olay -> kural -> dogru sik -> en sik hata (cache metinlerinden, model yok)
      const ilkC=t=>{ const x=String(t||'').split(/(?<=[.!?])\s+/)[0]; return x.length>240?x.slice(0,238)+'…':x; };
      const tz=Object.keys(s.tuzak||{}).map(h=>s.tuzak[h]).find(t=>t&&t.metin);
      s.adimlar=[{formul:'Olay: '+ilkC(s.soru),anlatim:'Önce olayı anla: '+ilkC(s.soru)+' Bizden istenen, bu duruma hangi kuralın uygulanacağı.',doldur:[[0,1]]},
        {formul:'Kural',anlatim:s.kural||s.hap,doldur:[[1,1]]},
        {formul:'Doğru şık: '+s.dogru,anlatim:(s.olay?s.olay+' ':'')+'Doğru şık: '+String(s.siklar[s.dogru]||''),doldur:[[2,1],[3,1]]},
        {formul:'En sık hata',anlatim:(tz?('En sık hata, '+tz.ad+': '+ilkC(tz.metin)):'Şıkları kuralla tek tek sına; kelime benzerliğine aldanma.'),doldur:[]}];
    }
    if((!s.adimlar||!s.adimlar.length||s.adimlar.some(a=>/^Verilen tutar =/.test(a.formul||'')))&&s.kayit&&s.kayit.length){
      const hs=s.hesaplar||{}; const kod=h=>(String(h).match(/^\d{3}/)||[''])[0];
      const ad=[]; const ilkCum=t=>{ const x=String(t||'').split(/(?<=[.!?])\s+/)[0]; return x.length>220?x.slice(0,218)+'…':x; };
      const neSor=(String(s.kural||'')); const soruOz=ilkCum(s.soru);
      ad.push({formul:'Olay: '+soruOz, anlatim:'Önce olayı anla: '+soruOz+' Bizden istenen, bu işlemin defterdeki kaydı. Rakamlar soruda verili; biz hangi hesabın hangi tarafa yazılacağına karar vereceğiz.', doldur:[]});
      s.kayit.forEach(r=>{ const k2=kod(r.hesap); const d=hs[k2]; if(d){ ad.push({formul:k2+' '+d.ad+' nedir?', anlatim:d.tanim, doldur:[]}); } });
      ad.push({formul:'Kural', anlatim:neSor||s.hap, doldur:[]});
      s.kayit.filter(r=>r.taraf==='B').forEach(r=>{ const k2=kod(r.hesap); const d=hs[k2]; const isl=d&&/İşleyişi?\s*:?\s*([^]*)/i.test(d.tanim)?(d.tanim.match(/İşleyişi?\s*:?\s*([^]*)/i)||[])[1]:''; ad.push({formul:r.hesap+' (BORÇ) '+r.tutar+' (soruda verilen)', anlatim:'Borç tarafı: '+r.hesap+'. '+(isl?('Hesabın işleyişi: '+ilkCum(isl)+' '):'')+(s.olay?ilkCum(s.olay):''), doldur:[]}); });
      s.kayit.filter(r=>r.taraf==='A').forEach(r=>{ const k2=kod(r.hesap); const d=hs[k2]; const isl=d&&(d.tanim.match(/İşleyişi?\s*:?\s*([^]*)/i)||[])[1]; ad.push({formul:r.hesap+' (ALACAK) '+r.tutar+' (soruda verilen)', anlatim:'Alacak tarafı: '+r.hesap+'. '+(isl?('Hesabın işleyişi: '+ilkCum(isl)):'Borcun karşılığı bu hesaba alacak yazılır.'), doldur:[]}); });
      const tz=Object.keys(s.tuzak||{}).map(h=>s.tuzak[h]).find(t=>t&&t.metin);
      ad.push({formul:'Denklik ve en sık hata', anlatim:'Borç toplamı alacak toplamına eşit, kayıt denk. '+(tz?('En sık hata, '+tz.ad+': '+ilkCum(tz.metin)+' '):'')+'Şimdi aynı kaydı sen sürükleyerek yap.', doldur:[]});
      s.adimlar=ad;
    }
    // 06.09 Cem "1 ve 2 yap" (GM-2) — HEDEFSİZ HESAP HÜCRESİ KAPISI, JS tarafı: kayıt/teori sorularında adımlar yukarıda BURADA kurulduğu için
    // PS kapısı yetmiyor (TMS 40: "Birikmiş maliyet" 11. adıma kadar "?" kaldı). Hiçbir adımın doldur listesinde olmayan hesap hücresi,
    // değerini (1.300.000) ya da satır adını anan ilk hesap adımına bağlanır; çok sayılı hücre SON sayısının adımında açılır. Model çağrısı yok.
    if(s.tablo&&s.tablo.satirlar&&s.adimlar&&s.adimlar.length>1){
      const hedefli=new Set(); s.adimlar.forEach(a=>(a.doldur||[]).forEach(p=>hedefli.add(p[0]+','+p[1]))); (s.verilen||[]).forEach(p=>hedefli.add(p[0]+','+p[1]));
      const sonIdx=s.adimlar.length-1; const metin=q=>String(s.adimlar[q].formul||'')+' '+String(s.adimlar[q].anlatim||'');
      const kacir=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      s.tablo.satirlar.forEach((st,r)=>{ const ad0=String(st[0]||'').trim(); if(/^(VERİLENLER|HESAP)$/.test(ad0)) return;
        for(let c=1;c<st.length;c++){ const key=r+','+c; if(hedefli.has(key)) continue; const val=String(st[c]||'').trim(); if(!val||val==='-'||val==='?') continue;
          const sayilar=(val.match(/\d[\d.]*\d/g)||[]).map(x=>x.replace(/\./g,'')).filter(x=>x.length>=3); let sec=-1;
          // önce FORMÜL satırında aranır (kayıt satırı "258 ... (ALACAK) 1.300.000"), bulunmazsa anlatımda; olay özeti bütün sayıları andığı için anlatım tek başına erken açardı
          const sayiAra=(sy,yalnizFormul)=>{ for(let q=1;q<sonIdx;q++){ const m=yalnizFormul?String(s.adimlar[q].formul||''):metin(q); if(/^(Verilen|Soruda ne var)/.test(m)) continue; const mD=m.replace(/\.(?=\d{3})/g,''); if(new RegExp('(?<!\\d)'+sy+'(?!\\d)').test(mD)) return q; } return -1; };
          sayilar.forEach(sy=>{ let q=sayiAra(sy,true); if(q<0) q=sayiAra(sy,false); if(q>sec) sec=q; });
          if(sec<0){ const anah=ad0.replace(/[:()]/g,' ').split(/\s+/).find(w=>w.length>=4&&!/^\d+$/.test(w)); if(anah){ const re=new RegExp(kacir(anah),'i'); for(let q=1;q<sonIdx;q++){ if(re.test(metin(q))){ sec=q; break; } } } }
          if(sec>=0){ s.adimlar[sec].doldur=[...(s.adimlar[sec].doldur||[]),[r,c]]; hedefli.add(key); }
        } });
    }
    const bOnce=ders.querySelector('.bOnce'), bSonra=ders.querySelector('.bSonra');
    let adimNo=0; const gosterilen=new Set(); const acilan=new Set();
    // 06.09 (Cem "geç", 05.09'dan beri önerilen): ADIM İÇİNDE SORU — hesap adımı açılmadan önce "sence kaç çıkar?" sorulur,
    // öğrenci yazar, sonra tahta açılır. Birebir ders: hoca sorar, öğrenci dener, hoca düzeltir. tahmin[j]={cevap,dogru,atla}
    const tahmin={};
    const tahminGerek=(a,j,son)=>{ if(j===0||son||a.kisi||a.giris||a.verilenAdim) return false; const f=String(a.formul||''); if(/^(Verilen|Soruda ne var|Yanlış yol|Senin seçimin)/i.test(f)) return false; if(!(a.doldur&&a.doldur.length)) return false; return !(j in tahmin); };
    // 07.09 Cem (FMuh faaliyet kârı): "aday çöz kısmı çıkmadı" — adım hem kalem adını [r,0] hem tutarı [r,1] dolduruyordu, ilk koordinat kalem
    // sütunuydu, hedef değeri "Faaliyet Kârı (300.000-120.000)" metni oldu, 24 karakteri aşıp sayı sayılmadı → tahmin ekranı atlandı. Tutar sütunu alınır.
    const hedefDegeri=a=>{ const d=(a.doldur||[]); const hucreSayi=x=>{ const h=String(((s.tablo&&s.tablo.satirlar[x[0]])||[])[x[1]]||'').trim(); return /^[-−(]*\s*\d/.test(h)&&!/\d\s*(?:TL|₺|kg|adet)?\s*[×x÷+=−–*/%-]\s*[(%]?\s*\d/i.test(h); };   /* 25.12 hedef = sonucu taşıyan ilk sayı hücresi; işlem yazılı hücre ("100 × 5") hedef olmaz, uygun hücre yoksa eski seçim */
      const p=d.find(x=>x&&x[1]>0&&hucreSayi(x))||d.find(x=>x&&x[1]>0)||d[0]; if(!p||!s.tablo||!s.tablo.satirlar[p[0]]) return null; const c=String(s.tablo.satirlar[p[0]][p[1]]||''); const ad=ipucuAyir(String(s.tablo.satirlar[p[0]][0]||'')).ad; const sutun=(p[1]>1&&s.tablo.basliklar&&s.tablo.basliklar.length===s.tablo.satirlar[p[0]].length)?String(s.tablo.basliklar[p[1]]||'').trim():''; return {deger:c, ad:ad, sutun:sutun}; };
    // Cem 03.09 (3): "iptal kari verilmiyor, en sonda hesaplaniyor" - soruda VERILMEYEN hucreler '?' ile gizli
    // baslar, ilgili adim gelince acilir (birikimli). Verilenler bastan acik (mavi kenar).
    function dersKur(){
      // 05.09 (GM ürün incelemesi, Cem "1 yap"): son adım ÖĞRENCİNİN KENDİ HATASINI anlatır. Üreticinin "en sık hata" adımı
      // genel tuzağı gösteriyordu (80); öğrenci A'yı (40) seçmişse kendi yolunu bulamıyordu. Seçilen yanlış şıkkın tuzağı
      // (ad + neden) SON adım olarak eklenir; üreticinin yanlış yolu zaten o şıksa eklenmez. Bedel 0, cache'ten.
      if(!s.adimBase) s.adimBase=(s.adimlar||[]).slice();
      s.adimlar=s.adimBase.slice();
      // 06.09 (Cem "geç"): KONU GİRİŞİ 0. adım — konu nedir / sınavda nasıl sorulur / yöntemler (soruya girmeden harita)
      if(s.konuGiris&&s.konuGiris.nedir&&!(s.adimlar[0]&&s.adimlar[0].giris)){ s.adimlar.unshift({ giris:true, formul:'Konu: '+kad(s.konu), anlatim:'', doldur:[] }); }
      const secH=durum.cevap[i]; const tzS=(secH&&secH!==s.dogru&&s.tuzak)?s.tuzak[secH]:null;
      if(tzS&&s.adimlar.length){
        const sonF=String(s.adimlar[s.adimlar.length-1].formul||''); const hatali=(sonF.match(/=\s*([\d.,]+)[^=]*\(HATALI\)/)||[])[1];
        const secDeg=(String(s.siklar[secH]||'').match(/\d{1,3}(?:\.\d{3})*(?:,\d+)?/)||[])[0];
        const ayni=hatali&&secDeg&&nrm(hatali)===nrm(secDeg);
        // 06.09 (Cem "geç"): TEK HATA ADIMI — kişisel adım üreticinin genel "Yanlış yol" adımının YERİNE geçer (iki hata adımı arka arkaya gelmez)
        // 07.09 Ö56: teori dersinde teşhis zaten seçilen şıkkın adımında verildi → son adım kısa: takıldığın yer + ayırt etme sorusu
        const thAny=(s.teshis&&s.teshis[secH])?s.teshis[secH]:null; const sikAdimVar=(s.adimlar||[]).some(x=>x.sik===secH); const thK=(s.teori&&thAny&&sikAdimVar)?thAny:null;
        // 07.09 Cem "çözümlü sorulara da uygula": hesap/kayıt sorusunda son adım = üç katmanlı yanılgı teşhisi (ne sanıyorsun → aslında → nereden anlarsın); tuzak metni yalnız teşhis yoksa
        if(!ayni){ const kisi=thK?{ kisi:true, formul:'Takıldığın yer: '+secH+') '+String(s.siklar[secH]), anlatim:'Bir daha aynı yerde takılmamak için kendine soracağın soru: '+String(thK.ayirt||thK.gercek||''), doldur:[] }
          :thAny?{ kisi:true, th:thAny, formul:'Senin seçimin '+secH+': '+String(s.siklar[secH])+' (HATALI) → doğrusu '+s.dogru+': '+String(s.siklar[s.dogru]), anlatim:'', doldur:[] }
          :{ kisi:true, formul:'Senin seçimin '+secH+': '+String(s.siklar[secH])+' (HATALI) → doğrusu '+s.dogru+': '+String(s.siklar[s.dogru]), anlatim:'Sen '+secH+' şıkkını seçtin. '+(tzS.ad||'Tuzak')+': '+String(tzS.metin||''), doldur:[] };
          if(/^Yanlış yol/i.test(sonF)){ s.adimlar[s.adimlar.length-1]=kisi; } else { s.adimlar.push(kisi); } }
      }
      Object.keys(tahmin).forEach(k=>delete tahmin[k]);
      if(!s.tablo&&!(s.kayit&&s.kayit.length)){ const ilkC=t=>{ const x=String(t||'').split(/(?<=[.!?])\s+/)[0]; return x.length>200?x.slice(0,198)+'…':x; }; s.tablo={basliklar:['Adım','İçerik'],satirlar:[['Olay',ilkC(s.soru)],['Kural',s.kural||''],['Bu olayda',s.olay||''],['Doğru şık',s.dogru+') '+String(s.siklar[s.dogru]||'')]].filter(r=>r[1])}; s.verilen=[[0,1]]; }
      let h='<table class="tt'+((s.teori||(s.tablo&&s.tablo.basliklar&&s.tablo.basliklar[0]==='Adım'))?' teori':'')+((s.tablo&&s.tablo.basliklar&&s.tablo.basliklar[0]==='Şık')?' karne':'')+'">'+(s.tablo?'<thead><tr>'+s.tablo.basliklar.map(b=>'<th>'+esc(b)+'</th>').join('')+'</tr></thead>':'')+'<tbody>';
      const ver=new Set((s.verilen||[]).map(p=>p[0]+','+p[1]));
      // 07.09 Cem: "birikmiş amortismanı maliyetten çıkaracağız, belli etmek lazım; parantez içine alınır" — DÜŞÜLEN verilen, adımların
      // formüllerinden okunur: bir sayı formüllerde yalnız "-" işlecinden SONRA geçiyorsa düşülendir → hücrede "(200.000 TL)" ve eksi rengi. Uydurma yok.
      const eksiSet=new Set(), artiSet=new Set(); const nrmS=t=>String(t||'').replace(/\s*(TL|₺)\s*$/i,'').replace(/[^\d,]/g,'');
      (s.adimlar||[]).filter(a=>!a.kisi&&!/^\s*(Yanlış yol|Senin seçimin|Ters durum|Takıldığın yer)/i.test(String(a.formul||''))&&!/\(HATALI\)/.test(String(a.formul||''))).forEach(a=>{ String(a.formul||'').split(/\s*;\s*/).forEach(f=>{ f.split(/\s=\s/).forEach(seg=>{ const toks=seg.split(/\s+(?=[-+×x*\/])|(?<=[-+×x*\/])\s+/); let op='+'; toks.forEach(t=>{ const tt=t.trim(); if(/^[-+×x*\/]$/.test(tt)){ op=tt; return; } const m=tt.match(/^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?/); if(m){ const n=nrmS(m[0]); if(n.length>=3){ (op==='-'?eksiSet:artiSet).add(n); } } op='+'; }); }); }); });
      const dusulen=n=>eksiSet.has(n)&&!artiSet.has(n);
      // 06.09: blok başlığı satırı (VERİLENLER / HESAP: değer hücreleri '-') colspan başlık olur; VERİLENLER altındaki satırlar 'vblok'
      let blokAd='';
      if(s.tablo){ s.tablo.satirlar.forEach((st,r)=>{ const basMi=st.length>1&&st.slice(1).every(c=>String(c).trim()==='-'||String(c).trim()==='')&&/^[A-ZÇĞİÖŞÜ\s]+$/.test(String(st[0]).trim());
        if(basMi){ blokAd=String(st[0]).trim(); const n=blokAd==='VERİLENLER'?(s.verilenler||[]).length:0; h+='<tr class="blok" data-blok="'+esc(blokAd)+'"><th colspan="'+st.length+'">'+esc(blokAd)+(n?' <span class="blokSay">('+n+')</span>':'')+(blokAd==='VERİLENLER'?' <span class="blokAcKapa">▾</span>':'')+'</th></tr>'; return; }
        const kararSinif=c=>(/^YANLIŞ ifade/.test(String(c))?' kararH yan':(/^doğru ifade/.test(String(c))?' kararH dog':''));   // 07.09 Ö56 şık karnesi hücresi
        h+='<tr class="'+(r===s.tablo.satirlar.length-1?'sonuc':'')+(blokAd==='VERİLENLER'?' vblok':'')+'">'+st.map((c,ci)=>{ if(ci===0) return '<td>'+esc(ipucuAyir(c).ad)+'</td>'; const eksi=blokAd==='VERİLENLER'&&ver.has(r+','+ci)&&dusulen(nrmS(c)); return '<td class="'+(ver.has(r+','+ci)?'ver':'gizliH')+kararSinif(c)+(eksi?' eksiH':'')+'" data-r="'+r+'" data-c="'+ci+'"'+(eksi?' title="Düşülecek kalem"':'')+'>'+(eksi?'('+esc(c)+')':esc(c))+'</td>'; }).join('')+'</tr>'; }); }
      if(eksiSet.size&&[...ver].some(k=>{ const [r,c]=k.split(',').map(Number); const row=s.tablo&&s.tablo.satirlar[r]; return row&&dusulen(nrmS(row[c])); })){ h+='<tr class="lejantSatir"><td colspan="'+((s.tablo&&s.tablo.basliklar)?s.tablo.basliklar.length:2)+'"><span class="eksiH">( )</span> parantezli kalem düşülür</td></tr>'; }
      // 07.09: şema birden çok kayıt taşıyorsa (kıst amortisman + satış) hepsi kendi başlığıyla çizilir; tek kayıtta eski görünüm
      const kayitGrup=(s.kayitlar&&s.kayitlar.length>1)?s.kayitlar:[{baslik:'',kayit:(s.kayit||[])}];
      kayitGrup.forEach((g,gi)=>{ h+='<tr class="ara kayit" data-grp="'+gi+'"><th>Kayıt'+(g.baslik?' · '+esc(g.baslik):'')+'</th><th>Borç</th><th>Alacak</th></tr>';
        (g.kayit||[]).forEach(r=>{ const kod=(String(r.hesap).match(/^\d{3}/)||[''])[0]; h+='<tr class="kayit" data-grp="'+gi+'" data-kod="'+kod+'"><td class="'+(r.taraf==='A'?'al':'')+'">'+esc(r.hesap)+'</td><td class="tutar">'+(r.taraf==='B'?esc(r.tutar):'')+'</td><td class="tutar">'+(r.taraf==='A'?esc(r.tutar):'')+'</td></tr>'; }); });
      h+='</tbody></table>'; tabloSar.innerHTML=h;
      // 06.09 (Cem "1 yap"): KÂĞIT ↔ TABLO EŞLEMESİ — öğrencinin kâğıdındaki rakamlar tabloda ✏️ ile işaretlenir; tabloda
      // olmayan rakamları ayrı listelenir. Hangi katmanı atladığı kendi kâğıdından okunur ("8.000 ve 142.000 var, 85.200 yok").
      try{ const es=kagitEsle(); if(es){ es.tablodaHam.forEach(n=>{ tabloSar.querySelectorAll('td[data-r]').forEach(td=>{ if(normK(td.textContent)===n) td.classList.add('kagitVar'); }); });
        const oz=document.createElement('div'); oz.className='kagitOzet'; oz.innerHTML='✏️ Kâğıdında tablodan <b>'+es.tabloda.length+' / '+es.tabloN+'</b> değer var'+(es.eksikTablo.length?' · bulmadığın: <b>'+esc(es.eksikTablo.join(', '))+'</b>':'')+(es.tabloDisi.length?' · tabloda olmayan rakamların: <span class="kagitYanlis">'+esc(es.tabloDisi.join(', '))+'</span>':''); tabloSar.appendChild(oz); } }catch(e){}
      adimBar.innerHTML=s.adimlar.map((a,j)=>'<i data-j="'+j+'" title="Adım '+(j+1)+'"></i>').join('');
      adimBar.querySelectorAll('i').forEach(n=>n.addEventListener('click',()=>adimGit(parseInt(n.dataset.j)-adimNo)));
      const blokBas=tabloSar.querySelector('tr.blok[data-blok="VERİLENLER"]'); if(blokBas){ blokBas.addEventListener('click',()=>{ tabloSar.classList.toggle('acikBlok'); blokBas.querySelector('.blokAcKapa').textContent=tabloSar.classList.contains('acikBlok')?'▾':'▸'; }); }
      gosterilen.clear(); acilan.clear(); adimNo=0; adimGoster(0,0);
    }
    const adimBaslik=a=>{ const f=String(a.formul||''); let b=f.split('=')[0].trim(); b=b.replace(/\(soruda verilen\)/gi,'').trim(); if(b.length>34) b=b.slice(0,32)+'…'; return b; };
    function adimGoster(j,yon){
      let a=s.adimlar[j]; if(!a) return; adimNo=j; ders.dataset.adim=j;
      tabloSar.querySelectorAll('td.haricH').forEach(td=>td.classList.remove('haricH'));   // 07.09: "Dahil değil" çizgisi yalnız kendi adımında (tahmin ekranında da temizlenir)
      const son=(j===s.adimlar.length-1);
      const verilenAdimMi=!!a.verilenAdim||/^(Verilen|Soruda ne var|Soru bize)/i.test(String(a.formul||''));   // 06.09: en başta tanımlı (TDZ hatası yaşandı)
      // 06.09 TAHMİN KAPISI: hesap adımından önce öğrenciye sor. Teori sorusunda (kavram tablosu) sayı yok → "kuralı sen söyle" (serbest metin,
      // notlanmaz, üretme etkisi için); sayı sorusunda hedef hücre gerçekten sayıysa "kaç çıkar?"
      const teoriMi=!!((s.teori||(s.tablo&&s.tablo.basliklar&&s.tablo.basliklar[0]==='Adım')));
      if(tahminGerek(a,j,son)&&teoriMi&&a.sik&&!/^(Kapanış)/i.test(adimBaslik(a))){
        // 07.09 Ö56: "bir olay, beş karar" — şık adımında öğrenci önce KARAR verir (doğru ifade / yanlış ifade), sonra Nöbetçi açar
        const nT=s.adimlar.length, sonrakiAd=adimBaslik(a); const kararSoru=String(a.formul||'').replace(/^Şık\s*[A-E]\s*:\s*/i,'');
        serit.innerHTML='<div class="adimK tahminK"><div class="say"><span>ADIM '+(j+1)+' / '+nT+'</span><span class="baslik">'+esc(sonrakiAd)+'</span></div>'
          +'<div class="tahminSor"><div class="et">Önce sen karar ver</div><p><b>'+esc(a.sik)+')</b> '+esc(s.siklar[a.sik]||'')+'</p>'+(kararSoru?'<p>'+esc(kararSoru)+'</p>':'')
          +'<div class="tahminGir"><button class="btn mavi bKararD">Doğru ifade</button><button class="btn mavi bKararY">Yanlış ifade</button><button class="btn bTahminAtla">Bilmiyorum, göster</button></div><div class="tahminNot">Kararın notlanmaz; Nöbetçi hemen açıklar, nerede saptığını görürsün.</div></div>'
          +'<div class="yol"><div class="yolCip">'+s.adimlar.map((x,q)=>'<span class="yc '+(q<j?'gecti':(q===j?'simdi':''))+'" title="'+esc(adimBaslik(x))+'">'+(q+1)+'</span>').join('<span class="ycb"></span>')+'<span class="yolAd">'+esc(sonrakiAd)+'</span></div></div></div>';
        const kararVer=k2=>{ const gercek=/^y/i.test(String(a.karar||''))?'yanlış':'doğru'; tahmin[j]={teori:true,karar:k2,dogru:(k2===gercek),gercekKarar:gercek}; adimGoster(j,1); };
        serit.querySelector('.bKararD').addEventListener('click',()=>kararVer('doğru')); serit.querySelector('.bKararY').addEventListener('click',()=>kararVer('yanlış'));
        serit.querySelector('.bTahminAtla').addEventListener('click',()=>{ tahmin[j]={atla:true}; adimGoster(j,1); });
        serit.querySelectorAll('.yc').forEach((el,q)=>el.addEventListener('click',()=>adimGit(q-adimNo)));
        adimBar.querySelectorAll('i').forEach(n=>{ const q=parseInt(n.dataset.j); n.classList.toggle('simdi',q===j); n.classList.toggle('gecti',q<j); });
        bOnce.disabled=(j===0); bSonra.disabled=false; bSonra.textContent='İleri ▶';
        return; }
      if(tahminGerek(a,j,son)&&teoriMi&&!/^(Doğru şık|Sonuç|Kapanış)/i.test(adimBaslik(a))){
        const nT=s.adimlar.length, sonrakiAd=adimBaslik(a);
        serit.innerHTML='<div class="adimK tahminK"><div class="say"><span>ADIM '+(j+1)+' / '+nT+'</span><span class="baslik">'+esc(sonrakiAd)+'</span></div>'
          +'<div class="tahminSor"><div class="et">Önce sen söyle</div><p>Bu adımda <b>'+esc(sonrakiAd)+'</b> gelecek. Sence kural ne diyor? Tek cümle yaz, sonra Nöbetçi\'ninkiyle karşılaştır.</p>'
          +'<div class="tahminGir"><textarea class="tahminT" rows="2" placeholder="örn. kanıt, test edilen iddiaya yönelik olmalı"></textarea></div><div class="tahminGir"><button class="btn mavi bTahmin">Karşılaştır</button><button class="btn bTahminAtla">Bilmiyorum, göster</button></div><div class="tahminNot">Yazdığın notlanmaz; kendi cümlenle Nöbetçi\'ninki yan yana gelir.</div></div>'
          +'<div class="yol"><div class="yolCip">'+s.adimlar.map((x,q)=>'<span class="yc '+(q<j?'gecti':(q===j?'simdi':''))+'" title="'+esc(adimBaslik(x))+'">'+(q+1)+'</span>').join('<span class="ycb"></span>')+'<span class="yolAd">'+esc(sonrakiAd)+'</span></div></div></div>';
        const ta=serit.querySelector('.tahminT'); setTimeout(()=>ta.focus(),120);
        serit.querySelector('.bTahmin').addEventListener('click',()=>{ tahmin[j]={teori:true,metin:ta.value.trim()}; adimGoster(j,1); });
        serit.querySelector('.bTahminAtla').addEventListener('click',()=>{ tahmin[j]={atla:true}; adimGoster(j,1); });
        serit.querySelectorAll('.yc').forEach((el,q)=>el.addEventListener('click',()=>adimGit(q-adimNo)));
        adimBar.querySelectorAll('i').forEach(n=>{ const q=parseInt(n.dataset.j); n.classList.toggle('simdi',q===j); n.classList.toggle('gecti',q<j); });
        bOnce.disabled=(j===0); bSonra.disabled=false; bSonra.textContent='İleri ▶';
        return; }
      if(tahminGerek(a,j,son)&&!teoriMi){ const hd=hedefDegeri(a); const sayiMi=hd&&/\d/.test(hd.deger)&&String(hd.deger).trim().length<=24&&normK(hd.deger).replace(/\D/g,'').length>=2; if(sayiMi){
        const nT=s.adimlar.length; const sonrakiAd=adimBaslik(a);
        serit.innerHTML='<div class="adimK tahminK"><div class="say"><span>ADIM '+(j+1)+' / '+nT+'</span><span class="baslik">'+esc(sonrakiAd)+'</span></div>'
          +'<div class="tahminSor"><div class="et">Önce sen dene</div><p>Bu adımda <b>'+esc(hd.ad)+'</b>'+(hd.sutun?' satırının <b>'+esc(hd.sutun)+'</b> sütunu':'')+' bulunacak. Sence kaç çıkar? Soruda verilenler solda açık; kâğıdı kullan.</p>'
          +'<details class="tahminSoru"><summary>Soruyu göster</summary><p>'+esc(s.soru)+'</p></details>'   // 07.09 Cem: "satış maliyetini nasıl bulacağım, soruyu göremiyorum" — soru metni tahmin kartında katlı durur
          +'<div class="tahminGir"><input class="tahminI" inputmode="decimal" placeholder="örn. 142.000"><button class="btn mavi bTahmin">Kontrol et</button><button class="btn bTahminAtla">Bilmiyorum, göster</button><button class="btn bKagitAc" title="Hesap kâğıdını Nöbetçi\'nin üstüne aç">✏️ Kâğıdı aç</button></div><div class="tahminNot">Yanlış tahmin puan düşürmez; tahta hemen açılır ve nerede saptığını gösterir.</div></div>'
          +'<div class="yol"><div class="yolCip">'+s.adimlar.map((x,q)=>'<span class="yc '+(q<j?'gecti':(q===j?'simdi':''))+'" title="'+esc(adimBaslik(x))+'">'+(q+1)+'</span>').join('<span class="ycb"></span>')+'<span class="yolAd">'+esc(sonrakiAd)+'</span></div></div></div>';
        const inp=serit.querySelector('.tahminI'); setTimeout(()=>inp.focus(),120);
        // 07.09 Cem: tahmin ekranında VERİLENLER bloğu TAMAMEN açık — formül henüz açılmadığı için hiçbir satır "kullanılmış" sayılmıyor, öğrenci 520.000 / 20.000'i göremiyordu; verilenler sızıntı değil, sorunun kendisi
        tabloSar.querySelectorAll('tr.vblok').forEach(tr=>tr.classList.remove('katli'));
        // 07.09: hedef yüzdeyse (%33,33) aday "33,33" de "0,3333" de yazabilir; ikisi de doğru sayılır
        const kontrol=()=>{ const yuz=/^%/.test(String(hd.deger).trim()); const g=nrm(inp.value).replace(/^%/,''), b=nrm(hd.deger).replace(/^%/,''); if(g===''){ inp.focus(); return; } const gv=parseFloat(g), bv=parseFloat(b); const yakin=(x,y)=>!isNaN(x)&&!isNaN(y)&&Math.abs(x-y)<=Math.max(0.5,Math.abs(y)*0.005); const ok=(g===b)||yakin(gv,bv)||(yuz&&yakin(gv*100,bv)); tahmin[j]={cevap:inp.value.trim(),dogru:ok,hedef:hd.deger}; adimGoster(j,1); };
        serit.querySelector('.bTahmin').addEventListener('click',kontrol); inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); kontrol(); } });
        // 07.09 Cem: "kâğıdı kullan diyor ama kâğıt yok" — Nöbetçi penceresi kartı kapladığı için ✏️ Kâğıt arkada kalıyordu; buradan Nöbetçi'nin ÜSTÜNE açılır
        const bKg=serit.querySelector('.bKagitAc'); if(bKg){ bKg.addEventListener('click',()=>{ const kg=k.querySelector('.kagit'); if(kg){ kg.classList.add('ustte','acik'); if(kg.dataset.sek==='ciz'){ requestAnimationFrame(()=>{ try{ kanvasBoyut(); }catch(e){} }); } } }); }
        serit.querySelector('.bTahminAtla').addEventListener('click',()=>{ tahmin[j]={atla:true,hedef:hd.deger}; adimGoster(j,1); });
        serit.querySelectorAll('.yc').forEach((el,q)=>el.addEventListener('click',()=>adimGit(q-adimNo)));
        adimBar.querySelectorAll('i').forEach(n=>{ const q=parseInt(n.dataset.j); n.classList.toggle('simdi',q===j); n.classList.toggle('gecti',q<j); });
        bOnce.disabled=(j===0); bSonra.disabled=false; bSonra.textContent='İleri ▶';
        return; } }
      // kart: tek eleman, yonlu animasyon
      // Cem 04.09 "260'ın nereden geldiğini göstermek lazım, farklı renk": formüldeki rakamlar tabloda aranır;
      // bulunduğu hücre MAVİ (nereden geldi), bu adımda bulunan hücre ALTIN; formülde aynı rakamlar aynı renkle boyanır.
      const hedef=new Set((a.doldur||[]).map(p=>p[0]+','+p[1]));
      // 05.09: "-40.000" hedef hücresi ile "40.000" kaynak hücresi aynı sayılıyordu (işaret atılıyordu) → kaynak mavi yanmıyordu
      const norm=t=>{ const s0=String(t||'').replace(/\s*(TL|₺)\s*$/i,'').trim(); return (s0.startsWith('-')?'-':'')+s0.replace(/[^\d,]/g,''); };
      const hucreDeger={}; if(s.tablo){ s.tablo.satirlar.forEach((st,r)=>st.forEach((c,ci)=>{ if(ci>0){ const n=norm(c); if(n&&/\d/.test(n)) (hucreDeger[n]=hucreDeger[n]||[]).push(r+','+ci); } })); }
      // 05.09 Cem "%20 ile 0,20'yi birlikte yazma, sınavda hangisi varsa o": ölçüldü, sınav %20 yazar (169'a 28) →
      // formülde çarpım/bölüm oranı olan "0,20" → "%20" (0,5 → %50, 0,125 → %12,5); "0,60 TL" gibi tutarlar dokunulmaz.
      // 07.09: 4 haneli ondalık da (0,3333 → %33,33) ve "0,3333 (%33,33)" sonuç yazımı tek yüzdeye katlanır; tablo hücresi PS'de OranYuzdeSatir ile aynı biçime gelir
      const yz=d=>{ d=String(d).padEnd(2,'0'); const kes=d.slice(2).replace(/0+$/,''); return '%'+String(parseInt(d.slice(0,2),10))+(kes?','+kes:''); };
      const oranYuzde=t=>String(t||'').replace(/0,(\d{1,4})\s*\((%[\d,]+)\)/g,'$2').replace(/(?<=[×x*\/]\s*)0,(\d{1,4})(?!\d)(?!\s*(?:TL|₺|kg|adet|saat))/g,(m,d)=>yz(d)).replace(/(?<![\d,])0,(\d{1,4})(?!\d)\s*\(soruda verilen\)\s*(?=[×x*])/g,(m,d)=>yz(d)+' (soruda verilen) ');
      a={...a, formul:oranYuzde(a.formul)};
      const fTemiz=String(a.formul||'').replace(/\b\d+\.\s*adımda/gi,' adımda');
      const kaynakH=new Set(); const hedefDeger=new Set([...hedef].map(k=>{ const [r,c]=k.split(',').map(Number); return s.tablo&&s.tablo.satirlar[r]?norm(s.tablo.satirlar[r][c]):''; }).filter(Boolean));
      // yalnız zaten AÇIK (verilen ya da önceki adımda bulunan) hücreler kaynak olabilir; henüz bulunmamış bir hücrenin
      // değeri tesadüfen aynıysa (P birim maliyeti 40 = birim eşdeğer maliyet 40) yanlış yanmasın
      // 05.09 Cem (kademeli dağıtım): 40.000 başlangıç hücresi mavi yanmıyordu — üretici 'verilen' listesine yazmamıştı.
      // Açık hücre = ekranda GÖRÜNEN hücre (gizliH değil): verilen ya da önceki adımda bulunmuş olsun fark etmez.
      const acikMi=key=>{ const [r,c]=key.split(',').map(Number); const td=tabloSar.querySelector('td[data-r="'+r+'"][data-c="'+c+'"]'); if(td) return !td.classList.contains('gizliH'); return (s.verilen||[]).some(p=>p[0]===r&&p[1]===c) || s.adimlar.slice(0,j).some(x=>(x.doldur||[]).some(p=>p[0]===r&&p[1]===c)); };
      [...fTemiz.matchAll(/(?<![\d.,])\d{1,3}(?:\.\d{3})*(?:,\d+)?(?![\d.,]\d)/g)].map(m=>norm(m[0])).forEach(n=>{ if(!n||hedefDeger.has(n)) return; (hucreDeger[n]||[]).forEach(k=>{ if(!hedef.has(k)&&acikMi(k)) kaynakH.add(k); }); });
      [...String(a.formul||'').matchAll(/(\d+)\.\s*adımda/gi)].forEach(m=>{ const q=parseInt(m[1])-1; if(s.adimlar[q]) (s.adimlar[q].doldur||[]).forEach(p=>{ const k=p[0]+','+p[1]; if(!hedef.has(k)) kaynakH.add(k); }); });
      const kaynakDeger=new Set([...kaynakH].map(k=>{ const [r,c]=k.split(',').map(Number); return (s.tablo&&s.tablo.satirlar[r])?norm(s.tablo.satirlar[r][c]):''; }).filter(Boolean));
      let fH=esc(a.formul||'').replace(/(?<![\d.,])\d{1,3}(?:\.\d{3})*(?:,\d+)?(?![\d.,]\d)/g,m=>{ const n=norm(m); if(hedefDeger.has(n)) return '<span class="sSayi">'+m+'</span>'; if(kaynakDeger.has(n)) return '<span class="kSayi">'+m+'</span>'; return m; });
      // Cem 04.09 "soru bitince çıkıyor, kalsın; sürükle değil SEN ÇÖZ": kayıtlıda oyun, kayıtsızda "Sen anlat" açılır
      const oyunVarD=!!(s.oyun&&(s.oyun.tur==='tablo'||(s.oyun.kayit&&s.oyun.kayit.length)));
      const sonBtn=son?(oyunVarD?'<div class="btnrow"><button class="btn ana bDersOyun">⚖️ Sen çöz</button></div>':'<div class="btnrow"><button class="btn ana bDersBitti">🧠 Sen çöz</button></div>'):'';
      // Cem 04.09 "formül kısmı çok küçük, aşağısı boş": formül satır satır ve büyük (";" ayrı satır, "=" soluk); boş alana
      // YOL HARİTASI: tüm adım başlıkları, geçilenler yeşil, buradasın kalın, son adım (hedef) altın + "bu adım niye var" cümlesi
      // Cem 04.09 "formüller birbirine karışıyor, matematik gibi gösterelim": her formül kendi kutusunda; toplama/çıkarma
      // ALT ALTA SÜTUN (sağa hizalı, çizgi, sonuç), bölme KESİR (pay/payda), çarpma satır içi. Rakam renkleri korunur.
      const renkli=t=>{ const n=norm(t); if(!n||!/\d/.test(n)) return esc(t); if(hedefDeger.has(n)) return '<span class="sSayi">'+esc(t)+'</span>'; if(kaynakDeger.has(n)) return '<span class="kSayi">'+esc(t)+'</span>'; return esc(t); };
      const notKisa=n=>String(n).replace(/^soruda verilen$/i,'verilen').replace(/^(\d+)\.\s*adımda bulduk$/i,'adım $1').replace(/^bizim bildiğimiz kural$/i,'kural').replace(/^bizim bilgimiz$/i,'kural');
      const terim=t=>{ const m=String(t).trim().match(/^(.*?)\s*\(([^()]*)\)\s*$/); return m?{deg:m[1].trim(),not:notKisa(m[2].trim())}:{deg:String(t).trim(),not:''}; };
      // parantez DIŞINDAKİ işleçlere göre böl (notlardaki "4. adımda" ve "TL/kg" karışmasın)
      const ustBol=(s0,ops)=>{ const out=[]; let d=0,cur=''; for(let i=0;i<s0.length;i++){ const ch=s0[i]; if(ch==='(') d++; else if(ch===')') d--; if(d===0&&ops.includes(ch)&&/\s/.test(s0[i-1]||'')&&/\s/.test(s0[i+1]||'')){ out.push(cur.trim()); out.push(ch); cur=''; continue; } cur+=ch; } out.push(cur.trim()); return out; };
      const ifade1=seg=>{ // tek ifade: a + b + c | x / y | p × q | düz
        let s0=String(seg).trim(); if(!s0) return ''; let etiket='';
        const em=s0.match(/^([A-ZÇĞİÖŞÜa-zçğıöşü][^:=+\/×()]{0,24}):\s+(.+)$/); if(em){ etiket='<span class="matEt">'+esc(em[1])+'</span>'; s0=em[2]; }
        const kes=ustBol(s0,'/÷'); if(kes.length===3){ const p=terim(kes[0]),q=terim(kes[2]); return etiket+'<span class="kesir"><span class="pay">'+ifade1(p.deg)+(p.not?' <i>'+esc(p.not)+'</i>':'')+'</span><span class="payda">'+ifade1(q.deg)+(q.not?' <i>'+esc(q.not)+'</i>':'')+'</span></span>'; }
        const tok=ustBol(s0,'+-'); if(tok.length>=3){ let h='<span class="sutun">'; for(let i=0;i<tok.length;i+=2){ const t=terim(tok[i]); h+='<span class="op">'+(i===0?'':esc(tok[i-1]))+'</span><span class="deg">'+renkli(t.deg)+'</span><span class="not">'+esc(t.not)+'</span>'; } return etiket+h+'</span>'; }
        const car=ustBol(s0,'×*x'); if(car.length>=3){ return etiket+car.filter((x,i)=>i%2===0).map(c=>{ const t=terim(c); return renkli(t.deg)+(t.not?' <i class="notI">'+esc(t.not)+'</i>':''); }).join(' <span class="op">×</span> '); }
        const t=terim(s0); return etiket+renkli(t.deg)+(t.not?' <i class="notI">'+esc(t.not)+'</i>':''); };
      const ifade=seg=>String(seg).split(/\s*(?:->|→)\s*/).filter(Boolean).map(ifade1).join('<span class="esit">→</span>');
      // 07.09 Cem: "Dahil değil: tazminat 25.000, yeniden yapılandırma 15.000" parçası ayrı blok — kalemler üstü çizili, tabloda da o adımda çizilir
      const haricSet=new Set();
      // 07.09: ";" yalnız PARANTEZ DIŞINDA formül ayırır — "Max(870.000 (3. adımda bulduk); 820.000 (soruda verilen))" ikiye bölünüyordu
      const noktaliBol=s0=>{ const out=[]; let d=0,cur=''; for(const ch of String(s0||'')){ if(ch==='(') d++; else if(ch===')') d=Math.max(0,d-1); if(ch===';'&&d===0){ out.push(cur); cur=''; continue; } cur+=ch; } out.push(cur); return out.map(x=>x.trim()); };
      const bloklar=noktaliBol(String(a.formul||'').replace(/\bGUD\b/g,'gerçeğe uygun değer')).filter(x=>x.trim()).map(f=>{
        const dm=f.match(/^\s*Dahil değil\s*:\s*(.+)$/i); if(dm){ const kalemler=dm[1].split(/\s*,\s*/).filter(Boolean); kalemler.forEach(kl=>{ [...kl.matchAll(/(?<![\d.,])\d{1,3}(?:\.\d{3})*(?:,\d+)?(?![\d.,]\d)/g)].forEach(m=>haricSet.add(norm(m[0]))); }); return '<div class="mat haric"><div class="matAd">Dahil değil (hesaba girmez)</div><div class="matSatir haricListe">'+kalemler.map(kl=>'<span class="haricKalem">'+esc(kl.replace(/\s*\(soruda verilen\)/gi,''))+'</span>').join('')+'</div></div>'; }
        const seg=f.split(/\s=\s/).map(x=>x.trim()).filter(Boolean); if(seg.length<2){ return '<div class="mat"><div class="matSatir">'+ifade(f)+'</div></div>'; }
        // ad: ilk parça sayı/işleç içermiyorsa formülün adıdır; içeriyorsa ("Q: 240.000 / 2.000 = 120") ifadedir
        const adMi=!/\d/.test(seg[0])&&!/[+\/×→]|->/.test(seg[0]); const ad=adMi?seg[0]:''; const orta=adMi?seg.slice(1,-1):seg.slice(0,-1); const son=seg[seg.length-1]; const sonT=terim(son);
        // 07.09 Cem (FIFO: "neyle çarpıyor anlaşılmıyor"): çarpımların toplamı (≥3 terim, terimde ×) üst üste dizilince okunmuyordu →
        // TERİM TABLOSU: her terim bir satır (genel ifade · sayılı ifade · = ara sonuç), altta Toplam. Eski çıktılar için; yeni üretimde kural (m) adımı böler.
        const sarSoy=x=>{ let s0=String(x).trim(); if(s0[0]==='('){ let d=0; for(let i=0;i<s0.length;i++){ if(s0[i]==='(') d++; else if(s0[i]===')'){ d--; if(d===0){ if(i===s0.length-1) return s0.slice(1,-1).trim(); break; } } } } return s0; };
        const cok=(()=>{ if(orta.length<2) return null; const parca=orta.map(o=>ustBol(String(o).trim(),'+-')); const n=parca[0].length; if(n<5||!parca.every(p=>p.length===n)) return null; if(!parca.some(p=>p.some((x,i)=>i%2===0&&/[×x*\/]/.test(x)))) return null; return parca; })();
        if(cok){ const n=cok[0].length, sonCol=cok.length-1; let rows=''; for(let i=0;i<n;i+=2){ rows+='<tr><td class="tOp">'+(i===0?'':esc(cok[0][i-1]))+'</td>'+cok.map((p,ci)=>{ const ic=sarSoy(p[i]); if(ci===sonCol){ const t=terim(ic); return '<td class="tDeg">'+renkli(t.deg)+'</td>'; } return '<td class="tIf">'+ifade1(ic)+'</td>'; }).join('')+'</tr>'; }
          return '<div class="mat">'+(ad?'<div class="matAd">'+esc(ad)+'</div>':'')+'<table class="terimT"><tbody>'+rows+'<tr class="tToplam"><td class="tOp">=</td><td colspan="'+sonCol+'">Toplam</td><td class="tDeg"><span class="matSonuc">'+renkli(sonT.deg)+'</span></td></tr></tbody></table></div>'; }
        return '<div class="mat">'+(ad?'<div class="matAd">'+esc(ad)+'</div>':'')+'<div class="matSatir">'+(orta.length?orta.map(ifade).join('<span class="esit">=</span>')+'<span class="esit">=</span>':'')+'<span class="matSonuc">'+renkli(sonT.deg)+(sonT.not?' <i class="notI">'+esc(sonT.not)+'</i>':'')+'</span></div></div>'; });
      fH=bloklar.join('');
      // "Dahil değil" kalemleri soldaki VERİLENLER tablosunda bu adımda üstü çizili; adım değişince kalkar
      tabloSar.querySelectorAll('td.haricH').forEach(td=>td.classList.remove('haricH'));
      haricSet.forEach(n=>{ (hucreDeger[n]||[]).forEach(k2=>{ const [r,c]=k2.split(',').map(Number); const td=tabloSar.querySelector('td[data-r="'+r+'"][data-c="'+c+'"]'); if(td&&!td.classList.contains('gizliH')) td.classList.add('haricH'); }); });
      // 06.09 Cem (kalıp-6, "anlamadım"): TEORİ adımında formül tahtası yok — kural KART olarak düz cümleyle çizilir; etiketler
      // ("(soruda verilen kural)", "(3. adımda bulduk)") ve ok işaretleri sökülür.
      const teoriAdimMi=!!((s.teori||(s.tablo&&s.tablo.basliklar&&s.tablo.basliklar[0]==='Adım')))&&!verilenAdimMi&&!a.giris;
      if(teoriAdimMi){ let kt=String(a.formul||'').replace(/\s*\((soruda verilen[^)]*|\d+\.\s*adımda bulduk|bizim bildiğimiz kural|bizim bilgimiz)\)/gi,'').replace(/\s*(->|→)\s*/g,' → ').replace(/\s{2,}/g,' ').trim(); const kp=kt.split(/\s=\s/); const ktAd=kp.length>1?kp[0]:''; const ktGovde=kp.length>1?kp.slice(1).join(' = '):kt; fH='<div class="kuralKart">'+(ktAd?'<div class="et">'+esc(ktAd)+'</div>':'')+'<p>'+esc(ktGovde)+'</p></div>'; }
      // 05.09 Cem "soru %20 vermiş, onu da belli etmeli": formülde 'soruda verilen' etiketli ama TABLODA OLMAYAN değerler
      // (oranlar, katsayılar) ayrı satırda gösterilir — aday bunların soru metninden geldiğini görür.
      const dısVer=[]; [...String(a.formul||'').matchAll(/([%\d.,]+(?:\s*(?:TL|kg|saat|adet))?)\s*\(soruda verilen\)/gi)].forEach(m=>{ const v=m[1].trim(); const n=norm(v.replace('%','')); if(v&&!hucreDeger[n]&&!dısVer.includes(v)) dısVer.push(v); });
      if(j>0&&dısVer.length&&!teoriAdimMi){ fH+='<div class="verilenSatir">Soruda verilen: '+dısVer.map(v=>'<span class="kSayi">'+esc(v)+'</span>').join(' · ')+'</div>'; }
      // 05.09 Cem "soru bize şunları vermiş yerine direkt soruyu yazsak": ADIM 1 = SORUNUN KENDİ METNİ, verilen rakamlar
      // mavi işaretli (kâğıtta altını çizmenin karşılığı); anlatımda yalnız "Dikkat" cümlesi kalır, tekrar anlatım kalkar.
      let anlatimH=esc(a.anlatim);
      // 06.09 tahmin geri bildirimi: öğrencinin tahmini anlatımın başına
      if(tahmin[j]&&!tahmin[j].atla){ anlatimH=(tahmin[j].karar!==undefined?('<div class="tahminSonuc '+(tahmin[j].dogru?'ok':'hata')+'">'+(tahmin[j].dogru?('✔ Doğru karar: bu ifade gerçekten <b>'+esc(tahmin[j].gercekKarar)+'</b>. Şimdi neden böyle olduğuna bak.'):('✖ Sen "<b>'+esc(tahmin[j].karar)+'</b>" dedin; bu ifade aslında <b>'+esc(tahmin[j].gercekKarar)+'</b>. Nerede saptığını aşağıda gör.'))+'</div>'):tahmin[j].teori?('<div class="tahminSonuc '+(tahmin[j].metin?'ok':'hata')+'">'+(tahmin[j].metin?('✍️ Senin cümlen: <b>'+esc(tahmin[j].metin)+'</b>. Nöbetçi\'ninkiyle karşılaştır:'):'Bir cümle yazmadın; Nöbetçi\'ninkini oku, sonra kendi cümlenle tekrar et.')+'</div>'):('<div class="tahminSonuc '+(tahmin[j].dogru?'ok':'hata')+'">'+(tahmin[j].dogru?('✔ Tahminin doğru: <b>'+esc(tahmin[j].cevap)+'</b>. Şimdi neden böyle olduğuna bak.'):('✖ Sen <b>'+esc(tahmin[j].cevap)+'</b> dedin, doğrusu <b>'+esc(tahmin[j].hedef)+'</b>. Nerede saptığını aşağıda gör.'))+'</div>'))+anlatimH; }
      // 07.09 Cem "çözümlü sorulara da": hesap sorusunun kişisel son adımı teşhis bloğuyla çizilir
      if(a.kisi&&a.th){ const th=a.th; const secH3=durum.cevap[i]; anlatimH='<div class="teshisK"><div class="et">Senin seçimin '+esc(secH3)+' — burada yanıldın</div>'+(th.yanilgi?'<p><b>Ne sanıyorsun:</b> '+esc(th.yanilgi)+'</p>':'')+(th.gercek?'<p><b>Aslında:</b> '+esc(th.gercek)+(th.paragraf?' <i>('+esc(th.paragraf)+')</i>':'')+'</p>':'')+(th.ayirt?'<p><b>Nereden anlarsın:</b> '+esc(th.ayirt)+'</p>':'')+'</div>'; }
      // 07.09 Ö56: şık adımı — karar rozeti (doğru ifade ✓ / YANLIŞ ifade ✗ + paragraf); öğrencinin SEÇTİĞİ şıksa yanılgı teşhisi
      // (Ö54: ne sanıyorsun → aslında → nereden anlarsın) + eleme sorusunda soru tipi uyarısı
      if(a.sik){ const dogruIf=!/^y/i.test(String(a.karar||'')); anlatimH='<div class="kararRozet '+(dogruIf?'dog':'yan')+'">'+esc(a.sik)+') '+(dogruIf?'doğru ifade ✓':'YANLIŞ ifade ✗')+(a.paragraf?' · '+esc(a.paragraf):'')+'</div>'+anlatimH;
        const secH2=durum.cevap[i]; const th=(s.teshis||{})[a.sik]; if(th&&secH2===a.sik&&secH2!==s.dogru){ const eleme=/yanlıştır|yanlış olan|değildir|söylenemez|olamaz|uygun değildir/i.test(String(s.soru||''));
          anlatimH+='<div class="teshisK"><div class="et">Senin seçimin '+esc(a.sik)+' — burada yanıldın</div>'+(th.yanilgi?'<p><b>Ne sanıyorsun:</b> '+esc(th.yanilgi)+'</p>':'')+(th.gercek?'<p><b>Aslında:</b> '+esc(th.gercek)+(th.paragraf?' <i>('+esc(th.paragraf)+')</i>':'')+'</p>':'')+(th.ayirt?'<p><b>Nereden anlarsın:</b> '+esc(th.ayirt)+'</p>':'')+(eleme&&dogruIf?'<p><b>Soru tipi:</b> soru YANLIŞ ifadeyi arıyor; sen doğru bir ifadeyi eledin. Eleme sorusunda beş cümlenin her birini tek tek sına.</p>':'')+'</div>'; } }
      // 06.09 KONU GİRİŞİ kartı (0. adım)
      // 06.09 Cem "3 yap": giriş kartı ÜÇ bölüm — nedir · "Sınavda böyle çıktı" (çapa = pencerenin gerçek çıkmış sorusu, CEVAPSIZ; Cem "somut örneği gerçek
      // örnekle versek") · nasıl sorulur. Uydurma "somut örnek" yalnız çapa yoksa; "Yöntemler" satırı kural kartına taşındı (giriş kartı formül vermez).
      // 07.09 Cem "birebir aynısını vermeye gerek yok": çıkmış soru metni ekranda YOK (çapa üreticide kalır). Yerine ölçülü SINAV KÜNYESİ (son N dönemde kaç kez,
      // hangi dönemler, biçim) + ANAHTAR KAVRAMLAR (FAZ S, ambar tanımı, kaynaklı). Uydurma "somut örnek" yalnız kavram yoksa.
      if(a.giris&&s.konuGiris){
        const kn=s.cikmis||{}; const dl=(kn.donemler||[]).map(String); const sd=(s.olcum&&s.olcum.sonDonem!=null)?s.olcum.sonDonem:null; const pen=s.olcum&&s.olcum.pencere;   // sıra PS'den gelir (yeniden eskiye; KGK'da tarih etiketi) const sd=(s.olcum&&s.olcum.sonDonem!=null)?s.olcum.sonDonem:null; const pen=s.olcum&&s.olcum.pencere;
        const tipAd=({hesap:'hesaplama',kayit:'kayıt',teori:'teori'})[s.tip]||'';
        // dönem listesi yalnız sayıyla tutarlıysa yazılır (pencere sayısı kök eşleşmesiyle, liste birebir etiketle ölçülüyor; "7 kez · 2025/3" yanıltır)
        // 07.09 Ö55(1): liste pencereyle ayrılır — "Son 7 dönemde 4 kez · son: 2026/2 · daha eski: 2020/1, 2019/3…"; pencere içi liste sayıdan
        // kısa olabilir (sayı kök eşleşmesi, liste birebir etiket), o yüzden yalnız EN YENİ pencere içi dönem yazılır, çelişki kalmaz
        const penD=new Set((kn.pencereDonemler||[]).map(String)); const ici=dl.filter(x=>penD.has(x)); const disi=dl.filter(x=>!penD.has(x));
        // 07.09 Cem: "4 kere sormuş diyor ama sayınca 6" — iki sayı iki ölçümdür: liste = etiketi birebir tutan bütün dönemler, pencere sayısı = son N dönemde yakın başlıklar. İkisi açıkça ayrı yazılır
        const listeH=dl.length?('<b>'+dl.length+'</b> dönemde soruldu ('+esc(dl.join(', '))+')'):'';   // 07.09 Cem: "7 dönem diyor ama 6 gösterip nokta nokta" — liste kesilmez, sayı kadar dönem yazılır
        const penH=(sd!=null&&pen)?('son '+pen+' dönemde yakın başlıklarla <b>'+sd+'</b> kez'):'';
        const kunye='<div class="et">Sınav künyesi</div><p>'+(listeH||penH?[listeH,penH].filter(Boolean).join(' · '):'Çıkmış künyesi ölçülmedi')+(tipAd?' · biçim: '+tipAd:'')+'</p>';
        const kv=((s.sade&&s.sade.kavramlar)||[]).filter(x=>x&&x.ad).slice(0,3);
        // uydurma "somut örnek" artık gösterilmez (Cem 07.09); kavram yoksa bölüm boş kalır, üretici FAZ S ile doldurur
        const kvH=kv.length?'<div class="et">Anahtar kavramlar</div><ul class="kavramL">'+kv.map(x=>'<li><b>'+esc(x.ad)+'</b>: '+esc(x.tanim||'')+(x.kaynak?' <i>('+esc(x.kaynak)+')</i>':'')+'</li>').join('')+'</ul>':'';
        // 07.09 Ö54(b): 0. adım = DERS (harita · dört terim · sınav deseni); panel zaten "nedir + örnek"i verdi, burada tekrar yok
        if(s.konuGiris.harita){ const tl=(s.konuGiris.terimler||[]).filter(x=>x&&x.ad); fH='<div class="girisK"><div class="et">Harita</div><p>'+esc(s.konuGiris.harita)+'</p>'+kunye+(tl.length?'<div class="et">Dört terim</div><ul class="kavramL">'+tl.map(x=>{ /* 06.10 (SGS oturumu bildirdi): "kim" etiketi ("kanun sabitler", "Tekdüzen hesap planı…") üretim isteminden muhasebe/hukuk dışı derslere de sızmış (SGS 8.153 terim: Türkçe, Matematik, İnkılap, Ekonomi, Maliye, YD). Yalnız muhasebe/denetim/hukuk/vergi derslerinde gösterilir; kaynak her derste kalır. Kök: kalip-parti-uret.ps1 istemi (sınav oturumunda). */ const xk=''; /* 07.11 Cem: kim etiketi ekrandan kaldirildi, olcum: 236 bulgunun 127'si terim notu */ return '<li><b>'+esc(x.ad)+'</b>: '+esc(x.tanim||'')+((xk||x.kaynak)?' <span class="terimKim">· '+[xk,x.kaynak].filter(Boolean).map(esc).join(' · ')+'</span>':'')+'</li>'; }).join('')+'</ul>':kvH)+(s.konuGiris.desen?'<div class="et">Sınav bunu nasıl sorar</div><p>'+esc(s.konuGiris.desen)+'</p>':'')+'</div>'; anlatimH=''; }
        else { fH='<div class="girisK"><div class="et">Bu konu nedir?</div><p>'+esc(s.konuGiris.nedir)+'</p>'+kunye+kvH+'<div class="et">Sınavda nasıl sorulur?</div><p>'+esc(s.konuGiris.sinavda)+'</p></div>'; anlatimH=''; }
        // 28.10 NÖBETÇİ KISA (Cem "önce püf noktası + cevap, ilk kart ~60 kelime, harita/künye/terimler 'Konuyu tanı' altına" + "gizle, isteyen açsın"):
        //   ÖLÇÜLDÜ 28.10 telefonda örnek soru: ilk kart 238 kelime, 6 adım ≈690 kelime, 7 kartın 6'sı içte kaydırma. Rakip kalıbı (UWorld/Khan/Photomath):
        //   önce sonuç + tek cümle, ayrıntı istenince. Sade kipte ilk kart = Cevap + Püf noktası; eski giriş (harita · künye · terimler · desen)
        //   SİLİNMEDİ, "📌 Konuyu tanı" ile aynı kartta açılır. Ayrıntılı görünüm eski düzende.
        if(document.documentElement.hasAttribute('data-sade')){ const dS=s.dogru; const sm=String((s.siklar&&s.siklar[dS])||'').replace(/\s+/g,' ').trim(); const thD2=(s.teshis||{})[dS]; const hap=String(s.hap||'').trim();
          const puf=(hap&&hap.length<=220?hap:'')||(thD2&&thD2.gercek)||(s.sade&&s.sade.dogru)||'';
          fH='<div class="pufK"><div class="et">🎯 Cevap</div><p class="pufCevap"><b>'+esc(dS)+') '+esc(sm.length>90?sm.slice(0,88)+'…':sm)+'</b></p>'+(puf?'<div class="et">💡 Püf noktası</div><p>'+esc(puf)+'</p>':'')+'</div><details class="konuTani"><summary>📌 Konuyu tanı</summary>'+fH+'</details>'; } }
      if(verilenAdimMi&&!a.giris){
        const soruH=esc(s.soru).replace(/(?<![\d.,])\d{1,3}(?:\.\d{3})*(?:,\d+)?(?:\s*(?:TL|₺|kg|adet|saat|gün|yıl|%))?(?![\d.,])/g,m=>'<span class="kSayi">'+m+'</span>');
        fH='<div class="soruIsaret"><div class="et">Soru, verilenler işaretli</div>'+soruH+'</div>';
        // 28.10 NÖBETÇİ KISA: soruyu az önce okudu → sade kipte soru metni "📝 Soruyu göster" ile açılır; verilenler listesi görünür kalır
        if(document.documentElement.hasAttribute('data-sade')) fH='<details class="soruGoster"><summary>📝 Soruyu göster (verilenler işaretli)</summary>'+fH+'</details>';
        // 06.09: VERİLENLERİ TANI — her verilen ad · değer · tek cümle anlam (hiç bilmeyene ders burada başlar)
        if(s.verilenler&&s.verilenler.length){ fH+='<ul class="verilenListe">'+s.verilenler.map(v=>'<li><b>'+esc(v.deger)+'</b> · '+esc(v.ad)+(v.anlam?'<i> — '+esc(v.anlam)+'</i>':'')+'</li>').join('')+'</ul>'; }
        const dk=String(a.anlatim||'').match(/((?:Dikkat|Not|Önemli)[^.!?]*[.!?])/i)||String(a.anlatim||'').match(/([^.!?]*(?:anahtar|belirleyici|yöntem)[^.!?]*[.!?])/i);
        anlatimH=esc(dk?dk[1].trim():String(a.anlatim||'').split(/(?<=[.!?])\s+/).slice(-1)[0]);
      }
      // hedef = "Sonuç" adımı; son adım "Yanlış yol / en sık hata" ise ondan önceki sonuç adımıdır
      let hedefIdx=s.adimlar.length-1; for(let q=s.adimlar.length-1;q>=0;q--){ const b=adimBaslik(s.adimlar[q]); if(!/^(yanlış|en sık hata|tuzak|senin seçimin|takıldığın yer|ters durum|kapanış)/i.test(b)){ hedefIdx=q; break; } }
      // 07.09 Cem ekranı: hedef "654 KARŞILIK GİDERLERİ (BORÇ)" yazıyordu — sonuçtan sonra gelen yevmiye adımı hedef sanılmıştı. Hedef = çözüm
      // tablosunun SONUÇ satırını (son satır) dolduran adım; yoksa yukarıdaki geri düşüş
      if(s.tablo&&s.tablo.satirlar&&s.tablo.satirlar.length&&!(s.teori)){ const sonR=s.tablo.satirlar.length-1; for(let q=s.adimlar.length-1;q>=0;q--){ if((s.adimlar[q].doldur||[]).some(p=>p[0]===sonR)){ hedefIdx=q; break; } } }
      const sonBas=adimBaslik(s.adimlar[hedefIdx]); const sonrakiBas=(j+1<s.adimlar.length)?adimBaslik(s.adimlar[j+1]):'';
      // Cem 04.09 "yol haritası ekranı kaplıyor": tek satır — numaralı noktalar (geçilen yeşil, buradasın kalın, hedef altın bayrak),
      // yalnız bulunduğun adımın adı yazılı; başlıklar üstüne gelince görünür. Kartın altına yaslanır.
      const yolH='<div class="yol"><div class="yolCip">'+s.adimlar.map((x,q)=>'<span class="yc '+(q<j?'gecti':(q===j?'simdi':(q===hedefIdx?'hedef':'')))+'" title="'+esc(adimBaslik(x))+'">'+(q===hedefIdx&&q!==j?'🏁':(q+1))+'</span>').join('<span class="ycb"></span>')+'<span class="yolAd">'+esc(adimBaslik(a))+'</span></div>'
        +(a.giris&&document.documentElement.hasAttribute('data-sade')?'<div class="neden">Önce cevap ve püf noktası. Sonraki adımlar bu cevaba nasıl varıldığını gösterir; hedef <b>'+esc(sonBas)+'</b>.</div>'
          :a.giris?('<div class="neden">'+(((s.teori||(s.tablo&&s.tablo.basliklar&&s.tablo.basliklar[0]==='Adım')))
            ?'Önce konunun haritası: nedir, sınav nasıl sorar. Sonra kural, sonra şıklar kuralla tek tek sınanır; en sonda senin seçimin.'   // 07.09 Ö55(2): teori cümlesi (hesap kalıbı "verilenler, hesap, ters durum" teori soruda anlamsızdı)
            :'Önce konunun haritası: nedir, sınav ne sorar, hangi yöntem ne zaman. Sonra sorunun verilenleri, sonra hesap; hedef <b>'+esc(sonBas)+'</b>.')+'</div>')
          :(verilenAdimMi&&s.verilenler&&s.verilenler.length)?'<div class="neden">Önce elimizdekileri tanıyoruz: <b>'+s.verilenler.length+' verilen</b>. Hesap bloğundaki her satır bunlardan kurulacak; hedef <b>'+esc(sonBas)+'</b>.</div>'
          :son?'<div class="neden">Hedefe ulaştık: <b>'+esc(sonBas)+'</b>. Şimdi aynı yolu sen yürü.</div>'
          :(j>=hedefIdx?'<div class="neden">Hedef bulundu (<b>'+esc(sonBas)+'</b>). '+(a.kisi?'Bu adım <b>senin seçtiğin şıkkın</b> neden yanlış olduğunu gösterir.':'Bu adım, adayların en sık düştüğü yanlış yolu gösterir.')+'</div>'
          :(j+1===hedefIdx?'<div class="neden">Bu adım niye var? Burada '+dersDili(s).bulgu+' doğrudan hedefe götürür: sıradaki adım <b>'+esc(sonBas)+'</b>.</div>'
          :'<div class="neden">Bu adım niye var? Burada '+dersDili(s).bulgu+' sıradaki adımda (<b>'+esc(sonrakiBas)+'</b>) kullanılacak; hedef <b>'+esc(sonBas)+'</b>.</div>')))+'</div>';
      serit.innerHTML='<div class="adimK'+(son?' sonAdim':'')+(yon<0?' geri':'')+'"><div class="say"><span>ADIM '+(j+1)+' / '+s.adimlar.length+'</span><span class="baslik">'+esc(adimBaslik(a))+'</span></div><code class="mat0">'+fH+'</code><p>'+anlatimH+'</p>'+yolH+sonBtn+'</div>';
      // Cem 04.09 "numaralara basarak sayfa değiştirsek": yol haritası yuvarlakları tıklanınca o adıma gider
      serit.querySelectorAll('.yc').forEach((el,q)=>el.addEventListener('click',()=>adimGit(q-adimNo)));
      // 28.10 NÖBETÇİ SAYACI (Cem "sayaç ekle"): açılış (bDers) · sona ulaşma · saklı bölüm açma — kısaltma işe yaradı mı ~10.11 ölçülecek
      if(son&&!ders.__sonSay){ ders.__sonSay=1; try{ gcOlay('nobetci/son','Nöbetçi anlatımı sona ulaştı ('+s.adimlar.length+' adım)'); }catch(e){} }
      serit.querySelectorAll('details.konuTani,details.soruGoster').forEach(dt=>dt.addEventListener('toggle',()=>{ if(dt.open){ try{ gcOlay('nobetci/'+(dt.classList.contains('konuTani')?'konu-tani':'soru-goster'),'Nöbetçi: '+(dt.classList.contains('konuTani')?'Konuyu tanı':'Soruyu göster')+' açıldı'); }catch(e){} } }));
      const bo=serit.querySelector('.bDersOyun'); if(bo){ bo.addEventListener('click',()=>{ const ikizden=ders.classList.contains('ikizden'); ders.classList.remove('acik'); if(ikizden) return; oyunKur(); oyun.classList.add('acik'); }); }
      const bb=serit.querySelector('.bDersBitti'); if(bb){ bb.addEventListener('click',()=>{ ders.classList.remove('acik'); const cA=k.querySelector('.cAnlat'); if(cA){ if(cA.offsetParent===null){ const bd=k.querySelector('.bDaha'); if(bd) bd.click(); } cA.click(); const ta=k.querySelector('.anlatK'); if(ta) setTimeout(()=>ta.focus(),200); } }); }
      // tablo: bu adimin hucreleri acilir ve yanar; onceki adimlarda acilanlar acik kalir
      tabloSar.querySelectorAll('td.vurgu,td.kaynakH').forEach(td=>{ td.classList.remove('vurgu'); td.classList.remove('kaynakH'); }); tabloSar.querySelectorAll('tr.kayit.vurguS').forEach(tr=>tr.classList.remove('vurguS'));
      // 06.09 Cem "5'ten 3'e dönünce 5'in cevabı kalıyor": açık hücre kümesi her adımda 0..j'den YENİDEN kurulur; geri gidince sonraki adımların hücresi tekrar kapanır
      acilan.clear(); for(let q=0;q<=j;q++){ (s.adimlar[q].doldur||[]).forEach(p=>acilan.add(p[0]+','+p[1])); }
      kaynakH.forEach(k=>acilan.add(k));   // formülde kullanılan hücre görünür olmalı
      if(son&&s.tablo){ s.tablo.satirlar.forEach((st,r)=>st.forEach((c,ci)=>{ if(ci>0) acilan.add(r+','+ci); })); }
      tabloSar.querySelectorAll('td[data-r]').forEach(td=>{ const key=td.dataset.r+','+td.dataset.c; if(acilan.has(key)){ if(td.classList.contains('gizliH')){ td.classList.remove('gizliH'); td.classList.add('acildi'); } } else if(td.classList.contains('acildi')){ td.classList.add('gizliH'); td.classList.remove('acildi'); } });
      (a.doldur||[]).forEach(p=>{ const td=tabloSar.querySelector('td[data-r="'+p[0]+'"][data-c="'+p[1]+'"]'); if(td) td.classList.add('vurgu'); });
      // 05.09 Cem "%80 çıktığını o rakamı tabloya doldurduğumuzu göstersek": sonuç formülden tablodaki hücreye UÇAR
      // 05.09 Cem "bir anda çözümler geliyor, sırayla çözüyor gibi yapsa": adımda birden çok hesap varsa formül kutuları
      // SIRAYLA belirir (900 ms arayla), her kutunun sonucu belirince kendi hücresine uçar; hücre uçuş bitene dek boş kalır.
      if(yon>=0&&j>0&&!verilenAdimMi&&!a.giris){
        const mats=[...serit.querySelectorAll('.mat')]; const hedefler=(a.doldur||[]).map(p=>tabloSar.querySelector('td[data-r="'+p[0]+'"][data-c="'+p[1]+'"]')).filter(Boolean);
        const cokKutu=mats.length>1; const adimBu=j;
        hedefler.forEach(td=>td.classList.add('bekliyor'));
        mats.forEach((m,q)=>{ if(q>0&&cokKutu){ m.classList.add('gizliMat'); } });
        hedefler.forEach((td,pi)=>{ const kaynakM=mats[Math.min(pi,Math.max(0,mats.length-1))]; const gecikme=cokKutu?pi*900:pi*120;
          setTimeout(()=>{ if(adimNo!==adimBu||!document.body.contains(td)){ td.classList.remove('bekliyor'); return; }
            if(kaynakM){ kaynakM.classList.remove('gizliMat'); kaynakM.classList.add('geldi'); }
            const kaynakEl=kaynakM?kaynakM.querySelector('.matSonuc'):null; const from=kaynakEl?kaynakEl.getBoundingClientRect():null, to=td.getBoundingClientRect();
            if(!from||!from.width||!to.width){ td.classList.remove('bekliyor'); td.classList.add('indi'); setTimeout(()=>td.classList.remove('indi'),700); return; }
            const u=document.createElement('div'); u.className='ucan'; u.textContent=td.textContent.trim()||kaynakEl.textContent.trim(); document.body.appendChild(u); u.style.left=from.left+'px'; u.style.top=from.top+'px';
            requestAnimationFrame(()=>{ u.style.transform='translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scale(.85)'; u.style.opacity='0.15'; });
            setTimeout(()=>{ u.remove(); td.classList.remove('bekliyor'); td.classList.add('indi'); setTimeout(()=>td.classList.remove('indi'),700); },650); }, gecikme); });
        // hedefi olmayan fazladan kutular da sırayla gelsin
        mats.forEach((m,q)=>{ if(q>=hedefler.length&&m.classList.contains('gizliMat')){ setTimeout(()=>{ if(adimNo===adimBu){ m.classList.remove('gizliMat'); m.classList.add('geldi'); } }, q*900); } });
      }
      kaynakH.forEach(k=>{ const [r,c]=k.split(','); const td=tabloSar.querySelector('td[data-r="'+r+'"][data-c="'+c+'"]'); if(td) td.classList.add('kaynakH'); });
      // 06.09: VERİLENLER bloğu Adım 1'den sonra katlanır; bu adımın formülünde kullanılan verilen satırı açık kalır (mavi), başlık tıklanınca hepsi açılır
      tabloSar.querySelectorAll('tr.vblok').forEach(tr=>{ const td=tr.querySelector('td[data-r]'); const key=td?td.dataset.r+','+td.dataset.c:''; tr.classList.toggle('katli', j>0 && !kaynakH.has(key) && !hedef.has(key)); });
      let lej=tabloSar.querySelector('.lejant'); if(!lej){ lej=document.createElement('div'); lej.className='lejant'; tabloSar.appendChild(lej); }
      lej.innerHTML=kaynakH.size?'<i class="m"></i>nereden geldi <i class="a"></i>bu adımda bulundu':(hedef.size?'<i class="a"></i>bu adımda bulundu':''); lej.style.display=lej.innerHTML?'block':'none';
      // kayit satirlari: adimda anilan hesap kodu (uc hane; "100.000" icindeki 100 sayilmaz)
      const kodOf=x=>new Set([...(String(x.formul)+' '+String(x.anlatim)).matchAll(/(?<![\d.,])(\d{3})(?![\d.,]|\s*(?:TL|%|adet|gün|yıl|ay))/g)].map(m=>m[1]));
      const kodlar=kodOf(a);
      // gösterilen kayıt satırları da 0..j'den yeniden kurulur (geri gidince sonraki adımın satırı gizlenir)
      gosterilen.clear(); for(let q=0;q<=j;q++){ kodOf(s.adimlar[q]).forEach(c=>gosterilen.add(c)); }
      tabloSar.querySelectorAll('tr.kayit[data-kod]').forEach(tr=>{ const k2=tr.dataset.kod; const an=k2&&kodlar.has(k2); if(son){ gosterilen.add(k2); } tr.classList.toggle('goster',gosterilen.has(k2)); tr.classList.toggle('vurguS',!!an); });
      tabloSar.querySelectorAll('tr.ara').forEach(ara=>{ const gi=ara.dataset.grp; ara.classList.toggle('goster',[...tabloSar.querySelectorAll('tr.kayit[data-kod][data-grp="'+gi+'"]')].some(tr=>tr.classList.contains('goster'))); });
      adimBar.querySelectorAll('i').forEach(n=>{ const q=parseInt(n.dataset.j); n.classList.toggle('simdi',q===j); n.classList.toggle('gecti',q<j); });
      // 28.10 (Cem "kimse sitede kitlenmesin"; kilit sınavında bulundu): son adımda "Bitti ✓" PASİFTİ - dokununca hiçbir şey
      //   olmuyordu (kitlendi hissi). Artık basılabilir ve Nöbetçi'yi kapatır (aşağıdaki bSonra dinleyicisi).
      bOnce.disabled=(j===0); bSonra.disabled=false; bSonra.textContent=son?'Bitti ✓':'İleri ▶';
      const vurgu=tabloSar.querySelector('td.vurgu, tr.vurguS'); if(vurgu) vurgu.scrollIntoView({block:'nearest',behavior:'smooth'});
    }
    const adimGit=d=>{ const cur=s.adimlar[adimNo]; if(d>0&&cur&&tahminGerek(cur,adimNo,adimNo===s.adimlar.length-1)&&serit.querySelector('.tahminK')){ tahmin[adimNo]={atla:true}; adimGoster(adimNo,1); return; }   // 06.09: tahmin ekranında ileri = "göster"
      const j=Math.min(s.adimlar.length-1,Math.max(0,adimNo+d)); if(j===adimNo) return; adimGoster(j,d); };
    bOnce.addEventListener('click',()=>adimGit(-1)); bSonra.addEventListener('click',()=>{ if(adimNo>=s.adimlar.length-1&&!serit.querySelector('.tahminK')){ ders.classList.remove('acik'); return; } adimGit(1); });
    // fare tekerlegi, klavye oklari, parmakla yatay kaydirma (sola = ileri)
    let tekerKilit=0; serit.addEventListener('wheel',e=>{ e.preventDefault(); const t=Date.now(); if(t-tekerKilit<350) return; tekerKilit=t; adimGit((e.deltaY||e.deltaX)>0?1:-1); },{passive:false});
    let sx=null; serit.addEventListener('pointerdown',e=>{ sx=e.clientX; }); serit.addEventListener('pointerup',e=>{ if(sx===null) return; const dx=e.clientX-sx; sx=null; if(Math.abs(dx)>50) adimGit(dx<0?1:-1); });
    document.addEventListener('keydown',e=>{ if(!ders.classList.contains('acik')) return; if(e.key==='ArrowRight'||e.key===' '){ e.preventDefault(); adimGit(1); } if(e.key==='ArrowLeft'){ e.preventDefault(); adimGit(-1); } if(e.key==='Escape'){ ders.classList.remove('acik'); } });
    bDers.addEventListener('click',()=>{ dersKur(); ders.classList.add('acik'); try{ gcOlay('nobetci/ac','Nöbetçi anlatsın açıldı'); }catch(e){} });
    ders.querySelector('.bDersKapat').addEventListener('click',()=>ders.classList.remove('acik'));
  }
}
SORULAR.forEach((s,i)=>kartKur(s,i));
// --- son kart
const son=document.createElement('section'); son.className='kart son';
son.innerHTML='<div class="ust"><span>Nöbet bitti</span>'+noktalar(-1)+'<span>&nbsp;</span></div><div class="govde son" style="display:flex;flex-direction:column;justify-content:center"><div id="sonSkor"></div></div>';
akis.appendChild(son);
window.__kasaEkle=function(yeni,devam){ try{
  const hepsi=KASA_BEKLEYEN.splice(0).concat(yeni||[]), R=window.__siraSira, bas=SORULAR.length;
  const sirali=R?hepsi.map((s,i)=>({s,i})).sort((a,b)=>(R(a.s)-R(b.s))||(a.i-b.i)).map(x=>x.s):hepsi;
  sirali.forEach(s=>{ SORULAR.push(s); kartKur(s,SORULAR.length-1); });
  akis.querySelectorAll(':scope > .kart').forEach(k=>{ if(+k.dataset.i>=bas) k.querySelectorAll('.skorCip,.kutuCip').forEach(b=>b.addEventListener('click',kutuEkraniAc)); });
  window.__KASA_DEVAM=!!devam; skorCiz(); sayacTazele();   /* 11.10: setli yüklemede __kasaEkle(yeni, devam) — kalan varsa akış açık kalır */
  try{ document.dispatchEvent(new CustomEvent('tetikte-kasa-ekle',{detail:{bas:bas,adet:sirali.length}})); }catch(e){}
}catch(e){ window.__KASA_DEVAM=false; try{ sayacTazele(); }catch(x){} } };
document.querySelectorAll('.skorCip,.kutuCip').forEach(b=>b.addEventListener('click',kutuEkraniAc)); skorCiz();
if(!durum.t0) durum.t0={}; durum.t0[0]=Date.now();   // ilk kart: süre sayfa açılınca başlar
akis.addEventListener('scroll',()=>{ const i=Math.round(akis.scrollTop/akis.clientHeight); document.querySelectorAll('.noktalar i.simdi').forEach(n=>n.classList.remove('simdi')); document.querySelectorAll(i>=SORULAR.length?'.noktalar i[data-j="son"]':'.noktalar i[data-j="'+i+'"]').forEach(n=>n.classList.add('simdi'));
  if(i<SORULAR.length&&durum.cevap[i]===undefined&&!durum.t0[i]) durum.t0[i]=Date.now();   // 06.09: karta gelince süre başlar
  window.__AKIS_T=Date.now(); if(i>0&&i%SET===0&&i<SORULAR.length) setOzet(i/SET-1);   /* 10.10: yeni setin ilk kartına gelince biten setin özeti */
  if(window.__KASA_DEVAM&&window.__kasaSonraki&&i>=SORULAR.length-10) window.__kasaSonraki();   /* 11.10: son 10 karta gelince sıradaki 20 arkadan iner */
  if(i>=SORULAR.length&&window.__KASA_DEVAM){ document.getElementById('sonSkor').innerHTML='<p style="color:var(--dim)">Kalan sorular geliyor…</p>'; return; }   /* 07.10 parça yükleme */
  /* 10.10: son kart da bankanın toplamını yazmaz; çözdüğü soru üzerinden (durum.ok) sayar. */
  if(i>=SORULAR.length&&SORULAR.length&&!VITRIN&&!/\/vitrin\//.test(location.pathname)) setOzet(Math.floor((SORULAR.length-1)/SET));   /* 27.12: konunun/dersin son setinde rapor hiç çıkmıyor, sonuç hesaba yazılmıyordu */ if(i>=SORULAR.length){ const okL=Object.values(durum.ok), c=okL.length, dg=okL.filter(Boolean).length, bl=Object.keys(durum.ok).filter(j=>durum.ok[j]===false&&durum.cevap[j]==='').length; document.getElementById('sonSkor').innerHTML='<div class="buyuk">'+dg+' / '+c+'</div><div style="color:var(--dim);font-size:.85em">çözdüğün sorularda doğru</div><div class="seri">🔥 Denk serisi: '+durum.seri+'</div><p style="color:var(--dim);font-size:.9em">'+((c-dg)?(c-dg)+' soru kutuya girdi ('+((c-dg-bl)?(c-dg-bl)+' yanlış':'')+((c-dg-bl)&&bl?', ':'')+(bl?bl+' boş':'')+'), yarın yeniden gelir.':(c?'Hepsini doğru bildin; tekrar kutusuna yeni soru girmedi.':'Bu açılışta henüz soru çözmedin.'))+'</p><div class="skorBuyuk" style="font-size:2.2em">🎯 Hazırlık %'+skorHesapla().toplam+'</div><button class="btn mavi" onclick="kutuEkraniAc()">📥 Yanlış kutusu ('+KUTU.kutu.length+')</button><div class="paylas">Tetikte · Kaydır-Çöz<br><b>'+dg+'/'+c+' doğru · seri '+durum.seri+'</b><br><span style="color:var(--dim)">Yanlışını böyle öğrenirsin.</span></div><button class="btn ana" onclick="akis.scrollTo({top:0,behavior:\'smooth\'})">Baştan ▲</button>'; } });
document.addEventListener('keydown',e=>{ if(e.key==='ArrowDown'||e.key==='PageDown'){ akis.scrollBy({top:akis.clientHeight,behavior:'smooth'}); } if(e.key==='ArrowUp'||e.key==='PageUp'){ akis.scrollBy({top:-akis.clientHeight,behavior:'smooth'}); } });
/* 16.12: bilgisayarda sağ kenar ▲▼ (yalnız fareli geniş ekranda görünür; CSS .akisOk) */
(function(){ const o=document.createElement('div'); o.className='akisOk'; o.innerHTML='<button type="button" aria-label="Önceki soru" title="Önceki soru (klavye ↑)">▲<small>Önceki</small></button><button type="button" class="akisSon" aria-label="Sonraki soru" title="Sonraki soru (klavye ↓)">▼<small>Sonraki<br>soru</small></button>'; document.body.appendChild(o);
  const y=o.children[0], a=o.children[1], git=d=>{ const h=akis.clientHeight||1, t=Math.max(0,Math.min(akis.children.length-1,Math.round(akis.scrollTop/h)+d)); akis.scrollBy({top:d*h,behavior:'smooth'}); setTimeout(()=>{ if(Math.abs(akis.scrollTop-t*h)>4) akis.scrollTo({top:t*h,behavior:'instant'}); },700); }; y.addEventListener('click',()=>git(-1)); a.addEventListener('click',()=>git(1));
  const d=()=>{ const i=Math.round(akis.scrollTop/(akis.clientHeight||1)); y.disabled=i<=0; a.disabled=i>=akis.children.length-1; }; akis.addEventListener('scroll',d,{passive:true}); setTimeout(d,300); d(); })();
/* 09.09 derin bağlantı (ana sayfa kartı → günün sorusu): #s=<sıra> kartını açar; yoksa baştan. */
window.addEventListener('load',function(){ try{ var m=location.hash.match(/#s=(\d+)/); var a=document.getElementById('akis'); if(!a) return;
  /* ?tek=1: hedef kart işaretlenir, gerisi CSS ile gizli. Sıra yoksa/aralık dışıysa ilk kart - boş çerçeve kalmaz. */
  if(TEK){ var n=(m&&a.children[+m[1]])?+m[1]:0; if(a.children[n]) a.children[n].classList.add('tekKart'); a.scrollTop=0; return; }
  if(m&&a.children[+m[1]]) a.scrollTo({top:a.children[+m[1]].offsetTop,behavior:'instant'});
  var ic=location.hash.match(/&incele=([A-E]|bos|yok)\b/); if(ic&&m&&a.children[+m[1]]&&a.children[+m[1]].__incele) a.children[+m[1]].__incele(ic[1]); }catch(e){} });
</script></body></html>
'@
$html=$html.Replace('__JSON__',$json)
$out=Join-Path $kok "sql-yerel\$Cikti"
# ⛔ 12.09: BULUT KOSUSU #1 BURADA DUSTU.
#    "Could not find a part of the path ...\sql-yerel\KAYDIR-COZ-plan-bulut-sinav.html"
#    sql-yerel/ .gitignore'da; Actions checkout'unda o klasor YOK ve WriteAllText
#    klasor acmaz. Uretim bitmis, 8 soru uretilmis, 3'u kapilari gecmis, bedel
#    2,88 USD odenmisti - kosu yalnizca son cizim adiminda kirmizi dondu.
#    (Sonuc kaybolmadi: akistaki 'Sonucu ambara yaz' adimi if: always() ile korumali.)
New-Item -ItemType Directory -Force (Split-Path $out -Parent) | Out-Null
[IO.File]::WriteAllText($out,$html,[Text.UTF8Encoding]::new($false))
# ⚠ Yerel yedek kopyasi: C:\TETIKTE-YEDEK Cem'in makinesine ait, bulut runner'inda
#   YOK. Kopyalanamamasi urunu etkilemez - bu bir KOLAYLIK, kapi degil. O yuzden
#   sessizce degil, SEBEBINI SOYLEYEREK gecilir (kor kalma kurali).
try{
  $y="C:\TETIKTE-YEDEK\kaydir-coz-$(Get-Date -Format yyyyMMdd)"
  New-Item -ItemType Directory -Force $y -ErrorAction Stop | Out-Null
  Copy-Item $out $y -Force -ErrorAction Stop
}catch{ Write-Host "  not: yerel yedek kopyasi alinamadi ($($_.Exception.Message.Split([char]10)[0])) - urun etkilenmez" -ForegroundColor DarkGray }
AmbarKaydet
"yazildi: $out ($([math]::Round((Get-Item $out).Length/1024)) KB) · soru $($sorular.Count)"
# 07.09 ÖZ-SINAV (Cem "bundan sonra engelleyebilecek miyiz?"): her HESAP sorusunda en az bir adım tahmin ekranı açabilmeli (tutar sütunu
# sayısal, ≤24 kr). Açamıyorsa sebebiyle burada yazılır; sessiz atlama yok (4. katman: kapı neden düştüğünü söyler).
$tahminYok=@()
foreach($sq in $sorular){ if(-not $sq.tablo -or $sq.teori){ continue }
  $sat=@($sq.tablo.satirlar); $var=$false; $sebep=@()
  foreach($ad in @($sq.adimlar)){ $dl=@($ad.doldur); if(-not $dl.Count){ continue }; $p=$null; foreach($c in $dl){ if(@($c).Count -ge 2 -and [int]@($c)[1] -gt 0){ $p=@($c); break } }; if(-not $p){ $sebep+='yalnız kalem sütunu'; continue }
    if([int]$p[0] -ge $sat.Count){ $sebep+="satır $($p[0]) tabloda yok"; continue }; $hc="$(@($sat[[int]$p[0]])[[int]$p[1]])"; $rak=($hc -replace '\D','')
    if($hc -match '\d' -and $hc.Trim().Length -le 24 -and $rak.Length -ge 2){ $var=$true; break } else { $sebep+="hücre '$hc' sayı değil ya da uzun" } }
  if(-not $var){ $tahminYok+="$($sq.id) ($((@($sebep | Select-Object -Unique)) -join '; '))" } }
# ⛔ 12.09 — BU BLOK RAPORDUR, ÜRÜN DEĞİL: hiçbir koşulda yayını öldürmez.
#   İlk yazışımda iki kusur birdendi ve ikisi de ölçüldü:
#     1) `@($script:DOLDUR_SAYISIZ)` — K3 TUZAĞI. `@(...)` bir List[object] üzerinde
#        ArgumentException ("Bağımsız değişken türleri eşleşmiyor") atar. Ölçüldü:
#        `@($L)` çöküyor · `$L | Group-Object` geçiyor · `$L.ToArray()` geçiyor.
#        ⚠ Tuzak nöbetçisi bunu YAKALAMADI: K3 kuralı `$script:` önekli adı tanımıyor.
#     2) Sayfa BAŞARIYLA yazıldıktan SONRA patlıyordu, ama motor/kaydir-yayin.ps1:20'de
#        `2>&1` + $ErrorActionPreference='Stop' olduğu için çocuğun stderr'e yazdığı bu
#        satır bütün yayını öldürdü (12.09 koşu 34718311164: Borçlar/Denetim/Ekonomi
#        basıldı, Finansal Muhasebe'de düştü). Bir RAPOR satırı üretimi durduramamalı.
#   Bu yüzden: ToArray() + try/catch. Rapor kendi içinde bile çökse iş sürer.
try{
  if($script:DOLDUR_SAYISIZ.Count){
    $ozet=$script:DOLDUR_SAYISIZ.ToArray() | Group-Object { ("$_" -split ':')[0] } | ForEach-Object { "$($_.Name) ($($_.Count) hücre)" }
    Write-Host "DOLDUR SAYISIZ HÜCRE ($($script:DOLDUR_SAYISIZ.Count) hücre / $(@($ozet).Count) soru): $($ozet -join ' · ') — koordinat yerine metin yazılmış; hücre metin olarak bırakıldı, sayfa basıldı. Üreticide kapı gerekiyor." -ForegroundColor Yellow
  } else { Write-Host "DOLDUR: her hücre koordinat (sayı)" -ForegroundColor DarkGreen }
}catch{ Write-Host "DOLDUR raporu yazılamadı ($($_.Exception.Message)) - ürün etkilenmez" -ForegroundColor DarkGray }
try{   # 31.10 şık karnesi: rapor satırı, ürünü durdurmaz (DOLDUR raporuyla aynı ilke). Günlüğe yalnız kimlik ve sayı.
  if($script:SIK_CELISKI.Count){ Write-Host "ŞIK KARNESİ: $($script:SIK_CELISKI.Count) soruda adım kararı anahtarla çelişti, etiket anahtara göre basıldı: $($script:SIK_CELISKI.ToArray() -join ' · ')" -ForegroundColor Yellow } else { Write-Host "ŞIK KARNESİ: karar ile anahtar çelişen soru 0" -ForegroundColor DarkGreen }
  if($script:SIK_BELIRSIZ.Count){ Write-Host "ŞIK KARNESİ NOT: $($script:SIK_BELIRSIZ.Count) soruda kök yönü belirsiz (aykırı/yasak, iki yönlü, öncül, sayma) — karar alanı aynen kullanıldı" -ForegroundColor DarkYellow }
}catch{ Write-Host "ŞIK KARNESİ raporu yazılamadı ($($_.Exception.Message)) - ürün etkilenmez" -ForegroundColor DarkGray }
if($tahminYok.Count){ Write-Host "ÖZ-SINAV TAHMİN YOK ($($tahminYok.Count) hesap sorusunda 'Önce sen dene' açılamaz): $($tahminYok -join ' · ')" -ForegroundColor Yellow } else { Write-Host "ÖZ-SINAV: her hesap sorusunda tahmin ekranı açılabilir" -ForegroundColor DarkGreen }
