/* ============================================================
   Raushan Kumar Pathak — Portfolio interactions
   Vanilla JS. No dependencies. Respects prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;

  /* ----------------------------------------------------------
     Layer stack: mobile menu, project modals, lightbox.
     Escape closes the topmost layer; scroll locks while any
     layer is open; focus is trapped inside the topmost layer.
  ---------------------------------------------------------- */
  var layers = [];
  var FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea';

  function focusables(el) {
    var all = el.querySelectorAll(FOCUSABLE);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].offsetParent !== null || all[i] === document.activeElement) out.push(all[i]);
    }
    return out;
  }

  function pushLayer(el, onClose) {
    layers.push({ el: el, onClose: onClose });
    document.body.classList.add('no-scroll');
  }

  function popLayer() {
    var top = layers.pop();
    if (top && typeof top.onClose === 'function') top.onClose();
    if (layers.length === 0) document.body.classList.remove('no-scroll');
    return top;
  }

  document.addEventListener('keydown', function (e) {
    if (layers.length === 0) return;
    var top = layers[layers.length - 1];

    if (e.key === 'Escape') {
      e.preventDefault();
      popLayer();
      return;
    }
    if (e.key === 'ArrowRight' && top.keyNav === 'x') { e.preventDefault(); top.onNext(); return; }
    if (e.key === 'ArrowLeft' && top.keyNav === 'x') { e.preventDefault(); top.onPrev(); return; }

    if (e.key === 'Tab') {
      var items = focusables(top.el);
      if (items.length === 0) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (!top.el.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
        return;
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ----------------------------------------------------------
     1. Theme toggle (persisted)
  ---------------------------------------------------------- */
  var themeBtn = document.getElementById('theme-toggle');
  var themeMetas = document.querySelectorAll('meta[name="theme-color"]');

  function applyThemeMeta(theme) {
    if (!themeMetas.length) return;
    var color = theme === 'dark' ? '#0A1828' : '#FAF8F4';
    for (var i = 0; i < themeMetas.length; i++) {
      themeMetas[i].removeAttribute('media');
      themeMetas[i].setAttribute('content', color);
    }
  }

  function syncThemeButton() {
    var dark = html.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  applyThemeMeta(html.getAttribute('data-theme'));
  syncThemeButton();

  themeBtn.addEventListener('click', function () {
    var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    try { localStorage.setItem('rkp-theme', next); } catch (e) { /* private mode */ }
    applyThemeMeta(next);
    syncThemeButton();
  });

  /* ----------------------------------------------------------
     2. Sticky header state
  ---------------------------------------------------------- */
  var header = document.querySelector('.site-header');
  function headerState() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  headerState();

  /* ----------------------------------------------------------
     3. Mobile menu
  ---------------------------------------------------------- */
  var menuBtn = document.getElementById('menu-toggle');
  var menu = document.getElementById('mobile-menu');
  var menuOpen = false;

  function openMenu() {
    menuOpen = true;
    menu.hidden = false;
    menu.classList.add('is-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    pushLayer(menu, closeMenu);
  }
  function closeMenu() {
    menuOpen = false;
    menu.hidden = true;
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    if (document.activeElement && menu.contains(document.activeElement)) menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () {
    if (menuOpen) { closeMenu(); } else { openMenu(); }
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth >= 1120 && menuOpen) {
      layers = layers.filter(function (l) { return l.el !== menu; });
      closeMenu();
      if (layers.length === 0) document.body.classList.remove('no-scroll');
    }
  });

  /* ----------------------------------------------------------
     4. Scroll spy
  ---------------------------------------------------------- */
  var spyLinks = document.querySelectorAll('a[href^="#"]');
  var spyMap = {};
  for (var i = 0; i < spyLinks.length; i++) {
    var id = spyLinks[i].getAttribute('href').slice(1);
    if (!spyMap[id]) spyMap[id] = [];
    spyMap[id].push(spyLinks[i]);
  }

  var spySections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (!entries[j].isIntersecting) continue;
        var sid = entries[j].target.id;
        for (var k = 0; k < spySections.length; k++) {
          var links = spyMap[spySections[k].id];
          if (!links) continue;
          for (var m = 0; m < links.length; m++) {
            links[m].classList.toggle('is-active', spySections[k].id === sid);
          }
        }
      }
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    for (var s = 0; s < spySections.length; s++) spy.observe(spySections[s]);
  }

  /* ----------------------------------------------------------
     5. Scroll reveal (with small stagger)
  ---------------------------------------------------------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  for (var r = 0; r < revealEls.length; r++) {
    var parent = revealEls[r].parentElement;
    var sibs = parent ? parent.querySelectorAll(':scope > [data-reveal]') : [];
    var idx = Array.prototype.indexOf.call(sibs, revealEls[r]);
    if (idx > 0) revealEls[r].style.setProperty('--reveal-delay', Math.min(idx * 55, 240) + 'ms');
  }

  if ('IntersectionObserver' in window && !REDUCED) {
    var revealIO = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add('is-visible');
          revealIO.unobserve(entries[j].target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    for (var v = 0; v < revealEls.length; v++) revealIO.observe(revealEls[v]);
  } else {
    for (var w = 0; w < revealEls.length; w++) revealEls[w].classList.add('is-visible');
  }

  /* ----------------------------------------------------------
     6. Animated counters
  ---------------------------------------------------------- */
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (REDUCED) { el.textContent = target + suffix; return; }
    var start = null;
    var DURATION = 1300;
    function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / DURATION, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(eased * target) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var countIO = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          runCounter(entries[j].target);
          countIO.unobserve(entries[j].target);
        }
      }
    }, { threshold: 0.6 });
    for (var c = 0; c < counters.length; c++) countIO.observe(counters[c]);
  }

  /* ----------------------------------------------------------
     7. Education timeline — line draws as you scroll
  ---------------------------------------------------------- */
  var timelines = document.querySelectorAll('[data-timeline]');

  function setupTimeline(tl) {
    var progress = document.createElement('span');
    progress.className = 'timeline-progress';
    progress.setAttribute('aria-hidden', 'true');
    tl.insertBefore(progress, tl.firstChild);

    var items = tl.querySelectorAll('.timeline-item');

    function update() {
      var rect = tl.getBoundingClientRect();
      var anchor = window.innerHeight * 0.62;
      var span = rect.height || 1;
      var pct = (anchor - rect.top) / span;
      pct = Math.max(0, Math.min(1, REDUCED ? 1 : pct));
      progress.style.setProperty('--tl', (pct * 100) + '%');
      var lineBottom = rect.top + pct * span;
      for (var n = 0; n < items.length; n++) {
        var dot = items[n].querySelector('.timeline-dot');
        if (!dot) continue;
        var dotRect = dot.getBoundingClientRect();
        items[n].classList.toggle('is-passed', dotRect.top + dotRect.height / 2 <= lineBottom);
      }
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { update(); ticking = false; });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  for (var t = 0; t < timelines.length; t++) setupTimeline(timelines[t]);

  /* ----------------------------------------------------------
     8. Animated WACC / mini bars
  ---------------------------------------------------------- */
  var barCharts = document.querySelectorAll('[data-animate-bars]');
  if ('IntersectionObserver' in window && !REDUCED) {
    var barIO = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add('is-animated');
          barIO.unobserve(entries[j].target);
        }
      }
    }, { threshold: 0.4 });
    for (var b = 0; b < barCharts.length; b++) {
      if (!barCharts[b].closest('.modal')) barIO.observe(barCharts[b]);
    }
  }

  /* ----------------------------------------------------------
     9. Project modals
  ---------------------------------------------------------- */
  function openModal(modal, trigger) {
    modal.hidden = false;
    pushLayer(modal, function () { closeModal(modal); });
    modal._lastTrigger = trigger || null;
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();

    var chart = modal.querySelector('[data-animate-bars]');
    if (chart && !REDUCED) {
      setTimeout(function () { chart.classList.add('is-animated'); }, 180);
    } else if (chart) {
      chart.classList.add('is-animated');
    }
  }

  function closeModal(modal) {
    modal.hidden = true;
    var chart = modal.querySelector('[data-animate-bars]');
    if (chart) chart.classList.remove('is-animated');
    if (modal._lastTrigger && document.body.contains(modal._lastTrigger)) {
      modal._lastTrigger.focus();
    }
  }

  var openers = document.querySelectorAll('[data-open-modal]');
  for (var o = 0; o < openers.length; o++) {
    openers[o].addEventListener('click', function (e) {
      var modal = document.getElementById(this.getAttribute('data-open-modal'));
      if (modal) openModal(modal, this);
    });
  }

  document.addEventListener('click', function (e) {
    var closer = e.target.closest('[data-close-modal]');
    if (closer) {
      var modal = closer.closest('.modal');
      if (modal && layers.length && layers[layers.length - 1].el === modal) popLayer();
    }
  });

  /* ----------------------------------------------------------
     10. Lightbox for the JMP gallery
  ---------------------------------------------------------- */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbCaption = document.getElementById('lightbox-caption');
  var lbCount = document.getElementById('lightbox-count');
  var lbGroup = [];
  var lbIndex = 0;
  var lbOpener = null;

  function groupFor(btn) {
    var g = btn.closest('[data-gallery]');
    var all = g ? Array.prototype.slice.call(g.querySelectorAll('.gallery-btn')) : [btn];
    var visible = [];
    for (var i = 0; i < all.length; i++) {
      var item = all[i].closest('.gallery-item');
      if (!item || !item.classList.contains('is-hidden')) visible.push(all[i]);
    }
    return visible.length ? visible : [btn];
  }

  function renderLightbox() {
    var btn = lbGroup[lbIndex];
    var img = btn.querySelector('img');
    lbImg.src = btn.getAttribute('data-full') || img.src;
    lbImg.alt = img.alt;
    lbCaption.textContent = btn.getAttribute('data-caption') || '';
    lbCount.textContent = (lbIndex + 1) + ' / ' + lbGroup.length;
  }

  function openLightbox(btn) {
    lbOpener = btn || null;
    lbGroup = groupFor(btn);
    lbIndex = Math.max(0, lbGroup.indexOf(btn));
    renderLightbox();
    lightbox.hidden = false;
    pushLayer(lightbox, closeLightbox);
    layers[layers.length - 1].keyNav = 'x';
    layers[layers.length - 1].onNext = function () { stepLightbox(1); };
    layers[layers.length - 1].onPrev = function () { stepLightbox(-1); };
    lightbox.querySelector('.lightbox-close').focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lbImg.src = '';
    if (lbOpener && document.body.contains(lbOpener)) lbOpener.focus();
  }

  function stepLightbox(dir) {
    lbIndex = (lbIndex + dir + lbGroup.length) % lbGroup.length;
    renderLightbox();
  }

  var allGalleryBtns = document.querySelectorAll('.gallery-btn');
  for (var g = 0; g < allGalleryBtns.length; g++) {
    allGalleryBtns[g].addEventListener('click', function () { openLightbox(this); });
  }

  lightbox.querySelector('.lightbox-prev').addEventListener('click', function () { stepLightbox(-1); });
  lightbox.querySelector('.lightbox-next').addEventListener('click', function () { stepLightbox(1); });

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close-lightbox]')) {
      if (layers.length && layers[layers.length - 1].el === lightbox) popLayer();
    }
  });

  /* ----------------------------------------------------------
     11. Certificate filters (inside the gallery modal)
  ---------------------------------------------------------- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  var certItems = document.querySelectorAll('#modal-certs .gallery-item[data-cat]');
  var certStatus = document.querySelector('.filter-status');

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = this.getAttribute('data-filter');
      for (var i = 0; i < filterBtns.length; i++) {
        var active = filterBtns[i] === btn;
        filterBtns[i].classList.toggle('is-active', active);
        filterBtns[i].setAttribute('aria-pressed', String(active));
      }
      var shown = 0;
      for (let n = 0; n < certItems.length; n++) {
        var cat = certItems[n].getAttribute('data-cat');
        var show = f === 'all' || cat === f;
        certItems[n].classList.toggle('is-hidden', !show);
        certItems[n].classList.remove('is-shown');
        if (show) {
          shown++;
          if (!REDUCED) {
            requestAnimationFrame(function () {
              certItems[n].classList.add('is-shown');
            });
          }
        }
      }
      certStatus.textContent = f === 'all'
        ? 'Showing all ' + certItems.length + ' certificates'
        : 'Showing ' + shown + ' of ' + certItems.length + ' certificates';
    });
  });

  /* ----------------------------------------------------------
     12. Copy email to clipboard
  ---------------------------------------------------------- */
  var copyBtns = document.querySelectorAll('[data-copy]');
  copyBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var label = btn.querySelector('.copy-label');
      function done(ok) {
        btn.classList.add('is-copied');
        if (label) label.textContent = ok ? 'Copied' : 'Select & copy';
        setTimeout(function () {
          btn.classList.remove('is-copied');
          if (label) label.textContent = 'Copy';
        }, 2200);
      }
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          done(ok);
        } catch (err) { done(false); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      } else {
        fallback();
      }
    });
  });

  /* ----------------------------------------------------------
     13. Back to top
  ---------------------------------------------------------- */
  var toTop = document.getElementById('to-top');
  toTop.hidden = false;

  function toTopState() {
    toTop.classList.toggle('is-visible', window.scrollY > 600);
  }
  toTopState();
  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });

  /* ----------------------------------------------------------
     14. Footer year
  ---------------------------------------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ----------------------------------------------------------
     Scroll-linked UI, throttled together
  ---------------------------------------------------------- */
  var uiTick = false;
  window.addEventListener('scroll', function () {
    if (uiTick) return;
    uiTick = true;
    requestAnimationFrame(function () {
      headerState();
      toTopState();
      uiTick = false;
    });
  }, { passive: true });


  /* ----------------------------------------------------------
     15. Reading progress indicator
  ---------------------------------------------------------- */
  var progressTrack = document.createElement('div');
  progressTrack.className = 'scroll-progress';
  progressTrack.setAttribute('aria-hidden', 'true');
  var progressFill = document.createElement('span');
  progressTrack.appendChild(progressFill);
  document.body.appendChild(progressTrack);

  function updateReadingProgress() {
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    progressFill.style.transform = 'scaleX(' + ratio + ')';
  }
  updateReadingProgress();
  window.addEventListener('scroll', updateReadingProgress, { passive: true });
  window.addEventListener('resize', updateReadingProgress);


  /* Premium pointer interactions: subtle card perspective and hero glow. */
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !REDUCED) {
    var tiltCards = document.querySelectorAll('.project-card, .research-card, .skill-card, .cert-card');
    tiltCards.forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5-y)*3.2) + 'deg) rotateY(' + ((x-0.5)*3.2) + 'deg) translateY(-5px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

})();