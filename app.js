/* Bordeaux clone — interaction: envelope → 6 slides, click / keys / dashes */
(function () {
  'use strict';

  var invite = document.getElementById('invite');
  var cover = document.getElementById('cover');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var dashes = Array.prototype.slice.call(document.querySelectorAll('#progress button'));
  var TOTAL = slides.length + 1; // 0 = envelope, 1..6 = slides

  var state = 0;        // current page (0 = cover)
  var busy = false;     // true while the envelope opening animation runs
  var busyTimer = null;

  /* ---------- envelope geometry (ribbons, creases) ---------- */
  var env = cover.querySelector('.env');

  function layoutEnvelope() {
    var w = window.innerWidth;
    var h = window.innerHeight;

    // poster scale: the layout is drawn on a ~460-500 x 543-560 stage
    var u = Math.max(0.55, Math.min(w / 460, h / 560, 2.0));
    document.documentElement.style.setProperty('--u', u.toFixed(4));

    var sx = w * 0.27;
    var sy = h * 0.5;

    // ribbons run from the seal to the right edge, exiting near 89% width
    var exitX = w * 0.89;
    var dx = exitX - sx;
    var dy = h * 0.5;

    var ribbonAngle = Math.atan2(dy, dx) * 180 / Math.PI; // ~39° on portrait
    var ribbonLen = Math.sqrt(dx * dx + dy * dy) + 80;

    var creaseLen = Math.sqrt(sx * sx + sy * sy) + 20;
    var creaseAngle = Math.atan2(sy, -sx) * 180 / Math.PI; // ~117°

    env.style.setProperty('--rib-angle-t', (-ribbonAngle).toFixed(2) + 'deg');
    env.style.setProperty('--rib-angle-b', ribbonAngle.toFixed(2) + 'deg');
    env.style.setProperty('--rib-len', ribbonLen.toFixed(0) + 'px');
    env.style.setProperty('--crease-angle-t', (-creaseAngle).toFixed(2) + 'deg');
    env.style.setProperty('--crease-angle-b', creaseAngle.toFixed(2) + 'deg');
    env.style.setProperty('--crease-len', creaseLen.toFixed(0) + 'px');
    env.style.setProperty('--rib-h', (13 * u).toFixed(1) + 'px');
  }

  /* ---------- state changes ---------- */
  function paint() {
    cover.classList.toggle('is-active', state === 0);
    slides.forEach(function (s, idx) {
      var on = state === idx + 1;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    dashes.forEach(function (d, idx) {
      var on = idx === state;
      d.classList.toggle('is-active', on);
      if (on) d.setAttribute('aria-current', 'step');
      else d.removeAttribute('aria-current');
    });
    invite.dataset.state = String(state);
  }

  function openEnvelope() {
    if (state !== 0 || busy) return;
    busy = true;
    invite.classList.add('opening');

    // slide 1 appears beneath the fading cover
    window.setTimeout(function () { state = 1; paint(); }, 360);

    busyTimer = window.setTimeout(function () {
      invite.classList.remove('opening');
      busy = false;
    }, 1000);
  }

  function closeEnvelope() {
    invite.classList.remove('opening');
    if (busyTimer) { window.clearTimeout(busyTimer); busyTimer = null; }
    busy = false;
    state = 0;
    paint();
    // restart cover entrance by forcing a reflow
    void cover.offsetWidth;
  }

  function goTo(n) {
    if (busy) return;
    n = Math.max(0, Math.min(TOTAL - 1, n));
    if (n === state) return;
    if (n === 0) { closeEnvelope(); return; }
    state = n;
    paint();
  }

  function next() {
    if (busy) return;
    if (state === 0) { openEnvelope(); return; }
    if (state >= TOTAL - 1) { closeEnvelope(); return; } // loop back to the sealed envelope
    goTo(state + 1);
  }

  function prev() {
    if (busy) return;
    if (state === 0) return;
    goTo(state - 1);
  }

  /* ---------- events ---------- */
  invite.addEventListener('click', function (e) {
    // let the phone link work
    if (e.target.closest('a[href^="tel:"]')) return;
    // clicking the seal / pill on the cover opens it
    if (state === 0) { openEnvelope(); return; }
    next();
  });

  document.getElementById('sealBtn').addEventListener('focus', function () {});
  document.getElementById('sealBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    openEnvelope();
  });
  document.getElementById('openPill').addEventListener('click', function (e) {
    e.stopPropagation();
    openEnvelope();
  });

  dashes.forEach(function (d, idx) {
    d.addEventListener('click', function (e) {
      e.stopPropagation();
      if (busy) return;
      if (idx === 0 && state !== 0) { closeEnvelope(); return; }
      if (idx === 0) return;
      goTo(idx);
    });
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') {
      if (e.target && e.target.closest && e.target.closest('a,button')) {
        if (e.key === 'Enter' || e.key === ' ') return; // native activation
      }
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      closeEnvelope();
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(TOTAL - 1);
    }
  });

  /* horizontal swipe on touch screens: left → next, right → back */
  var tx = 0, ty = 0, tracking = false;
  invite.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tracking = false; return; }
    tracking = true;
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  }, { passive: true });
  invite.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - tx;
    var dy = t.clientY - ty;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next(); else prev();
    }
  }, { passive: true });

  window.addEventListener('resize', layoutEnvelope);
  window.addEventListener('orientationchange', layoutEnvelope);

  layoutEnvelope();
  paint();
})();
