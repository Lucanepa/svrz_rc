/*
 * Holiday looks, picked from the visitor's date alone, so they turn themselves
 * on and off every year. Same dates and effects as kscw.ch (kscw-website
 * public/js/festive.js) and Wiedisync, without the crest drawings (those are
 * cut to the KSCW shield):
 *
 *   xmas       1.–25. Dec              snow          greeting 25.12
 *   nye        31. Dec – 1. Jan        fireworks     greeting 31.12 + 1.1
 *   easter     Good Fri – Easter Mon   -             greeting Easter Sunday
 *   aug1       1. Aug                  red-white band, crosses   greeting
 *   halloween  31. Oct                 bats, cobweb  greeting
 *
 * ?holiday=<theme>|off previews a look for the tab session. Effects never take a
 * tap (pointer-events: none) and stand still for reduced motion.
 */
(function () {
  'use strict';

  // Per-site settings: the only part that differs between the copies.
  var SITE = {
    name: 'Swiss Volley Region Zürich',
    nameEn: 'Swiss Volley Region Zürich',
    key: 'svrz',
    lang: function () {
      var s = null;
      try { s = localStorage.getItem('svrz_lang'); } catch (e) { /* none */ }
      return s === 'EN' ? 'en' : s === 'DE' ? 'de' : /^en/i.test(navigator.language || '') ? 'en' : 'de';
    }
  };

  function easterSunday(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }

  function holidayFor(date) {
    var m = date.getMonth() + 1, d = date.getDate();
    if (m === 12 && d <= 25) return { theme: 'xmas', greeting: d === 25 ? 'xmas' : null };
    if (m === 12 && d === 31) return { theme: 'nye', greeting: 'nye' };
    if (m === 1 && d === 1) return { theme: 'nye', greeting: 'newYear' };
    if (m === 8 && d === 1) return { theme: 'aug1', greeting: 'aug1' };
    if (m === 10 && d === 31) return { theme: 'halloween', greeting: 'halloween' };
    var day = new Date(date.getFullYear(), date.getMonth(), d).getTime();
    var off = Math.round((day - easterSunday(date.getFullYear()).getTime()) / 86400000);
    if (off >= -2 && off <= 1) return { theme: 'easter', greeting: off === 0 ? 'easter' : null };
    return { theme: null, greeting: null };
  }

  var THEMES = ['xmas', 'nye', 'easter', 'aug1', 'halloween'];
  var preview = null;
  try {
    var q = new URLSearchParams(location.search).get('holiday');
    if (q) sessionStorage.setItem(SITE.key + '-holiday-preview', q);
    preview = q || sessionStorage.getItem(SITE.key + '-holiday-preview');
  } catch (e) { /* storage blocked */ }
  // Not by date on the local dev/e2e server (its locator('canvas') would also find
  // the snow). Only with a port: the installed apps run on a port-less localhost.
  // A ?holiday= preview still works.
  if (!preview && location.port && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  var today = preview === 'off' ? { theme: null, greeting: null }
    : THEMES.indexOf(preview) >= 0 ? { theme: preview, greeting: preview } : holidayFor(new Date());
  if (!today.theme) return;
  var theme = today.theme;
  // The app sets body[data-festive=on] on Home when the Options switch is on; this flag shows that switch.
  window.svrzFestive = theme;
  function shown() { return document.body.dataset.festive === 'on'; }

  var TEXT = {
    de: {
      xmas: ['Frohe Weihnachten!', SITE.name + ' wünscht dir und deinen Liebsten schöne Festtage.'],
      nye: ['Guten Rutsch!', 'Danke für ein tolles Volleyballjahr.'],
      newYear: ['Ein gutes neues Jahr!', 'Wir freuen uns auf die Rückrunde.'],
      easter: ['Frohe Ostern!', 'Schöne Feiertage – bis bald in der Halle.'],
      aug1: ['Schönen 1. August!', SITE.name + ' wünscht dir einen schönen Nationalfeiertag.'],
      halloween: ['Happy Halloween!', 'Süsses oder Saures – aber zuerst ins Training.'],
      close: 'Schliessen'
    },
    en: {
      xmas: ['Merry Christmas!', SITE.nameEn + ' wishes you and your loved ones happy holidays.'],
      nye: ["Have a great New Year's Eve!", 'Thanks for a great year of volleyball.'],
      newYear: ['Happy New Year!', 'We look forward to the second half of the season.'],
      easter: ['Happy Easter!', 'Enjoy the holidays – see you soon in the gym.'],
      aug1: ['Happy Swiss National Day!', SITE.nameEn + ' wishes you a happy 1st of August.'],
      halloween: ['Happy Halloween!', 'Trick or treat – but training comes first.'],
      close: 'Close'
    }
  };
  var BAR_BG = {
    xmas: 'linear-gradient(120deg,#8e0b22,#c8102e)', nye: 'linear-gradient(120deg,#1b2350,#3D4A99)',
    newYear: 'linear-gradient(120deg,#3D4A99,#5865c2)', easter: 'linear-gradient(120deg,#2f7d5b,#57a57c)',
    aug1: 'linear-gradient(120deg,#b3001b,#e2001a)', halloween: 'linear-gradient(120deg,#2a1240,#c25e0a)'
  };
  var EMOJI = { xmas: '🎄', nye: '🥂', newYear: '🎉', easter: '🐣', aug1: '🇨🇭', halloween: '🎃' };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '.festive-fx{position:fixed;pointer-events:none;z-index:999}' +
    'body:not([data-festive=on]) .festive-fx{display:none}' +
    '.festive-bar{display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;font-size:.9rem;padding:8px 48px;position:relative;text-align:center}' +
    '.festive-bar b{font-weight:700}' +
    '.festive-bar button{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;background:none;color:#fff;font-size:20px;cursor:pointer;opacity:.85}' +
    '.festive-bar button:hover{opacity:1}';
  document.head.appendChild(css);

  function greetingBar() {
    var g = today.greeting;
    if (!g) return;
    var key = SITE.key + '-greeting-' + g + '-' + new Date().getFullYear();
    try { if (localStorage.getItem(key) === '1') return; } catch (e) { /* show it */ }
    var t = TEXT[SITE.lang()];
    var bar = document.createElement('div');
    bar.className = 'festive-bar';
    bar.style.background = BAR_BG[g];
    bar.innerHTML = '<span aria-hidden="true"></span><span><b></b> <span></span></span><button type="button"></button>';
    bar.children[0].textContent = EMOJI[g];
    bar.querySelector('b').textContent = t[g][0];
    bar.children[1].lastChild.textContent = t[g][1];
    var btn = bar.querySelector('button');
    btn.textContent = '×';
    btn.setAttribute('aria-label', t.close);
    btn.addEventListener('click', function () {
      try { localStorage.setItem(key, '1'); } catch (e) { /* hide for this visit */ }
      bar.remove();
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function band() {
    if (theme === 'aug1') {
      var b = document.createElement('div');
      b.className = 'festive-fx';
      b.setAttribute('aria-hidden', 'true');
      b.style.cssText = 'left:0;right:0;top:0;height:6px;background:repeating-linear-gradient(90deg,#e2001a 0 24px,#fff 24px 48px)';
      document.body.appendChild(b);
    }
    if (theme === 'halloween') {
      var rays = [0, 15, 30, 45, 60, 75, 90], s = '';
      rays.forEach(function (a) { var r = a * Math.PI / 180; s += '<line x1="100" y1="0" x2="' + (100 - Math.cos(r) * 100).toFixed(1) + '" y2="' + (Math.sin(r) * 100).toFixed(1) + '"/>'; });
      [28, 50, 72, 94].forEach(function (d) {
        s += '<path d="' + rays.map(function (a, i) { var r = a * Math.PI / 180; return (i ? 'L' : 'M') + (100 - Math.cos(r) * d).toFixed(1) + ' ' + (Math.sin(r) * d).toFixed(1); }).join(' ') + '"/>';
      });
      var w = document.createElement('div');
      w.className = 'festive-fx';
      w.setAttribute('aria-hidden', 'true');
      w.style.cssText = 'right:0;top:0;width:96px;height:96px;opacity:.45';
      w.innerHTML = '<svg viewBox="0 0 100 100" width="96" height="96"><g fill="none" stroke="#a8a29e" stroke-width=".7">' + s + '</g></svg>';
      document.body.appendChild(w);
    }
  }

  // Both sites are light-only, so snow and bats use kscw.ch's light-theme colours.
  var MAKERS = {
    xmas: function (w) {
      var flakes = [];
      for (var i = 0; i < Math.round(Math.min(70, Math.max(30, w / 20))); i++)
        flakes.push({ x: Math.random() * w, y: Math.random() * innerHeight, r: 1 + Math.random() * 2.2, v: .25 + Math.random() * .55, p: Math.random() * 6 });
      return function (ctx, w, h, t) {
        ctx.fillStyle = 'rgba(110,130,190,.55)';
        flakes.forEach(function (f) {
          f.y += f.v;
          if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(f.x + Math.sin(t / 1800 + f.p) * 8, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        });
      };
    },
    nye: function () {
      var sparks = [], next = 0, start = -1, cols = ['#FDDC29', '#e2001a', '#3D4A99', '#ff5a7a', '#2fb57a'];
      return function (ctx, w, h, t) {
        if (start < 0) start = t;
        if (t > next) {
          next = t + (t - start < 8000 ? 600 + Math.random() * 600 : 3500 + Math.random() * 3000);
          var cx = w * (.15 + Math.random() * .7), cy = h * (.12 + Math.random() * .3), c = cols[Math.floor(Math.random() * cols.length)];
          for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2, v = 1.5 + Math.random() * 2.2; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1, c: c }); }
        }
        sparks.forEach(function (s) {
          s.x += s.vx; s.y += s.vy; s.vy += .03; s.vx *= .985; s.a -= .011;
          if (s.a > 0) { ctx.globalAlpha = s.a; ctx.fillStyle = s.c; ctx.fillRect(s.x, s.y, 3, 3); }
        });
        ctx.globalAlpha = 1;
        sparks = sparks.filter(function (s) { return s.a > 0; });
      };
    },
    aug1: function (w) {
      var cr = [];
      for (var i = 0; i < Math.round(Math.min(24, Math.max(10, w / 50))); i++)
        cr.push({ x: Math.random() * w, y: Math.random() * innerHeight, v: .2 + Math.random() * .4, z: 7 + Math.random() * 7 });
      return function (ctx, w, h) {
        ctx.globalAlpha = .5;
        cr.forEach(function (c) {
          c.y -= c.v;
          if (c.y < -14) { c.y = h + 14; c.x = Math.random() * w; }
          var z = c.z;
          ctx.fillStyle = '#e2001a'; ctx.fillRect(c.x - z / 2, c.y - z / 2, z, z);
          ctx.fillStyle = '#fff'; ctx.fillRect(c.x - z * .1, c.y - z * .32, z * .2, z * .64); ctx.fillRect(c.x - z * .32, c.y - z * .1, z * .64, z * .2);
        });
        ctx.globalAlpha = 1;
      };
    },
    halloween: function (w) {
      var bats = [];
      for (var i = 0; i < 5; i++) bats.push({ x: Math.random() * w, y: 30 + Math.random() * innerHeight * .45, v: .6 + Math.random() * .8, p: i * 1.7 });
      return function (ctx, w, h, t) {
        ctx.fillStyle = '#2a1838';
        bats.forEach(function (b) {
          b.x += b.v; if (b.x > w + 20) b.x = -20;
          var f = Math.sin(t / 90 + b.p) * 5, y = b.y + Math.sin(t / 600 + b.p) * 6, x = b.x;
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x - 6, y - 6 - f, x - 13, y - 1 + f * .4); ctx.quadraticCurveTo(x - 7, y + 1, x, y + 3);
          ctx.quadraticCurveTo(x + 7, y + 1, x + 13, y - 1 + f * .4); ctx.quadraticCurveTo(x + 6, y - 6 - f, x, y); ctx.fill();
        });
      };
    }
  };

  function effects() {
    var make = MAKERS[theme];
    if (!make) return;
    var c = document.createElement('canvas');
    c.className = 'festive-fx';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'inset:0;width:100%;height:100%';
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0;
    function size() { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    var step = make(w, h);
    function frame(t) { ctx.clearRect(0, 0, w, h); step(ctx, w, h, t || 0); }
    // Reduced motion (also Windows with animation effects off): one still frame.
    addEventListener('resize', function () { size(); if (reduce) frame(0); });
    if (reduce) frame(0);
    else (function run(t) { if (shown()) frame(t); requestAnimationFrame(run); })();
  }

  function start() {
    greetingBar();
    band();
    effects();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
