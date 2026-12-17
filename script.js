// studiokavindya v8.0.0 — Signal Grid motion. Vanilla, transform/opacity only.
(function () {
  'use strict';
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* kinetic hero */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      var k = document.querySelector('.kinetic');
      if (k) k.classList.add('in');
    });
  });

  /* scroll reveals */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  /* failsafe: never leave content hidden */
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add('in');
    });
  }, 2500);

  /* timecode ticker 24fps */
  var tcEls = [document.getElementById('timecode'), document.getElementById('tl-timecode')].filter(Boolean);
  if (tcEls.length) {
    var start = performance.now();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var tick = function (now) {
      var s = (now - start) / 1000;
      var f = Math.floor((s % 1) * 24);
      var str = pad(Math.floor(s / 3600) % 24) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(Math.floor(s) % 60) + ':' + pad(f);
      tcEls.forEach(function (el) { el.textContent = str; });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* velocity marquee skew */
  var marquee = document.querySelector('.marquee');
  if (marquee) {
    var lastY = window.scrollY, vel = 0, raf = null;
    var settle = function () {
      vel *= 0.88;
      if (Math.abs(vel) < 0.02) { vel = 0; marquee.style.setProperty('--vel', '0'); raf = null; return; }
      marquee.style.setProperty('--vel', vel.toFixed(3));
      raf = requestAnimationFrame(settle);
    };
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      vel = Math.max(-3.2, Math.min(3.2, (y - lastY) * 0.06));
      lastY = y;
      marquee.style.setProperty('--vel', vel.toFixed(3));
      if (!raf) raf = requestAnimationFrame(settle);
    }, { passive: true });
  }

  /* mobile nav */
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

  /* copy email */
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

  /* custom cursor + magnetic (pointer-fine only) */
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine) {
    var cursor = document.getElementById('sk-cursor');
    var label = document.getElementById('sk-cursor-label');
    var mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      cursor.classList.add('on');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { cursor.classList.remove('on'); });
    var loop = function () {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      cursor.style.transform = 'translate(' + (cx) + 'px,' + (cy) + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.querySelectorAll('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        label.textContent = el.getAttribute('data-cursor') === 'play' ? 'PLAY' : 'VIEW';
        cursor.classList.add('big');
      });
      el.addEventListener('mouseleave', function () { cursor.classList.remove('big'); });
    });
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.18;
        var dy = (e.clientY - r.top - r.height / 2) * 0.28;
        dx = Math.max(-6, Math.min(6, dx)); dy = Math.max(-6, Math.min(6, dy));
        el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }
})();
