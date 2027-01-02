// ดูชิ้นงานเป็นสามมิติข้างช่องโค้ด เปลี่ยนตามทุกครั้งที่ภาพวาดเสร็จ
(() => {
  const code = document.getElementById('code'), stage = document.getElementById('stage'), pane = document.querySelector('.codepane'), page = window.PY_PAGE; if (!code || !stage || !pane || !page || !window.Real || document.getElementById('real3d')) return;
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  document.head.append(el('style', {textContent: `#real3d{display:flex;flex-direction:column;gap:8px;margin:12px 0}#real3d h3{margin:0;font:500 18px/1.4 Playpen Sans Thai,Mitr,"IBM Plex Sans Thai",sans-serif}#real3d .see{position:relative;height:260px;border:2px solid var(--line);border-radius:12px;overflow:hidden;background:radial-gradient(90% 90% at 50% 25%,#fff,#dbe6fb)}#real3d .host{position:absolute;inset:0 0 34px}#real3d canvas{outline-offset:-4px}#real3d .say{position:absolute;left:0;right:0;bottom:8px;margin:0;padding:0 12px;text-align:center;font-size:15px;color:#33456f;pointer-events:none}#real3d .say.mid{bottom:auto;top:44%;font-weight:600}#real3d .tip{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:15px}#real3d .tip[hidden]{display:none}
@media(min-width:900px){.codepane .pair{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px;align-items:stretch}.codepane .pair #real3d{order:2}.codepane .pair #real3d .see{flex:1;min-height:360px}}`}));
  const host = el('div', {className: 'host'}), say = el('p', {className: 'say mid', textContent: 'กำลังเตรียมสามมิติ'}), fold = el('button', {type: 'button', textContent: 'ดูการพับอีกครั้ง'}), tip = el('div', {className: 'tip', hidden: true}, fold), box = el('div', {id: 'real3d'}, el('h3', {textContent: 'ดูเป็นของจริง 3 มิติ'}), el('div', {className: 'see'}, host, say), tip); say.setAttribute('role', 'status');
  // ช่องโค้ดอาจมีชั้นสีครอบอยู่ ย้ายทั้งชั้น
  let top = code; while (top.parentElement !== pane) top = top.parentElement; const pair = el('div', {className: 'pair'}); top.before(pair); pair.append(box, el('div', {}, top));
  const set = document.querySelector('h1').textContent.replace(/ ?Python.*$/, '').trim(); let view = null, n = 0, seen = false, dirty = true, timer, id = null;
  // เลื่อนหน้าได้ตามปกติ ล้อเมาส์ซูมเฉพาะตอนคลิกที่ชิ้นงานแล้ว
  host.addEventListener('wheel', e => { if (document.activeElement?.id !== 'gl') e.stopPropagation(); }, true);
  const tell = (t, mid) => { say.textContent = t; say.classList.toggle('mid', !!mid); };
  if (!Real.ok) { tell('เครื่องนี้เปิดภาพสามมิติไม่ได้ ดูภาพแบนด้านบนได้ตามปกติ', true); return; }
  // ภาพที่วาดเสร็จแล้วบนหน้า รวมรูปที่ใส่เองด้วย
  const flat = () => { const k = [...stage.children].find(x => x.style.visibility !== 'hidden'), L = k ? (k.matches('canvas') ? [k] : [...k.querySelectorAll('canvas')]).filter(c => c.width && c.style.visibility !== 'hidden' && c.style.display !== 'none').sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)) : []; if (!L.length) return null; const c = document.createElement('canvas'), W = L[0].width; c.width = c.height = W; const g = c.getContext('2d', {willReadFrequently: true}); for (const x of L) g.drawImage(x, 0, 0, W, W); return c; };
  async function go() {
    const now = page.now, bad = document.getElementById('msg')?.textContent.trim(); if (!seen || !now || now.photo || box.offsetParent === null) return;
    if (bad) { tell('แก้โค้ดให้ถูกก่อน แล้วภาพสามมิติจะเปลี่ยนตาม'); return; } const src = code.value, again = /^GUIDE = 1/m.test(src) || /พับได้|ป๊อปอัป/.test(set), pic = flat(); if (!pic) return;
    dirty = false; const me = ++n, same = id === now.id; let on = false; if (!view) tell('กำลังทำเป็นสามมิติ', true); const late = setTimeout(() => me === n && tell(view ? 'กำลังเปลี่ยนตามโค้ด' : 'กำลังทำเป็นสามมิติ', !view), 400);
    try { const v = await Real.view(host, {set, title: now.name, kind: now.name}, src, () => on || me === n, {canvas: again ? null : pic, prev: view, fresh: !same}); if (v) { on = true; view = v; id = now.id; tip.hidden = !v.folds; view.pause(!seen); } if (me === n) tell('ลากเพื่อหมุนดูรอบ ๆ'); }
    catch (e) { if (me === n) { if (!same) { view?.close(); view = null; } tell('ทำสามมิติไม่ได้กับโค้ดนี้ ดูภาพแบนด้านบนได้', !view); } } finally { clearTimeout(late); }
  }
  const later = (t = 450) => { dirty = true; clearTimeout(timer); timer = setTimeout(go, t); };
  fold.onclick = () => view?.fold();
  new MutationObserver(() => { if ([...stage.children].every(x => x.style.visibility !== 'hidden')) later(); }).observe(stage, {childList: true, subtree: true, attributes: true, attributeFilter: ['style']});
  // เลื่อน ย่อ หมุนรูปที่ใส่เอง ภาพเปลี่ยนโดยไม่รันโค้ดใหม่
  document.getElementById('mine')?.addEventListener('input', () => later()); document.getElementById('mine')?.addEventListener('click', () => later()); document.getElementById('frame')?.addEventListener('pointerup', () => { if (stage.querySelector('.mypic')) later(); });
  // ไม่เห็นบนจอก็หยุดหมุน ประหยัดแบตเตอรี่
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; view?.pause(!seen); if (seen && dirty) later(50); }, {rootMargin: '120px'}).observe(box);
})();
