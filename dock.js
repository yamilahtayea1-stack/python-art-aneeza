// แถบด้านล่าง: เห็นภาพเล็กตลอดเวลาที่แก้ บอกว่าวาดเสร็จหรือยัง และพาไปขั้นต่อไป
(() => {
  const stage = document.getElementById('stage'), frame = document.getElementById('frame'), one = document.getElementById('one'), save = document.getElementById('save'); if (!stage || !frame || !one || !save) return;
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  document.head.append(el('style', {textContent: `#dock{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:30;width:min(620px,calc(100vw - 16px));display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 12px;align-items:center;padding:8px;border-radius:18px;background:#12295c;color:#fff;box-shadow:0 8px 24px #0007;font:16px/1.4 "IBM Plex Sans Thai",Sarabun,sans-serif}
#dock[hidden]{display:none}#dock button{min-height:46px;padding:6px 14px;border:0;border-radius:12px;font:600 16px/1.3 "IBM Plex Sans Thai",Sarabun,sans-serif;cursor:pointer;justify-content:center;text-align:center;background:#fff;color:#12295c}#dock .go{background:#ffd43b;color:#1c1910}
#dock .th{padding:0;width:66px;height:66px;min-height:0;overflow:hidden;display:block}#dock canvas{display:block;width:66px;height:66px}#dock .bt{display:flex;gap:8px}#dock b{display:block;font-weight:600}#dock small{font-size:14px;color:#dfe7fb}#dock.busy canvas{opacity:.45}#dock button:focus-visible{outline:3px solid #ff8fb1;outline-offset:2px}
#drawing{position:absolute;right:10px;top:10px;z-index:7;background:#12295c;color:#fff;border-radius:99px;padding:5px 14px;font:600 15px/1.4 "IBM Plex Sans Thai",Sarabun,sans-serif;pointer-events:none}#drawing[hidden]{display:none}
@media(max-width:480px){#dock{grid-template-columns:auto minmax(0,1fr)}#dock .bt{grid-column:1/-1}#dock .bt button{flex:1}#dock .th,#dock canvas{width:54px;height:54px}}
@media(min-width:900px){#one .work{align-items:start}#one .work>.pane:first-child{position:sticky;top:12px}}
@media print{#dock{display:none}}`}));
  const c = el('canvas', {width: 200, height: 200}), th = el('button', {type: 'button', className: 'th'}, c), t = el('b'), s = el('small'), say = el('div', {}, t, s), b1 = el('button', {type: 'button', textContent: 'บันทึกหรือพิมพ์'}), b2 = el('button', {type: 'button', className: 'go', textContent: 'ส่งให้ครู'});
  th.setAttribute('aria-label', 'กลับไปดูภาพใหญ่'); say.setAttribute('role', 'status'); const dock = el('div', {id: 'dock', hidden: true}, th, say, el('div', {className: 'bt'}, b1, b2)); document.body.append(dock);
  const pill = el('div', {id: 'drawing', hidden: true, textContent: 'กำลังวาด'}); if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative'; frame.append(pill);
  const top = () => frame.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
  th.onclick = top; b1.onclick = () => save.click(); b2.onclick = () => document.getElementById('sendWork')?.click();
  let off = false, foot = false, timer, dirty = false, ready = false, wait = 0, seen = null;
  const msg = document.getElementById('msg'), draft = () => [...stage.children].some(x => x.style.visibility === 'hidden'), live = () => [...stage.children].find(x => x.style.visibility !== 'hidden');
  const tagOn = () => { const m = (document.getElementById('code')?.value || '').match(/^TAG = (\d+)/m); return m && +m[1] > 0; };
  function show() {
    const bad = msg && msg.textContent.trim(); dock.hidden = !off || foot || one.hidden || save.hidden || !ready; b2.hidden = !document.getElementById('sendWork');
    dock.classList.toggle('busy', !pill.hidden || wait > Date.now()); t.textContent = bad ? 'โค้ดมีจุดที่ผิด' : !pill.hidden || wait > Date.now() ? 'กำลังวาด' : dirty ? 'แก้เสร็จแล้ว' : 'ภาพของเรา'; s.textContent = bad ? 'แตะภาพเพื่อดูว่าผิดตรงไหน' : tagOn() ? 'แตะภาพเพื่อลากย้ายป้ายชื่อ' : 'แตะภาพเพื่อดูใหญ่'; b1.disabled = b2.disabled = !!bad;
  }
  function snap() { const k = live(); if (!k) return; const L = [...k.querySelectorAll('canvas')].sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)); if (!L.length) return; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 200); const W = L[0].width, H = L[0].height, z = Math.min(200 / W, 200 / H); g.imageSmoothingQuality = 'high'; for (const x of L) g.drawImage(x, (200 - W * z) / 2, (200 - H * z) / 2, W * z, H * z); ready = true; }
  new MutationObserver(() => { clearTimeout(timer); if (draft()) timer = setTimeout(() => { pill.hidden = false; show(); }, 180); else { pill.hidden = true; if (live() !== seen) { seen = live(); wait = 0; } setTimeout(() => { snap(); show(); }, 0); } }).observe(stage, {childList: true, subtree: true, attributes: true, attributeFilter: ['style']});
  if (msg) new MutationObserver(show).observe(msg, {childList: true, characterData: true, subtree: true});
  document.getElementById('form')?.addEventListener('input', () => { dirty = true; wait = Date.now() + 5000; show(); setTimeout(show, 5100); }); document.getElementById('form')?.addEventListener('click', e => { if (e.target.closest('button')) { dirty = true; } });
  addEventListener('hashchange', () => { dirty = ready = false; show(); });
  new IntersectionObserver(e => { off = e.at(-1).intersectionRatio < .3; show(); }, {threshold: [0, .3, 1]}).observe(frame);
  setTimeout(() => { const f = document.querySelector('.pyfoot'); if (f) new IntersectionObserver(e => { foot = e.at(-1).isIntersecting; show(); }).observe(f); }, 0);
})();
// โหลดภาพสามมิติข้างช่องโค้ดหลังหน้าพร้อมแล้ว
addEventListener('load', () => { const add = (s, f) => { const e = document.createElement('script'); e.src = s; e.onload = f; document.body.append(e); }; if (document.querySelector('.codepane')) add('real.js', () => add('solid.js')); });
