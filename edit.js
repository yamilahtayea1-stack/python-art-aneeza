// หน้าแก้งานนักเรียน เปิดอยู่ในกรอบของหน้าครู รับงานเข้ามา ให้ครูแก้ แล้วส่งภาพใหม่กลับไป
(() => {
  const E = window.PY_EDIT, P = window.PY_PAGE, $ = i => document.getElementById(i), code = $('code'), stage = $('stage'); if (!E || !code || !stage) return;
  const nap = t => new Promise(r => setTimeout(r, t)), tell = m => parent.postMessage({py: m.py, ...m}, location.origin), V = n => (code.value.match(new RegExp('^' + n + ' = "?([^" ]+)', 'm')) || [])[1];
  document.head.append(Object.assign(document.createElement('style'), {textContent: '#all,.top,.exOpen,#name,#save,#mine .row,#mine #mtip,#dock,.pyfoot,#reset,#copy,.codepane .btn,header,.find,#open,#clear,#sample,#see,#codepane>p,.f:has(#v-DESIGNER){display:none!important}body{background:#fff!important}main{padding-top:8px!important}@media(max-width:900px){#frame{max-width:330px!important;margin-inline:auto!important}}'}));
  const by = () => { const m = code.value.match(/^DESIGNER = "((?:[^"\\]|\\.)*)"/m); return m ? m[1].replace(/\\(["\\])/g, '$1') : null; };
  const busy = () => P ? [...stage.children].some(c => c.style.visibility === 'hidden') || !stage.querySelector('canvas') && !err() : $('run').disabled;
  const err = () => { const m = P ? $('msg') : $('err'); return m && !m.hidden ? m.textContent.trim() : ''; };
  // รอให้วาดเสร็จจริง เงียบสองครั้งติดกัน
  async function quiet() { await nap(480); for (let t = 0, ok = 0; t < 600; t++) { ok = busy() ? 0 : ok + 1; if (ok > 1) return true; await nap(90); } return false; }
  let first = null, rate = 0, lost = false;
  // รูปที่นักเรียนใส่เองไม่ได้อยู่ในโค้ด ตัดจากภาพที่ส่งมาแล้ววางกลับช่องเดิม
  async function photo(src) {
    const im = new Image(); im.src = src; await im.decode(); const [x0, y0, x1] = E.box, k = im.naturalWidth / (x1 - x0); let r;
    if (P.room) { r = await P.room(); if (!r) return; } else { const a = (+(V('PHOTO') || 186) + 3) * E.W / 600; r = {x: E.W / 2 - a, y: E.W / 2 - a, w: 2 * a, h: 2 * a}; }
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(r.w * k); c.height = Math.round(r.h * k); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, (x0 - r.x) * k, (y0 - r.y) * k);
    const b = await new Promise(o => c.toBlob(o, 'image/png')), d = new DataTransfer(); d.items.add(new File([b], 'photo.png', {type: 'image/png'})); $('mfile').files = d.files; $('mfile').dispatchEvent(new Event('change')); await nap(400); await quiet();
  }
  async function open(w) {
    const mine = /^(SLOT|PHOTO) = /m.test(w.code);
    if (P) {
      const o = window.pyOriginal ? await pyOriginal(w.set, w.title, w.code).catch(() => null) : null, c = o && P.cards.find(x => x.name === o.name) || {}; E.id = c.id || '';
      P.cards.push({...c, id: 't-edit', name: w.title, code: w.code, slot: c.slot || (mine ? 1 : 0), photo: undefined}); const g = document.querySelector('#all .grid'), a = g && ([...g.querySelectorAll('a')].find(x => x.hash === '#' + E.id) || g.querySelector('a')); if (a) { const k = a.cloneNode(true); k.href = '#t-edit'; g.append(k); }
      history.replaceState(null, '', '#t-edit'); P.route();
      const d = w.code.match(/^DESIGNER = .*$/m); if (d) code.value = code.value.replace(/^DESIGNER = .*$/m, () => d[0]);
    } else { code.value = w.code; code.dispatchEvent(new Event('input', {bubbles: true})); if ($('fast')) $('fast').checked = true; for (let i = 0; i < 200 && $('run').disabled; i++) await nap(100); }
    $('run').click(); if (!await quiet()) return tell({py: 'bad', msg: 'วาดงานนี้นานเกินไป ลองเปิดใหม่อีกครั้ง'});
    if (!err() && E.shot()) { rate = w.mm > 0 ? w.mm / (E.box[2] - E.box[0]) : 0; if (mine && $('mfile') && w.image) { try { await photo(w.image); } catch (e) {} lost = !stage.querySelector('.mypic'); } }
    first = code.value; tell({py: 'open', by: by(), photo: mine && !!stage.querySelector('.mypic'), msg: err()});
  }
  async function save() {
    if (!await quiet()) return tell({py: 'bad', msg: 'ยังวาดไม่เสร็จ รอสักครู่แล้วกดบันทึกใหม่'}); if (err()) return tell({py: 'bad', msg: 'โค้ดมีจุดที่ผิด แก้ให้วาดได้ก่อนแล้วบันทึก'});
    if (lost && !stage.querySelector('.mypic')) return tell({py: 'bad', msg: 'วางรูปของนักเรียนกลับไม่ได้ จึงยังไม่บันทึก งานเดิมอยู่ครบ'});
    const d = E.shot(); if (!d) return tell({py: 'bad', msg: 'ไม่มีภาพให้บันทึก กดรันโค้ดก่อน'});
    tell({py: 'done', code: code.value, image: d, mm: rate ? rate * (E.box[2] - E.box[0]) : E.id || !P || !/cards|magnets/.test(location.pathname) ? E.mm : 0, same: code.value === first && !moved});
  }
  let moved = false; for (const t of ['input', 'click']) document.addEventListener(t, e => { if (!e.isTrusted) return; if (e.target.closest('#mtool')) moved = true; if (e.target.closest('#form,#code,#mtool')) tell({py: 'dirty'}); }); $('frame')?.addEventListener('pointerdown', () => { moved = true; });
  addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin || !e.data) return; const m = e.data;
    if (m.py === 'work') open(m).catch(() => tell({py: 'bad', msg: 'เปิดงานนี้ไม่ได้ ลองใหม่อีกครั้ง'}));
    if (m.py === 'save') save().catch(() => tell({py: 'bad', msg: 'ทำภาพไม่สำเร็จ ลองใหม่อีกครั้ง'}));
    if (m.py === 'by') { const i = $('v-DESIGNER'); if (i) { i.value = m.name; i.dispatchEvent(new Event('input', {bubbles: true})); } }
  });
  tell({py: 'ready'});
})();
