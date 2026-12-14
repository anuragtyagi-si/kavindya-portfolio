// Studio Kavindya — small, dependency-free enhancements
document.getElementById('year').textContent = new Date().getFullYear();

const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Round 4 — parallax ornaments + tilt cards (pointer-fine, motion-safe)
(function () {
  var reduce = false; // all-in motion (Anurag, 14 Dec)
  var fine = window.matchMedia('(pointer: fine)').matches;
  if (reduce || !fine) return;
  var hero = document.querySelector('.hero');
  var orbs = document.querySelectorAll('.orb');
  var heroMedia = document.querySelector('.hero-media');
  if (hero && orbs.length) {
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      orbs.forEach(function (orb, i) {
        var depth = 10 + i * 8;
        orb.style.translate = (x * depth) + 'px ' + (y * depth) + 'px';
      });
      if (heroMedia) heroMedia.style.transform =
        'rotateY(' + (x * 5) + 'deg) rotateX(' + (-y * 5) + 'deg)';
    });
    hero.addEventListener('mouseleave', function () {
      orbs.forEach(function (orb) { orb.style.translate = ''; });
      if (heroMedia) heroMedia.style.transform = '';
    });
  }
  document.querySelectorAll('.price-card, .work-card').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 6) + 'deg) translateY(-4px)';
    });
    card.addEventListener('mouseleave', function () { card.style.transform = ''; });
  });
})();

// Round 5 (sk-motion5) — kinetic headlines, stagger, scroll thread
(function () {
  var reduce = false; // all-in motion (Anurag, 14 Dec)
  // second marquee runs in reverse
  var marquees = document.querySelectorAll('.marquee');
  if (marquees[1]) marquees[1].classList.add('marquee-rev');
  // gold scroll-progress thread (CSS scroll-timeline drives it where supported)
  var thread = document.createElement('div');
  thread.className = 'scroll-thread';
  thread.setAttribute('aria-hidden', 'true');
  document.body.appendChild(thread);
  if (!CSS.supports('animation-timeline: scroll()') && !reduce) {
    var ticking = false;
    addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var h = document.documentElement;
        var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
        thread.style.transform = 'scaleX(' + p + ')';
        ticking = false;
      });
    }, { passive: true });
  }
  if (reduce) return;
  // stagger reveals within their parent group
  document.querySelectorAll('.services,.work-grid,.price-grid,.process,.why ul').forEach(function (group) {
    group.querySelectorAll(':scope > .reveal, :scope > li').forEach(function (el, i) {
      el.style.setProperty('--d', (i * 0.11) + 's');
    });
  });
  // clear reveal delay/filter after entrance so hover tilt stays instant
  document.querySelectorAll('.reveal').forEach(function (el) {
    el.addEventListener('transitionend', function h(e) {
      if (e.propertyName === 'opacity') { el.classList.add('settled'); el.removeEventListener('transitionend', h); }
    });
  });
  // kinetic split: wrap each word of section headlines in a masked span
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
  var kio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); kio.unobserve(e.target); } });
  }, { threshold: 0.35 });
  heads.forEach(function (h) { kio.observe(h); });
})();
