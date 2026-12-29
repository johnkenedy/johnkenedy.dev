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
  // the noise rests while the tab is hidden: each change of it makes Chrome redraw every element that uses it
  function boil() {
    if (!svg.pauseAnimations) return;
    if (still || document.hidden) svg.pauseAnimations(); else svg.unpauseAnimations();
  }
  boil();
  document.addEventListener('visibilitychange', boil);

  // Chrome prepares a drawing only the first time it is shown, and until it's ready it can paint the new drawing
  // over the old one (two owls at once). Every drawing of the walking Jowl is prepared up front; the buddy waits
  // for window.jkJowlReady before flying in.
  // links inside the page scroll smoothly, but only once it has loaded: opening an address with #work jumps straight there
  addEventListener('load', function () { setTimeout(function () { document.documentElement.classList.add('smooth'); }, 1500); });

  var drawings = [].slice.call(document.querySelectorAll('#jowl img'));
  drawings.forEach(function (i) { i.decoding = 'sync'; });
  Promise.all(drawings.map(function (i) { return i.decode ? i.decode().catch(function () {}) : null; }))
    .then(function () { window.jkJowlReady = true; });

  // buttons that pull toward the cursor
  if (!still && !matchMedia('(hover: none)').matches) document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('mousemove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .18 + 'px, ' + (e.clientY - r.top - r.height / 2) * .28 + 'px)';
    });
    b.addEventListener('mouseleave', function () {
      b.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1), background .2s, box-shadow .3s'; b.style.transform = '';
      setTimeout(function () { b.style.transition = ''; }, 500);
    });
  });

  var targets = '.card, .btn, .pill, header nav .icons a, .menu-btn, .chip, .band, .note-play, .chat, .lang .bar2, .faq details summary .plus, ' +
    '.device .front, .scr, .reach .ic, .reach .more a, .code, .mod, .whos .emoji, .seg button, .plan .stepc, .plan .n, .chat .composer, .msg.you, .track .ico';
  function ink(el) {
    if (el.querySelector(':scope > .inkline')) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('inked');
    var s = document.createElement('span');
    s.className = 'inkline' + (el.matches('.device .front, .scr') ? ' thick' : '');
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
    lastY = window.scrollY; lastT = t; sb = Math.min(1, v / 400); sbAt = t;
  }, { passive: true });
  function scrollBeat() { return sb * Math.max(0, 1 - (performance.now() - sbAt) / 500); }

  // Jowl, as the same paper sticker that walks the page, in every small canvas that used to hold a heart; same signature as before.
  // The drawings are swapped by state (blink, talk, asleep) and the canvas adds the bob, tilt and glow.
  var heads = {};
  ['idle', 'blink2', 'talk', 'talk-shut', 'sleep', 'wave', 'wave2', 'fly-up', 'fly-mid', 'fly-down'].forEach(function (n) { var im = new Image(); im.src = 'img/jowl/' + n + '.webp'; heads[n] = im; });
  var flapCycle = ['fly-up', 'fly-mid', 'fly-down', 'fly-mid'];
  window.jkDrawHeart = function (ctx, x, y, s, o) {
    o = o || {};
    var look = o.look || [0, 0], lid = o.lid || 0, mouth = o.mouth || 0, tilt = o.tilt || 0, sq = o.squash || 1, now = performance.now();
    var flap = still || !o.fly ? 0 : scrollBeat();
    ctx.save();
    // leans toward the cursor (the drawings can't move their eyes), squashes on taps, rises while it flaps
    ctx.translate(x + look[0] * s * .07, y + look[1] * s * .04 + s * .42 * (1 - sq) - (flap > .3 ? Math.abs(Math.sin(now / 90)) * s * .1 * flap : 0));
    ctx.rotate(tilt + look[0] * .06);
    // face: 1 is the drawing as made, -1 mirrored; in between he is turning around, like a sticker flipped over
    if (o.face !== undefined && o.face !== 1) ctx.scale((o.face < 0 ? -1 : 1) * Math.max(.06, Math.abs(o.face)), 1);
    ctx.scale(1 + (1 - sq) * .45, sq);
    if (o.glow !== false) {
      var gr = Math.min(s * 1.1, o.room || s * 1.1), g = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
      g.addColorStop(0, 'rgba(232,165,75,.26)'); g.addColorStop(1, 'rgba(232,165,75,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.fill();
    }
    var key = flap > .3 ? flapCycle[Math.floor(now / 70) % 4]
      : lid > .95 && o.asleep ? 'sleep'
      : lid > .4 ? 'blink2'
      : mouth > .2 ? (Math.floor(now / 140) % 2 ? 'talk' : 'talk-shut')
      : o.pose ? o.pose
      : 'idle';
    var im = heads[key].complete && heads[key].naturalWidth ? heads[key] : heads.idle;
    // frames are 780 x 600 with the face at (390, 250), all poses at the same scale
    var w = s * 3.5, h = w * 600 / 780;
    if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2, -h * 250 / 600 - s * .05, w, h);
    ctx.restore();
  };
})();

