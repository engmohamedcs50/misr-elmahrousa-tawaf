/* experiment: dashed path draw + airplane motion path */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var section = document.getElementById('process');
  if (!section || !window.gsap || !window.MotionPathPlugin) return;

  var layout = section.querySelector('.proc-layout');
  var steps = document.getElementById('procSteps');
  var art = document.getElementById('procArt');
  if (!layout || !steps || !art) return;

  var nums = [].slice.call(steps.querySelectorAll('.proc-num'));
  var frames = [].slice.call(art.querySelectorAll('.proc-frame'));
  if (nums.length < 3) return;

  gsap.registerPlugin(MotionPathPlugin);

  var NS = 'http://www.w3.org/2000/svg';
  var svg = null, plane = null, tl = null, parts = [];
  var GOLD = '#a8854e';

  function mk(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function center(node, origin) {
    var r = node.getBoundingClientRect();
    return { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 };
  }

  // catmull-rom through points, emitted as cubic beziers
  function smooth(pts) {
    var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' +
        c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
    }
    return d;
  }

  function clear() {
    if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
    if (svg && svg.parentNode) svg.parentNode.removeChild(svg);
    if (plane && plane.parentNode) plane.parentNode.removeChild(plane);
    svg = null; plane = null; parts = [];
  }

  function reveal(defs, d, W, H, opts) {
    var id = 'pmask' + parts.length;
    var mask = mk('mask', { id: id, maskUnits: 'userSpaceOnUse', x: -40, y: -40, width: W + 80, height: H + 80 });
    var mp = mk('path', { d: d, fill: 'none', stroke: '#fff', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    mask.appendChild(mp);
    defs.appendChild(mask);
    var p = mk('path', {
      d: d, fill: 'none', stroke: GOLD, 'stroke-width': opts.width,
      'stroke-dasharray': opts.dash, 'stroke-linecap': 'round',
      'mask': 'url(#' + id + ')', 'opacity': opts.opacity
    });
    svg.appendChild(p);
    var len = p.getTotalLength();
    mp.setAttribute('stroke-dasharray', len + ' ' + len);
    mp.setAttribute('stroke-dashoffset', len);
    parts.push({ maskPath: mp, len: len });
    return { path: p, mask: mp, len: len };
  }

  function build() {
    clear();
    var lr = layout.getBoundingClientRect();
    var W = Math.round(lr.width), H = Math.round(lr.height);
    if (W < 40 || H < 40) return;

    svg = mk('svg', { class: 'proc-svg', 'aria-hidden': 'true', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' });
    var defs = mk('defs', {});
    svg.appendChild(defs);
    layout.appendChild(svg);

    var A = center(nums[0], lr), B = center(nums[1], lr), C = center(nums[2], lr);
    var bow = Math.max(9, Math.min(20, Math.abs(B.y - A.y) * 0.13));
    var segA = smooth([A, { x: A.x - bow, y: (A.y + B.y) / 2 }, B]);
    var segB = smooth([B, { x: B.x - bow, y: (B.y + C.y) / 2 }, C]);

    var ar = art.getBoundingClientRect();
    var box = { left: ar.left - lr.left, top: ar.top - lr.top, w: ar.width, h: ar.height };
    var below = Math.max(54, lr.height * 0.12);
    var narrow = lr.width < 700;
    /* narrow screens: come to rest in the gap above the pictures, centred,
       clear of the fixed WhatsApp bubble. wide screens keep the old landing. */
    var rest = narrow
      ? { x: box.left + box.w * 0.5, y: box.top - 28 }
      : { x: box.left + box.w * 0.235, y: box.top + box.h * 0.475 };
    var flight = narrow
      ? smooth([
          C,
          { x: C.x - 6, y: C.y - Math.min(58, below * 0.62) },
          { x: rest.x + box.w * 0.30, y: rest.y - 26 },
          { x: rest.x + box.w * 0.12, y: rest.y - 8 },
          rest
        ])
      : smooth([
          C,
          { x: C.x - 6, y: C.y - Math.min(58, below * 0.62) },
          { x: box.left + box.w * 0.92, y: box.top + box.h * 0.70 },
          { x: box.left + box.w * 0.58, y: box.top + box.h * 0.58 },
          { x: box.left + box.w * 0.33, y: box.top + box.h * 0.555 },
          rest
        ]);

    var s1 = reveal(defs, segA, W, H, { width: 2, dash: '2 9', opacity: 1 });
    var s2 = reveal(defs, segB, W, H, { width: 2, dash: '2 9', opacity: 1 });
    var tr = reveal(defs, flight, W, H, { width: 2, dash: '1 10', opacity: 0.55 });

    plane = document.createElement('div');
    plane.className = 'proc-plane';
    plane.setAttribute('aria-hidden', 'true');
    plane.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>';
    layout.appendChild(plane);

    section.classList.add('proc-ready');

    var st = reduce ? null : { trigger: section, start: 'top 74%', end: 'bottom 100%', scrub: 0.7 };
    tl = gsap.timeline(st ? { scrollTrigger: st } : { paused: true });

    function light(i, at) {
      var row = nums[i].closest ? nums[i].closest('li') : null;
      var head = row ? row.querySelector('h3') : null;
      tl.to(nums[i], {
        backgroundColor: '#a8854e', color: '#ffffff', borderColor: '#a8854e',
        duration: 0.3, ease: 'power2.out'
      }, at);
      if (row) tl.to(row, { backgroundColor: 'rgba(200,162,83,.10)', duration: 0.4, ease: 'power2.out' }, at);
      if (head) tl.to(head, { color: '#8B6A2E', duration: 0.4, ease: 'power2.out' }, at);
      tl.fromTo(nums[i], { scale: 0.9 }, { scale: 1, duration: 0.36, ease: 'back.out(2)', transformOrigin: '50% 50%', clearProps: 'transform' }, at);
    }

    tl.set(plane, { opacity: 1 }, 2.14);
    light(0, 0);
    tl.to(s1.mask, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0.05);
    light(1, 1.0);
    tl.to(s2.mask, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 1.05);
    light(2, 2.0);
    tl.to(tr.mask, { strokeDashoffset: 0, duration: 2.2, ease: 'none' }, 2.15);
    tl.to(plane, {
      duration: 2.2, ease: 'none',
      motionPath: { path: tr.path, align: tr.path, alignOrigin: [0.5, 0.5], autoRotate: 90 }
    }, 2.15);

    var order = [frames[2], frames[1], frames[0]]; // kaaba, clock, nabawi as the plane passes
    order.forEach(function (f, i) {
      if (!f) return;
      var img = f.querySelector('img');
      tl.to(f, { y: -5, scale: 1.03, duration: 0.3, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 2.5 + i * 0.55);
      if (img) tl.to(img, { scale: 1.03, duration: 0.3, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 2.5 + i * 0.55);
    });

    window.__procTl = tl;
    if (reduce) tl.progress(1);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  build();

  var t = null;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(build, 220);
  });
  window.addEventListener('load', function () {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
})();
