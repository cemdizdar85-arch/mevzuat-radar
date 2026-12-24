/* konu-ogren.js — ÖRNEK SORUDA "KONUYU BAŞTAN ÖĞREN" (24.12.2026)
 * Cem 24.12: "hiç bilmeyen anlamalı" → varsayılan yol konunun 1. bölümüdür; dersin ortasındaki tek adım yalnız "burada takıldım" diyene.
 * Son bölümden sonra öğrenci aynı soruya döner ve yeniden çözer. Yükleyen: canli-tahta.js (yalnız kaydir/vitrin/ornek-*).
 * Veri: konu/liste.json (soru → ders) + konu/<ders>.json (arac/konu-ogren-uret.js üretir). Listede olmayan soruda hiçbir şey değişmez.
 * 🚫 GÖRMEZ: öğrencinin gerçekten öğrenip öğrenmediği; kaldığı yer yalnız o cihazda saklanır. */
(function () {
  'use strict';
  if (window.__konuOgren) return; window.__konuOgren = true;
  var KOK = 'konu/', LISTE = null, DERS = {}, kat = null, onceki = null;
  var css = document.createElement('style');
  css.textContent = [
    '.ko-blok{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}',
    '.ko-ana{min-height:56px;padding:10px 14px;border:0;border-radius:14px;background:var(--mavi);color:var(--kart);font:inherit;font-weight:800;cursor:pointer;text-align:left}',
    '.ko-ana small{display:block;font-weight:500;margin-top:2px}',
    '.ko-sen{border:1px solid var(--cizgi);border-left:4px solid var(--altin);border-radius:12px;padding:10px 12px;line-height:1.5;color:var(--yazi)}',
    '.ko-yan{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:inherit;font-weight:600;cursor:pointer;text-align:left}',
    '.ko-kat{position:fixed;inset:0;z-index:9998;background:var(--bg2);color:var(--yazi);display:flex;flex-direction:column;font-size:17px;line-height:1.58}',
    '.ko-ust{display:flex;align-items:center;gap:10px;padding:max(8px,env(safe-area-inset-top)) 12px 8px;background:var(--kart);border-bottom:1px solid var(--cizgi)}',
    '.ko-ust div{flex:1;min-width:0}.ko-ust b{display:block;line-height:1.25}.ko-ust span{font-size:14px;color:var(--dim)}',
    '.ko-x{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font-size:20px;cursor:pointer}',
    '.ko-cub{height:5px;background:var(--cizgi)}.ko-cub i{display:block;height:100%;background:var(--yesil);transition:width .25s}',
    '.ko-govde{flex:1;overflow-y:auto;overscroll-behavior:contain;overflow-wrap:break-word}.ko-ic{max-width:760px;margin:auto;padding:16px}',
    '.ko-alt{display:flex;gap:8px;padding:8px 12px max(8px,env(safe-area-inset-bottom));background:var(--kart);border-top:1px solid var(--cizgi)}',
    '.ko-alt .ko-ana{flex:1;text-align:center;min-height:50px}.ko-alt .ko-yan{flex:0 0 auto}',
    '.ko-ic h1,.ko-ic h2,.ko-ic h3{line-height:1.25;margin:8px 0}.ko-ic h1{font-size:26px}.ko-ic h2{font-size:24px}.ko-ic h3{font-size:20px}.ko-ic p{margin:10px 0 14px}',
    '.ko-ic article{background:var(--kart);border:1px solid var(--cizgi);border-radius:14px;padding:16px;margin:14px 0;scroll-margin-top:10px}.ko-ic small{font-weight:700;color:var(--dim)}',
    '.ko-ic details{border-radius:10px;background:color-mix(in srgb,var(--altin) 14%,var(--kart));margin-top:8px;padding:2px 10px}.ko-ic details.ko-coz,.ko-ic details.ko-coz2{background:color-mix(in srgb,var(--yesil) 13%,var(--kart))}.ko-ic details.ko-sik{background:var(--bg2)}',
    '.ko-ic summary{cursor:pointer;font-weight:650;padding:11px 6px;min-height:46px}.ko-ic details.ko-sik summary{font-weight:500}.ko-ic details p{margin:8px 6px 12px}.ko-ic details ul{margin:4px 6px 12px;padding:10px 12px 10px 28px;background:var(--kart);border-radius:8px}',
    '.ko-ic .ko-board{padding:8px 14px;background:color-mix(in srgb,var(--mavi) 11%,var(--kart));border-left:4px solid var(--mavi);border-radius:10px;font-variant-numeric:tabular-nums;margin:14px 0}.ko-ic .ko-board div{padding:7px 0}.ko-ic .ko-board div+div{border-top:1px solid var(--cizgi)}',
    '.ko-ic .ko-iki{margin-top:18px;padding-top:6px;border-top:2px dashed var(--cizgi)}.ko-ic .ko-mola{background:var(--kart);border-left:4px solid var(--altin);padding:14px 16px}.ko-ic a{color:var(--mavi)}',
    '.ko-ic table{width:100%;border-collapse:collapse;margin:14px 0;font-size:15px;background:var(--kart)}.ko-ic th{background:color-mix(in srgb,var(--mavi) 14%,var(--kart));text-align:left}.ko-ic th,.ko-ic td{padding:8px;border:1px solid var(--cizgi);vertical-align:top}',
    '.ko-ic .ko-bal{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ko-ic .ko-bal>div{border:1px solid var(--cizgi);border-radius:10px;overflow:hidden}.ko-ic .ko-bal b,.ko-ic .ko-bal span,.ko-ic .ko-bal em{display:block;padding:8px;font-style:normal;border-bottom:1px solid var(--cizgi)}',
    '.ko-kat button:focus-visible,.ko-kat summary:focus-visible,.ko-blok button:focus-visible{outline:3px solid var(--altin);outline-offset:2px}'
  ].join('\n');
  document.head.appendChild(css);
  function say(y) { try { if (typeof gcOlay === 'function') gcOlay('konu-ogren/' + y, 'Konuyu öğren: ' + y); } catch (e) {} } // eslint-disable-line no-undef
  function getir(f) { return fetch(KOK + f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); }
  function oku(a) { try { return parseInt(localStorage.getItem('ko_' + a), 10) || 0; } catch (e) { return 0; } }
  function yaz(a, n) { try { localStorage.setItem('ko_' + a, n); } catch (e) {} }
  function gizle() { if (!kat) return; kat.remove(); kat = null; removeEventListener('popstate', gizle); if (onceki && onceki.focus) onceki.focus({ preventScroll: true }); }
  function kapat() { if (kat && history.state && history.state.koKat) history.back(); else gizle(); }
  function ac(m, i, adim) {
    var hazir = DERS[m.ders] ? Promise.resolve(DERS[m.ders]) : getir(m.ders + '.json').then(function (d) { return (DERS[m.ders] = d); });
    return hazir.then(function (d) {
      gizle(); onceki = document.activeElement; var n = 0, B = d.bolum;
      kat = document.createElement('div'); kat.className = 'ko-kat'; kat.setAttribute('role', 'dialog'); kat.setAttribute('aria-modal', 'true'); kat.setAttribute('aria-label', d.ad);
      kat.innerHTML = '<div class="ko-ust"><div><b></b><span></span></div><button type="button" class="ko-x" aria-label="Kapat">✕</button></div><div class="ko-cub"><i></i></div><div class="ko-govde" tabindex="-1"><div class="ko-ic"></div></div><div class="ko-alt"><button type="button" class="ko-yan">‹ Önceki</button><button type="button" class="ko-ana"></button></div>';
      var q = function (s) { return kat.querySelector(s); }, ic = q('.ko-ic'), govde = q('.ko-govde'), geri = q('.ko-alt .ko-yan'), ileri = q('.ko-alt .ko-ana');
      var git = function (k, hedef) {
        n = Math.max(0, Math.min(B.length - 1, k)); if (!adim) yaz(m.ders, n);
        ic.innerHTML = (n === 0 ? '<h1>' + d.baslik + '</h1><p>Yanına kâğıt al. Her soruda önce kendi cevabını yaz, sonra çözümü aç.</p>' : '') + B[n].html;
        q('.ko-ust b').textContent = d.ad; q('.ko-ust span').textContent = 'Bölüm ' + (n + 1) + ' / ' + B.length + ' · ' + B[n].ad;
        q('.ko-cub i').style.width = Math.round((n + 1) / B.length * 100) + '%'; geri.hidden = n === 0;
        ileri.textContent = n === B.length - 1 ? 'Soruma dön, yeniden çözeyim' : 'Bölümü bitirdim, devam ›'; govde.scrollTop = 0;
        var h = hedef && document.getElementById(hedef); if (h) h.scrollIntoView();
      };
      var bolumu = function (id) { for (var k = 0; k < B.length; k++) if ('ko-' + B[k].id === id || B[k].html.indexOf('id="' + id + '"') >= 0) return k; return -1; };
      q('.ko-x').onclick = kapat; geri.onclick = function () { git(n - 1); };
      ileri.onclick = function () {
        if (n < B.length - 1) return git(n + 1);
        say('bitti/' + m.ders); yaz(m.ders, 0); kapat();
        setTimeout(function () { try { kartSifirla(i); var c = document.getElementById('akis').children[i]; c.classList.remove('cevaplandi'); delete c.dataset.ctBakildi; delete c.dataset.koBakildi; c.querySelectorAll('.ko-blok,.ctCagri,.ctYazi').forEach(function (x) { x.remove(); }); } catch (e) {} }, 60); // eslint-disable-line no-undef
      };
      ic.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#ko-"]'); if (!a) return; e.preventDefault(); var id = a.getAttribute('href').slice(1), k = bolumu(id); if (k >= 0) git(k, id); });
      kat.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') kapat(); });
      document.body.appendChild(kat); try { history.pushState({ koKat: 1 }, ''); } catch (e) {} addEventListener('popstate', gizle);
      if (adim) git(bolumu(adim), adim); else git(oku(m.ders)); govde.focus({ preventScroll: true });
      say((adim ? 'takildim/' : 'bastan/') + m.ders);
    });
  }
  function blok(k, i, m) {
    var panel = k.querySelector('.panel'); if (!panel || panel.querySelector('.ko-blok')) return;
    var b = document.createElement('div'), y = oku(m.ders); b.className = 'ko-blok'; b.style.setProperty('display', 'flex', 'important');
    var sec = k.querySelector('.sik.yanlis'), h = sec && sec.dataset.h, ned = h && m.yanlis && m.yanlis[h];
    b.innerHTML = (ned ? '<div class="ko-sen"><b>Sen ' + h + ' dedin,</b> çünkü ' + ned + '</div>' : '') + '<button type="button" class="ko-ana">📖 ' + (y ? 'Konuya kaldığın yerden devam et' : 'Konuyu hiç bilmiyorum, baştan öğret') + '<small>' + m.ad + ' · ' + (y ? (y + 1) + '. bölümdesin' : 'sıfırdan, bölüm bölüm') + '</small></button><button type="button" class="ko-yan">Konuyu biliyorum, yalnız burada takıldım</button>';
    var bas = function (el, adim) { el.onclick = function () { el.disabled = true; ac(m, i, adim).catch(function () { el.textContent = 'Ders şu an açılamadı, biraz sonra yeniden dene.'; }).then(function () { el.disabled = false; }); }; };
    bas(b.querySelector('.ko-ana'), ''); bas(b.querySelector('.ko-yan'), m.adim);
    var yer = panel.querySelector(':scope>.geri'); panel.insertBefore(b, yer ? yer.nextSibling : panel.firstChild); if (yer) b.style.order = getComputedStyle(yer).order;
    // sesli tahta sonradan gelir ve sonucun altına girer: konu düğmesi onun hemen altında kalsın (önce soru dersi, sonra konu)
    var g = new MutationObserver(function () { if (b.parentNode !== panel) return g.disconnect(); var c = panel.querySelector(':scope>.ctCagri'); if (!c) return; g.disconnect(); panel.insertBefore(b, c.nextSibling); }); g.observe(panel, { childList: true });
  }
  function tara() { document.querySelectorAll('.kart.cevaplandi').forEach(function (k) { if (k.dataset.koBakildi) return; k.dataset.koBakildi = '1'; var i = +k.dataset.i, s = SORULAR[i], m = s && LISTE[s.id]; if (m) blok(k, i, m); }); } // eslint-disable-line no-undef
  getir('liste.json').then(function (l) { LISTE = l; tara(); new MutationObserver(tara).observe(document.getElementById('akis'), { subtree: true, attributes: true, attributeFilter: ['class'] }); }).catch(function () {});
})();
