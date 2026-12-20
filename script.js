// studiokavindya v14.0.0 — MATCH CUT / SUNLIT CUTROOM motion.
// Vanilla, single rAF loop, transform/opacity/clip only, passive listeners.
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* brand letters for logo wiggle */
  var brandName = document.querySelector('.brand-name');
  if (brandName) {
    var txt = brandName.textContent; brandName.textContent = '';
    txt.split('').forEach(function (ch) {
      var s = document.createElement('span'); s.className = 'bl'; s.textContent = ch; brandName.appendChild(s);
    });
  }

  /* reveals + kinetic */
  var revealEls = document.querySelectorAll('.reveal');
  var kinetic = document.querySelector('.kinetic');
  function show(el) { el.classList.add('in'); }
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    if (kinetic) io.observe(kinetic);
  } else {
    revealEls.forEach(show); if (kinetic) show(kinetic);
  }
  /* failsafe: passed elements (fast scroll / anchor jump) never stay hidden */
  function revealFailsafe() {
    revealEls.forEach(function (el) {
      if (!el.classList.contains('in') && el.getBoundingClientRect().top < window.innerHeight * 0.98) show(el);
    });
    if (kinetic && kinetic.getBoundingClientRect().top < window.innerHeight) show(kinetic);
  }

  /* header, progress, back-top */
  var header = document.querySelector('.site-header');
  var progress = document.querySelector('.scroll-progress i');
  var backTop = document.getElementById('back-top');
  var footer = document.querySelector('.site-footer');
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (backTop) backTop.classList.toggle('show', y > 600);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    if (backTop && footer) {
      var fr = footer.getBoundingClientRect();
      backTop.classList.toggle('footer-visible', fr.top < window.innerHeight - 80);
    }
    revealFailsafe();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (backTop) backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); });

  /* smooth anchors with fixed-header offset (layout position) */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var y = id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* hamburger morph menu */
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    }, true);
  }

  /* copy email */
  var copyBtn = document.getElementById('copy-email');
  var copyLabel = document.getElementById('copy-label');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var email = 'akavindyasewwandi@gmail.com';
    function done() { if (copyLabel) { copyLabel.textContent = 'Copied ✓'; setTimeout(function () { copyLabel.textContent = 'Copy Email'; }, 2200); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(done, done);
    else done();
  });

  /* signature wipe: drag + range, frame 30-42, 36 = matched cut */
  var wipe = document.getElementById('wipe');
  var range = document.getElementById('wipe-range');
  var frameOut = document.getElementById('wipe-frame');
  var wipeStatus = document.getElementById('wipe-status');
  function setWipe(frame) {
    frame = Math.max(30, Math.min(42, Math.round(frame)));
    var pct = (frame - 30) / 12 * 100;
    if (wipe) wipe.style.setProperty('--wipe', pct + '%');
    if (range && +range.value !== frame) range.value = frame;
    if (frameOut) frameOut.textContent = frame;
    if (wipeStatus) {
      var matched = frame === 36;
      wipeStatus.textContent = matched ? 'Frame 36 — matched cut ✓' : 'Frame ' + frame + ' — keep scrubbing to 36';
      wipeStatus.classList.toggle('matched', matched);
    }
  }
  if (range) range.addEventListener('input', function () { setWipe(+range.value); });
  if (wipe) {
    var dragging = false;
    function wipeFromEvent(e) {
      var r = wipe.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX);
      setWipe(30 + Math.max(0, Math.min(1, (x - r.left) / r.width)) * 12);
    }
    wipe.addEventListener('pointerdown', function (e) { dragging = true; wipe.setPointerCapture(e.pointerId); wipeFromEvent(e); });
    wipe.addEventListener('pointermove', function (e) { if (dragging) wipeFromEvent(e); });
    wipe.addEventListener('pointerup', function () { dragging = false; });
    wipe.addEventListener('pointercancel', function () { dragging = false; });
  }
  setWipe(36);

  /* badge wiggle */
  var badge = document.getElementById('most-booked');
  if (badge) {
    var badgeBusy = false;
    function wiggle() {
      if (badgeBusy || reduced) return; badgeBusy = true;
      badge.classList.add('wiggle'); burstAt(badge, 8);
      setTimeout(function () { badge.classList.remove('wiggle'); badgeBusy = false; }, 720);
    }
    badge.addEventListener('click', wiggle);
    if (fine) badge.addEventListener('mouseenter', wiggle);
  }

  /* footer wordmark wave */
  var fw = document.getElementById('footer-word');
  if (fw) {
    var letters = fw.querySelectorAll('span');
    function wave(from) {
      letters.forEach(function (l, i) {
        setTimeout(function () {
          l.classList.add('lift');
          setTimeout(function () { l.classList.remove('lift'); }, 420);
        }, Math.abs(i - from) * 45);
      });
    }
    fw.addEventListener('click', function (e) {
      var idx = Array.prototype.indexOf.call(letters, e.target);
      wave(idx >= 0 ? idx : 7); burstAt(fw, 10);
    });
    if (fine) fw.addEventListener('mousemove', function (e) {
      var idx = Array.prototype.indexOf.call(letters, e.target);
      if (idx >= 0) letters.forEach(function (l, i) { l.classList.toggle('lift', Math.abs(i - idx) <= 1); });
    });
    fw.addEventListener('mouseleave', function () { letters.forEach(function (l) { l.classList.remove('lift'); }); });
    if ('IntersectionObserver' in window && !reduced) {
      var fio = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { wave(0); fio.disconnect(); } });
      }, { threshold: 0.4 });
      fio.observe(fw);
    }
  }

  /* click burst (whimsical, multicolour) */
  var fxLayer = document.createElement('div'); fxLayer.className = 'click-fx'; fxLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fxLayer);
  var fxColors = ['#FF5637', '#FFCF37', '#AF1E3A', '#D6336C', '#A3E635', '#261221'];
  var fxGlyphs = ['✦', '+', '▸', '■'];
  var lastBurst = 0, activeBursts = 0;
  function burst(x, y, count) {
    if (reduced || activeBursts > 3) return;
    activeBursts++;
    var n = count || 14;
    for (var i = 0; i < n; i++) {
      var p = document.createElement(i % 3 === 0 ? 'b' : 'i');
      var size = 6 + Math.random() * 9;
      if (p.tagName === 'B') { p.textContent = fxGlyphs[i % fxGlyphs.length]; p.style.fontSize = (12 + Math.random() * 10) + 'px'; p.style.color = fxColors[i % fxColors.length]; }
      else { p.style.width = size + 'px'; p.style.height = size + 'px'; p.style.background = fxColors[i % fxColors.length]; p.style.border = '1.5px solid #261221'; p.style.borderRadius = i % 2 ? '50%' : '3px'; }
      p.style.left = x + 'px'; p.style.top = y + 'px';
      fxLayer.appendChild(p);
      var ang = (i / n) * Math.PI * 2 + Math.random() * .5;
      var dist = 46 + Math.random() * 78;
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 26;
      var rot = (Math.random() * 260 - 130);
      p.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + (dy + 34) + 'px)) rotate(' + rot + 'deg) scale(.35)', opacity: 0 }
      ], { duration: 680 + Math.random() * 260, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = (function (el) {
        return function () { el.remove(); };
      })(p);
    }
    setTimeout(function () { activeBursts--; }, 950);
  }
  function burstAt(el, count) {
    var r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, count);
  }
  document.addEventListener('click', function (e) {
    var now = performance.now();
    if (now - lastBurst < 90) return;
    var t = e.target.closest ? e.target.closest('a,button,.price-card,.work-card,.service') : null;
    if (!t || t.id === 'nav-toggle' || t.id === 'most-booked') return;
    lastBurst = now;
    burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 14);
  });

  /* SK logo sound + wiggle (container only, logo image untouched) */
  var brand = document.querySelector('.brand');
  var audioCtx = null;
  window.__skSoundCount = 0;
  function chime() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime;
      [[1318.5, 0], [1760, 0.09]].forEach(function (n) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t + n[1]);
        g.gain.linearRampToValueAtTime(0.12, t + n[1] + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.42);
        o.connect(g).connect(audioCtx.destination); o.start(t + n[1]); o.stop(t + n[1] + 0.45);
      });
      window.__skSoundCount++;
    } catch (err) { /* sound is decorative */ }
  }
  if (brand) brand.addEventListener('click', function () {
    chime();
    if (brandName && !reduced) {
      brandName.querySelectorAll('.bl').forEach(function (l, i) {
        setTimeout(function () {
          l.style.transform = 'translateY(-4px) rotate(-4deg)'; l.style.color = '#AF1E3A';
          setTimeout(function () { l.style.transform = ''; l.style.color = ''; }, 320);
        }, i * 32);
      });
    }
  });

  /* cursor (desktop fine pointer) */
  var cursor = document.getElementById('sk-cursor');
  var dot = document.getElementById('sk-cursor-dot');
  var label = document.getElementById('sk-cursor-label');
  var mx = -100, my = -100, cx = -100, cy = -100, cursorOn = false, scale = 0.19, scaleTarget = 0.19, press = 1;
  if (fine && cursor && dot) {
    document.body.classList.add('has-cursor');
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!cursorOn) { cx = mx; cy = my; cursorOn = true; cursor.classList.add('on'); dot.classList.add('on'); }
      var el = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (el) { label.textContent = el.getAttribute('data-cursor') === 'play' ? 'PLAY' : 'VIEW'; scaleTarget = 1; cursor.classList.add('big'); }
      else { scaleTarget = 0.19; cursor.classList.remove('big'); }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { cursorOn = false; cursor.classList.remove('on'); dot.classList.remove('on'); });
    document.addEventListener('mousedown', function () { press = 0.82; });
    document.addEventListener('mouseup', function () { press = 1; });
  }

  /* marquee velocity */
  var tracks = document.querySelectorAll('.marquee-track');
  var marqueeX = [0, 0], vel = 0, lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY; vel += Math.max(-26, Math.min(26, y - lastY)) * 0.35; lastY = y;
  }, { passive: true });

  /* timecode + independent playheads */
  var tc = document.getElementById('timecode');
  var tlTc = document.getElementById('tl-timecode');
  var heroPlayhead = document.querySelector('.playhead');
  var tlPlayhead = document.querySelector('.tl-playhead');
  var footerDiamond = document.querySelector('.footer-playhead i');
  var start = performance.now();
  function fmt(ms) {
    var s = Math.floor(ms / 1000), f = Math.floor((ms % 1000) / 1000 * 24);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return '00:' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + ':' + p(f);
  }
  function pingPong(t, period) {
    var ph = (t % period) / period;
    var tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    return tri * tri * (3 - 2 * tri);
  }

  function loop(now) {
    var t = now - start;
    if (!document.hidden) {
      if (tc) tc.textContent = fmt(t);
      if (tlTc) tlTc.textContent = fmt(t);
      var pp = reduced ? 0.5 : pingPong(t, 14000);
      if (heroPlayhead && heroPlayhead.parentElement) {
        var hw = heroPlayhead.parentElement.clientWidth;
        heroPlayhead.style.transform = 'translateX(' + (pp * hw) + 'px)';
      }
      if (tlPlayhead && tlPlayhead.parentElement) {
        var tw = tlPlayhead.parentElement.clientWidth - 64;
        tlPlayhead.style.transform = 'translateX(' + (pp * Math.max(0, tw)) + 'px)';
      }
      if (footerDiamond) footerDiamond.style.left = (pingPong(t, 9000) * 100) + '%';
      /* marquee */
      vel *= 0.94;
      tracks.forEach(function (track, i) {
        var dir = track.classList.contains('rev') ? 1 : -1;
        var speed = reduced ? 0 : (0.55 + Math.abs(vel) * 0.14) * dir;
        marqueeX[i] += speed;
        var half = track.scrollWidth / 2;
        if (half > 0) { if (marqueeX[i] <= -half) marqueeX[i] += half; if (marqueeX[i] > 0) marqueeX[i] -= half; }
        track.style.transform = 'translateX(' + marqueeX[i] + 'px)';
      });
      /* cursor lerp */
      if (fine && cursorOn) {
        cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
        scale += (scaleTarget - scale) * 0.18;
        cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%) scale(' + (scale * press) + ')';
        dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0) translate(-50%,-50%)';
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  onScroll();
  revealFailsafe();
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
