// studiokavindya — Round 6 (sk-motion6): cursor, smooth anchors, reveals, Three.js hero
// All-in motion per Anurag (14 Dec 2026); native scroll only, no wheel hijack.
(function () {
  'use strict';
  document.getElementById('year').textContent = new Date().getFullYear();

  var fineMQ = window.matchMedia('(hover:hover) and (pointer:fine)');
  var pointer = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, seen: false };

  /* ---------- nav ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- reveals + kinetic headlines ---------- */
  document.querySelectorAll('.services,.work-grid,.price-grid,.process,.why ul').forEach(function (group) {
    group.querySelectorAll(':scope > .reveal, :scope > li').forEach(function (el, i) {
      el.style.setProperty('--d', (Math.min(i, 4) * 0.11) + 's');
    });
  });
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }
  revealEls.forEach(function (el) {
    el.addEventListener('transitionend', function h(e) {
      if (e.propertyName === 'opacity') { el.classList.add('settled'); el.removeEventListener('transitionend', h); }
    });
  });
  // failsafe: content must never stay invisible
  setTimeout(function () {
    revealEls.forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
    });
  }, 2500);

  function splitWords(node, counter) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var kw = document.createElement('span'); kw.className = 'kw';
          var inner = document.createElement('span'); inner.textContent = part;
          inner.style.setProperty('--i', counter.n++);
          kw.appendChild(inner); frag.appendChild(kw);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === 1 && child.tagName !== 'BR') {
        splitWords(child, counter);
      }
    });
  }
  var heads = document.querySelectorAll('.section-head h2, .about-copy h2, .contact h2');
  heads.forEach(function (h) { h.classList.add('kinetic'); splitWords(h, { n: 0 }); });
  if ('IntersectionObserver' in window) {
    var kio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); kio.unobserve(e.target); } });
    }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });
    heads.forEach(function (h) { kio.observe(h); });
  } else {
    heads.forEach(function (h) { h.classList.add('in'); });
  }

  /* ---------- gold scroll thread (JS always; CSS scroll-timeline was dead in Chrome) ---------- */
  var thread = document.createElement('div');
  thread.className = 'scroll-thread';
  thread.setAttribute('aria-hidden', 'true');
  document.body.appendChild(thread);
  var threadTick = false;
  function paintThread() {
    var h = document.documentElement;
    var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    thread.style.transform = 'scaleX(' + p + ')';
    threadTick = false;
  }
  // fast jump-scroll failsafe: anything at/above reading position reveals, never blank
  function revealSweep() {
    revealEls.forEach(function (el) {
      if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight * 0.92) el.classList.add('in');
    });
    heads.forEach(function (h) {
      if (!h.classList.contains('in') && h.getBoundingClientRect().top < innerHeight * 0.92) h.classList.add('in');
    });
  }
  addEventListener('scroll', function () {
    if (!threadTick) {
      threadTick = true;
      requestAnimationFrame(function () { paintThread(); revealSweep(); });
    }
  }, { passive: true });
  paintThread();

  /* ---------- eased anchor scrolling (native wheel/touch untouched) ---------- */
  var anchorAnim = null;
  function cancelAnchor() { if (anchorAnim) { cancelAnimationFrame(anchorAnim); anchorAnim = null; } }
  addEventListener('wheel', cancelAnchor, { passive: true });
  addEventListener('touchstart', cancelAnchor, { passive: true });
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      cancelAnchor();
      var startY = scrollY;
      var endY = id === '#top' ? 0 : target.getBoundingClientRect().top + startY - 92;
      var dist = endY - startY;
      var dur = Math.min(1100, Math.max(550, Math.abs(dist) * 0.55));
      var t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        scrollTo(0, startY + dist * (1 - Math.pow(1 - p, 4)));
        if (p < 1) { anchorAnim = requestAnimationFrame(step); }
        else {
          anchorAnim = null;
          history.pushState(null, '', id);
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      }
      anchorAnim = requestAnimationFrame(step);
    });
  });

  /* ---------- one pointer rAF loop: cursor + orbs + tilt + magnetic ---------- */
  var cursorRoot = document.getElementById('sk-cursor');
  var dot = document.getElementById('sk-cursor-dot');
  var ring = document.getElementById('sk-cursor-ring');
  var label = document.getElementById('sk-cursor-label');
  var hero = document.querySelector('.hero');
  var orbs = document.querySelectorAll('.orb');
  var heroMedia = document.querySelector('.hero-media');
  var ringPos = { x: pointer.x, y: pointer.y };
  var orbPos = { x: 0, y: 0 };
  var pressed = false;
  var activeCard = null, cardRect = null;
  var activeMagnet = null, magnetRect = null;

  function setCursorState(state, text) {
    if (cursorRoot.dataset.state === state) return;
    cursorRoot.dataset.state = state;
    label.textContent = text || '';
  }
  if (fineMQ.matches && cursorRoot) {
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.nx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ny = (e.clientY / innerHeight) * 2 - 1;
      if (!pointer.seen) {
        pointer.seen = true;
        ringPos.x = pointer.x; ringPos.y = pointer.y;
        document.documentElement.classList.add('has-custom-cursor');
        dot.style.opacity = '1'; ring.style.opacity = '1';
      }
      dot.style.transform = 'translate(-50%,-50%) translate3d(' + pointer.x + 'px,' + pointer.y + 'px,0) scale(' + (pressed ? 0.6 : 1) + ')';
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      var labelled = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (labelled) {
        var mode = labelled.getAttribute('data-cursor');
        setCursorState(mode, mode === 'play' ? '▶ Play' : 'View');
      } else if (e.target.closest && e.target.closest('a,button,[role="button"]')) {
        setCursorState('link', '');
      } else {
        setCursorState('default', '');
      }
      var card = e.target.closest ? e.target.closest('.price-card,.work-card') : null;
      if (card !== activeCard) {
        if (activeCard) activeCard.style.transform = '';
        activeCard = card;
        cardRect = card ? card.getBoundingClientRect() : null;
      }
      var magnet = e.target.closest ? e.target.closest('.magnetic') : null;
      if (magnet !== activeMagnet) {
        if (activeMagnet) { activeMagnet.style.transition = 'transform .5s cubic-bezier(.22,1,.36,1)'; activeMagnet.style.transform = ''; }
        activeMagnet = magnet;
        magnetRect = magnet ? magnet.getBoundingClientRect() : null;
        if (magnet) magnet.style.transition = 'none';
      }
    }, { passive: true });
    addEventListener('pointerdown', function () { pressed = true; }, { passive: true });
    addEventListener('pointerup', function () { pressed = false; }, { passive: true });
    document.addEventListener('mouseleave', function () {
      dot.style.opacity = '0'; ring.style.opacity = '0'; pointer.seen = false;
      document.documentElement.classList.remove('has-custom-cursor');
    });
    addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { dot.style.opacity = '0'; ring.style.opacity = '0'; }
    });

    (function loop() {
      requestAnimationFrame(loop);
      if (document.hidden) return;
      // trailing ring (Bolt lerp 0.16) + state scale
      ringPos.x += (pointer.x - ringPos.x) * 0.16;
      ringPos.y += (pointer.y - ringPos.y) * 0.16;
      var state = cursorRoot.dataset.state;
      var scale = state === 'view' || state === 'play' ? 2.3 : state === 'link' ? 1.45 : 1;
      if (pressed) scale *= 0.82;
      ring.style.transform = 'translate(-50%,-50%) translate3d(' + ringPos.x + 'px,' + ringPos.y + 'px,0) scale(' + scale + ')';
      // hero orbs + media tilt (lerped, shared pointer)
      orbPos.x += (pointer.nx - orbPos.x) * 0.06;
      orbPos.y += (pointer.ny - orbPos.y) * 0.06;
      if (hero && !hero.classList.contains('webgl-on')) {
        orbs.forEach(function (orb, i) {
          var depth = 10 + i * 8;
          orb.style.translate = (orbPos.x * depth) + 'px ' + (orbPos.y * depth) + 'px';
        });
      }
      if (heroMedia) {
        heroMedia.style.transform = 'rotateY(' + (orbPos.x * 4) + 'deg) rotateX(' + (-orbPos.y * 4) + 'deg)';
      }
      // card tilt from cached rect
      if (activeCard && cardRect) {
        var cx = (pointer.x - cardRect.left) / cardRect.width - 0.5;
        var cy = (pointer.y - cardRect.top) / cardRect.height - 0.5;
        if (cx >= -0.6 && cx <= 0.6 && cy >= -0.6 && cy <= 0.6) {
          activeCard.style.transform = 'perspective(900px) rotateY(' + (cx * 6) + 'deg) rotateX(' + (-cy * 6) + 'deg) translateY(-4px)';
        }
      }
      // magnetic CTA, capped pull
      if (activeMagnet && magnetRect) {
        var mx = pointer.x - (magnetRect.left + magnetRect.width / 2);
        var my = pointer.y - (magnetRect.top + magnetRect.height / 2);
        var radius = Math.max(magnetRect.width, magnetRect.height) * 0.75 + 40;
        if (Math.hypot(mx, my) < radius) {
          var px = Math.max(-6, Math.min(6, mx * 0.18));
          var py = Math.max(-6, Math.min(6, my * 0.18));
          activeMagnet.style.transform = 'translate(' + px + 'px,' + (py - 2) + 'px)';
        }
      }
    })();
  }

  /* ---------- Three.js hero ornaments (lazy, desktop fine-pointer only) ---------- */
  function threeGate() {
    if (innerWidth < 768 || !fineMQ.matches) return false;
    if (navigator.connection && navigator.connection.saveData) return false;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ||
               c.getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!gl) return false;
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (e) { return false; }
  }
  function initThree() {
    if (!threeGate()) return;
    var mount = document.querySelector('.hero-three');
    if (!mount || !hero) return;
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js').catch(function () { return null; })])
      .then(function (mods) {
        var THREE = mods[0];
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        mount.appendChild(renderer.domElement);
        var scene = new THREE.Scene();
        if (mods[1]) {
          var pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromScene(new mods[1].RoomEnvironment(), 0.04).texture;
        }
        var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
        camera.position.z = 9;
        var group = new THREE.Group();
        group.position.set(2.6, 0.9, 0); // right/top, clear of headline
        scene.add(group);
        var ringMesh = new THREE.Mesh(
          new THREE.TorusGeometry(1.05, 0.085, 48, 160),
          new THREE.MeshPhysicalMaterial({ color: 0xc9a86c, metalness: 1, roughness: 0.18, clearcoat: 0.6 })
        );
        var sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 64, 64),
          new THREE.MeshPhysicalMaterial({
            color: 0xf3d9ce, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.42,
            clearcoat: 1, clearcoatRoughness: 0.06, ior: 1.45, envMapIntensity: 1.6
          })
        );
        sphere.position.set(0.95, -0.55, 0.35);
        var diamond = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24),
          new THREE.MeshPhysicalMaterial({ color: 0xdfa3b0, metalness: 0.1, roughness: 0.22, flatShading: true, clearcoat: 0.8 })
        );
        diamond.position.set(-0.9, 0.85, 0.2);
        group.add(ringMesh, sphere, diamond);
        scene.add(new THREE.AmbientLight(0xfff2e0, 0.55));
        var key = new THREE.DirectionalLight(0xffe3b3, 2.2); key.position.set(4, 5, 6); scene.add(key);
        var rim = new THREE.PointLight(0xdfa3b0, 12, 20); rim.position.set(-5, 2, 3); scene.add(rim);

        function resize() {
          var w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          group.position.x = w > 1100 ? 2.9 : 2.1;
          var s = w > 1100 ? 1 : 0.8;
          group.scale.setScalar(s);
        }
        resize();
        var resizeTimer;
        addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 160); });

        var visible = true, running = false, raf = null;
        var clock = new THREE.Clock();
        function frame() {
          if (!visible || document.hidden) { running = false; return; }
          raf = requestAnimationFrame(frame);
          var t = clock.getElapsedTime();
          ringMesh.rotation.set(Math.sin(t * 0.35) * 0.45, t * 0.28, 0.2);
          sphere.position.y = -0.55 + Math.sin(t * 0.9) * 0.12;
          diamond.rotation.y = t * 0.7;
          diamond.position.y = 0.85 + Math.cos(t * 0.8) * 0.14;
          group.position.y = 0.9 + Math.sin(t * 0.6) * 0.1;
          group.rotation.y += ((pointer.nx * 0.32) - group.rotation.y) * 0.045;
          group.rotation.x += ((-pointer.ny * 0.22) - group.rotation.x) * 0.045;
          renderer.render(scene, camera);
        }
        function start() { if (!running) { running = true; clock.start(); frame(); } }
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) start();
          }).observe(hero);
        }
        document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) start(); });
        renderer.domElement.addEventListener('webglcontextlost', function (e) {
          e.preventDefault();
          hero.classList.remove('webgl-on');
          mount.innerHTML = '';
        });
        hero.classList.add('webgl-on');
        start();
      })
      .catch(function () { /* fail silently to CSS orbs */ });
  }
  if (document.readyState === 'complete') {
    (window.requestIdleCallback || function (fn) { setTimeout(fn, 600); })(initThree, { timeout: 1800 });
  } else {
    addEventListener('load', function () {
      (window.requestIdleCallback || function (fn) { setTimeout(fn, 600); })(initThree, { timeout: 1800 });
    });
  }
})();

