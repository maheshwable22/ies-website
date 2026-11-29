// IES website — shared behaviour
(function () {
  // Mobile navigation toggle
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.querySelector('.nav__menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Reveal-on-scroll animation
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('visible'); });
  }

  // Animated stat counters
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, target = +el.dataset.count, suffix = el.dataset.suffix || '', start = null;
        function step(ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / 1400, 1);
          el.textContent = Math.floor(p * target) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        co.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }

  // Contact form: counter + validation
  var form = document.querySelector('#consultation-form');
  if (form) {
    var msg = form.querySelector('textarea');
    var counter = form.querySelector('.counter');
    if (msg && counter) {
      msg.addEventListener('input', function () { counter.textContent = msg.value.length + '/500'; });
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var field = f.closest('.form-field');
        var valid = f.checkValidity();
        field.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
      });
      if (!ok) return;
      // TODO: connect to HubSpot form submission (portalId / formId).
      form.innerHTML = '<div class="form-success">Thank you! Your request has been received. Our team will get back to you shortly.</div>';
    });
  }

  // Services page: highlight sub-nav link for the section in view
  var subLinks = document.querySelectorAll('.svc-subnav a');
  if (subLinks.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        subLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + e.target.id;
          a.classList.toggle('active', on);
          // Keep the active tab visible when the sub-nav scrolls sideways (phones/tablets)
          var bar = a.closest('.svc-subnav');
          if (on && bar && bar.scrollWidth > bar.clientWidth) {
            bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
          }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.svc-detail').forEach(function (s) { so.observe(s); });
  }

  // Home hero carousel
  var slider = document.querySelector('.hero-slider');
  if (slider) {
    var slides = slider.querySelectorAll('.hero-slide');
    var dots = slider.querySelectorAll('.hero-dot');
    var DELAY = 6000, current = 0, timer = null, paused = false;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slider.style.setProperty('--slide-time', DELAY + 'ms');

    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var on = n === current;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        s.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
      });
      dots.forEach(function (d, n) {
        d.classList.toggle('is-active', n === current);
        d.setAttribute('aria-current', n === current ? 'true' : 'false');
        // restart progress bar animation
        var bar = d.querySelector('i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      restart();
    }
    function restart() {
      clearTimeout(timer);
      if (!paused && !reduce) timer = setTimeout(function () { show(current + 1); }, DELAY);
    }
    function pause(p) { paused = p; slider.classList.toggle('is-paused', p); if (p) clearTimeout(timer); else restart(); }

    dots.forEach(function (d, n) { d.addEventListener('click', function () { show(n); }); });
    slider.querySelectorAll('.hero-arrow').forEach(function (b) {
      b.addEventListener('click', function () { show(current + (+b.dataset.dir)); });
    });
    // Pause on real mouse hover only: touch taps fire a "mouseenter" with no matching
    // "mouseleave", which would leave autoplay stuck paused on phones and tablets.
    slider.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pause(true); });
    slider.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') pause(false); });
    // Pause for keyboard focus only (a tapped dot keeps focus, which would also stick).
    slider.addEventListener('focusin', function (e) {
      var kb = true; try { kb = e.target.matches(':focus-visible'); } catch (err) {}
      if (kb) pause(true);
    });
    slider.addEventListener('focusout', function () { pause(false); });
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    // touch swipe
    var x0 = null;
    slider.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else restart(); });
    show(0);
  }

  // Footer year
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
