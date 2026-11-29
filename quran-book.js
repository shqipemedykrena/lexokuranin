/* Ndiqe Kuranin: the Quran as an open book (owner, 29 Nov 2026: "a beautiful user interface for reading it, a realistic
   book and the quranic chapters written in there"). Owner's choices: Arabic on the right page, the translation of the same
   ayat on the left page; calm slide between pages; a "Read as a book" view inside the reader (the reader stays as it is).
   On a phone one page at a time: each ayah in Arabic with its translation under it.
   Text: the same files as the reader (quran/q-ar-N.js, q-<lang>-N.js; Tanzil Uthmani + the site's translations).
   Pages are filled by measuring: ayat are added until a page is full, the translation page holds the same ayat.
   Written by build/kurani_book.py into site/quran-book.js. */
(function(){
  var LANG = (document.documentElement.lang || "sq").slice(0, 2);
  var M = window.QMETA, NAMES = window.QNAMES;
  if(!M || !NAMES) return;
  var BASE = (function(){ var s = document.querySelector('script[src*="quran-book.js"]'); return s ? s.getAttribute("src").replace("quran-book.js", "") : ""; })();
  var T = {
    sq: {open:"Lexo si libër", openLong:"Lexo Kuranin si libër", close:"Mbyll librin", next:"Faqja tjetër", prev:"Faqja e mëparshme", page:"faqja", surah:"Surja", loading:"Duke u ngarkuar…", bism:"Me emrin e Allahut, të Gjithëmëshirshmit, Mëshirëplotit", pick:"Zgjidh suren", hint:"Shigjetat ← → ose rrëshqit me gisht"},
    en: {open:"Read as a book", openLong:"Read the Quran as a book", close:"Close the book", next:"Next page", prev:"Previous page", page:"page", surah:"Surah", loading:"Loading…", bism:"In the name of Allah, the Entirely Merciful, the Especially Merciful", pick:"Choose a surah", hint:"Arrow keys ← → or swipe"},
    nl: {open:"Lees als boek", openLong:"Lees de Koran als boek", close:"Sluit het boek", next:"Volgende pagina", prev:"Vorige pagina", page:"pagina", surah:"Soera", loading:"Laden…", bism:"In de naam van Allah, de Erbarmer, de Meest Barmhartige", pick:"Kies een soera", hint:"Pijltjestoetsen ← → of veeg"},
    de: {open:"Als Buch lesen", openLong:"Den Koran als Buch lesen", close:"Buch schließen", next:"Nächste Seite", prev:"Vorherige Seite", page:"Seite", surah:"Sure", loading:"Wird geladen…", bism:"Im Namen Allahs, des Allerbarmers, des Barmherzigen", pick:"Sure wählen", hint:"Pfeiltasten ← → oder wischen"}
  }[LANG] || null;
  if(!T) return;
  var BISM = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
  var AR_DIG = "٠١٢٣٤٥٦٧٨٩";
  function arNum(n){ return String(n).replace(/\d/g, function(d){ return AR_DIG[+d]; }); }
  function el(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; }
  function load(k, d){ try{ var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }catch(e){ return d; } }
  function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- data (shared with the reader through window.QD) ---------- */
  var pending = {};
  function chunk(lang, k){
    var key = lang + "-" + k;
    if(window.QD && window.QD[key]) return Promise.resolve(window.QD[key]);
    if(pending[key]) return pending[key];
    pending[key] = new Promise(function(res, rej){
      var s = document.createElement("script"); s.src = BASE + "quran/q-" + key + ".js";
      s.onload = function(){ res(window.QD[key]); }; s.onerror = function(){ delete pending[key]; rej(new Error(key)); };
      document.head.appendChild(s);
    });
    return pending[key];
  }
  var cache = {};
  function surah(s){
    if(cache[s]) return Promise.resolve(cache[s]);
    var k = M.chunk[s - 1];
    return Promise.all([chunk("ar", k), chunk(LANG, k)]).then(function(r){ cache[s] = {ar: r[0][String(s)], tr: r[1][String(s)]}; return cache[s]; });
  }

  /* ---------- the book ---------- */
  var box, book, pgR, pgL, sel, posEl, btnNext, btnPrev, meas;
  var single = false, cur = null, spreads = {}, busy = false;
  function build(){
    box = el("div", "qb"); box.id = "qbBook"; box.hidden = true;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", T.openLong);
    var top = el("div", "qb-top");
    var lab = el("label", "sr-only", T.pick); lab.htmlFor = "qbSel";
    sel = el("select", "qb-sel"); sel.id = "qbSel";
    NAMES.forEach(function(n, i){ var o = el("option", null, (i + 1) + ". " + n + "  ·  " + M.ar[i]); o.value = i + 1; sel.appendChild(o); });
    sel.addEventListener("change", function(){ go(+sel.value, 0, 0); });
    var cl = el("button", "qb-close"); cl.type = "button"; cl.setAttribute("aria-label", T.close); cl.innerHTML = '<span aria-hidden="true">×</span>';
    cl.addEventListener("click", close);
    top.appendChild(lab); top.appendChild(sel); top.appendChild(cl);
    var stage = el("div", "qb-stage");
    book = el("div", "qb-book");
    pgL = el("div", "qb-page qb-left"); pgR = el("div", "qb-page qb-right");
    book.appendChild(pgL); book.appendChild(el("div", "qb-spine")); book.appendChild(pgR);
    stage.appendChild(book);
    var nav = el("div", "qb-nav");
    /* a right-to-left book: the next page is on the left */
    btnNext = el("button", "qb-btn qb-btn-next"); btnNext.type = "button"; btnNext.innerHTML = '<span aria-hidden="true">←</span> <span></span>'; btnNext.lastChild.textContent = T.next;
    btnPrev = el("button", "qb-btn qb-btn-prev"); btnPrev.type = "button"; btnPrev.innerHTML = '<span></span> <span aria-hidden="true">→</span>'; btnPrev.firstChild.textContent = T.prev;
    btnNext.addEventListener("click", function(){ step(1); }); btnPrev.addEventListener("click", function(){ step(-1); });
    posEl = el("p", "qb-pos"); posEl.setAttribute("aria-live", "polite");
    nav.appendChild(btnNext); nav.appendChild(posEl); nav.appendChild(btnPrev);
    box.appendChild(top); box.appendChild(stage); box.appendChild(nav); box.appendChild(el("p", "qb-hint", T.hint));
    /* hidden pages with the same size, used to measure how many ayat fit */
    meas = el("div", "qb-book qb-measure"); meas.setAttribute("aria-hidden", "true");
    meas.appendChild(el("div", "qb-page qb-left")); meas.appendChild(el("div", "qb-spine")); meas.appendChild(el("div", "qb-page qb-right"));
    box.appendChild(meas);
    document.body.appendChild(box);
    box.addEventListener("keydown", function(e){
      if(e.target === sel) return;
      if(e.key === "ArrowLeft"){ e.preventDefault(); step(1); }
      else if(e.key === "ArrowRight"){ e.preventDefault(); step(-1); }
      else if(e.key === "Escape"){ e.preventDefault(); close(); }
    });
    var x0 = null, y0 = 0;
    stage.addEventListener("touchstart", function(e){ x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
    stage.addEventListener("touchend", function(e){
      if(x0 == null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if(Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx > 0 ? 1 : -1);   /* swipe to the right = next page, like turning an Arabic book */
    }, {passive: true});
    var rt; window.addEventListener("resize", function(){ if(box.hidden) return; clearTimeout(rt); rt = setTimeout(function(){ var p = cur; spreads = {}; layout(); if(p) go(p.s, null, p.first); }, 200); });
  }
  function layout(){
    single = window.innerWidth < 760;
    box.classList.toggle("qb-single", single);
  }

  /* ---------- filling pages ---------- */
  function headR(s){
    var h = el("div", "qb-shead");
    h.appendChild(el("p", "qb-sname", "سُورَةُ " + M.ar[s - 1])); h.lastChild.lang = "ar"; h.lastChild.dir = "rtl";
    if(s !== 1 && s !== 9){ var b = el("p", "qb-bism", BISM); b.lang = "ar"; b.dir = "rtl"; h.appendChild(b); }
    return h;
  }
  function headL(s){
    var h = el("div", "qb-shead qb-shead-l");
    h.appendChild(el("p", "qb-sname-l", T.surah + " " + s + ": " + NAMES[s - 1]));
    if(s !== 1 && s !== 9) h.appendChild(el("p", "qb-bism-l", T.bism));
    return h;
  }
  function arAyah(d, v){
    var sp = el("span", "qb-a"); sp.dataset.v = v; sp.lang = "ar";
    sp.appendChild(document.createTextNode(d.ar[v - 1] + " "));
    sp.appendChild(el("span", "qb-end", "\uFD3F" + arNum(v) + "\uFD3E"));
    sp.appendChild(document.createTextNode(" "));
    return sp;
  }
  function trAyah(d, v){
    var sp = el("span", "qb-t"); sp.dataset.v = v;
    sp.appendChild(el("sup", "qb-n", String(v)));
    sp.appendChild(document.createTextNode(d.tr[v - 1] + " "));
    return sp;
  }
  function both(d, v){   /* phone: one ayah block, Arabic then translation */
    var b = el("div", "qb-pair"); b.dataset.v = v;
    var a = el("p", "qb-pa"); a.lang = "ar"; a.dir = "rtl"; a.appendChild(arAyah(d, v)); b.appendChild(a);
    var t = el("p", "qb-pt"); t.appendChild(trAyah(d, v)); b.appendChild(t);
    return b;
  }
  function frame(page){ page.textContent = ""; var t = el("div", "qb-text"); page.appendChild(t); var f = el("div", "qb-foot"); page.appendChild(f); return t; }
  function fill(s, d, from, mR, mL){
    /* put ayat from 'from' on the page(s) until full; returns the first ayah that did not fit */
    var n = d.ar.length, v = from, tR = frame(mR), tL = single ? null : frame(mL);
    var arP, trP;
    if(from === 1){ tR.appendChild(headR(s)); if(!single) tL.appendChild(headL(s)); else tR.appendChild(headL(s)); }
    if(!single){ arP = el("p", "qb-ar"); arP.lang = "ar"; arP.dir = "rtl"; tR.appendChild(arP); trP = el("p", "qb-tr"); tL.appendChild(trP); }
    function over(t){ return t.scrollHeight > t.clientHeight + 1; }
    while(v <= n){
      var a, b, p;
      if(single){ p = both(d, v); tR.appendChild(p); }
      else { a = arAyah(d, v); arP.appendChild(a); b = trAyah(d, v); trP.appendChild(b); }
      if(over(tR) || (!single && over(tL))){
        if(v === from) { v++; break; }   /* one very long ayah: it gets the page alone (the page scrolls) */
        if(single) p.remove(); else { a.remove(); b.remove(); }
        break;
      }
      v++;
    }
    return v;
  }
  function paginate(s){
    if(spreads[s]) return Promise.resolve(spreads[s]);
    return surah(s).then(function(d){
      var list = [], v = 1, n = d.ar.length, mR = meas.querySelector(".qb-right"), mL = meas.querySelector(".qb-left");
      meas.classList.toggle("qb-single", single);
      while(v <= n){ var nx = fill(s, d, v, mR, mL); list.push(v); v = nx; }
      spreads[s] = list; return list;
    });
  }
  function render(s, i){
    var d = cache[s], list = spreads[s], from = list[i], to = (i + 1 < list.length ? list[i + 1] : d.ar.length + 1) - 1;
    fill(s, d, from, pgR, pgL);
    /* the visible pages may differ by a pixel from the measured ones: never show an ayah twice or lose one */
    pgR.querySelectorAll(".qb-a,.qb-pair").forEach(function(x){ if(+x.dataset.v > to) x.remove(); });
    pgL.querySelectorAll(".qb-t").forEach(function(x){ if(+x.dataset.v > to) x.remove(); });
    var pr = pgR.querySelector(".qb-foot"), pl = pgL.querySelector(".qb-foot");
    if(pr) pr.textContent = arNum(i + 1); if(pl) pl.textContent = String(i + 1);
    cur = {s: s, i: i, first: from, n: list.length};
    sel.value = s;
    posEl.textContent = T.surah + " " + s + " · " + T.page + " " + (i + 1) + " / " + list.length + " · " + from + (to > from ? "–" + to : "");
    btnPrev.disabled = (s === 1 && i === 0); btnNext.disabled = (s === 114 && i === list.length - 1);
    save("ikreBook", {s: s, v: from});
    pgR.querySelector(".qb-text").scrollTop = 0; if(pgL.querySelector(".qb-text")) pgL.querySelector(".qb-text").scrollTop = 0;
  }
  function go(s, i, v){
    /* open surah s at spread i, or at the spread that holds ayah v */
    posEl.textContent = T.loading;
    return paginate(s).then(function(list){
      if(i == null){ i = 0; if(v) for(var k = 0; k < list.length; k++) if(list[k] <= v) i = k; }
      if(i < 0) i = list.length - 1;
      render(s, i);
    });
  }
  function step(dir){
    if(busy || !cur) return;
    var s = cur.s, i = cur.i + dir;
    if(i >= cur.n){ if(s === 114) return; s++; i = 0; }
    else if(i < 0){ if(s === 1) return; s--; i = -1; }
    busy = true;
    var cls = dir > 0 ? "qb-out-next" : "qb-out-prev";
    function after(){ busy = false; }
    if(reduce){ go(s, i).then(after, after); return; }
    book.classList.add(cls);
    setTimeout(function(){
      go(s, i).then(function(){
        book.classList.remove(cls); book.classList.add(dir > 0 ? "qb-in-next" : "qb-in-prev");
        void book.offsetWidth; book.classList.remove("qb-in-next", "qb-in-prev"); after();
      }, after);
    }, 170);
  }

  /* ---------- open / close ---------- */
  var lastFocus = null;
  function open(s, v){
    if(!box) build();
    layout(); lastFocus = document.activeElement;
    box.hidden = false; document.documentElement.classList.add("qb-open");
    if(s == null){ var p = load("ikreBook", null); s = p && p.s ? p.s : 1; v = p && p.v ? p.v : 1; }
    go(s, null, v || 1);
    setTimeout(function(){ box.querySelector(".qb-close").focus(); }, 30);
  }
  function close(){
    box.hidden = true; document.documentElement.classList.remove("qb-open");
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function readerSurah(){
    var r = document.getElementById("qrReader"); if(!r || r.hidden) return null;
    var t = (document.getElementById("qrTitle") || {}).textContent || ""; var m = t.match(/^(\d+)\./); return m ? +m[1] : null;
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-qbook]"); if(!b) return;
    e.preventDefault(); var s = readerSurah(); open(s, s ? 1 : null);
  });
  /* the buttons get their text here, so the build only places them */
  document.querySelectorAll("[data-qbook] .qb-open-t").forEach(function(x){ x.textContent = x.closest("[data-qbook]").dataset.qbook === "long" ? T.openLong : T.open; });
  if(/[#&]book\b/.test(location.hash)) open();
})();
