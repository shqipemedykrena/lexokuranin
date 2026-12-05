/* Step films for the Reflection pages (5 Dec 2026): one Unreal Engine clip per step, shown in the sticky stage (#pseStage)
   over the page's own 3D scene. The 3D scene keeps working underneath: when the reader moves a slider of a step, the clip
   fades out and the 3D picture (which answers the slider) shows; a few sliders scrub their step's clip instead.
   Script tag: <script src="stepfilm.js" data-base="films/reflect/" data-poster="img/films/reflect/" data-clips='["a0","a1",...]' data-scrub='{"gjHour":[1,0,23.5]}'>
   data-clips: one clip name per step (index = data-scene), null keeps the 3D. data-scrub: input id -> [step, min, max]. */
(function () {
  var me = document.currentScript, D = (me && me.dataset) || {};
  var stage = document.getElementById('pseStage'); if (!stage || !D.clips) return;
  var clips = JSON.parse(D.clips), scrub = D.scrub ? JSON.parse(D.scrub) : {}, base = D.base || '', pbase = D.poster || base;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent = '.sf-v{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s ease;z-index:1;pointer-events:none;background:#05070f}' +
    '.sf-v.on{opacity:1}.pse-stage .pse-hint{z-index:2}';
  document.head.appendChild(css);
  var vids = clips.map(function (c) {
    if (!c) return null;
    var v = document.createElement('video'); v.className = 'sf-v'; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true'); v.preload = 'none'; v.poster = pbase + c + '-1280.webp'; v.src = base + c + '.mp4';
    stage.appendChild(v); return v;
  });
  var scrubbing = {}, scrubFn = {}; Object.keys(scrub).forEach(function (id) { scrubbing[scrub[id][0]] = true; });
  var cur = -1, touched = {};
  function show(k) {
    if (k === cur) return; cur = k;
    vids.forEach(function (v, j) {
      if (!v) return;
      var on = j === k && !touched[j];
      v.classList.toggle('on', on);
      if (on) { if (v.preload === 'none') v.preload = 'auto'; if (scrubbing[j]) { if (scrubFn[j]) scrubFn[j](); } else if (!RM) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
      else v.pause();
      var nx = vids[k + 1]; if (nx && nx.preload === 'none') nx.preload = 'metadata';
    });
  }
  var steps = Array.prototype.slice.call(document.querySelectorAll('.pse-step'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) show(+e.target.getAttribute('data-scene') || 0); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  } else show(0);
  /* a slider of a step: either scrub that step's clip, or let the 3D scene answer it (the clip fades away) */
  steps.forEach(function (s) {
    var k = +s.getAttribute('data-scene') || 0;
    Array.prototype.forEach.call(s.querySelectorAll('input[type=range]'), function (inp) {
      var sc = scrub[inp.id];
      function sync() {   /* the clip shows the moment the slider points at */
        var v = vids[k]; if (!v) return;
        var go = function () { var d = v.duration || 0; if (d) { try { v.currentTime = Math.max(0, Math.min(d - 0.05, (inp.value - sc[1]) / (sc[2] - sc[1]) * d)); } catch (e) {} } };
        if (v.readyState < 1) { v.preload = 'auto'; v.addEventListener('loadedmetadata', go, { once: true }); v.load(); } else go();
        v.pause();
      }
      if (sc && sc[0] === k) scrubFn[k] = sync;
      inp.addEventListener('input', function () {
        var v = vids[k]; if (!v) return;
        if (sc) sync();
        else if (!touched[k]) { touched[k] = true; v.classList.remove('on'); v.pause(); }
      });
    });
  });
})();
