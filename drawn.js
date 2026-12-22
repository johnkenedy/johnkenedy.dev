// The drawn edition: an SVG filter that makes inked lines "boil", ink outlines on cards and buttons,
// and the little canvas hearts redrawn as the owl.
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  // one filter for the whole page; a few seeds a second, like drawings swapped on a light table
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = '<filter id="jk-boil"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="1">' +
    '<animate attributeName="seed" values="1;5;9;3" dur="0.48s" repeatCount="indefinite" calcMode="discrete"/></feTurbulence>' +
    '<feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>' +
    '<filter id="jk-boil-soft"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="1" seed="4">' +
    '<animate attributeName="seed" values="4;8;2;6" dur="0.52s" repeatCount="indefinite" calcMode="discrete"/></feTurbulence>' +
    '<feDisplacementMap in="SourceGraphic" scale="1.3"/></filter>';
  document.body.prepend(svg);
  if (still && svg.pauseAnimations) svg.pauseAnimations();

  var targets = '.card, .btn, .pill, header nav .icons a, .menu-btn, .chip, .band, .note-play, .chat, .lang .bar2, .faq details summary .plus, ' +
    '.device .front, .ghost, .spec, .reach .ic, .code, .tapbox, .mod, .whos .emoji, .seg button, .plan .stepc, .plan .n, .chat .composer, .msg.you, .track .ico';
  function ink(el) {
    if (el.querySelector(':scope > .inkline')) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('inked');
    var s = document.createElement('span');
    s.className = 'inkline' + (el.matches('.ghost') ? ' dash faint' : '') + (el.matches('.device .front') ? ' thick' : '');
    el.appendChild(s);
  }
  document.querySelectorAll(targets).forEach(ink);
  // the chat writes its messages later
  new MutationObserver(function (list) {
    list.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.matches(targets)) ink(n); }); });
  }).observe(document.body, { childList: true, subtree: true });

  // scrolling the page makes every owl flap along, fading out once it stops
  var sb = 0, sbAt = 0, lastY = window.scrollY, lastT = performance.now();
  addEventListener('scroll', function () {
    var t = performance.now(), v = Math.abs(window.scrollY - lastY) / Math.max(1, t - lastT) * 1000;
    lastY = window.scrollY; lastT = t; sb = Math.min(1, v / 1200); sbAt = t;
  }, { passive: true });
  function scrollBeat() { return sb * Math.max(0, 1 - (performance.now() - sbAt) / 500); }

  // the owl, for every small canvas that used to hold a heart; same signature as before
  function jitter(seed, i, amt) {
    var a = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453, b = Math.sin(i * 39.346 + seed * 11.135) * 24634.6345;
    return [(a - Math.floor(a) - .5) * amt, (b - Math.floor(b) - .5) * amt];
  }
  window.jkDrawHeart = function (ctx, x, y, s, o) {
    o = o || {};
    var look = o.look || [0, 0], lid = o.lid || 0, mouth = o.mouth || 0, tilt = o.tilt || 0;
    var boil = still ? 0 : Math.floor(performance.now() / 130);
    s = s * .86;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    if (o.glow !== false) {
      var gr = Math.min(s * 1.1, o.room || s * 1.1), g = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
      g.addColorStop(0, 'rgba(232,165,75,.28)'); g.addColorStop(1, 'rgba(232,165,75,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.fill();
    }
    var J = function (px, py, i) { var d = jitter(boil, i, s * .018); return [px + d[0], py + d[1]]; };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // pointing at it doesn't make it talk: it flaps and hops a little
    // the owl that travels along a path flaps while it moves, not only while pointed at
    var cv = ctx.canvas, mv = cv._lp ? Math.hypot(cv.offsetLeft - cv._lp[0], cv.offsetTop - cv._lp[1]) : 0;
    cv._lp = [cv.offsetLeft, cv.offsetTop]; cv._mv = (cv._mv || 0) * .85 + Math.min(mv, 20) * .15;
    var beat = Math.max(Math.min(1, mouth * 1.6), Math.min(1, cv._mv / 1.5), scrollBeat());
    var flap = beat > .05 ? (Math.sin(performance.now() / 70) + 1) / 2 * beat : 0;
    ctx.translate(0, -flap * s * .06);
    // feet
    ctx.strokeStyle = '#E8A54B'; ctx.lineWidth = s * .04;
    [-1, 1].forEach(function (side) { [-.04, .03].forEach(function (toe, n) {
      var a = J(side * s * .16 + toe * s, s * .63, 30 + n + (side > 0 ? 2 : 0));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + toe * s * .6, a[1] + s * .08); ctx.stroke();
    }); });
    // body
    ctx.beginPath();
    for (var k = 0; k <= 28; k++) {
      var t = (k % 28) / 28 * Math.PI * 2, ry = s * (Math.sin(t) < 0 ? .5 : .58);
      var p = J(Math.cos(t) * s * .5, s * .08 + Math.sin(t) * ry, k);
      k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
    }
    ctx.closePath(); ctx.fillStyle = '#3B2E4F'; ctx.fill(); ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .035; ctx.stroke();
    // wings: folded, or lifted while it flaps
    [-1, 1].forEach(function (side, n) {
      var a = J(side * s * .46, s * .02, 50 + n), m = J(side * s * (.6 + .25 * flap), s * (.3 - .42 * flap), 52 + n), b = J(side * s * (.4 + .38 * flap), s * (.52 - .52 * flap), 54 + n);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + s * .06, a[0], a[1] + s * .04); ctx.closePath();
      ctx.fillStyle = '#4A3B62'; ctx.fill(); ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .022; ctx.stroke();
    });
    ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .035;
    // tufts
    [-1, 1].forEach(function (side, n) {
      var a = J(side * s * .44, -s * .3, 40 + n), m = J(side * s * .52, -s * .64, 42 + n), b = J(side * s * .28, -s * .42, 44 + n);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
    });
    // belly feathers
    ctx.strokeStyle = 'rgba(241,230,207,.5)'; ctx.lineWidth = s * .022;
    [[-.16, .34], [.1, .34], [-.03, .46]].forEach(function (f, n) {
      var a = J(s * (f[0] - .09), s * f[1], 60 + n), m = J(s * f[0], s * (f[1] + .05), 63 + n), b = J(s * (f[0] + .09), s * f[1], 66 + n);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
    });
    // eyes
    var r = s * .2;
    [-1, 1].forEach(function (side, n) {
      var c = J(side * s * .22, -s * .16, 80 + n);
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); ctx.fillStyle = '#E8A54B'; ctx.fill(); ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .035; ctx.stroke();
      var px = c[0] + look[0] * r * .38, py = c[1] + look[1] * r * .38;
      ctx.beginPath(); ctx.arc(px, py, r * .48, 0, 7); ctx.fillStyle = '#0B0909'; ctx.fill();
      ctx.beginPath(); ctx.arc(px - r * .18, py - r * .2, r * .15, 0, 7); ctx.fillStyle = '#FFF6E4'; ctx.fill();
      if (lid > .01) { ctx.save(); ctx.beginPath(); ctx.arc(c[0], c[1], r + .5, 0, 7); ctx.clip(); ctx.fillStyle = '#3B2E4F'; ctx.fillRect(c[0] - r - 1, c[1] - r - 1, r * 2 + 2, (r * 2 + 2) * lid); ctx.restore(); }
    });
    // raised brow
    var b0 = J(s * .06, -s * .42, 90), bm = J(s * .24, -s * .54, 91), b1 = J(s * .42, -s * .4, 92);
    ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.quadraticCurveTo(bm[0], bm[1], b1[0], b1[1]); ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .045; ctx.stroke();
    // beak, opening while it talks
    var top = J(0, 0, 95);
    ctx.beginPath(); ctx.moveTo(top[0] - s * .06, top[1]); ctx.lineTo(top[0] + s * .06, top[1]); ctx.lineTo(top[0], top[1] + s * .1); ctx.closePath();
    ctx.fillStyle = '#E8A54B'; ctx.fill(); ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .022; ctx.stroke();
    if (false) {
      var drop = s * .07 * mouth;
      ctx.beginPath(); ctx.moveTo(top[0] - s * .045, top[1] + s * .06 + drop); ctx.lineTo(top[0] + s * .045, top[1] + s * .06 + drop); ctx.lineTo(top[0], top[1] + s * .13 + drop); ctx.closePath();
      ctx.fillStyle = '#E8A54B'; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };
})();