/* Round 6.1 — hologram bg-word scroll fill (pixelated 3D, subtle).
   Progress = how centred the word is in the viewport; lerped for silk. */
(function () {
  'use strict';
  var words = Array.prototype.slice.call(document.querySelectorAll('.bg-word'));
  if (!words.length) return;
  var state = words.map(function (el) { return { el: el, cur: 0, target: 0, near: false }; });
  var running = false;

  function measure() {
    var vh = window.innerHeight || 1;
    state.forEach(function (s) {
      var r = s.el.getBoundingClientRect();
      var centre = r.top + r.height / 2;
      var dist = Math.abs(centre - vh * 0.52) / (vh * 0.78);
      var p = Math.max(0, Math.min(1, 1 - dist));
      s.target = p * p * (3 - 2 * p); /* smoothstep */
      s.near = r.bottom > -vh * 0.4 && r.top < vh * 1.4;
    });
  }
  function frame() {
    var active = false;
    state.forEach(function (s) {
      if (!s.near && s.cur === 0) return;
      s.cur += (s.target - s.cur) * 0.085;
      if (Math.abs(s.target - s.cur) < 0.0015) s.cur = s.target;
      else active = true;
      s.el.style.setProperty('--holo', s.cur.toFixed(3));
    });
    if (active) requestAnimationFrame(frame);
    else running = false;
  }
  function kick() {
    measure();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick, { passive: true });
  kick();
})();

