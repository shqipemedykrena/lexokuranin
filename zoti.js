/* Ikre: Names of Allah grid (zoti-yt.html), written by build/zoti.py.
   Data in window.ZNAMES = [{n, a (Arabic), m, x, ev:[["20:82","20:82"]], ch, pg, k (other spelling for search)}].
   Source of the names and explanations (owner, 29 Oct): the book by Dr. 'Abdur-Razzaaq al-Badr. */
(function(){
  var D = window.ZNAMES, grid = document.getElementById("znGrid"), q = document.getElementById("znFind"), cnt = document.getElementById("znCount");
  if(!D || !grid) return;
  var L = JSON.parse(grid.dataset.l);
  function norm(s){ return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’'‘`\-\s]/g, ""); }
  function el(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
  /* the book is a numbered source at the bottom of the page */
  var book = null; document.querySelectorAll(".fn-list li").forEach(function(x){ if(!book && /al-Badr/.test(x.textContent)) book = x; });
  D.forEach(function(d, i){
    var b = el("button", "zn-card"); b.type = "button"; b.setAttribute("aria-expanded", "false"); b.id = "zn-" + i;
    b.appendChild(el("span", "zn-n", i + 1));
    var nm = el("span", "zn-name", d.n);
    if(d.a){ var ar = el("span", "zn-ar", d.a); ar.lang = "ar"; ar.dir = "rtl"; nm.appendChild(ar); }
    b.appendChild(nm); b.appendChild(el("span", "zn-m", d.m));
    var det = el("div", "zn-det"); det.hidden = true;
    det.appendChild(el("p", null, d.x));
    if(d.ev && d.ev.length){
      var p = el("p", "zn-ev"); p.appendChild(el("span", null, L.ev + " "));
      d.ev.forEach(function(e, k){ if(k) p.appendChild(document.createTextNode(", ")); var a = el("a", null, e[1]); a.href = "kurani.html#" + e[0]; p.appendChild(a); });
      det.appendChild(p);
    }
    var pg = el("p", "zn-src", L.where.replace("{c}", d.ch).replace("{p}", d.pg));
    if(book){ var sp = el("sup", "fn"); var a2 = el("a", null, book.id.replace("fn-", "")); a2.href = "#" + book.id; a2.setAttribute("aria-label", L.src.replace(":", "") + " " + a2.textContent); sp.appendChild(a2); pg.appendChild(sp); }
    det.appendChild(pg);
    /* read aloud (owner, 29 Nov): one button at the top of the opened Name, plays the explanation and the box */
    var RA = window.ZREFLECT, au = RA && RA.au && RA.au[String(i)];
    if(au){
      var pb = el("button", "zn-play"); pb.type = "button"; pb.dataset.src = au;
      pb.innerHTML = '<svg class="zp-hp" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="13" width="4" height="7" rx="1.5" fill="currentColor"/><rect x="17" y="13" width="4" height="7" rx="1.5" fill="currentColor"/></svg><span></span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path class="zp-i" d="M8 5v14l11-7z" fill="currentColor"/></svg>';
      pb.querySelector("span").textContent = RA.listen[0];
      pb.addEventListener("click", function(){ zPlay(pb); });
      det.insertBefore(pb, det.firstChild);
    }
    /* "think about it" example to the right of the explanation (owner, 28 Nov; data from build/zoti_reflect.py) */
    var RF = window.ZREFLECT, rt = RF && RF.r && RF.r[String(i)];
    if(rt){
      var main = el("div", "zn-dmain"); while(det.firstChild) main.appendChild(det.firstChild);
      var as = el("aside", "zn-ref");
      if(RF.img){ var im = el("img", "zn-refimg"); im.src = RF.img + "160.webp"; im.srcset = RF.img + "96.webp 96w, " + RF.img + "160.webp 160w, " + RF.img + "240.webp 240w"; im.sizes = "80px"; im.width = 80; im.height = 80; im.alt = ""; im.loading = "lazy"; as.appendChild(im); }
      as.appendChild(el("p", "zn-refk", RF.label));
      var tp = el("p"); rt.split(/\[\[|\]\]/).forEach(function(t, k){ if(t) tp.appendChild(k % 2 ? el("strong", "zn-refq", t) : document.createTextNode(t)); }); as.appendChild(tp);
      det.appendChild(main); det.appendChild(as); det.classList.add("zn-has-ref");
    }
    var w = el("div", "zn-item"); w.appendChild(b); w.appendChild(det); w.dataset.k = norm(d.n + " " + (d.k || "") + " " + d.m);
    b.addEventListener("click", function(){ var o = det.hidden; det.hidden = !o; b.setAttribute("aria-expanded", String(o)); w.classList.toggle("open", o); });
    grid.appendChild(w);
  });
  var zA = null, zB = null;
  function zSet(b, on){ b.classList.toggle("on", on); b.querySelector("span").textContent = window.ZREFLECT.listen[on ? 1 : 0];
    b.querySelector(".zp-i").setAttribute("d", on ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z"); }
  function zPlay(b){
    if(zB === b && zA && !zA.paused){ zA.pause(); zSet(b, false); return; }
    if(zB !== b){ if(zA){ zA.pause(); } if(zB) zSet(zB, false); zA = new Audio(b.dataset.src); zB = b; zA.addEventListener("ended", function(){ zSet(b, false); }); }
    zA.play(); zSet(b, true);
  }
  function filter(){
    var k = norm(q.value || ""), n = 0;
    grid.querySelectorAll(".zn-item").forEach(function(w){ var on = !k || w.dataset.k.indexOf(k) > -1; w.hidden = !on; if(on) n++; });
    if(cnt) cnt.textContent = L.count.replace("{n}", n);
  }
  if(q) q.addEventListener("input", filter);
  filter();
})();
