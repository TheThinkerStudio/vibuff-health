/* Vibuff · Âm thanh giao diện. File trong am-thanh/ (bộ "UI sounds pack" chủ app chọn); đổi tiếng thì thay file hoặc sửa bảng SOUNDS.
   Trình duyệt (nhất là iPhone) chỉ cho phát tiếng sau khi người dùng chạm màn hình lần đầu, nên trước đó tap() im lặng. */
(function () {
  const KEY = 'vibuff-sound-off', GAIN = 2.6; // file gốc thu nhỏ (đỉnh khoảng -16 dB) nên khuếch đại thêm
  const SOUNDS = {
    load: 'ba-not',     // mở app
    done: 'ba-not',     // xong cả buổi
    ready: 'pop-doi',   // hết giờ nghỉ
    set: 'pop',         // xong một hiệp
    tap: 'cham'         // chuyển mục, bấm vào trâu
  };
  const base = new URL('am-thanh/', document.currentScript.src).href;
  let ctx = null; const raw = {}, ready = {}, last = {};
  const off = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  const load = f => raw[f] ??= fetch(`${base}${f}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { delete raw[f]; throw e; });
  const decode = f => ready[f] ??= load(f).then(b => ctx.decodeAudioData(b.slice(0))).then(buf => {
    // Bỏ khoảng lặng đầu file để tiếng khớp với cú bấm.
    const d = buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .004) i++;
    return { buf, from: i < d.length ? i / buf.sampleRate : 0 };
  }).catch(e => { delete ready[f]; throw e; });
  const preload = () => Object.values(SOUNDS).forEach(f => load(f).catch(() => {}));

  function wake() {
    if (off()) return Promise.resolve(false);
    try {
      // "ambient": phát chồng lên nhạc đang nghe thay vì làm nhạc dừng (Safari 16.4 trở lên).
      if (!ctx) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      return ctx.state === 'running' ? Promise.resolve(true) : ctx.resume().then(() => ctx.state === 'running');
    } catch (e) { return Promise.resolve(false); }
  }
  // Mở khóa âm thanh rồi phát. Chậm quá 0,6 giây (đang chờ cú chạm đầu tiên, mạng yếu) thì bỏ qua, không phát tiếng trễ.
  async function tap(name) {
    const t0 = Date.now(), f = SOUNDS[name];
    try {
      if (!f || !await wake()) return false;
      const { buf, from } = await decode(f);
      if (off() || Date.now() - t0 > 600 || Date.now() - (last[name] || 0) < 200) return false;
      last[name] = Date.now();
      const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buf; g.gain.value = GAIN;
      n.connect(g).connect(ctx.destination); n.start(0, from); return true;
    } catch (e) { return false; }
  }
  if (!off()) preload();
  window.VF_SOUND = {
    wake, tap,
    get on() { return !off(); },
    set on(v) { try { v ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {} if (v) preload(); }
  };
})();
