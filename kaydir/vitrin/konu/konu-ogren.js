/* konu-ogren.js — ÖRNEK SORUDA KONU ANLATIMI: SORUYU İLGİLENDİREN KONUNUN TAMAMI, BÖLÜM BÖLÜM (24.12.2026)
 * Cem 24.12: "her soru çözdüğünde soru anlatımı ve o soruyu ilgilendiren tüm bölümler" + "o madde 10 konuysa 10'unu anlatacağız".
 * 1. bölüm sorunun yeridir, kalanlar ardından gelir. Bölüm, soru dersiyle AYNI tahtada açılır (canli-tahta.js konuAc); bitince "Sıradaki bölüm".
 * Yükleyen: canli-tahta.js (yalnız kaydir/vitrin/ornek-sgs). Veri: konu/liste.json { soru: { ad, bolumler: [{ tahta, kisa, sn }] } }. Listede olmayan soruda hiçbir şey değişmez.
 * Doğrudan açma: ornek-sgs.html?konu=<soru no>[.<bölüm no>]
 * 🚫 GÖRMEZ: öğrencinin gerçekten öğrenip öğrenmediği; "izledin" işareti yalnız o cihazda saklanır, silinirse ders yine oynar. */
(function () {
  'use strict';
  if (window.__konuOgren) return; window.__konuOgren = true;
  var KOK = 'konu/', LISTE = null, ANAH = 'konu_izledi';
  var css = document.createElement('style');
  css.textContent = [
    '.ko-blok{display:flex;flex:none;flex-direction:column;margin:0 0 12px;border:2px solid var(--altin);border-radius:14px;background:var(--kart);overflow:hidden}',
    '.ko-bas{padding:10px 12px 8px}.ko-bas em{display:block;font-size:11px;font-weight:800;font-style:normal;letter-spacing:.6px;color:var(--mavi)}.ko-bas b{display:block;font-weight:800;line-height:1.25;color:var(--yazi)}.ko-bas small{font-size:.85em;color:var(--dim)}',
    '.ko-sat{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:0;padding:8px 12px;border:0;border-top:1px solid var(--cizgi);background:transparent;color:var(--yazi);font:inherit;text-align:left;cursor:pointer}',
    '.ko-sat:hover{background:var(--bg2)}.ko-no{flex:0 0 30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(200,30,30,.92);color:#fff;font-size:12px;padding-left:2px;box-sizing:border-box}',
    '.ko-sat span.ko-ad{flex:1;min-width:0;line-height:1.3}.ko-ad b{font-weight:700}.ko-ad small{display:block;font-size:.8em;color:var(--dim)}.ko-sat u{flex:none;text-decoration:none;font-size:.85em;color:var(--dim)}',
    '.ko-sat.izledi .ko-no{background:var(--yesil,#1a7f4b);padding:0}',
    '.ko-ust{display:flex;align-items:stretch;gap:12px;width:100%;margin:0 0 12px;padding:8px;border:2px solid var(--altin);border-radius:14px;background:var(--kart);color:var(--yazi);font:inherit;text-align:left;cursor:pointer}',
    '.ko-on{position:relative;flex:0 0 112px;min-height:70px;border-radius:10px;border:1px solid var(--cizgi);box-sizing:border-box;background:linear-gradient(var(--cizgi) 1px,transparent 1px) 0 0/15px 15px,linear-gradient(90deg,var(--cizgi) 1px,transparent 1px) 0 0/15px 15px,var(--bg2)}',
    '.ko-on i{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:rgba(200,30,30,.92);color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;font-style:normal;padding-left:3px;box-sizing:border-box}',
    '.ko-on u{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.78);color:#fff;font:700 11px/1 system-ui,sans-serif;padding:3px 5px;border-radius:4px;text-decoration:none}',
    '.ko-yz{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}.ko-yz em{font-size:11px;font-weight:800;font-style:normal;letter-spacing:.6px;color:var(--mavi)}.ko-yz b{font-weight:800;line-height:1.25}.ko-yz small{font-size:.82em;color:var(--dim);line-height:1.3}',
    '.ko-sat:focus-visible,.ko-ust:focus-visible{outline:3px solid var(--altin);outline-offset:-3px}'
  ].join('\n');
  document.head.appendChild(css);
  function say(y) { try { if (typeof gcOlay === 'function') gcOlay('konu-ogren/' + y, 'Konu anlatımı: ' + y); } catch (e) {} } // eslint-disable-line no-undef
  function izl() { try { return JSON.parse(localStorage.getItem(ANAH) || '{}'); } catch (e) { return {}; } }
  function izledi(t) { try { var o = izl(); o[t] = 1; localStorage.setItem(ANAH, JSON.stringify(o)); } catch (e) {} boya(); }
  function boya() { var o = izl(); document.querySelectorAll('.ko-ust').forEach(ustYaz); document.querySelectorAll('.ko-sat').forEach(function (b) { var v = !!o[b.dataset.t]; b.classList.toggle('izledi', v); b.querySelector('.ko-no').textContent = v ? '✓' : '▶'; b.querySelector('u').textContent = (v ? 'izledin · ' : '') + b.dataset.s; }); }
  function sure(sn) { return Math.floor(sn / 60) + ':' + ('0' + Math.round(sn % 60)).slice(-2); }
  function dk(m) { return Math.max(1, Math.round(m.bolumler.reduce(function (a, b) { return a + b.sn; }, 0) / 60)); }
  function ac(m, n, hata) {
    var b = m.bolumler[n], s = m.bolumler[n + 1]; say('ac/' + b.tahta);
    return window.__canliTahta.konuAc(b.tahta, (n + 1) + '. bölüm / ' + m.bolumler.length + ' · ' + b.kisa, {
      bitince: function () { izledi(b.tahta); say('bitti/' + b.tahta); },
      sonra: s ? { ad: 'Sıradaki bölüm', alt: s.kisa + ' · ' + sure(s.sn), fn: function () { ac(m, n + 1); } } : null
    }).catch(function () { if (hata) hata(); });
  }
  function siradaki(m) { var o = izl(); for (var i = 0; i < m.bolumler.length; i++) if (!o[m.bolumler[i].tahta]) return i; return 0; }
  // karttaki süre = basınca açılacak bölümün süresi (Cem 25.12: "17 dk yazıyor ama o kadar değil"); toplam altta yazar
  function ustYaz(b) { var m = b.konu, n = siradaki(m), x = m.bolumler[n]; b.querySelector('u').textContent = sure(x.sn); b.querySelector('small').textContent = (n + 1) + '. bölüm: ' + x.kisa + ' · hepsi ' + m.bolumler.length + ' bölüm, ' + dk(m) + ' dk'; }
  // soru çözülmeden önce: tek kart, konuyu bilmeyen buradan başlar
  function ustKart() {
    document.querySelectorAll('section.kart').forEach(function (k) {
      var s = SORULAR[+k.dataset.i], m = s && LISTE[s.id], p = k.querySelector('.govde p.soru'); if (!m || !p || k.querySelector('.ko-ust')) return; // eslint-disable-line no-undef
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ko-ust';
      b.innerHTML = '<span class="ko-on" aria-hidden="true"><i>▶</i><u></u></span><span class="ko-yz"><em>KONU ANLATIMI · SESLİ TAHTA</em><b></b><small></small></span>';
      b.querySelector('b').textContent = m.ad; var y = b.querySelector('small'); b.konu = m; ustYaz(b);
      b.onclick = function () { ac(m, siradaki(m), function () { y.textContent = 'Ders açılamadı, bağlantını kontrol edip yeniden dokun'; }); };
      p.parentNode.insertBefore(b, p);
    });
  }
  function blok(k, m) {
    var panel = k.querySelector('.panel'); if (!panel || panel.querySelector('.ko-blok')) return;
    var b = document.createElement('div'); b.className = 'ko-blok'; b.style.setProperty('display', 'flex', 'important');
    b.innerHTML = '<div class="ko-bas"><em>KONU ANLATIMI · SESLİ TAHTA</em><b></b><small></small></div>';
    b.querySelector('b').textContent = m.ad + ', baştan sona'; b.querySelector('small').textContent = m.bolumler.length + ' kısa bölüm · toplam ' + dk(m) + ' dk';
    m.bolumler.forEach(function (x, n) {
      var r = document.createElement('button'); r.type = 'button'; r.className = 'ko-sat'; r.dataset.t = x.tahta; r.dataset.s = sure(x.sn);
      r.innerHTML = '<span class="ko-no" aria-hidden="true">▶</span><span class="ko-ad"><b></b>' + (n ? '' : '<small>bu soru buradan çıktı</small>') + '</span><u></u>';
      r.querySelector('b').textContent = (n + 1) + '. ' + x.kisa;
      r.onclick = function () { ac(m, n, function () { r.querySelector('u').textContent = 'açılamadı, yeniden dokun'; }); }; b.appendChild(r);
    });
    var yer = panel.querySelector(':scope>.geri'); panel.insertBefore(b, yer ? yer.nextSibling : panel.firstChild); if (yer) b.style.order = getComputedStyle(yer).order; boya();
    // önce soru dersi, hemen altında konu anlatımı (soru dersi düğmesi sonradan gelir)
    var g = new MutationObserver(function () { if (b.parentNode !== panel) return g.disconnect(); var c = panel.querySelector(':scope>.ctCagri'); if (!c) return; g.disconnect(); panel.insertBefore(b, c.nextSibling); }); g.observe(panel, { childList: true });
  }
  function tara() { document.querySelectorAll('.kart.cevaplandi').forEach(function (k) { if (k.querySelector('.ko-blok')) return; var s = SORULAR[+k.dataset.i], m = s && LISTE[s.id]; if (m) blok(k, m); }); } // eslint-disable-line no-undef
  fetch(KOK + 'liste.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) {
    LISTE = l; ustKart(); tara();
    new MutationObserver(function () { ustKart(); tara(); }).observe(document.getElementById('akis'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    var kq = new URLSearchParams(location.search).get('konu') || '', kn = kq.indexOf('/') > 0 ? SORULAR.findIndex(function (x) { return x.id === kq; }) : -1; // eslint-disable-line no-undef
    var q = kn >= 0 ? ['', String(kn + 1)] : /[?&]konu=(\d+)(?:\.(\d+))?/.exec(location.search), s = q && SORULAR[q[1] - 1], m = s && LISTE[s.id]; // eslint-disable-line no-undef
    if (m) { var c = document.querySelector('section.kart[data-i="' + (q[1] - 1) + '"]'); if (c) c.scrollIntoView(); ac(m, q[2] ? Math.min(q[2] - 1, m.bolumler.length - 1) : siradaki(m));   /* 26.12: bölüm yazılmamış bağlantı da karttaki gibi kaldığın bölümü açar */ }
  }).catch(function () {});
})();
