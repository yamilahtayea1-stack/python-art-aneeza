// ลากป้ายชื่อผู้ออกแบบไปวางบนภาพได้เลย และดึงมุมเพื่อย่อขยาย
(() => {
  const stage = document.getElementById('stage'), code = document.getElementById('code'); if (!stage || !code) return; const host = stage.parentElement;
  const SIZE = {1: [186, 48], 2: [164, 42], 3: [76, 76], 4: [162, 46], 5: [162, 54], 6: [186, 40]};
  const css = document.createElement('style'); css.textContent = `#tagDrag{position:absolute;z-index:6;touch-action:none;cursor:grab;border:2.5px dashed #e0245e;border-radius:10px;box-shadow:0 0 0 2px #fffc;user-select:none;-webkit-user-select:none;display:grid;place-items:center;text-align:center;overflow:visible;box-sizing:border-box}
#tagDrag:focus-visible{outline:4px solid #1b5fa8;outline-offset:4px}#tagDrag.go{cursor:grabbing;border-style:solid;box-shadow:0 10px 22px #0006}#tagDrag span{display:none;font:500 14px/1.5 Playpen Sans Thai,Mitr,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;max-width:94%}#tagDrag.go span,#tagDrag.wait span{display:block}
#tagDrag b{display:block;position:absolute;right:-15px;bottom:-15px;width:30px;height:30px;border-radius:50%;background:#e0245e;border:3px solid #fff;box-shadow:0 2px 5px #0006;cursor:nwse-resize;touch-action:none}#tagDrag b:after{content:"";position:absolute;inset:6px;border:solid #fff;border-width:0 3px 3px 0}
#tagDrag.round{border-radius:50%}#tagTip{margin:8px 0 0;font-weight:600}`; document.head.append(css);
  const d = document.createElement('div'), t = document.createElement('span'), g = document.createElement('b'); d.id = 'tagDrag'; d.tabIndex = 0; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'ป้ายชื่อ ลากเพื่อย้าย กดลูกศรเพื่อเลื่อน กดบวกหรือลบเพื่อย่อขยาย'); d.append(t, g); d.hidden = true;
  const tip = document.createElement('p'); tip.id = 'tagTip'; tip.textContent = 'ลากป้ายชื่อไปวางตรงไหนก็ได้ ดึงจุดสีชมพูที่มุมเพื่อย่อขยาย'; tip.hidden = true;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.append(d); host.after(tip); css.textContent += '#tagDrag[hidden],#tagTip[hidden]{display:none}';
  const num = (n, z) => { const m = code.value.match(new RegExp('^' + n + ' = (\\d+)', 'm')); return m ? +m[1] : z; }, str = n => (code.value.match(new RegExp('^' + n + ' = "(.*?)"', 'm')) || [])[1] || '';
  let s = null, act = null, old = 0, seen = '';
  function read() { return {tag: num('TAG', 0), x: num('TAGX', 50), y: num('TAGY', 50), k: num('TAGSIZE', 80)}; }
  function place() {
    const on = s && s.tag > 0 && SIZE[s.tag] && stage.offsetParent !== null && stage.querySelector('canvas'); d.hidden = tip.hidden = !on; if (!on) return;
    const a = stage.getBoundingClientRect(), b = host.getBoundingClientRect(), u = a.width / 600, [w, h] = SIZE[s.tag], W = Math.max(26, w * s.k / 100 * u), H = Math.max(22, h * s.k / 100 * u);
    d.style.width = W + 'px'; d.style.height = H + 'px'; d.style.left = a.left - b.left - host.clientLeft + host.scrollLeft + s.x / 100 * a.width - W / 2 + 'px'; d.style.top = a.top - b.top - host.clientTop + host.scrollTop + (1 - s.y / 100) * a.height - H / 2 + 'px'; d.classList.toggle('round', s.tag === 3); t.style.fontSize = Math.max(9, Math.min(H * .42, 26)) + 'px';
  }
  function look() { if (act) return; const n = read(), q = JSON.stringify(n) + str('DESIGNER') + stage.getBoundingClientRect().width; if (n.tag && !old && seen) { const r = stage.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) host.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); } old = n.tag; s = n; if (q !== seen || !d.hidden !== (n.tag > 0)) { seen = q; place(); } }
  // ส่งค่ากลับผ่านช่องเดิมของหน้า โค้ดกับภาพจะเปลี่ยนตามเอง
  function put(n, v) { const e = document.getElementById('v-' + n); if (e) { if (e.value === String(v)) return; e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); } }
  function save() { put('TAGX', s.x); put('TAGY', s.y); put('TAGSIZE', s.k); }
  const lim = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  d.addEventListener('pointerdown', e => {
    if (e.button) return; e.preventDefault(); d.focus({preventScroll: true}); d.setPointerCapture(e.pointerId); s = read(); const a = stage.getBoundingClientRect(), cx = a.left + s.x / 100 * a.width, cy = a.top + (1 - s.y / 100) * a.height;
    act = {big: e.target === g, dx: e.clientX - cx, dy: e.clientY - cy, r: Math.hypot(e.clientX - cx, e.clientY - cy), k: s.k, cx, cy}; const c = str('TAGCOLOR') || '#d8362a', n = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); d.style.background = c; d.style.color = n[0] * .3 + n[1] * .59 + n[2] * .11 > 150 ? '#1c1a17' : '#fff'; t.textContent = str('DESIGNER'); d.classList.add('go');
  });
  d.addEventListener('pointermove', e => {
    if (!act) return; const a = stage.getBoundingClientRect(), b = host.getBoundingClientRect();
    if (act.big) s.k = lim(act.k * Math.hypot(e.clientX - act.cx, e.clientY - act.cy) / act.r, 30, 160);
    else { const x = Math.max(b.left + 8, Math.min(b.right - 8, e.clientX - act.dx)), y = Math.max(b.top + 8, Math.min(b.bottom - 8, e.clientY - act.dy)); s.x = lim((x - a.left) / a.width * 100, 0, 100); s.y = lim((1 - (y - a.top) / a.height) * 100, 0, 100); }
    place();
  });
  const end = () => { if (!act) return; act = null; d.classList.remove('go'); d.classList.add('wait'); save(); const was = [...stage.children]; let n = 0; const f = () => { if (++n > 40 || (stage.children.length && stage.children[0] !== was[0] && getComputedStyle(stage.children[0]).visibility !== 'hidden')) { d.classList.remove('wait'); d.style.background = 'none'; } else setTimeout(f, 80); }; f(); };
  d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  d.addEventListener('keydown', e => { const m = {ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 1, 0], ArrowDown: [0, -1, 0], '+': [0, 0, 5], '=': [0, 0, 5], '-': [0, 0, -5]}[e.key]; if (!m) return; e.preventDefault(); s = read(); s.x = lim(s.x + m[0], 0, 100); s.y = lim(s.y + m[1], 0, 100); s.k = lim(s.k + m[2], 30, 160); place(); save(); });
  setInterval(look, 200); addEventListener('resize', place);
})();
