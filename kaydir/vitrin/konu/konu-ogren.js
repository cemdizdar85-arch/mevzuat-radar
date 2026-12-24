/* konu-ogren.js — ÖRNEK SORUDA "KONUYU BAŞTAN ÖĞREN": SESLİ, ÇİZEREK (24.12.2026)
 * Cem 24.12: hiç bilmeyen anlamalı; hoca konuşur, kalem tahtaya RESİM çizer. İki düğme de çizimli dersi açar, yazılı ders açılmaz.
 * Ana düğme konuyu 1. bölümden (ya da kalınan yerden) başlatır; "burada takıldım" dersin o sahnesine gider. Ders bitince aynı soru temiz hâliyle döner.
 * Yükleyen: canli-tahta.js (yalnız kaydir/vitrin/ornek-*). Oynatıcı: konu/ders.html?d=<ders> → konu/<ders>.cizim.json + konu/<ders>-<bölüm>.mp3.
 * Veri: konu/liste.json (soru → ders; arac/konu-ogren-uret.js). Listede olmayan soruda hiçbir şey değişmez.
 * 🚫 GÖRMEZ: öğrencinin gerçekten öğrenip öğrenmediği; kaldığı yer yalnız o cihazda saklanır. */
(function () {
  'use strict';
  if (window.__konuOgren) return; window.__konuOgren = true;
  var KOK = 'konu/', LISTE = null, kat = null, onceki = null, aktif = null;
  var css = document.createElement('style');
  css.textContent = [
    '.ko-blok{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}',
    /* 24.12 Cem ("bitirmedeki gibi YouTube görüntüsü"): video kartı, ölçüler bitirme örneğiyle aynı (canli-tahta.js .ctVid, ornek-sesli.js .osKart) */
    '.ko-v{display:flex;align-items:stretch;gap:12px;width:100%;margin:0;padding:8px;border:1px solid var(--cizgi);border-radius:14px;background:var(--kart);color:var(--yazi);font:inherit;text-align:left;cursor:pointer}',
    '.ko-v:hover{box-shadow:0 4px 16px rgba(0,0,0,.12)}.ko-ana{border:2px solid var(--altin)}.ko-ust{margin:0 0 12px}',
    '.ko-on{position:relative;flex:0 0 132px;height:76px;border-radius:10px;overflow:hidden;background-size:cover;background-position:top}',
    '.ko-on i{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:rgba(200,30,30,.92);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;font-style:normal;padding-left:3px;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.ko-on u{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.78);color:#fff;font:700 11px/1 system-ui,sans-serif;padding:3px 5px;border-radius:4px;text-decoration:none}.ko-on s{position:absolute;left:0;bottom:0;height:4px;background:rgba(200,30,30,.92)}',
    '.ko-yz{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}.ko-yz em{font-size:11px;font-weight:800;font-style:normal;letter-spacing:.6px;color:var(--mavi)}.ko-yz b{font-weight:800;line-height:1.25}.ko-yz small{font-size:.82em;color:var(--dim);line-height:1.3}',
    '.ko-sen{border:1px solid var(--cizgi);border-left:4px solid var(--altin);border-radius:12px;padding:10px 12px;line-height:1.5;color:var(--yazi)}',
    '.ko-kat{position:fixed;inset:0;z-index:9998;background:var(--bg2)}.ko-kat iframe{display:block;width:100%;height:100%;border:0}',
    '.ko-on.ko-kagit{background:linear-gradient(var(--cizgi) 1px,transparent 1px) 0 0/15px 15px,linear-gradient(90deg,var(--cizgi) 1px,transparent 1px) 0 0/15px 15px,var(--bg2);border:1px solid var(--cizgi);box-sizing:border-box}',
    '.ko-blok button:focus-visible{outline:3px solid var(--altin);outline-offset:2px}'
  ].join('\n');
  document.head.appendChild(css);
  function say(y) { try { if (typeof gcOlay === 'function') gcOlay('konu-ogren/' + y, 'Konuyu öğren: ' + y); } catch (e) {} } // eslint-disable-line no-undef
  function getir(f) { return fetch(KOK + f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); }
  function oku(a) { try { return JSON.parse(localStorage.getItem('ders_' + a) || '{}'); } catch (e) { return {}; } }
  function gizle() { if (!kat) return; kat.remove(); kat = null; removeEventListener('popstate', gizle); if (onceki && onceki.focus) onceki.focus({ preventScroll: true }); }
  function kapat() { if (kat && history.state && history.state.koKat) history.back(); else gizle(); }
  function don(i) {   // ders bitti: aynı soru temiz hâliyle geri gelir
    kapat();
    setTimeout(function () { try { kartSifirla(i); var c = document.getElementById('akis').children[i]; c.classList.remove('cevaplandi'); delete c.dataset.ctBakildi; delete c.dataset.koBakildi; c.querySelectorAll('.ko-blok,.ctCagri,.ctYazi').forEach(function (x) { x.remove(); }); } catch (e) {} }, 60); // eslint-disable-line no-undef
  }
  function ac(m, i, adim) {
    gizle(); onceki = document.activeElement; aktif = { ders: m.ders, i: i };
    var p = adim ? adim.split('.') : null, f = document.createElement('iframe');
    kat = document.createElement('div'); kat.className = 'ko-kat'; kat.setAttribute('role', 'dialog'); kat.setAttribute('aria-modal', 'true'); kat.setAttribute('aria-label', m.ad);
    f.title = m.ad; f.allow = 'autoplay';
    f.src = KOK + 'ders.html?d=' + m.ders + (document.documentElement.getAttribute('data-theme') === 'dark' ? '&tema=koyu' : '') + (p ? '&bolum=' + p[0] + '&sahne=' + p[1] : '');
    kat.appendChild(f); document.body.appendChild(kat); try { history.pushState({ koKat: 1 }, ''); } catch (e) {} addEventListener('popstate', gizle);
    f.onload = function () { try { f.contentWindow.focus(); } catch (e) {} };
    say((adim ? 'takildim/' : 'bastan/') + m.ders);
  }
  addEventListener('message', function (e) {
    if (!kat || e.origin !== location.origin || !e.data || e.source !== kat.firstChild.contentWindow) return;
    if (e.data.ders === 'kapat') kapat();
    if (e.data.ders === 'bitti') { say('bitti/' + aktif.ders); don(aktif.i); }
  });
  function kart(m, i, sinif, baslik, alt, oran, adim) {
    var b = document.createElement('button'), dk = adim ? Math.floor(m.adimSn / 60) + ':' + ('0' + m.adimSn % 60).slice(-2) : m.dk + ' dk'; b.type = 'button'; b.className = 'ko-v ' + sinif;
    b.setAttribute('aria-label', baslik + ': ' + alt + ', ' + dk);
    b.innerHTML = '<span class="ko-on" aria-hidden="true" ' + (m.tahta ? '' : 'style="background-image:url(' + KOK + m.ders + (adim ? '-t' : '') + '.jpg?v=2)"') + '><i>▶</i><u>' + dk + '</u>' + (oran ? '<s style="width:' + Math.round(oran * 100) + '%"></s>' : '') + '</span><span class="ko-yz"><em>KONU DERSİ · SESLİ ÇİZİM</em><b>' + baslik + '</b><small>' + alt + '</small></span>';
    if (m.tahta) { b.querySelector('.ko-on').classList.add('ko-kagit'); b.querySelector('em').textContent = 'KONU ANLATIMI · SESLİ TAHTA'; }
    b.onclick = function () { if (m.tahta) { say('tahta/' + m.ders); window.__canliTahta.konuAc(m.tahta, m.ad).catch(function () { b.querySelector('small').textContent = 'Ders açılamadı, bağlantını kontrol edip yeniden dokun'; }); } else ac(m, i, adim); }; return b;
  }
  // soru çözülmeden önce de görünür: bitirme örneğindeki "KONU DERSİ" kartının yeri
  function ustKart() { document.querySelectorAll('section.kart').forEach(function (k) { var i = +k.dataset.i, s = SORULAR[i], m = s && LISTE[s.id], p = k.querySelector('.govde p.soru'); if (m && p && !k.querySelector('.ko-ust,.osKonu')) p.parentNode.insertBefore(kart(m, i, 'ko-ust', m.ad, 'Konuyu bilmiyorsan önce bunu izle, sonra soruyu çöz'), p); }); } // eslint-disable-line no-undef
  // 25.12: m.tahta = konu, soru dersiyle AYNI tahtada anlatılır (canli-tahta.js konuAc); "burada takıldım" yok, onu soru dersi zaten yapıyor
  function blok(k, i, m) {
    var panel = k.querySelector('.panel'); if (!panel || panel.querySelector('.ko-blok')) return;
    var b = document.createElement('div'), o = oku(m.ders), bitti = o.i >= m.bolum, y = !bitti && (o.i > 0 || o.t > 5); b.className = 'ko-blok'; b.style.setProperty('display', 'flex', 'important');
    var sec = k.querySelector('.sik.yanlis'), h = sec && sec.dataset.h, ned = h && m.yanlis && m.yanlis[h];
    b.innerHTML = ned ? '<div class="ko-sen"><b>Sen ' + h + ' dedin,</b> çünkü ' + ned + '</div>' : '';
    b.appendChild(kart(m, i, 'ko-ana', y ? 'Konuya kaldığın yerden devam et' : bitti ? 'Konuyu baştan bir daha izle' : 'Konuyu hiç bilmiyorum, baştan öğret', m.ad + ' · ' + (y ? (m.bolum > 1 ? (o.i + 1) + '. bölümdesin' : 'kaldığın dakikadan') : m.bolum > 1 ? 'sıfırdan, ' + m.bolum + ' bölüm' : (m.tahta ? 'sıfırdan, yazarak' : 'sıfırdan, resim çizerek')), y ? (m.bolum > 1 ? o.i / m.bolum : Math.min(1, o.t / m.sn)) : 0));
    if (!m.tahta) b.appendChild(kart(m, i, 'ko-yan', 'Konuyu biliyorum, yalnız burada takıldım', m.adimAd, 0, m.adim));
    var yer = panel.querySelector(':scope>.geri'); panel.insertBefore(b, yer ? yer.nextSibling : panel.firstChild); if (yer) b.style.order = getComputedStyle(yer).order;
    // sesli tahta sonradan gelir ve sonucun altına girer: konu düğmesi onun hemen altında kalsın (önce soru dersi, sonra konu)
    var g = new MutationObserver(function () { if (b.parentNode !== panel) return g.disconnect(); var c = panel.querySelector(':scope>.ctCagri'); if (!c) return; g.disconnect(); panel.insertBefore(b, c.nextSibling); }); g.observe(panel, { childList: true });
  }
  function tara() { document.querySelectorAll('.kart.cevaplandi').forEach(function (k) { if (k.dataset.koBakildi) return; k.dataset.koBakildi = '1'; var i = +k.dataset.i, s = SORULAR[i], m = s && LISTE[s.id]; if (m) blok(k, i, m); }); } // eslint-disable-line no-undef
  getir('liste.json').then(function (l) { LISTE = l; ustKart(); tara(); new MutationObserver(function () { ustKart(); tara(); }).observe(document.getElementById('akis'), { subtree: true, attributes: true, attributeFilter: ['class'] }); }).catch(function () {});
})();
