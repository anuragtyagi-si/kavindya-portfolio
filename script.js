// studiokavindya v8.1.0 — Signal Grid smooth motion. Vanilla, single rAF loop,
// transform/opacity only, passive listeners.
(function () {
  'use strict';
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      var k = document.querySelector('.kinetic');
      if (k) k.classList.add('in');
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

  /* smooth anchors with sticky-header offset */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      var y = id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 76;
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
})();
