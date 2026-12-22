// Shared motion for the mentoring and course pages.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const room = document.getElementById('room');
  const bar = document.getElementById('bar');
  const prog = document.getElementById('progress');
  let mx = innerWidth / 2, my = innerHeight / 3;

  // ---------------------------------------------------------------- room light, header, progress line
  const onScroll = () => {
    bar && bar.classList.toggle('scrolled', scrollY > 10);
    const h = document.documentElement.scrollHeight - innerHeight;
    prog && prog.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    room && room.style.setProperty('--mx', mx + 'px'); room && room.style.setProperty('--my', my + 'px');
  }, { passive: true });

  // ---------------------------------------------------------------- hero titles: letters rise one by one
  for (const el of document.querySelectorAll('h1.big .last')) {
    // letters rise one by one; words never break in the middle
    let i = 0, lastWord = null;
    const out = document.createDocumentFragment();
    for (const c of [...el.childNodes]) {
      if (c.nodeType === 3) {
        c.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); lastWord = null; return; }
          const w = document.createElement('span'); w.className = 'word';
          for (const ch of part) { const s2 = document.createElement('span'); s2.className = 'ch'; s2.style.setProperty('--i', i++); s2.textContent = ch; w.appendChild(s2); }
          out.appendChild(w); lastWord = w;
        });
      } else {
        const n = c.cloneNode(true); n.classList.add('ch'); n.style.setProperty('--i', i++);
        (lastWord || out).appendChild(n);
      }
    }
    el.replaceChildren(out);
  }

  // ---------------------------------------------------------------- reveal on scroll (children of a [data-stagger] come in one after another)
  for (const g of document.querySelectorAll('[data-stagger]')) {
    [...g.querySelectorAll('[data-reveal]')].forEach((el, i) => el.style.setProperty('--d', (i * 0.09).toFixed(2) + 's'));
  }
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  for (const el of document.querySelectorAll('[data-reveal]')) io.observe(el);

  // ---------------------------------------------------------------- cards that lean toward the cursor
  if (!touch && !still) for (const c of document.querySelectorAll('.tilt')) {
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ty', ((x - .5) * 8).toFixed(2) + 'deg'); c.style.setProperty('--tx', ((.5 - y) * 8).toFixed(2) + 'deg');
      c.style.setProperty('--gx', (x * 100) + '%'); c.style.setProperty('--gy', (y * 100) + '%');
    });
    c.addEventListener('mouseleave', () => { c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg'); });
  }

  // ---------------------------------------------------------------- buttons that pull toward the cursor
  if (!touch && !still) for (const b of document.querySelectorAll('.btn, .magnetic')) {
    b.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`;
    });
    b.addEventListener('mouseleave', () => { b.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1), background .2s, box-shadow .3s'; b.style.transform = ''; setTimeout(() => b.style.transition = '', 500); });
  }

  // ---------------------------------------------------------------- phones (same as the home page)
  const devices = [...document.querySelectorAll('.device')];
  for (const d of devices) {
    const back = d.querySelector('.back');
    for (let z = 2; z < 16; z += 2) { const s = document.createElement('div'); s.className = 'slice'; s.style.transform = `translateZ(${-z}px)`; d.insertBefore(s, back.nextSibling); }
    if (touch || still) { d.style.setProperty('--ry', (+d.dataset.ry * .45) + 'deg'); d.style.setProperty('--rx', '2deg'); }
  }
  let booted = false;
  const screens = [...document.querySelectorAll('.screen > div[id]')];
  const waitMounted = () => screens.every(el => el.shadowRoot || el.childElementCount) ? setTimeout(() => { booted = true; }, 600) : setTimeout(waitMounted, 250);
  if (devices.length) waitMounted();
  const tiltPhones = () => {
    if (!touch && !still && booted) for (const d of devices) {
      const r = d.getBoundingClientRect();
      const over = mx > r.left - 12 && mx < r.right + 12 && my > r.top - 12 && my < r.bottom + 12;
      d.classList.toggle('facing', over);
      if (over) { d.style.setProperty('--rx', '0deg'); d.style.setProperty('--ry', '0deg'); continue; }
      const dx = Math.max(-1, Math.min(1, (mx - (r.left + r.width / 2)) / innerWidth * 2));
      const dy = Math.max(-1, Math.min(1, (my - (r.top + r.height / 2)) / innerHeight * 2));
      d.style.setProperty('--ry', (+d.dataset.ry + dx * 14) + 'deg'); d.style.setProperty('--rx', (+d.dataset.rx - dy * 9) + 'deg');
    }
  };
  const ok = typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,95,1,120,0]));
  if (!ok) for (const b of document.querySelectorAll('.booting')) {
    b.textContent = "This browser can't run the demo. Try a recent Chrome, Firefox or Safari.";
    b.style.cssText = 'padding:28px;text-align:center;color:#A99F8C;font-size:14px'; b.classList.remove('booting');
  }

  // ---------------------------------------------------------------- little hearts drawn in canvases: they breathe, blink, follow the cursor,
  // and open their mouth when you point at something they care about (data-talk="css selector")
  function heartPath(ctx, s) {
    const r = s * .27, d = s * .23, cy = -s * .12, tipY = s * .43, k = s * .2;
    const side = 145 * Math.PI / 180, lx = -d + r * Math.cos(side), ly = cy + r * Math.sin(side), tx = Math.sin(side), ty = -Math.cos(side);
    ctx.beginPath(); ctx.moveTo(0, cy - Math.sqrt(r * r - d * d));
    ctx.arc(-d, cy, r, -31.6 * Math.PI / 180, 145 * Math.PI / 180, true);
    ctx.bezierCurveTo(lx + tx * k, ly + ty * k, -s * .09, tipY - s * .09, -s * .025, tipY - s * .01);
    ctx.quadraticCurveTo(0, tipY + s * .012, s * .025, tipY - s * .01);
    ctx.bezierCurveTo(s * .09, tipY - s * .09, -lx - tx * k, ly + ty * k, -lx, ly);
    ctx.arc(d, cy, r, 35 * Math.PI / 180, -148.4 * Math.PI / 180, true); ctx.closePath();
  }
  window.jkHeartPath = heartPath;
  window.jkDrawHeart = function (ctx, x, y, s, o = {}) {
    const look = o.look || [0, 0], lid = o.lid || 0, mouth = o.mouth || 0, tilt = o.tilt || 0, sq = o.squash || 1;
    ctx.save(); ctx.translate(x, y + s * .42 * (1 - sq)); ctx.rotate(tilt); ctx.scale(1 + (1 - sq) * .45, sq);
    if (o.glow !== false) { const gr = Math.min(s * 1.1, o.room || s * 1.1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, gr); g.addColorStop(0, 'rgba(232,165,75,.32)'); g.addColorStop(1, 'rgba(232,165,75,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.fill(); }
    heartPath(ctx, s); ctx.fillStyle = '#E8A54B'; ctx.fill();
    const er = s * .105, pr = er * .5, tr = er - pr - 1;
    for (const side of [-1, 1]) {
      const ex = side * s * .2, ey = -s * .1;
      ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fillStyle = '#F1E6CF'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + look[0] * tr, ey + look[1] * tr, pr, 0, 7); ctx.fillStyle = '#0E0B10'; ctx.fill();
      if (lid > .01) { ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er + .5, 0, 7); ctx.clip(); ctx.fillStyle = '#E8A54B'; ctx.fillRect(ex - er - 1, ey - er - 1, er * 2 + 2, (er * 2 + 2) * lid); ctx.restore(); }
      if (lid > .8) { ctx.beginPath(); ctx.moveTo(ex - er * .85, ey + er * .1); ctx.bezierCurveTo(ex - er * .4, ey + er * .65, ex + er * .4, ey + er * .65, ex + er * .85, ey + er * .1); ctx.strokeStyle = `rgba(241,230,207,${(lid - .8) / .2})`; ctx.lineWidth = s * .024; ctx.lineCap = 'round'; ctx.stroke(); }
    }
    const my = s * .085, mw = s * .13;
    if (mouth < .06) {
      ctx.beginPath(); ctx.moveTo(-mw * .55, my - s * .005); ctx.bezierCurveTo(-mw * .25, my + s * .045, mw * .25, my + s * .045, mw * .55, my - s * .005);
      ctx.strokeStyle = '#F1E6CF'; ctx.lineWidth = s * .022; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      const mh = s * (.03 + .095 * mouth), mwid = mw * (1 - .25 * mouth);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, my + mh * .35, mwid, mh, 0, 0, 7); ctx.fillStyle = '#2A1A12'; ctx.fill(); ctx.clip();
      ctx.beginPath(); ctx.arc(0, my + mh * 1.15, mwid * .75, 0, 7); ctx.fillStyle = '#FF7399'; ctx.fill(); ctx.restore();
    }
    ctx.restore();
  };
  const hearts = [...document.querySelectorAll('canvas.jkheart')].map((c, i) => ({ c, ctx: c.getContext('2d'), seed: i * 1.7, blinkAt: 1 + Math.random() * 3, talk: 0,
    lx: 0, ly: 0, sel: c.dataset.talk ? document.querySelectorAll(c.dataset.talk) : [] }));
  for (const h of hearts) for (const el of h.sel) { el.addEventListener('mouseenter', () => h.hover = true); el.addEventListener('mouseleave', () => h.hover = false); }
  const t0 = performance.now();
  const loop = now => {
    const t = (now - t0) / 1000;
    for (const h of hearts) {
      const r = h.c.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (h.c.width !== W || h.c.height !== H) { h.c.width = W; h.c.height = H; }
      const ctx = h.ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
      const s = Math.min(r.width, r.height) * .5, cx = r.width / 2, cy = r.height / 2 + Math.sin(t * 2.2 + h.seed) * s * .03;
      // eyes follow the cursor (or look where data-look says)
      let tx, ty;
      if (h.c.dataset.look) [tx, ty] = h.c.dataset.look.split(',').map(Number);
      else { const dx = mx - (r.left + cx), dy = my - (r.top + cy), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220); tx = dx / d * k; ty = dy / d * k; }
      h.lx += (tx - h.lx) * .12; h.ly += (ty - h.ly) * .12;
      let lid = 0; if (t > h.blinkAt) { const k = (t - h.blinkAt) / .22; lid = Math.sin(Math.min(1, k) * Math.PI); if (k >= 1) h.blinkAt = t + 2.2 + Math.random() * 3; }
      h.talk += ((h.hover ? 1 : 0) - h.talk) * .15;
      const chatter = h.hover ? .45 + .4 * Math.abs(Math.sin(t * 11)) : 0;
      window.jkDrawHeart(ctx, cx, cy, s, { look: [h.lx, h.ly], lid, mouth: chatter * h.talk, tilt: Math.sin(t * .9 + h.seed) * .05, room: Math.min(r.width, r.height) / 2 - 2 });
    }
    tiltPhones();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* small-screen menu, built from the header's own links */
(function () {
  var bar = document.getElementById('bar'); if (!bar) return;
  var nav = bar.querySelector('header nav'); if (!nav || nav.querySelector('.menu-btn')) return;
  var btn = document.createElement('button');
  btn.className = 'menu-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span></span><span></span>';
  nav.appendChild(btn);
  var panel = document.createElement('div'); panel.className = 'menu-panel'; panel.id = 'menu-panel';
  var links = nav.querySelectorAll(':scope > a');
  links.forEach(function (a, i) {
    var c = document.createElement('a'); c.href = a.getAttribute('href'); c.textContent = a.textContent;
    if (a.classList.contains('on')) c.className = 'on';
    c.style.transitionDelay = (0.05 + i * 0.05) + 's';
    panel.appendChild(c);
  });
  var m = document.createElement('a'); m.className = 'mail'; m.href = 'mailto:john@johnkenedy.dev';
  m.innerHTML = 'Or write to <b>john@johnkenedy.dev</b>'; m.style.transitionDelay = (0.05 + links.length * 0.05) + 's';
  panel.appendChild(m);
  bar.appendChild(panel);
  function set(open) { bar.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); set(!bar.classList.contains('menu-open')); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', function (e) { if (!bar.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  window.addEventListener('resize', function () { if (innerWidth > 860) set(false); });
})();

// links to other sites open in a new tab, so the visitor keeps this page; covers links added by script too
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href^="http"]');
  if (a && a.host !== location.host && !a.target) { a.target = '_blank'; a.rel = 'noopener'; }
}, true);
