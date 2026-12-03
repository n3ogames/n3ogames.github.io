(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Green code rain behind the studio hero, same look as the game's intro.
  function codeRain(canvas) {
    var ctx = canvas.getContext('2d');
    var glyphs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var size, cols, drops, speeds, running = false, last = 0, raf = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = w < 640 ? 14 : 18;
      cols = Math.ceil(w / size);
      drops = []; speeds = [];
      for (var i = 0; i < cols; i++) {
        drops.push(Math.random() * h / size);
        speeds.push(0.35 + Math.random() * 0.75);
      }
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);
      // Pre-run some steps so the first frame already shows full trails.
      for (var n = 0; n < 40; n++) step();
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 50) return;
      last = t;
      step();
    }

    function step() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = size + 'px "Russo One", monospace';
      for (var i = 0; i < cols; i++) {
        var y = drops[i] * size;
        var ch = glyphs.charAt((Math.random() * glyphs.length) | 0);
        ctx.fillStyle = '#d6ffe4';
        ctx.fillText(ch, i * size, y);
        ctx.fillStyle = 'rgba(61, 255, 127, 0.75)';
        ctx.fillText(glyphs.charAt((Math.random() * glyphs.length) | 0), i * size, y - size);
        drops[i] += speeds[i];
        if (y > h && Math.random() > 0.975) drops[i] = 0;
      }
    }

    function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    resize();
    if (reduceMotion) return;

    var visible = true;
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      visible && !document.hidden ? start() : stop();
    }).observe(canvas);
    document.addEventListener('visibilitychange', function () {
      document.hidden || !visible ? stop() : start();
    });
    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(resize, 150);
    }, { passive: true });
  }

  // Wordmark decode: each letter cycles random code, then locks left to right.
  function matrixLogo(root) {
    var glyphs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var parts = root.querySelectorAll('[data-text]');
    if (reduceMotion) { root.classList.add('done'); return; }

    function split(el) {
      var text = el.getAttribute('data-text');
      el.textContent = '';
      return text.split('').map(function (c) {
        var s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c === ' ' ? ' ' : c;
        s.dataset.final = c;
        el.appendChild(s);
        return s;
      });
    }

    function decode(chars, start, span, done) {
      var t0 = performance.now();
      var order = chars.filter(function (s) { return s.dataset.final !== ' '; });
      order.forEach(function (s) { s.classList.add('scramble'); s.textContent = glyphs.charAt((Math.random() * glyphs.length) | 0); });
      (function tick(now) {
        var t = (now - t0) / 1000 - start;
        var locked = Math.floor(Math.max(0, t) / span * order.length);
        order.forEach(function (s, i) {
          if (i < locked) {
            if (s.classList.contains('scramble')) {
              s.classList.remove('scramble');
              s.classList.add('lock');
              s.textContent = s.dataset.final;
            }
          } else if (Math.random() < 0.5) {
            s.textContent = glyphs.charAt((Math.random() * glyphs.length) | 0);
          }
        });
        if (locked < order.length) requestAnimationFrame(tick);
        else if (done) done();
      })(t0);
    }

    // Russo One is proportional, so pin each letter to its final width or the word jitters.
    // Widths are stored in em so they still fit after the fluid font size changes.
    function pin(chars) {
      chars.forEach(function (s) {
        var size = parseFloat(getComputedStyle(s).fontSize);
        s.style.width = (s.getBoundingClientRect().width / size) + 'em';
      });
    }

    function start() {
      var main = split(parts[0]);
      var sub = parts[1] ? split(parts[1]) : [];
      pin(main);
      pin(sub);
      decode(main, 0.15, 1.1, function () {
        root.classList.add('done');
        setInterval(function () {
          if (document.hidden) return;
          root.classList.remove('glitch');
          void root.offsetWidth;
          root.classList.add('glitch');
        }, 6500);
      });
      if (sub.length) decode(sub, 0.9, 0.9);
    }

    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(start, start);
  }

  function reveal() {
    var items = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  // Screenshot lightbox. Links still open the full image if <dialog> is missing.
  function lightbox() {
    var box = document.querySelector('.lightbox');
    var gallery = document.querySelector('.gallery');
    if (!box || !gallery || typeof box.showModal !== 'function') return;
    var img = box.querySelector('img');
    gallery.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      img.src = a.getAttribute('href');
      img.alt = a.querySelector('img').alt;
      box.showModal();
    });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('button')) box.close();
    });
  }

  function init() {
    var canvas = document.querySelector('.hero canvas');
    if (canvas && canvas.getContext) codeRain(canvas);
    var logo = document.querySelector('.matrix-logo');
    if (logo) matrixLogo(logo);
    reveal();
    lightbox();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
