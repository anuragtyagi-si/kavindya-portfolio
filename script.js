// studiokavindya v9.0.0 — Signal Grid smooth motion. Vanilla, single rAF loop,
// transform/opacity only, passive listeners.
(function () {
  'use strict';
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      var k = document.querySelector('.kinetic');
      if (k) k.classList.add('in');
      document.body.classList.add('loaded');
    });
  });

  /* staggered scroll reveals */
  document.querySelectorAll('.reveal').forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
      return c.classList && c.classList.contains('reveal');
    });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i * 0.09, 0.45) + 's');
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
    });
  }, 2500);

  /* v8.5.0 section choreography: container triggers, contact words, price count-up */
  var containers = document.querySelectorAll('.process,.services,.price-grid,.work-grid');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('inview'); cio.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    containers.forEach(function (el) { cio.observe(el); });
  } else {
    containers.forEach(function (el) { el.classList.add('inview'); });
  }
  /* IO backup: anything in viewport that missed its trigger gets revealed */
  var backup = setInterval(function () {
    var pending = document.querySelectorAll('.reveal:not(.in),.process:not(.inview)');
    if (!pending.length) { clearInterval(backup); return; }
    pending.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.94) { /* incl. fast-scroll/anchor-jump passed elements */
        el.classList.add('in'); el.classList.add('inview');
      }
    });
  }, 1200);

  var contactH = document.getElementById('contact-heading');
  if (contactH) {
    var wi = 0;
    var wrapWords = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3 && child.textContent.trim()) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'cw';
            var inner = document.createElement('span'); inner.className = 'cwi';
            inner.textContent = part;
            inner.style.transitionDelay = (0.08 + wi * 0.11) + 's'; wi++;
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          var w2 = document.createElement('span'); w2.className = 'cw';
          var inner2 = document.createElement('span'); inner2.className = 'cwi';
          inner2.style.transitionDelay = (0.08 + wi * 0.11) + 's'; wi++;
          node.replaceChild(w2, child); inner2.appendChild(child); w2.appendChild(inner2);
        }
      });
    };
    wrapWords(contactH);
  }

  var counted = false;
  var countPrices = function () {
    if (counted) return; counted = true;
    document.querySelectorAll('.price-figure').forEach(function (fig) {
      var walker = document.createTreeWalker(fig, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) {
        if (/\d/.test(walker.currentNode.textContent)) nodes.push(walker.currentNode);
      }
      nodes.forEach(function (node) {
        var original = node.textContent;
        var nums = original.match(/[\d,]+/g).map(function (n) { return parseInt(n.replace(/,/g, ''), 10); });
        var t0 = performance.now(), dur = 1100;
        var tick = function (now) {
          var p = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - p, 3);
          var i = 0;
          node.textContent = original.replace(/[\d,]+/g, function () {
            var v = Math.round(nums[i++] * e);
            return v.toLocaleString('en-US');
          });
          if (p < 1) requestAnimationFrame(tick);
          else node.textContent = original; /* exact price restored */
        };
        requestAnimationFrame(tick);
      });
    });
  };
  var priceGrid = document.querySelector('.price-grid');
  if (priceGrid && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) { if (e.isIntersecting) { countPrices(); obs.disconnect(); } });
    }, { threshold: 0.25 }).observe(priceGrid);
  } else if (priceGrid) { countPrices(); }

  /* v8.9.0 stack cards: sections slide over previous; JS sets each card's
     sticky top so tall sections pin only when their bottom is reached */
  var mainEl = document.querySelector('main');
  var stackEls = Array.prototype.slice.call(
    document.querySelectorAll('main > .hero, main > .marquee, main > .section'));
  var footerEl = document.querySelector('.site-footer');
  if (footerEl) stackEls.push(footerEl);
  stackEls.forEach(function (el, i) {
    el.classList.add('stack-card');
    el.style.zIndex = String(i + 1);
  });
  var measureStack = function () {
  
  /* keyboard focus inside a covered stack card: bring that card back on top */
  document.addEventListener('focusin', function (ev) {
    var card = ev.target.closest ? ev.target.closest('.stack-card') : null;
    if (!card || card === footerEl) return;
    var idx = stackEls.indexOf(card);
    var next = stackEls[idx + 1];
    if (next && next.getBoundingClientRect().top < window.innerHeight * 0.55) {
      var ft = flowTop(card);
      if (ft !== null) window.scrollTo({ top: Math.max(0, ft - 76), behavior: 'smooth' });
    }
  });

  var header = document.querySelector('.site-header');
    var headerH = header ? header.offsetHeight : 72;
    var vh = window.innerHeight;
    stackEls.forEach(function (el) {
      var top = Math.min(headerH, vh - el.offsetHeight);
      el.style.setProperty('--stack-top', top + 'px');
    });
  };
  measureStack();
  window.addEventListener('resize', measureStack, { passive: true });
  window.addEventListener('load', measureStack);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureStack);
  if ('ResizeObserver' in window) {
    var stackRO = new ResizeObserver(function () { measureStack(); });
    stackEls.forEach(function (el) { stackRO.observe(el); });
  }
  /* layout (flow) top of a main child, ignoring sticky pinning/transforms */
  var flowTop = function (target) {
    if (!mainEl || target.parentElement !== mainEl) return null;
    var y = mainEl.getBoundingClientRect().top + window.scrollY;
    var kids = mainEl.children;
    for (var i = 0; i < kids.length; i++) {
      var mt = parseFloat(getComputedStyle(kids[i]).marginTop) || 0;
      if (kids[i] === target) return y + mt;
      y += kids[i].offsetHeight + mt;
    }
    return null;
  };

  /* smooth anchors with sticky-header offset */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      var ft = id === '#top' ? 0 : flowTop(target);
      var y = id === '#top' ? 0
        : (ft !== null ? ft : target.getBoundingClientRect().top + window.scrollY) - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  var header = document.querySelector('.site-header');
  var backTop = document.getElementById('back-top');
  var onScrollHeader = function () {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    if (backTop) backTop.classList.toggle('show', window.scrollY > 600);
  };
  if (backTop) backTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', '#top');
  });
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  var copyBtn = document.getElementById('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var label = document.getElementById('copy-label');
      var done = function () {
        if (label) { label.textContent = 'Copied'; setTimeout(function () { label.textContent = 'Copy Email'; }, 2000); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('akavindyasewwandi@gmail.com').then(done).catch(done);
      } else { done(); }
    });
  }


  /* whimsical click bursts — Signal Grid squares/glyphs, transform+opacity only */
  var fxLayer = document.createElement('div');
  fxLayer.className = 'click-fx';
  fxLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fxLayer);
  var fxColors = ['#003CE6', '#D9FF43', '#0D0E10', '#003CE6', '#D9FF43', '#FFFFFF'];
  var fxGlyphs = ['+', '×', '▸'];
  var fxReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fxLast = 0, fxActive = 0;
  var fxRand = function (a, b) { return a + Math.random() * (b - a); };
  function clickBurst(x, y, el) {
    var now = performance.now();
    if (now - fxLast < 90 || fxActive >= 4) return;
    fxLast = now; fxActive++;
    var count = fxReduced ? 6 : 14;
    var nodes = [];
    var spawn = function (node, dx, dy, rot, dur, delay) {
      node.style.left = x + 'px'; node.style.top = y + 'px';
      fxLayer.appendChild(node); nodes.push(node);
      node.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(0.6)', opacity: 1, offset: 0 },
        { transform: 'translate(calc(-50% + ' + (dx * 0.78).toFixed(1) + 'px),calc(-50% + ' + (dy * 0.78 - 10).toFixed(1) + 'px)) rotate(' + (rot * 0.78).toFixed(0) + 'deg) scale(1.05)', opacity: 1, offset: 0.45 },
        { transform: 'translate(calc(-50% + ' + (dx * 0.96).toFixed(1) + 'px),calc(-50% + ' + (dy + 6).toFixed(1) + 'px)) rotate(' + (rot * 0.96).toFixed(0) + 'deg) scale(0.95)', opacity: 1, offset: 0.72 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px),calc(-50% + ' + (dy + 18).toFixed(1) + 'px)) rotate(' + rot.toFixed(0) + 'deg) scale(0.6)', opacity: 0, offset: 1 }
      ], { duration: dur, delay: delay || 0, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
    };
    for (var i = 0; i < count; i++) {
      var p = document.createElement('i');
      var rect = i % 3 === 2;
      p.style.width = (rect ? fxRand(14, 20) : fxRand(7, 12)).toFixed(0) + 'px';
      p.style.height = (rect ? fxRand(5, 7) : fxRand(7, 12)).toFixed(0) + 'px';
      p.style.background = fxColors[i % fxColors.length];
      p.style.boxShadow = 'inset 0 0 0 1.5px #0D0E10';
      var ang = (i / count) * Math.PI * 2 + fxRand(-0.25, 0.25);
      var dist = fxRand(48, 98);
      spawn(p, Math.cos(ang) * dist, Math.sin(ang) * dist - 10,
            fxRand(90, 300) * (Math.random() < 0.5 ? -1 : 1), fxRand(720, 900), fxRand(0, 40));
    }
    if (!fxReduced) {
      fxGlyphs.forEach(function (g, gi) {
        var b = document.createElement('b');
        b.textContent = g;
        b.style.fontSize = fxRand(14, 18).toFixed(0) + 'px';
        b.style.color = gi === 1 ? '#0D0E10' : '#003CE6';
        var a2 = fxRand(0, Math.PI * 2), d2 = fxRand(40, 72);
        spawn(b, Math.cos(a2) * d2, Math.sin(a2) * d2 - 14, fxRand(-70, 70), fxRand(740, 880), 30);
      });
      var rec = document.createElement('i');
      rec.className = 'rec';
      rec.style.width = '10px'; rec.style.height = '10px'; rec.style.background = '#E63312';
      spawn(rec, fxRand(-26, 26), fxRand(-70, -48), 0, 820, 10);
    }
    [[20, '#003CE6', 0], [14, '#D9FF43', 70]].forEach(function (r) {
      var s = document.createElement('s');
      s.style.width = r[0] + 'px'; s.style.height = r[0] + 'px'; s.style.borderColor = r[1];
      s.style.left = x + 'px'; s.style.top = y + 'px';
      fxLayer.appendChild(s); nodes.push(s);
      s.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(0.6)', opacity: 0.95 },
        { transform: 'translate(-50%,-50%) rotate(14deg) scale(3.1)', opacity: 0 }
      ], { duration: 560, delay: r[2], easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'backwards' });
    });
    if (el && el.animate && el.matches('a,button')) {
      el.animate([
        { scale: '1 1' }, { scale: '0.955 0.915', offset: 0.35 },
        { scale: '1.02 1.03', offset: 0.7 }, { scale: '1 1' }
      ], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
    setTimeout(function () {
      nodes.forEach(function (n) { n.remove(); });
      fxActive = Math.max(0, fxActive - 1);
    }, 1050);
  }
  var fxSelector = 'a,button,.price-card,.work-card,.service,[data-cursor]';
  document.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var el = e.target.closest ? e.target.closest(fxSelector) : null;
    if (el) clickBurst(e.clientX, e.clientY, el);
  }, { passive: true });
  document.addEventListener('click', function (e) {
    if (e.detail !== 0) return; /* keyboard activation: burst at element centre */
    var el = e.target.closest ? e.target.closest(fxSelector) : null;
    if (!el) return;
    var r = el.getBoundingClientRect();
    clickBurst(r.left + r.width / 2, r.top + r.height / 2, el);
  }, { passive: true });

  /* single rAF loop: timecode + marquee velocity + cursor + magnetic */
  var tcEls = [document.getElementById('timecode'), document.getElementById('tl-timecode')].filter(Boolean);
  var start = performance.now();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var lastTc = '';

  var marquee = document.querySelector('.marquee');
  var lastY = window.scrollY, vel = 0, velTarget = 0;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    velTarget = Math.max(-3.2, Math.min(3.2, (y - lastY) * 0.055));
    lastY = y;
  }, { passive: true });

  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var cursor = document.getElementById('sk-cursor');
  var dot = document.getElementById('sk-cursor-dot');
  var label = document.getElementById('sk-cursor-label');
  var mx = -100, my = -100, cx = -100, cy = -100, cursorOn = false;
  var scale = 0.19, scaleTarget = 0.19, press = 1, pressTarget = 1, hoverEl = null;
  var magnets = [];
  if (fine && cursor && dot) {
    document.body.classList.add('has-cursor');
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0) translate(-50%,-50%)';
      if (!cursorOn) {
        cx = mx; cy = my; cursorOn = true;
        cursor.classList.add('on'); dot.classList.add('on');
      }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () {
      cursorOn = false; cursor.classList.remove('on'); dot.classList.remove('on');
      hoverEl = null; scaleTarget = 0.19; cursor.classList.remove('big');
    });
    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (el === hoverEl) return;
      hoverEl = el;
      if (el) {
        label.textContent = el.getAttribute('data-cursor') === 'play' ? 'PLAY' : 'VIEW';
        scaleTarget = 1; cursor.classList.add('big');
      } else {
        scaleTarget = 0.19; cursor.classList.remove('big');
      }
    }, { passive: true });
    window.addEventListener('pointerdown', function () { pressTarget = 0.82; }, { passive: true });
    window.addEventListener('pointerup', function () { pressTarget = 1; }, { passive: true });
    document.querySelectorAll('.magnetic').forEach(function (el) {
      var m = { el: el, tx: 0, ty: 0, x: 0, y: 0, active: false };
      magnets.push(m);
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        m.tx = Math.max(-6, Math.min(6, (e.clientX - r.left - r.width / 2) * 0.18));
        m.ty = Math.max(-6, Math.min(6, (e.clientY - r.top - r.height / 2) * 0.28));
        m.active = true;
      });
      el.addEventListener('mouseleave', function () { m.tx = 0; m.ty = 0; m.active = false; });
    });
  }

  var heroEl = document.querySelector('.hero');
  var heroCopy = document.querySelector('.hero-copy');
  var heroImg = document.querySelector('.hero-media img');
  var playhead = document.querySelector('.playhead');
  var tlTracks = document.querySelector('.tl-tracks');
  var heroPanel = document.querySelector('.hero-panel');
  var tlVisible = true, tlTime = 0, tlLast = 0;
  if (heroPanel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { tlVisible = es[0].isIntersecting; }, {threshold: 0.05}).observe(heroPanel);
  }
  var morphSections = Array.prototype.slice.call(document.querySelectorAll('.section'));
  var parallaxImgs = Array.prototype.slice.call(
    document.querySelectorAll('.work-card img,.about-media img,.service img'));
  var loop = function (now) {
    if (tcEls.length) {
      var s = (now - start) / 1000;
      var str = pad(Math.floor(s / 3600) % 24) + ':' + pad(Math.floor(s / 60) % 60) + ':' +
                pad(Math.floor(s) % 60) + ':' + pad(Math.floor((s % 1) * 24));
      if (str !== lastTc) {
        lastTc = str;
        tcEls.forEach(function (el) { el.textContent = str; });
      }
    }
    if (marquee) {
      vel += (velTarget - vel) * 0.12;
      velTarget *= 0.9;
      if (Math.abs(vel) > 0.005 || Math.abs(velTarget) > 0.005) {
        marquee.style.setProperty('--vel', vel.toFixed(3));
      } else if (vel !== 0) {
        vel = 0; marquee.style.setProperty('--vel', '0');
      }
    }
    if (fine && cursor && cursorOn && !document.hidden) {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      if (Math.abs(mx - cx) < 0.05) cx = mx;
      if (Math.abs(my - cy) < 0.05) cy = my;
      scale += (scaleTarget - scale) * 0.18;
      press += (pressTarget - press) * 0.25;
      cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%) scale(' + (scale * press) + ')';
    }
    /* v8.5.0 parallax: hero grid/copy/image, playhead scrub, card images */
    if (!document.hidden) {
      var vh = window.innerHeight;
      var mob = window.innerWidth < 760 ? 0.45 : 1;
      if (heroEl) {
        var hr = heroEl.getBoundingClientRect();
        if (hr.bottom > 0 && hr.top < vh) {
          var hp = Math.max(0, Math.min(1, window.scrollY / Math.max(1, hr.height)));
          heroEl.style.setProperty('--hero-p', hp.toFixed(3));
          if (heroCopy) heroCopy.style.transform = 'translateY(' + (-hp * 34 * mob).toFixed(1) + 'px)';
          if (heroImg) heroImg.style.setProperty('--py', (hp * 26 * mob).toFixed(1) + 'px');
        }
      }
      /* v8.8.0 independent edit-suite playhead: time-based ping-pong loop,
         pauses offscreen / tab hidden, never scroll-scrubbed */
      if (playhead && tlTracks) {
        var dt = tlLast ? Math.min(64, now - tlLast) : 16;
        if (tlVisible) tlTime += dt;
        var cycle = 14000, ph = (tlTime % cycle) / cycle;
        var tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        var eased = tri * tri * (3 - 2 * tri);
        var tw = Math.max(0, tlTracks.clientWidth - 52);
        playhead.style.transform = 'translateX(' + (eased * tw).toFixed(1) + 'px)';
      }
      tlLast = now;
      /* v9.0.0 stack morph blend: one continuous smootherstep progress
         per card drives scale/translate/radius/shadow/edge-sheen in,
         and previous-card scale/dim out — no abrupt steps */
      var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var smoother = function (p) { p = Math.max(0, Math.min(1, p)); return p * p * p * (p * (p * 6 - 15) + 10); };
      if (!reduceMotion) stackEls.forEach(function (sec, i) {
        var r = sec.getBoundingClientRect();
        var next = stackEls[i + 1];
        var nr = next ? next.getBoundingClientRect() : null;
        if (r.bottom < -80 || (r.top > vh && (!nr || nr.top > vh))) return;
        var mobS = window.innerWidth < 769 ? 0.45 : 1;
        var isHero = sec.classList.contains('hero');
        /* entry morph: long blend zone, completes just before pin */
        var e = isHero ? 1 : smoother((vh - r.top) / (vh * 0.94));
        /* exit: cover progress of next card sliding over this one */
        var ce = nr ? smoother((vh - nr.top) / Math.max(1, vh - 72)) : 0;
        var scale = (1 - 0.03 * mobS * (1 - e)) * (1 - 0.05 * mobS * ce);
        var ty = (1 - e) * 30 * mobS - 14 * mobS * ce;
        sec.style.transform = 'translateY(' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')';
        /* corner radius morph: large soft -> settled Signal frame */
        var rSettled = window.innerWidth < 769 ? 20 : 30;
        var rStart = window.innerWidth < 769 ? 38 : 58;
        sec.style.setProperty('--stack-radius', (isHero ? 0 : rSettled + (rStart - rSettled) * (1 - e)).toFixed(1) + 'px');
        /* shadow grows gradually as card rises over previous */
        sec.style.setProperty('--stack-shadow-y', (-8 - 20 * e * mobS - 4 * (1 - mobS)).toFixed(1) + 'px');
        sec.style.setProperty('--stack-shadow-blur', (26 + 38 * e * mobS + 8 * (1 - mobS)).toFixed(1) + 'px');
        sec.style.setProperty('--stack-shadow-a', (0.08 + 0.16 * e).toFixed(3));
        /* edge sheen peaks mid-blend, gone when settled */
        sec.style.setProperty('--stack-edge', (isHero ? 0 : Math.sin(Math.PI * e)).toFixed(3));
        /* previous-card dim veil, continuous with cover */
        sec.style.setProperty('--stack-dim', (0.30 * mobS * ce).toFixed(3));
        /* content head fade/zoom synced to same progress */
        sec.style.setProperty('--stack-entry', e.toFixed(3));
        if (sec.classList.contains('section')) sec.style.opacity = '1';
      });
      parallaxImgs.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var prog = (r.top + r.height / 2 - vh / 2) / vh; /* -0.5..0.5ish */
        img.style.setProperty('--py', (-prog * 30 * mob).toFixed(1) + 'px');
      });
    }
    magnets.forEach(function (m) {
      m.x += (m.tx - m.x) * 0.16; m.y += (m.ty - m.y) * 0.16;
      if (m.active || Math.abs(m.x) > 0.05 || Math.abs(m.y) > 0.05) {
        m.el.style.transform = 'translate(' + m.x.toFixed(2) + 'px,' + m.y.toFixed(2) + 'px)';
      } else if (m.el.style.transform) {
        m.el.style.transform = '';
      }
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* v8.4.0 footer wordmark reveal + floating TOP overlap fix */
  var footer = document.querySelector('.site-footer');
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) footer.classList.add('in');
        document.body.classList.toggle('footer-visible', e.isIntersecting);
      });
    }, { threshold: 0.12 }).observe(footer);
  } else if (footer) { footer.classList.add('in'); }

  /* v8.6.0 SK logo: soft sweet WebAudio chime + whimsy (logo image untouched) */
  var brand=document.querySelector('.site-header .brand');
  if(brand){
    var bt=brand.querySelector('.brand-text');
    if(bt&&bt.firstChild&&bt.firstChild.nodeType===3){
      var word=bt.firstChild.textContent.trim(), frag=document.createDocumentFragment();
      word.split('').forEach(function(ch,i){var sp=document.createElement('span');sp.className='brand-letter';sp.style.setProperty('--i',i);sp.textContent=ch;frag.appendChild(sp);});
      bt.replaceChild(frag,bt.firstChild);
    }
    var actx=null,lastPlay=0;
    var playLogoSound=function(){
      var now=performance.now(); if(now-lastPlay<160) return; lastPlay=now;
      try{
        var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
        if(!actx) actx=new AC();
        if(actx.state==='suspended') actx.resume();
        var t=actx.currentTime+0.01;
        var master=actx.createGain(); master.gain.value=0.9;
        var lp=actx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=5200;
        master.connect(lp); lp.connect(actx.destination);
        /* soft shutter tick: filtered noise, very quiet */
        var nb=actx.createBuffer(1,actx.sampleRate*0.035,actx.sampleRate),d=nb.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
        var ns=actx.createBufferSource(); ns.buffer=nb;
        var nf=actx.createBiquadFilter(); nf.type='bandpass'; nf.frequency.value=2800; nf.Q.value=0.8;
        var ng=actx.createGain(); ng.gain.setValueAtTime(0.035,t); ng.gain.exponentialRampToValueAtTime(0.0001,t+0.04);
        ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start(t);
        /* sweet two-note chime E6 -> A6, sine+triangle, gentle decay */
        [[1318.5,0,0.11],[1760,0.075,0.085]].forEach(function(n){
          ['sine','triangle'].forEach(function(type,k){
            var o=actx.createOscillator(),g=actx.createGain();
            o.type=type; o.frequency.setValueAtTime(n[0]*(k?2:1),t+n[1]);
            var peak=n[2]*(k?0.22:1);
            g.gain.setValueAtTime(0.0001,t+n[1]);
            g.gain.exponentialRampToValueAtTime(peak,t+n[1]+0.012);
            g.gain.exponentialRampToValueAtTime(0.0001,t+n[1]+0.42);
            o.connect(g); g.connect(master); o.start(t+n[1]); o.stop(t+n[1]+0.45);
          });
        });
        window.__logoSoundPlayed=(window.__logoSoundPlayed||0)+1;
      }catch(e){}
    };
    brand.addEventListener('click',function(){
      playLogoSound();
      brand.classList.remove('logo-pop'); void brand.offsetWidth; brand.classList.add('logo-pop');
      var glyphs=['✦','+','▸','✦'],cols=['#003CE6','#9db800','#003CE6','#E63312'];
      glyphs.forEach(function(g,i){
        var sp=document.createElement('span');sp.className='brand-spark';sp.textContent=g;
        sp.style.left='18px';sp.style.top='8px';sp.style.color=cols[i];sp.style.fontSize=(11+i*2)+'px';
        brand.appendChild(sp);
        sp.animate([
          {transform:'translate(-50%,-50%) scale(.5) rotate(0deg)',opacity:1},
          {transform:'translate(calc(-50% + '+([-26,-6,20,38][i])+'px),calc(-50% + '+([-30,-44,-38,-22][i])+'px)) scale(1.15) rotate('+([-40,20,50,80][i])+'deg)',opacity:0}
        ],{duration:620,delay:i*35,easing:'cubic-bezier(.16,.84,.3,1)',fill:'backwards'});
        setTimeout(function(){sp.remove();},760);
      });
      setTimeout(function(){brand.classList.remove('logo-pop');},720);
    });
  }
})();