// Jowl presenting something: his large drawings swapped like flip-book pages, and notes that stack up beside him.
// He waves the first time he comes into view, blinks, leans toward the cursor, says the next line every 9-12 s
// while he's on screen, startles when tapped and dozes off after 40 s without a move.
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var poses = ['idle', 'blink1', 'blink2', 'talk', 'talk-shut', 'wave', 'wave2', 'surprised', 'sleep'];
  var mx = -1, my = -1, lastMove = Date.now(), onScreen = new Set();
  addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; lastMove = Date.now(); }, { passive: true });
  addEventListener('scroll', function () { lastMove = Date.now(); }, { passive: true });

  window.jkPresent = function (j, box, lines) {
    if (!j || !box) return;
    var map = {}, cur = 'idle';
    poses.forEach(function (f) {
      var i = new Image(); i.decoding = 'sync'; i.src = 'img/jowl/hero-' + f + '.webp'; i.alt = ''; i.dataset.f = f;
      if (i.decode) i.decode().catch(function () {});
      if (f === 'idle') i.className = 'on';
      j.appendChild(i); map[f] = i;
    });
    function show(f) { if (f === cur) return; map[cur].classList.remove('on'); map[f].classList.add('on'); cur = f; }
    function note(text) {
      var n = document.createElement('div'); n.className = 'n new'; n.textContent = text; box.appendChild(n);
      requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.remove('new'); }); });
      var all = box.querySelectorAll('.n:not(.gone)');
      if (all.length > 3) { var old = all[0]; old.classList.add('gone'); setTimeout(function () { old.remove(); }, 460); }
    }
    var li = 0, mode = 'idle', until = 0, nextBlink = Date.now() + 2600, nextLine = Infinity, slept = false, seen = false, visible = false, saidAt = 0;
    j.addEventListener('click', function () { mode = 'surprised'; until = Date.now() + 900; note('Hey. Personal space.'); });
    // pointing at a button in his card (data-hover-say="line|line") gets one of its lines
    var scope = j.closest('.band') || j.closest('section');
    if (scope) scope.querySelectorAll('[data-hover-say]').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        var t = Date.now(); if (!visible || t - saidAt < 2500) return;
        var pool = el.dataset.hoverSay.split('|');
        saidAt = t; note(pool[Math.floor(Math.random() * pool.length)]); mode = 'talk'; until = t + 1400; nextLine = Math.max(nextLine, t + 6000);
      });
    });
    // the walking Jowl leaves as soon as any part of this one shows, so two of him never overlap;
    // this one starts waving once a third of him is in view
    new IntersectionObserver(function (es) {
      var e = es[0];
      if (e.isIntersecting) onScreen.add(j); else onScreen.delete(j);
      document.body.classList.toggle('jk-pres-on', onScreen.size > 0);
      visible = e.intersectionRatio >= .3;
      if (visible && !seen) { seen = true; mode = 'wave'; until = Date.now() + 1700; nextLine = Date.now() + 1100; }
    }, { threshold: [0, .3] }).observe(j);
    (function tick() {
      requestAnimationFrame(tick);
      if (!visible) return;
      var t = Date.now();
      if (t - lastMove > 40000) { show('sleep'); if (!slept) { slept = true; note('Zzz... one more page...'); } return; }
      if (slept) { slept = false; mode = 'wave'; until = t + 1500; note('I was proofreading. Promise.'); }
      if (t > until) mode = 'idle';
      if (mode === 'idle' && t > nextLine && !still) { note(lines[li]); li = (li + 1) % lines.length; mode = 'talk'; until = t + 1400; nextLine = t + 9000 + Math.random() * 3000; }
      var f = 'idle';
      if (mode === 'wave') f = Math.floor(t / 260) % 2 ? 'wave2' : 'wave';
      else if (mode === 'talk') f = Math.floor(t / 150) % 2 ? 'talk' : 'talk-shut';
      else if (mode === 'surprised') f = 'surprised';
      else if (t > nextBlink) { var k = t - nextBlink; f = k < 70 || k > 170 ? 'blink1' : 'blink2'; if (k > 240) nextBlink = t + 2600 + Math.random() * 3400; }
      show(f);
      if (!still && mx >= 0) {
        var r = j.getBoundingClientRect(), dx = (mx - (r.left + r.width / 2)) / innerWidth, dy = (my - (r.top + r.height / 2)) / innerHeight;
        j.style.transform = 'translate(' + (dx * 12).toFixed(1) + 'px,' + (dy * 6).toFixed(1) + 'px) rotate(' + (dx * 3).toFixed(2) + 'deg)';
      }
    })();
  };
})();
