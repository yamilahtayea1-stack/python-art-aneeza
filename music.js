// เพลงประกอบ แต่งขึ้นใหม่และเล่นสดด้วยเบราว์เซอร์ ไม่มีไฟล์เสียง
// เพลงเดินชม (calm) กับเพลงตอนเต่าวาด (draw) ใช้ทำนองเดียวกัน แต่ตอนวาดเร่งจังหวะและมีกลอง
(() => {
  const KEY = 'python-music', f = m => 440 * 2 ** ((m - 69) / 12);
  const CH = [[53, 57, 60], [52, 55, 60], [50, 57, 62], [50, 53, 58], [53, 57, 60], [48, 55, 57], [50, 53, 58], [48, 52, 55]];
  const BASS = [41, 40, 38, 34, 41, 45, 34, 36];
  // ทำนอง 8 ห้อง ห้องละ 8 จังหวะย่อย
  const TUNE = [[77, 0, 0, 81, 84, 0, 81, 0], [79, 0, 0, 76, 79, 0, 0, 0], [77, 0, 74, 0, 77, 0, 81, 0], [82, 0, 81, 0, 77, 0, 0, 0], [84, 0, 0, 81, 77, 0, 81, 0], [81, 0, 79, 0, 76, 0, 0, 0], [74, 0, 77, 0, 82, 0, 81, 0], [79, 0, 0, 0, 76, 0, 72, 0]];
  let C, out, noise, timer, step = 0, next = 0, mode = 'calm', heat = 0, on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
  function build(ctx) {
    C = ctx; const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; out = C.createGain(); out.gain.value = 1.1; out.connect(comp); comp.connect(C.destination);
    const d = C.createDelay(1), g = C.createGain(), lp = C.createBiquadFilter(); d.delayTime.value = .31; g.gain.value = .26; lp.frequency.value = 2600; out.send = C.createGain(); out.send.gain.value = .32; out.send.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(out);
    noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  function tone(t, m, v, d, type = 'sine', wet = true, to) {
    const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f(m), t); if (to) o.frequency.exponentialRampToValueAtTime(f(to), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); if (wet) g.connect(out.send); o.start(t); o.stop(t + d + .02);
  }
  const bell = (t, m, v) => { tone(t, m, v, 1.5); tone(t, m + 12, v * .3, .8); tone(t, m + 24.1, v * .14, .3); };
  function pad(t, m, v, d) { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f(m); l.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .35); g.gain.setValueAtTime(v, t + d - .3); g.gain.linearRampToValueAtTime(0, t + d + .25); o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + d + .3); }
  function hiss(t, v, d, hz, type = 'highpass') { const s = C.createBufferSource(), g = C.createGain(), b = C.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  const kick = (t, v) => tone(t, 50, v, .2, 'sine', false, 26);
  // หนึ่งก้าว = เขบ็ตสองชั้น
  function play(t, n, len) {
    const bar = Math.floor(n / 16) % 8, s = n % 16, ch = CH[bar], draw = mode === 'draw';
    if (s === 0) for (const m of ch) pad(t, m, draw ? .035 : .05, len * 16);
    if (s % 2 === 0) { const m = TUNE[bar][s / 2]; if (m && (!draw || heat > .35)) bell(t, draw ? m + (heat > .7 ? 12 : 0) : m, draw ? .1 : .16); }
    if (!draw) { if (s % 8 === 0) tone(t, BASS[bar] + 12, .16, .7, 'triangle', false); if (s % 4 === 2) tone(t, ch[(s >> 2) % 3] + 12, .045, .4, 'triangle'); return; }
    if (s % 4 === 0) kick(t, .5); if (s % 4 === 2) tone(t, BASS[bar] + 12, .2, .16, 'triangle', false);
    hiss(t, s % 4 === 2 ? .07 : .025, .05, 7000); if (heat > .3 && s % 8 === 4) hiss(t, .16, .16, 1500, 'bandpass');
    const a = [0, 1, 2, 1][n % 4]; tone(t, ch[a] + 24 + (heat > .6 && n % 8 > 3 ? 12 : 0), .05 + .035 * heat, .16, 'triangle'); if (heat > .85) hiss(t, .03 + s / 16 * .05, .06, 2500);
  }
  const beat = () => 60 / (mode === 'draw' ? 122 + 20 * heat : 92) / 4;
  function run() { if (!C || C.state !== 'running') return; if (next < C.currentTime) next = C.currentTime + .05; while (next < C.currentTime + .18) { const l = beat(); play(next, step++, l); next += l; } }
  const btn = document.createElement('button');
  function show() { btn.textContent = on ? 'ปิดเพลง' : 'เปิดเพลง'; btn.setAttribute('aria-pressed', on); }
  async function start() { if (!on) return; if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); } try { await C.resume(); } catch (e) { return; } if (!timer) timer = setInterval(run, 40); }
  function set(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {} show(); if (v) start(); else if (C) C.suspend(); }
  window.Music = {
    start, set, get on() { return on; }, build, play, state: (m, h) => { mode = m; heat = h || 0; },
    calm() { if (mode !== 'calm') { mode = 'calm'; step = 0; } heat = 0; },
    draw() { mode = 'draw'; heat = 0; step = 0; }, heat(h) { heat = Math.max(0, Math.min(1, h)); },
    duck(v) { if (C) out.gain.setTargetAtTime(v ? .1 : 1.1, C.currentTime, .15); },
    count(n) { if (on && C && C.state === 'running') { tone(C.currentTime, n ? 72 : 84, .22, n ? .18 : .5, 'triangle'); } },
    pop(h) { if (on && C && C.state === 'running') { const t = C.currentTime; bell(t, h ? 84 : 79, .16); bell(t + .08, h ? 91 : 86, .16); } },
    finish(quiet) { mode = 'calm'; heat = 0; step = 0; if (!on || !C || C.state !== 'running') return; const t = C.currentTime + .02, k = quiet ? .5 : 1; next = t + (quiet ? 1.2 : 2); kick(t, .6 * k); hiss(t, .16 * k, 1.3, 5000); [65, 69, 72, 77].forEach(m => tone(t, m, .1 * k, 1.4, 'triangle')); [77, 81, 84, 89, 93, 96].forEach((m, i) => bell(t + .09 * i, m, .12 * k)); }
  };
  if (!document.body) return;
  btn.type = 'button'; btn.id = 'musicBtn'; btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:40;min-height:46px;padding:9px 18px;border-radius:999px;border:2px solid #fff;background:#1c1910;color:#fff;font:600 16px "IBM Plex Sans Thai",Sarabun,sans-serif;cursor:pointer;box-shadow:0 4px 12px #0006'; btn.onclick = e => { e.stopPropagation(); set(!on); }; show(); document.body.append(btn);
  // เบราว์เซอร์ให้เล่นเสียงได้หลังผู้ใช้แตะหน้าเว็บครั้งแรกเท่านั้น
  const first = e => { if (e.target === btn) return; start(); }; for (const k of ['pointerup', 'keydown']) addEventListener(k, first, {capture: true});
  document.addEventListener('visibilitychange', () => { if (C) document.hidden ? C.suspend() : on && C.resume(); });
})();