/* Round 7 — intro curtain once per session + velocity marquee skew */
(function () {
  var curtain = document.querySelector('.intro-curtain');
  if (curtain) {
    var seen = false;
    try { seen = sessionStorage.getItem('sk-intro') === '1'; } catch (e) {}
    if (!seen && !location.hash) {
      curtain.classList.add('play');
      try { sessionStorage.setItem('sk-intro', '1'); } catch (e) {}
      setTimeout(function () { curtain.remove(); }, 2200); /* failsafe */
    } else {
      curtain.remove();
    }
  }
  var marquees = document.querySelectorAll('.marquee');
  if (!marquees.length) return;
  var lastY = window.scrollY, vel = 0, raf = null;
  function settle() {
    vel *= 0.88;
    if (Math.abs(vel) < 0.02) { vel = 0; raf = null; }
    else raf = requestAnimationFrame(settle);
    marquees.forEach(function (m) { m.style.setProperty('--vel', vel.toFixed(3)); });
  }
  addEventListener('scroll', function () {
    var y = window.scrollY;
    vel = Math.max(-3.2, Math.min(3.2, (y - lastY) * -0.045));
    lastY = y;
    marquees.forEach(function (m) { m.style.setProperty('--vel', vel.toFixed(3)); });
    if (!raf) raf = requestAnimationFrame(settle);
  }, { passive: true });
})();
