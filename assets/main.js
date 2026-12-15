(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('no-motion');

  /* ---------- whatsapp prefilled links ---------- */
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    var base = 'https://wa.me/201557332338?text=';
    a.setAttribute('href', base + encodeURIComponent(a.getAttribute('data-wa')));
  });

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- hero video: pick the right file ---------- */
  var video = document.getElementById('heroVideo');
  if (video) {
    var small = window.matchMedia('(max-width: 760px)').matches;
    var src = small ? video.dataset.srcMobile : video.dataset.srcDesktop;
    var source = video.querySelector('source');
    if (source) source.src = src; else video.src = src;
    video.load();
    video.addEventListener('loadeddata', function () { video.classList.add('is-ready'); }, { once: true });
    var play = video.play();
    if (play && play.catch) play.catch(function () {});
  }

  /* ---------- header state ---------- */
  var header = document.getElementById('siteHeader');
  var onScroll = function () {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('mainNav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        btn.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- reveal + motion ---------- */
  if (!window.gsap || reduce) {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      el.style.opacity = 1; el.style.transform = 'none';
    });
    return finish();
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power2.out' });

  // staggered reveals, batched per viewport
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: function (batch) {
      gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', overwrite: true });
    }
  });

  // hero content: gentle rise on load

  // hero parallax
  var heroMedia = document.querySelector('.hero-media');
  if (heroMedia) {
    gsap.to(heroMedia, {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  // hero glass cards lift

  // package cards

  // services

  // features

  // easy process: layers move at different speeds
  var art = document.getElementById('procArt');
  if (art) {
    var layers = [
      { sel: '.proc-kaaba', y: -40 },
      { sel: '.proc-clock', y: -110 },
      { sel: '.proc-madinah', y: -70 }
    ];
    layers.forEach(function (l) {
      var el = art.querySelector(l.sel);
      if (!el) return;
      gsap.to(el, {
        y: l.y, ease: 'none',
        scrollTrigger: { trigger: art, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
      });
    });
    }

  /* ---------- reviews carousel ---------- */
  var stack = document.getElementById('revStack');
  var dots = document.getElementById('revDots');
  if (stack && dots) {
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.rev-card'));
    var btns = Array.prototype.slice.call(dots.querySelectorAll('button'));
    var i = 0, timer = null;

    function show(n) {
      i = (n + cards.length) % cards.length;
      cards.forEach(function (c, k) { c.classList.toggle('is-active', k === i); });
      btns.forEach(function (b, k) { b.classList.toggle('is-active', k === i); });
    }
    function start() {
      stop();
      timer = setInterval(function () { show(i + 1); }, 6500);
    }
    function stop() { if (timer) clearInterval(timer); }

    btns.forEach(function (b, k) {
      b.addEventListener('click', function () { show(k); start(); });
    });
    stack.addEventListener('mouseenter', stop);
    stack.addEventListener('mouseleave', start);

    // swipe
    var sx = null;
    stack.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; stop(); }, { passive: true });
    stack.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) show(i + (dx > 0 ? -1 : 1));
      sx = null; start();
    });

    show(0); start();
  }

  function finish() {}
  ScrollTrigger.refresh();
})();

/* ---------- gallery + lightbox ---------- */
(function () {
  var grid = document.getElementById('galGrid');
  if (!grid) return;
  var chips = [].slice.call(document.querySelectorAll('.gal-chip'));
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('is-on'); });
      c.classList.add('is-on');
      var f = c.getAttribute('data-filter');
      [].slice.call(grid.children).forEach(function (it) {
        it.classList.toggle('is-hidden', !(f === 'all' || it.getAttribute('data-cat') === f));
      });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });

  var lb = document.getElementById('lightbox');
  var img = document.getElementById('lbImg');
  var cap = document.getElementById('lbCap');
  var cnt = document.getElementById('lbCount');
  var list = [], idx = 0;

  function visible() {
    return [].slice.call(grid.children).filter(function (el) { return !el.classList.contains('is-hidden'); });
  }
  function show(i) {
    list = visible();
    if (!list.length) return;
    idx = (i + list.length) % list.length;
    var el = list[idx];
    img.src = el.getAttribute('data-full');
    img.alt = el.getAttribute('data-cap') || '';
    cap.textContent = el.getAttribute('data-cap') || '';
    cnt.textContent = (idx + 1) + ' / ' + list.length;
  }
  function open(el) {
    list = visible(); idx = list.indexOf(el);
    lb.hidden = false; document.body.style.overflow = 'hidden'; show(idx);
  }
  function close() { lb.hidden = true; document.body.style.overflow = ''; }

  grid.addEventListener('click', function (e) {
    var it = e.target.closest('.gal-item');
    if (it) open(it);
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
  document.getElementById('lbNext').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx + 1);
    else if (e.key === 'ArrowRight') show(idx - 1);
  });
})();
