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

  // Jowl, as the same paper sticker that walks the page, in every small canvas that used to hold a heart; same signature as before.
  // The drawings are swapped by state (blink, talk, asleep) and the canvas adds the bob, tilt and glow.
  var heads = {};
  ['idle', 'blink2', 'talk', 'talk-shut', 'sleep', 'fly-up', 'fly-mid', 'fly-down'].forEach(function (n) { var im = new Image(); im.src = 'img/jowl/' + n + '.webp'; heads[n] = im; });
  var flapCycle = ['fly-up', 'fly-mid', 'fly-down', 'fly-mid'];
  window.jkDrawHeart = function (ctx, x, y, s, o) {
    o = o || {};
    var look = o.look || [0, 0], lid = o.lid || 0, mouth = o.mouth || 0, tilt = o.tilt || 0, sq = o.squash || 1, now = performance.now();
    var flap = still ? 0 : scrollBeat();
    ctx.save();
    // leans toward the cursor (the drawings can't move their eyes), squashes on taps, rises while it flaps
    ctx.translate(x + look[0] * s * .07, y + look[1] * s * .04 + s * .42 * (1 - sq) - (flap > .45 ? Math.abs(Math.sin(now / 90)) * s * .1 * flap : 0));
    ctx.rotate(tilt + look[0] * .06);
    ctx.scale(1 + (1 - sq) * .45, sq);
    if (o.glow !== false) {
      var gr = Math.min(s * 1.1, o.room || s * 1.1), g = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
      g.addColorStop(0, 'rgba(232,165,75,.26)'); g.addColorStop(1, 'rgba(232,165,75,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.fill();
    }
    var key = flap > .45 ? flapCycle[Math.floor(now / 70) % 4]
      : lid > .95 && o.asleep ? 'sleep'
      : lid > .4 ? 'blink2'
      : mouth > .2 ? (Math.floor(now / 140) % 2 ? 'talk' : 'talk-shut')
      : 'idle';
    var im = heads[key].complete && heads[key].naturalWidth ? heads[key] : heads.idle;
    // frames are 780 x 600 with the face at (390, 250); the owl body fills about a third of the width
    var w = s * (key.indexOf('fly') === 0 ? 2.5 : 3.5), h = w * 600 / 780;
    if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2, -h * 250 / 600 - s * .05, w, h);
    ctx.restore();
  };
})();

// Branches: drawn branches growing in from the page edge above each section title, for Jowl to land on.
// The buddy finds them by data-perch="branch" and stands on data-tipx / data-tipy (fractions of the image).
(function () {
  var art = { a: { src: 'img/branch-a.webp', ratio: 498 / 922, tipx: .755, tipy: .279 }, b: { src: 'img/branch-b.webp', ratio: 336 / 774, tipx: .755, tipy: .312 } };
  function place() {
    document.querySelectorAll('img.branch').forEach(function (e) { e.remove(); });
    if (innerWidth < 980) return;
    var heads = document.querySelectorAll('.sec-head, .contact .grid'), wrap = document.querySelector('.wrap');
    var gutter = wrap ? Math.max(0, (innerWidth - wrap.getBoundingClientRect().width) / 2) : 120;
    heads.forEach(function (hd, i) {
      var k = i % 2 ? 'b' : 'a', a = art[k], right = i % 2 === 0;
      var w = Math.round(Math.min(340, gutter + 150)), h = w * a.ratio;
      var r = hd.getBoundingClientRect(), tipY = r.top + scrollY - 70;
      var img = new Image(); img.src = a.src; img.alt = ''; img.className = 'branch' + (right ? ' flip' : '');
      img.setAttribute('aria-hidden', 'true'); img.dataset.perch = 'branch';
      img.dataset.tipx = String(right ? 1 - a.tipx : a.tipx); img.dataset.tipy = String(a.tipy);
      img.style.cssText = 'width:' + w + 'px;top:' + Math.round(tipY - a.tipy * h) + 'px;' + (right ? 'right:0' : 'left:0');
      document.body.appendChild(img);
    });
  }
  addEventListener('load', place);
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(place, 200); });
})();
