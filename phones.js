(function () {
  var PAPER = '#F1E6CF', INK = '#0E0B10', AMBER = '#E8A54B', NS = 'http://www.w3.org/2000/svg';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = null;
  addEventListener('mousemove', function (e) { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });

  function shape(d, n) {
    var p = document.createElementNS(NS, 'path'), pts = [], len, i, q;
    p.setAttribute('d', d); len = p.getTotalLength();
    for (i = 0; i < n; i++) { q = p.getPointAtLength(len * i / n); pts.push([q.x, q.y]); }
    pts.wob = Math.min(1.7, len / n * .3); return pts;
  }
  function frac(v) { return v - Math.floor(v); }
  function wob(x, y, i, boil, amt) {
    return [x + (frac(Math.sin(i * 12.9898 + boil * 78.233) * 43758.547) - .5) * amt,
            y + (frac(Math.sin(i * 39.346 + boil * 11.135) * 24634.635) - .5) * amt];
  }
  function trace(c, pts, boil, amt) {
    var q = pts.map(function (p, i) { return wob(p[0], p[1], i, boil, amt); }), n = q.length, i, a, b;
    c.beginPath(); c.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
    for (i = 0; i < n; i++) { a = q[i]; b = q[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    c.closePath();
  }
  function sticker(c, pts, fill, boil, w) {
    trace(c, pts, boil, pts.wob); c.fillStyle = fill; c.fill();
    if (w !== 0) { c.strokeStyle = PAPER; c.lineWidth = w || 3.5; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
  }
  function line(c, a, col, w, boil, id) {
    c.beginPath();
    var p = wob(a[0], a[1], id, boil, 1.2); c.moveTo(p[0], p[1]);
    if (a.length === 4) { p = wob(a[2], a[3], id + 1, boil, 1.2); c.lineTo(p[0], p[1]); }
    else { p = wob(a[2], a[3], id + 1, boil, 1.2); var q = wob(a[4], a[5], id + 2, boil, 1.2); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
  }
  function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }

  function face(c, o) {
    c.save(); c.translate(o.x, o.y); c.scale(o.k, o.k);
    [-1, 1].forEach(function (side, i) {
      var e = wob(side * 20, -10, 500 + i, o.boil, 1.1), r = 11.5, pr = r * .5, px, py;
      disc(c, e[0], e[1], r, AMBER);
      px = e[0] + o.look[0] * (r - pr - 1); py = e[1] + o.look[1] * (r - pr - 1);
      disc(c, px, py, pr, INK); disc(c, px - pr * .36, py - pr * .4, pr * .32, '#FFF6E4');
      var lid = Math.max(o.blink, side < 0 ? o.lidL : o.lidR);
      if (lid > .01) {
        c.save(); c.beginPath(); c.arc(e[0], e[1], r + .4, 0, 7); c.clip();
        c.fillStyle = o.skin; c.fillRect(e[0] - r - 1, e[1] - r - 1, r * 2 + 2, (r * 2 + 2) * lid); c.restore();
        if (lid < .85) line(c, [e[0] - r * .92, e[1] - r + r * 2 * lid, e[0] + r * .92, e[1] - r + r * 2 * lid], PAPER, 2.2, o.boil, 520 + i * 3);
        else line(c, [e[0] - r * .8, e[1] + 1, e[0], e[1] + 7, e[0] + r * .8, e[1] + 1], PAPER, 2.6, o.boil, 530 + i * 3);
      }
      c.beginPath(); c.arc(e[0], e[1], r, 0, 7); c.strokeStyle = PAPER; c.lineWidth = 3; c.stroke();
    });
    line(c, [8, -27 - o.brow, 20, -34 - o.brow, 33, -26 - o.brow], PAPER, 3.2, o.boil, 600);
    if (o.open > .06) {
      c.beginPath(); c.ellipse(0, 10, 7.5, 3 + 7 * o.open, 0, 0, 7); c.fillStyle = '#1A0E0A'; c.fill();
      c.save(); c.clip(); disc(c, 0, 15 + 5 * o.open, 6, '#F08A6B'); c.restore();
    } else {
      c.beginPath(); c.moveTo(-8, 8); c.bezierCurveTo(-4, 8 + 4.8 * o.smile, 4, 8 + 4.8 * o.smile, 8, 8);
      c.strokeStyle = PAPER; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke();
    }
    c.restore();
  }
  function ease(a, b, k) { return a + (b - a) * k; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(v) { v = clamp(v); return v * v * (3 - 2 * v); }

  var S = {
    rim: shape('M0 -37A37 37 0 1 1 -.1 -37Z', 46), glass: shape('M0 -28A28 28 0 1 1 -.1 -28Z', 40),
    handle: shape('M25 33L33 25L58 48Q64 54 59 59Q54 64 48 58Z', 34), collar: shape('M22 31L31 22L37 28L28 37Z', 20),
    body: shape('M-27 -50L27 -50L27 22L-27 22Z', 56), wood: shape('M-27 21Q-18 27 -9 21Q0 27 9 21Q18 27 27 21L5 54Q0 60 -5 54Z', 44),
    lead: shape('M-8 49L8 49L3 57Q0 61 -3 57Z', 18), ferrule: shape('M-28 -62L28 -62L28 -49L-28 -49Z', 40),
    rubber: shape('M-26 -61L-26 -72Q-26 -82 -14 -82L14 -82Q26 -82 26 -72L26 -61Z', 40),
    cloud: shape('M-38 24C-62 24 -62 -6 -42 -9C-42 -34 -14 -42 -2 -25C10 -44 42 -34 38 -9C60 -7 60 24 38 24Z', 60),
    phone: shape('M-9 -25L9 -25Q16 -25 16 -18L16 18Q16 25 9 25L-9 25Q-16 25 -16 18L-16 -18Q-16 -25 -9 -25Z', 38),
    watch: shape('M0 -36A40 40 0 1 1 -.1 -36Z', 50), dial: shape('M0 -26A30 30 0 1 1 -.1 -26Z', 42),
    stem: shape('M-6 -47L6 -47L6 -33L-6 -33Z', 26), cap: shape('M-15 -54Q-15 -62 -8 -62L8 -62Q15 -62 15 -54Q15 -47 8 -47L-8 -47Q-15 -47 -15 -54Z', 26),
    ear: shape('M26 -30L33 -37Q37 -41 41 -37Q45 -33 41 -29L34 -22Z', 24)
  };
  var ROWS = [[-66, 40, 26], [-66, 84, 0], [-54, 118, 0], [-54, 62, 30], [-66, 30, 44]];

  var toys = [
    { glow: '94,145,138', skin: '#3F6E68', lids: [.32, .1], on: { lids: [0, 0], smile: 1.6 },
      draw: function (c, s) {
        var t = s.go, bx = -4 + Math.sin(s.t / 1500) * 5 * (1 - t), by = ease(-8, 2, t) + Math.cos(s.t / 1900) * 3 * (1 - t);
        ROWS.forEach(function (r, i) {
          var y = -44 + i * 24, bad = i === 2;
          c.lineCap = 'round'; c.lineWidth = 5;
          function bar(x0, w, col) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.strokeStyle = col; c.stroke(); }
          bar(r[0], r[1], bad ? (t > .5 ? 'rgba(130,166,96,.95)' : 'rgba(201,84,70,.95)') : 'rgba(241,230,207,.2)');
          if (r[2]) bar(r[0] + r[1] + 12, r[2], bad ? (t > .5 ? 'rgba(130,166,96,.55)' : 'rgba(201,84,70,.55)') : 'rgba(241,230,207,.12)');
        });
        c.save(); c.translate(bx, by); c.rotate(ease(-.05, .06, t));
        sticker(c, S.handle, '#8A5A34', s.boil); sticker(c, S.collar, '#C89A54', s.boil);
        sticker(c, S.rim, '#6FA39B', s.boil); sticker(c, S.glass, '#3F6E68', s.boil, 2.4);
        line(c, [-31, -6, -30, -22, -18, -30], 'rgba(255,246,228,.6)', 3, s.boil, 90);
        s.face(0, 4, .68); c.restore();
      } },
    { glow: '217,154,62', skin: '#C98A38', lids: [0, .28], on: { lids: [0, 0], smile: 1.6 }, k: .92, y: 12,
      draw: function (c, s) {
        var t = s.go, p = Math.min(1, t / .8), up = smooth((t - .8) / .2), busy = p > 0 && p < 1, crumbs = null, spin = 0;
        var x = ease(ease(-14, -58 + 104 * p, Math.min(1, p * 6)), 26, up), y = 8 - up * 30, turn = .24, edge = -66 + p * 124, float = Math.sin(s.t / 900) * 2 - 2;
        if (busy) float = -Math.abs(Math.sin(s.t / 55)) * 2.4;
        if (s.wipe) {
          var e = s.wipe, rub = clamp((e - .22) / .56), flip = smooth(e / .2) * (1 - smooth((e - .8) / .2)), touch = 50 - 112 * rub, lean = Math.PI + ease(-.3, .3, smooth(rub));
          edge = Math.min(edge, touch + 4);
          if (rub > 0 && rub < 1) touch += Math.sin(s.t / 38) * 7;
          x = ease(e < .5 ? x : -14, touch - 4 - 82 * Math.sin(lean), flip) - (e < .5 ? 26 : 0) * Math.sin(flip * Math.PI);
          y = ease(e < .5 ? y : 8, 60 + 82 * Math.cos(lean), flip); turn = ease(.24, lean, flip); spin = flip;
          float *= 1 - flip;
          if (rub > 0 && rub < 1) crumbs = touch;
        }
        c.font = '700 34px Caveat, cursive'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
        line(c, [-66, 74, 62, 73], 'rgba(241,230,207,.28)', 1.6, s.boil, 300);
        c.save(); c.beginPath(); c.rect(-66, 30, Math.max(0, edge + 66), 56); c.clip(); c.fillStyle = PAPER; c.fillText('it passes', -56, 66); c.restore();
        c.save(); c.translate(x + 4, y + float); c.rotate(turn); c.translate(0, -4);
        sticker(c, S.rubber, '#A84E3E', s.boil); sticker(c, S.ferrule, '#9C9384', s.boil, 2.6);
        sticker(c, S.wood, '#E3C391', s.boil); sticker(c, S.body, '#D99A3E', s.boil);
        c.save(); trace(c, S.body, s.boil, S.body.wob); c.clip(); c.fillStyle = 'rgba(120,66,16,.28)'; c.fillRect(13, -50, 16, 74); c.fillStyle = 'rgba(255,240,205,.28)'; c.fillRect(-22, -50, 6, 74); c.restore();
        sticker(c, S.lead, '#2A1A14', s.boil, 0);
        c.translate(0, -8); c.rotate(-Math.PI * spin); s.face(0, 0, .82); c.restore();
        if (crumbs !== null) for (var n = 0; n < 9; n++) {
          var age = frac(s.t / 480 + n / 9), dir = n % 2 ? 1 : -1;
          c.globalAlpha = 1 - age * age; disc(c, crumbs + dir * (24 + age * (10 + n * 1.6)), 66 - 16 * Math.sin(age * 3.14) + age * 10, 2.4 - age, n % 3 ? '#D9796A' : PAPER);
        }
        c.globalAlpha = 1;
      } },
    { glow: '107,134,163', skin: '#6B86A3', lids: [0, 0], on: { lids: [.45, .45], smile: -.9 }, y: -22,
      draw: function (c, s) {
        var t = s.go, col = t > .5 ? '#5C6069' : '#6B86A3', i, p;
        for (i = 0; i < 4; i++) {
          p = frac(i / 4 + (t > .5 ? 0 : s.t / 1600)); c.globalAlpha = t > .5 ? .22 : 1 - Math.abs(p - .5) * 1.2;
          disc(c, -8, 31 + p * 22, 2.2, AMBER); disc(c, 8, 53 - p * 22, 2.2, PAPER);
        }
        c.globalAlpha = 1;
        if (t > .5) { line(c, [-8, 35, 8, 50], '#C95446', 4, s.boil, 340); line(c, [8, 35, -8, 50], '#C95446', 4, s.boil, 344); }
        c.save(); c.translate(0, 84);
        if (t > 0) { var g = c.createRadialGradient(0, 0, 4, 0, 0, 40); g.addColorStop(0, 'rgba(232,165,75,' + .45 * t + ')'); g.addColorStop(1, 'rgba(232,165,75,0)'); disc(c, 0, 0, 40, g); }
        sticker(c, S.phone, t > .5 ? '#E8A54B' : '#2A211B', s.boil, 3); line(c, [-4, -19, 4, -19], t > .5 ? INK : 'rgba(241,230,207,.7)', 2.6, s.boil, 362);
        if (t > .5) { line(c, [-7, 1, -2, 6], INK, 3.4, s.boil, 350); line(c, [-2, 6, 7, -6], INK, 3.4, s.boil, 353); }
        else { line(c, [-7, -7, 7, -7], 'rgba(241,230,207,.5)', 2.2, s.boil, 356); line(c, [-7, 0, 3, 0], 'rgba(241,230,207,.3)', 2.2, s.boil, 359); }
        c.restore();
        c.save(); c.translate(0, Math.sin(s.t / 1300) * 2.5 + t * 5);
        sticker(c, S.cloud, col, s.boil); line(c, [-46, 4, -47, -4, -39, -5], 'rgba(255,246,228,.5)', 3, s.boil, 90);
        line(c, [-30, -20, -26, -28, -16, -29], 'rgba(255,246,228,.5)', 3, s.boil, 94);
        s.skin = col; s.face(0, 2, 1); c.restore();
      } },
    { glow: '150,96,130', skin: '#5E3F58', lids: [.12, 0], on: { lids: [0, 0], smile: .3, open: .5, brow: 4 },
      draw: function (c, s) {
        var left = s.left / 300, run = s.on ? 1 : 0;
        c.save(); c.rotate(run ? Math.sin(s.t / 60) * .012 : Math.sin(s.t / 1400) * .04);
        sticker(c, S.stem, '#C89A54', s.boil); c.save(); c.translate(0, run ? 3 : 0); sticker(c, S.cap, '#C89A54', s.boil); c.restore();
        sticker(c, S.ear, '#C89A54', s.boil);
        sticker(c, S.watch, '#8F6284', s.boil); sticker(c, S.dial, '#5E3F58', s.boil, 2.2);
        c.beginPath(); c.arc(0, 4, 35, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.strokeStyle = AMBER; c.lineWidth = 5; c.lineCap = 'butt'; c.stroke();
        s.face(0, 9, .72); c.restore();
      } }
  ];

  function clock(n) { return '0' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }

  [].forEach.call(document.querySelectorAll('.toy'), function (el, i) {
    var spec = toys[i], slot = el.closest('.slot'), cv = el.querySelector('canvas'), c = cv.getContext('2d');
    var card = el.querySelector('.tcode'), pill = el.querySelector('.tpill'), texts = [].slice.call(el.querySelectorAll('template'));
    var s = { t: 0, boil: 0, go: 0, on: false, wipe: 0, left: 300, skin: spec.skin }, look = [0, 0], blink = 0, nextBlink = 1800 + i * 700, squash = 1, vel = 0;
    var lid = spec.lids.slice(), smile = 1, open = 0, brow = 0, started = 0, last = 0, lastBoil = -1;

    s.face = function (x, y, k) { face(c, { x: x, y: y, k: k, boil: s.boil, look: look, blink: blink, lidL: lid[0], lidR: lid[1], smile: smile, open: open, brow: brow, skin: s.skin }); };
    function text() {
      var tp = texts[s.on ? 1 : 0]; card.innerHTML = tp.innerHTML;
      pill.lastChild.textContent = tp.dataset.pill; pill.setAttribute('aria-pressed', s.on);
      el.classList.toggle('done', s.on);
    }
    function tap() {
      if (s.wipe) return;
      s.on = !s.on; if (i === 1 && !s.on && !still) s.wipe = .001;
      started = performance.now(); s.left = 300; vel = -.011; s.skin = spec.skin; text(); if (still) draw(performance.now()); }
    el.tap = tap;

    function draw(now) {
      var dt = Math.min(50, now - last || 16); last = now;
      var r = cv.getBoundingClientRect(), w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      s.t = still ? 0 : now; s.boil = still ? 1 : Math.floor(now / 130);
      if (s.wipe) { s.wipe += dt / 2300; if (s.wipe >= 1) s.wipe = s.go = 0; }
      else s.go = still ? (s.on ? 1 : 0) : clamp(s.go + (s.on ? dt : -dt * 2) / (i === 1 ? 1300 : 450));
      if (i === 3 && s.on) {
        s.left = Math.max(0, 300 - Math.floor((performance.now() - started) / 1000));
        var tag = card.querySelector('i'); if (tag) tag.textContent = '// ' + clock(s.left);
      }
      var m = s.on ? spec.on : { lids: spec.lids, smile: 1 }, k = Math.min(1, dt / 110);
      lid[0] = ease(lid[0], m.lids[0], k); lid[1] = ease(lid[1], m.lids[1], k);
      smile = ease(smile, m.smile, k); open = ease(open, m.open || 0, k); brow = ease(brow, m.brow || 0, k);
      if (now > nextBlink) { var q = (now - nextBlink) / 240; blink = q >= 1 ? 0 : Math.sin(q * Math.PI); if (q >= 1) nextBlink = now + 2200 + Math.random() * 2800; }
      var tx = 0, ty = 0;
      if (mouse && r.width) { var dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2), n = Math.hypot(dx, dy) || 1, far = Math.min(1, n / 140); tx = dx / n * far; ty = dy / n * far; }
      look[0] = ease(look[0], tx, k); look[1] = ease(look[1], ty, k);
      vel += (1 - squash) * .00042 * dt; vel *= Math.pow(.992, dt); squash += vel * dt; squash = Math.max(.8, Math.min(1.12, squash));
      var u = w * .56 / 100 * (spec.k || 1), breath = still ? 0 : Math.sin(now / 850) * .012;
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.translate(w / 2, h * .5);
      var gr = c.createRadialGradient(0, 0, 0, 0, 0, w * .48); gr.addColorStop(0, 'rgba(' + spec.glow + ',.3)'); gr.addColorStop(1, 'rgba(' + spec.glow + ',0)');
      c.fillStyle = gr; c.fillRect(-w / 2, -h / 2, w, h);
      c.translate(0, (spec.y || 0) * u + 40 * u); c.scale(u * (1 + breath + (1 - squash) * .5), u * (1 + breath) * squash); c.translate(0, -40);
      spec.draw(c, s);
    }
    function loop(now) {
      var b = Math.floor(now / 130), r;
      if (!document.hidden && slot.style.opacity !== '0.00') {
        r = slot.parentNode.getBoundingClientRect();
        if (r.bottom > -100 && r.top < innerHeight + 100 && (slot.classList.contains('on') || b !== lastBoil)) { lastBoil = b; draw(now); }
      }
      requestAnimationFrame(loop);
    }
    pill.addEventListener('click', function (e) { if (slot.classList.contains('on')) { e.stopPropagation(); tap(); } });
    text();
    (document.fonts ? document.fonts.load('700 34px Caveat') : Promise.resolve()).then(function () { draw(performance.now()); if (!still) requestAnimationFrame(loop); });
  });
})();
