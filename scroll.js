/* VitalFit app: trải nghiệm cuộn ở màn hình đăng nhập (skill scroll-craft).
   - VFScroll.attach(): gắn bộ máy scrollcraft vào phần giới thiệu dưới form đăng nhập.
   - VFScroll.detach(): gỡ khi người dùng đã vào app, để các trang làm việc không có hiệu ứng cuộn.
   - Dấu ấn riêng: nhịp tim (bpm) tăng khi cuộn nhanh, chậm dần khi dừng tay. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var REST = 64, MAX = 168, SPEED = 150;
  var api = null, ro = null, traces = [], readouts = [], running = false, ios = [], lastPage = null, bar = null;
  var bpm = REST, vel = 0, lastY = 0, lastT = 0;

  function beatShape(t) {
    function g(c, w, h) { var d = (t - c) / w; return h * Math.exp(-d * d); }
    return g(0.18, 0.035, 0.12) - g(0.30, 0.012, 0.16) + g(0.33, 0.014, 1) - g(0.36, 0.014, 0.28) + g(0.58, 0.06, 0.22);
  }
  function size(tr) {
    var r = tr.cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === tr.w && h === tr.h) return;
    tr.w = w; tr.h = h; tr.dpr = dpr; tr.cv.width = w * dpr; tr.cv.height = h * dpr;
    tr.buf = new Float32Array(w); tr.head = 0;
    if (reduce) { for (var x = 0; x < w; x++) tr.buf[x] = beatShape((x / 240) % 1); tr.head = w - 1; }
  }
  function draw(tr) {
    var c = tr.ctx, w = tr.w, h = tr.h, mid = h * 0.62, amp = h * 0.5, seg = 24;
    c.setTransform(tr.dpr, 0, 0, tr.dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.lineWidth = tr.big ? 3 : 2; c.lineJoin = 'round';
    for (var s = 0; s < w; s += seg) {
      var age = (tr.head - s + w) % w, a = reduce ? 0.9 : Math.max(0, 1 - age / (w * 0.92));
      if (a <= 0.02) continue;
      c.strokeStyle = 'rgba(54,245,140,' + a.toFixed(3) + ')'; c.beginPath();
      for (var x = s; x <= Math.min(w - 1, s + seg); x++) {
        if (!reduce && x === tr.head + 1) break;
        var y = mid - tr.buf[x] * amp; if (x === s) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
    if (!reduce) { c.fillStyle = '#c8ffe0'; c.beginPath(); c.arc(tr.head, mid - tr.buf[tr.head] * amp, 3.5, 0, 7); c.fill(); }
  }
  function setReadout(v) {
    var n = String(Math.round(v));
    for (var i = 0; i < readouts.length; i++) if (readouts[i].textContent !== n) readouts[i].textContent = n;
    document.documentElement.style.setProperty('--beat', (60 / v).toFixed(3) + 's');
  }
  function frame(now) {
    if (!traces.length) { running = false; return; }
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    var y = scrollY, inst = dt > 0 ? Math.abs(y - lastY) / dt : 0; lastY = y;
    vel += (inst - vel) * Math.min(1, dt * 6);
    var target = Math.min(MAX, REST + vel / 22);
    bpm += (target - bpm) * Math.min(1, dt * (target > bpm ? 1.6 : 0.35));
    setReadout(bpm);
    var effort = (bpm - REST) / (MAX - REST);
    for (var i = 0; i < traces.length; i++) {
      var tr = traces[i];
      if (!tr.visible || document.hidden) continue;
      size(tr);
      var n = Math.max(1, Math.round(SPEED * dt));
      for (var j = 0; j < n; j++) {
        tr.phase = (tr.phase + (bpm / 60) * (dt / n)) % 1;
        tr.head = (tr.head + 1) % tr.w;
        tr.buf[tr.head] = beatShape(tr.phase) * (0.72 + effort * 0.55);
      }
      draw(tr);
    }
    requestAnimationFrame(frame);
  }
  function startPulse(root) {
    readouts = Array.prototype.slice.call(root.querySelectorAll('[data-bpm]'));
    traces = Array.prototype.map.call(root.querySelectorAll('canvas[data-pulse]'), function (cv) {
      var tr = { cv: cv, ctx: cv.getContext('2d'), w: 0, h: 0, dpr: 1, buf: null, head: 0, phase: 0, visible: true, big: cv.hasAttribute('data-pulse-big') };
      if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { tr.visible = es[0].isIntersecting; }, { rootMargin: '100px' }); io.observe(cv); ios.push(io); }
      return tr;
    });
    if (reduce) { traces.forEach(function (tr) { size(tr); draw(tr); }); setReadout(REST); traces = []; return; }
    setReadout(bpm);
    if (!running && traces.length) { running = true; lastT = performance.now(); lastY = scrollY; requestAnimationFrame(frame); }
  }

  function detach() {
    if (api) { api.destroy(); api = null; }
    if (ro) { ro.disconnect(); ro = null; }
    traces = []; readouts = [];
    ios.forEach(function (o) { o.disconnect(); }); ios = [];
  }
  function attach() {
    detach();
    var root = document.querySelector('.sc-story');
    if (!root || !window.ScrollCraft) return;
    api = window.ScrollCraft.mount(root);
    var queued = false;
    var relayout = function () {
      if (queued || !api) return; queued = true;
      requestAnimationFrame(function () {
        queued = false; if (!api) return;
        api.acts.forEach(function (a) {
          if (a.device === 'pan' && a.rail) {
            var travel = Math.max(0, a.rail.scrollWidth - innerWidth);
            a.span = Math.max(1.3, Math.min(4.5, 1 + (travel / innerHeight) * 1.25));
          }
        });
        api.layout();
      });
    };
    if ('ResizeObserver' in window) { ro = new ResizeObserver(relayout); ro.observe(document.getElementById('app')); }
    relayout();
    startPulse(document.getElementById('app'));
  }
  /* Bên trong app: không ghim, không chạy ngang. Chỉ ba thứ nhẹ:
     dải nhịp tim dưới tiêu đề, thẻ hiện dần khi cuộn tới (chỉ khi vừa chuyển trang),
     và thanh tiến độ cuộn ở mép trên. */
  function progress() {
    if (!bar) { bar = document.createElement('span'); bar.className = 'v43-progress'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
      addEventListener('scroll', function () { if (!bar.classList.contains('on')) return; var max = Math.max(1, document.documentElement.scrollHeight - innerHeight); bar.style.transform = 'scaleX(' + Math.min(1, scrollY / max).toFixed(4) + ')'; }, { passive: true }); }
    return bar;
  }
  function app(page) {
    detach();
    var main = document.querySelector('#app .main');
    progress().classList.toggle('on', !!main);
    if (!main) { lastPage = null; return; }
    var fresh = page !== lastPage; lastPage = page;
    if (fresh && !reduce && 'IntersectionObserver' in window) {
      var items = main.querySelectorAll(':scope > .card, :scope > section, :scope > div:not(.topbar):not(.site-footer):not(:first-child) > .card, :scope > div:not(.topbar):not(.site-footer):not(:first-child) > section, :scope > div:not(.topbar):not(.site-footer):not(:first-child) > div');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('v43-in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      ios.push(io);
      Array.prototype.forEach.call(items, function (el, i) {
        if (el.classList.contains('v75-prod')) return; /* Ảnh sản phẩm hiện ngay, không mờ dần. */
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.92) el.style.setProperty('--v43-d', Math.min(i, 6) * 60 + 'ms');
        el.classList.add('v43-rise'); io.observe(el);
      });
    }
    startPulse(document.getElementById('app'));
  }
  window.VFScroll = { attach: attach, detach: detach, app: app };
})();
