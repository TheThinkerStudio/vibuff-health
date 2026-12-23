/* Vibuff · Âm thanh phòng tập.
   Không dùng file nhạc: tiếng tạ được tính ra ngay trên máy từ vài âm kim loại lệch nhau + tiếng va + tiếng rơi trầm.
   Trình duyệt (nhất là iPhone) chỉ cho phát tiếng sau khi người dùng chạm màn hình lần đầu, nên trước đó play() im lặng và trả về false. */
(function (root) {
  const KEY = 'vibuff-sound-off';
  // Tỉ lệ các âm của một đĩa sắt tròn: không chia hết cho nhau nên nghe ra "kim loại" chứ không ra nốt nhạc.
  const PLATE = [[1, 1, .30], [1.59, .7, .24], [2.14, .55, .18], [2.65, .5, .15], [3.5, .35, .10], [4.23, .25, .07]];

  function clank(out, sr, at, hz, vol) {
    const s0 = Math.floor(at * sr), len = Math.floor(.9 * sr);
    for (let i = 0; i < len && s0 + i < out.length; i++) {
      const t = i / sr; let v = 0;
      for (const [k, a, d] of PLATE) v += a * Math.exp(-t / d) * Math.sin(2 * Math.PI * hz * k * t);
      v += (Math.random() * 2 - 1) * 1.6 * Math.exp(-t / .006);
      out[s0 + i] += v * vol * .28 * Math.min(1, t / .0008) * (1 - i / len);
    }
  }
  function thud(out, sr, at, vol) {
    const s0 = Math.floor(at * sr), len = Math.floor(.5 * sr); let ph = 0, lp = 0;
    for (let i = 0; i < len && s0 + i < out.length; i++) {
      const t = i / sr; ph += 2 * Math.PI * (62 + 110 * Math.exp(-t / .03)) / sr;
      lp += .12 * ((Math.random() * 2 - 1) - lp);
      out[s0 + i] += (Math.sin(ph) * Math.exp(-t / .11) + lp * 1.8 * Math.exp(-t / .05)) * vol * Math.min(1, t / .001) * (1 - i / len);
    }
  }
  const SOUNDS = {
    // Mở app: lắp từng bánh tạ vào thanh đòn rồi đặt xuống sàn.
    load: [1.9, (o, sr) => { clank(o, sr, 0, 620, .5); clank(o, sr, .26, 560, .62); clank(o, sr, .52, 500, .75); thud(o, sr, .92, .8); clank(o, sr, .93, 430, .8); clank(o, sr, 1.03, 470, .35); }],
    // Xong một hiệp: gác tạ về giá.
    set: [1, (o, sr) => { thud(o, sr, 0, .5); clank(o, sr, .004, 520, .7); clank(o, sr, .085, 600, .4); }],
    // Hết giờ nghỉ: gõ hai cái vào bánh tạ.
    ready: [1.2, (o, sr) => { clank(o, sr, 0, 700, .6); clank(o, sr, .2, 880, .7); }],
    // Xong cả buổi: thả tạ xuống sàn rồi ba tiếng ngân đi lên.
    done: [2, (o, sr) => { thud(o, sr, 0, 1); clank(o, sr, .005, 430, .8); clank(o, sr, .35, 523, .5); clank(o, sr, .5, 659, .5); clank(o, sr, .65, 784, .65); }]
  };
  function samples(name, sr) {
    const [sec, draw] = SOUNDS[name], o = new Float32Array(Math.ceil(sec * sr)); draw(o, sr);
    let max = 0; for (const v of o) max = Math.max(max, Math.abs(v));
    const fade = Math.floor(.08 * sr);
    for (let i = 0; i < o.length; i++) o[i] = o[i] / max * .7 * Math.min(1, (o.length - i) / fade);
    return o;
  }

  let ctx = null; const cache = {}, last = {};
  const off = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  function wake() {
    if (off()) return Promise.resolve(false);
    try {
      // "ambient": phát chồng lên nhạc đang nghe thay vì làm nhạc dừng (Safari 16.4 trở lên).
      if (!ctx) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = new (root.AudioContext || root.webkitAudioContext)(); }
      return ctx.state === 'running' ? Promise.resolve(true) : ctx.resume().then(() => ctx.state === 'running');
    } catch (e) { return Promise.resolve(false); }
  }
  function start(name) {
    const sr = ctx.sampleRate;
    if (!cache[name]) { const s = samples(name, sr); cache[name] = ctx.createBuffer(1, s.length, sr); cache[name].getChannelData(0).set(s); }
    const n = ctx.createBufferSource(); n.buffer = cache[name]; n.connect(ctx.destination); n.start();
  }
  function play(name) {
    if (off() || !ctx || ctx.state !== 'running') return false;
    if (Date.now() - (last[name] || 0) < 300) return false; // một cú bấm không phát chồng hai lần
    try { start(name); last[name] = Date.now(); return true; } catch (e) { return false; }
  }
  root.VF_SOUND = {
    names: Object.keys(SOUNDS), samples, wake, play,
    // Mở khóa âm thanh rồi phát. Mở khóa chậm (đang chờ cú chạm đầu tiên) thì bỏ qua, không phát tiếng trễ.
    tap: name => { const t0 = Date.now(); return wake().then(ok => ok && Date.now() - t0 < 600 && play(name)).catch(() => false); },
    get on() { return !off(); },
    set on(v) { try { v ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {} }
  };
})(typeof window === 'undefined' ? globalThis : window);
