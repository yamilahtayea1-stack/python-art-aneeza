// ปุ่มส่งผลงานให้ครู ใช้ร่วมกันทุกชุด ทำงานเมื่อใส่ลิงก์ใน config.js แล้ว
(() => {
  const URL_ = (window.PYTHON_SHEET || '').trim(), save = document.getElementById('save'), stage = document.getElementById('stage');
  // เปิดโค้ดที่ส่งมาจากหน้านิทรรศการในห้องทดลอง
  if (location.hash === '#send') try {
    const s = localStorage.getItem('python-lab-send'), c = document.getElementById('code'); history.replaceState(null, '', location.pathname);
    if (s && c && (!c.value.trim() || c.value === s || confirm('ในห้องทดลองมีโค้ดเดิมอยู่ จะแทนด้วยโค้ดจากนิทรรศการไหม'))) { c.value = s; c.dispatchEvent(new Event('input', {bubbles: true})); }
  } catch (e) {}
  // ครูเปิดหน้านี้จากหน้าครูเพื่อแก้งานนักเรียน ไม่จำอะไรลงเครื่อง และไม่มีปุ่มส่งงาน
  let inside = false; try { inside = /[?&]edit=1/.test(location.search) && parent !== window && parent.location.origin === location.origin && /teacher\.html$/.test(parent.location.pathname); } catch (e) {}
  if (inside) { window.PY_EDIT = {id: ''}; Storage.prototype.setItem = Storage.prototype.removeItem = () => {}; Storage.prototype.getItem = () => null; }
  const hid = () => inside ? PY_EDIT.id : location.hash.slice(1);
  if (!URL_ || !save || !stage) return;
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  document.head.append(el('style', {textContent: `#sendBox{border:0;border-radius:16px;padding:18px;width:min(520px,94vw);max-height:94vh;overflow:auto;background:var(--panel,#fff);color:var(--ink,#111)}#sendBox::backdrop{background:#000a}
#sendBox h2{margin:0 0 6px}#sendBox label{display:block;font-weight:600;margin-top:10px}#sendBox input{display:block;box-sizing:border-box;width:100%;min-height:44px;font:16px "IBM Plex Sans Thai",Sarabun,sans-serif;padding:8px 12px;border:2px solid var(--line,#333);border-radius:10px;background:var(--panel,#fff);color:var(--ink,#111)}
#sendBox .own{display:flex;align-items:center;gap:10px;min-height:44px}#sendBox .own[hidden]{display:none}#sendBox .own input{width:24px;height:24px;min-height:0;flex:none;margin:0;padding:0}#sendBox .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#sendBox img{display:block;margin:10px auto;width:auto;height:auto;max-width:100%;max-height:34vh;object-fit:contain;border:1px solid #9aa;background:#fff}#sendBox p{margin:10px 0;min-height:1.5em;font-weight:600}#sendBox .btns{display:flex;flex-wrap:wrap;gap:8px}#sX{position:sticky;top:0;z-index:2;float:right;width:46px;height:46px;min-height:0;margin:-8px -8px 0 8px;padding:0;border-radius:50%;font:600 24px/1 sans-serif;display:grid;place-items:center}#sDone{display:grid;gap:10px}#sDone>*{justify-content:center;text-align:center}#sDone>[hidden]{display:none!important}#sDone .main{min-height:52px;font-size:18px}#sendBox.done #sX{margin-bottom:-38px}#sendBox.done form>img{display:block;margin-left:auto;margin-right:auto}#sDone a{text-align:center;text-decoration:none;box-sizing:border-box}#sendBox.done h2,#sendBox.done label,#sendBox.done .two,#sendBox.done .btns{display:none!important}#sendBox.done p{text-align:center;font-size:22px;line-height:1.5}#sendBox.done form>img{max-height:42vh}#sPick{display:grid;gap:8px;margin:0 0 10px}#sPick button{white-space:normal;text-align:center}#sendBox [hidden]{display:none!important}`}));
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const f = (id, o) => el('input', {id, required: true, autocomplete: 'off', ...o}), lab = (t, i) => el('label', {}, t, i);
  const room = f('sRoom', {placeholder: '4/1 หรือ ป.6'}), no = f('sNo', {placeholder: '9', inputMode: 'numeric'}), name = f('sName'), work = f('sWork', {maxLength: 80}), pic = el('img', {alt: 'ภาพผลงานที่จะส่ง'}), msg = el('p'), own = el('input', {id: 'sOwn', type: 'checkbox', checked: true}), ownRow = el('label', {className: 'own'}, own, el('span', {textContent: 'ส่งรูปที่ใส่เองไปด้วย ครูจะเห็นรูปนี้'}));
  msg.setAttribute('role', 'status');
  const asNew = el('button', {type: 'button', className: 'main'}), asOld = el('button', {type: 'button', textContent: 'แทนอันเดิม'}), pick = el('div', {id: 'sPick', hidden: true}, asNew, asOld);
  const many = !!document.getElementById('all'), x_ = el('button', {type: 'button', id: 'sX', textContent: '×', ariaLabel: 'ปิด'}), more = el('button', {type: 'button', className: 'main', textContent: 'ทำลายอื่นต่อ', hidden: !many}), stay = el('button', {type: 'button', textContent: 'อยู่ที่ลายนี้'}), out = el('a', {className: 'btn', href: 'index.html', textContent: 'ออก กลับหน้ารวม'}), fin = el('div', {id: 'sDone', hidden: true}, more, stay, out);
  const go = el('button', {className: 'main', textContent: 'ส่งให้ครู'}), shut = el('button', {type: 'button', textContent: 'ปิด'});
  const form = el('form', {}, x_, el('h2', {textContent: 'ส่งผลงานให้ครู'}), pic, ownRow, lab('ชื่อผลงาน', work), el('div', {className: 'two'}, lab('ชั้น', room), lab('เลขที่', no)), lab('ชื่อและนามสกุล', name), msg, pick, el('div', {className: 'btns'}, go, shut), fin);
  const box = el('dialog', {id: 'sendBox'}, form); box.setAttribute('aria-label', 'ส่งผลงานให้ครู'); document.body.append(box);
  const set = document.querySelector('h1').textContent.replace(/ ?Python.*$/, '').trim() || 'ห้องทดลอง';
  // ขนาดจริง มิลลิเมตรต่อหนึ่งพิกเซลของภาพที่วาด ใช้ตอนครูพิมพ์ไปตัด
  const page = location.pathname.split('/').pop().replace(/\.html$/, '');
  const SHAPE = {}; if (page === 'cards') try { for (const d of JSON.parse(document.getElementById('data').textContent)) SHAPE[d.id] = d.shape; } catch (e) {}
  const scale = () => page === 'cards' ? (SHAPE[hid()] ? 105 / 824 : 91 / 1200) : {pins: 72.414 / 1200, name_cards: 90 / 1380, bookmarks: 50.17 / 582, keychains: 50.5 / 1200, acrylic: 100 / 1200, magnets: (hid().startsWith('m-') ? 500 / 9 : 52) / 1200, lines: 500 / 9 / 1200, stickers: 50.5 / 1200, lab: 0}[page] ?? 1 / 6;
  let mm = 0;
  // ถ้านักเรียนเลือกไม่ส่งรูปที่ใส่เอง วาดช่องรูปหน้ายิ้มแทน
  function blank(g, c, u) { const r = +c.dataset.r || 186, dot = (x, y, z) => { g.beginPath(); g.arc((300 + x) * u, (300 - y) * u, z * u, 0, 7); g.fill(); }; g.fillStyle = c.dataset.mine; dot(0, 0, r + 2); g.fillStyle = g.strokeStyle = '#fff'; for (const s of [-1, 1]) dot(s * r * .26, r * .12, r * .08); g.lineWidth = r * .07 * u; g.lineCap = 'round'; g.beginPath(); g.arc(300 * u, 300 * u, r * .42 * u, Math.PI / 6, Math.PI * 5 / 6); g.stroke(); }
  // รวมชั้นภาพ แล้วตัดขอบขาวออก
  function shot() {
    const L = [...stage.querySelectorAll('canvas')].filter(c => c.width && getComputedStyle(c).visibility !== 'hidden' && getComputedStyle(c).display !== 'none').sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0));
    if (!L.length) return null;
    const W = L[0].width, H = L[0].height, a = el('canvas', {width: W, height: H}), g = a.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); for (const c of L) if (c.dataset.mine && !own.checked) { if (!c.dataset.over) blank(g, c, W / 600); } else g.drawImage(c, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 740) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) return null;
    if (page === 'pins') { x0 = y0 = W * 10 / 600; x1 = y1 = W * 590 / 600; }
    const p = page === 'pins' ? 0 : W * .02; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(W, x1 + p); y1 = Math.min(H, y1 + p);
    if (scale() === 1 / 6) { x0 = Math.max(x0, 270); y0 = Math.max(y0, 9); x1 = Math.min(x1, 1530); y1 = Math.min(y1, 1791); } // เฉพาะในกระดาษ A4
    const k = Math.min(1, 1700 / Math.max(x1 - x0, y1 - y0)), o = el('canvas', {width: Math.round((x1 - x0) * k), height: Math.round((y1 - y0) * k)}), q = o.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.imageSmoothingQuality = 'high'; q.drawImage(a, x0, y0, x1 - x0, y1 - y0, 0, 0, o.width, o.height);
    if (page === 'pins') { q.globalCompositeOperation = 'destination-in'; q.beginPath(); q.arc(o.width / 2, o.height / 2, o.width / 2, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-over'; q.fillRect(0, 0, o.width, o.height); }
    mm = scale() * (x1 - x0); if (inside) Object.assign(PY_EDIT, {mm, box: [x0, y0, x1, y1], W});
    return o.toDataURL('image/jpeg', .88);
  }
  if (inside) { PY_EDIT.shot = shot; addEventListener('load', () => document.body.append(el('script', {src: 'edit.js'}))); return; }
  const btn = el('button', {type: 'button', id: 'sendWork', textContent: 'ส่งผลงานให้ครู'}); save.after(btn);
  const sync = () => btn.hidden = save.hidden; sync(); new MutationObserver(sync).observe(save, {attributes: true, attributeFilter: ['hidden']});
  let data = null;
  btn.onclick = () => {
    own.checked = true; ownRow.hidden = !stage.querySelector('canvas[data-mine]'); data = shot(); const u = read('python-student') || read('python-mission-user') || {}, t = document.getElementById('name'), d = document.getElementById('v-DESIGNER');
    pic.hidden = !data; if (data) pic.src = data; go.disabled = !data; msg.textContent = data ? '' : 'ยังไม่มีภาพ รันโค้ดให้เสร็จก่อน';
    room.value = u.room || ''; no.value = u.no || ''; name.value = u.name || (d && d.value !== 'ครูซา' ? d.value : ''); work.value = location.hash === '#paste' ? '' : t?.textContent.trim() || 'ลายของฉัน'; go.textContent = 'ส่งให้ครู'; box.showModal();
  };
  own.onchange = () => { data = shot(); if (data) pic.src = data; };
  // ส่งเสร็จแล้วเหลือแค่ภาพ ข้อความ และปุ่มไปต่อหรือออก
  const ended = on => { box.classList.toggle('done', on); fin.hidden = !on; if (on) { box.scrollTop = 0; (many ? more : stay).focus(); } };
  shut.onclick = x_.onclick = stay.onclick = () => box.close(); more.onclick = () => { box.close(); location.hash = '#all'; };
  box.addEventListener('close', () => ended(false));
  // จำชื่อผลงานที่เครื่องนี้เคยส่ง ถ้าชื่อซ้ำจะถามก่อน งานจะได้ไม่ทับกัน
  const SENT = 'python-sent', tidy = s => s.replace(/\s+/g, ' ').trim(), who = () => [tidy(room.value).replace(/^ม\.?\s*/, ''), +no.value, set].join('|');
  const mine = () => (read(SENT) || {})[who()] || [], keep = t => { const a = read(SENT) || {}, k = who(); a[k] = [...new Set([...(a[k] || []), t])].slice(-80); try { localStorage.setItem(SENT, JSON.stringify(a)); } catch (x) {} };
  const nextName = t => { const b = t.replace(/ \d{1,2}$/, '').slice(0, 76), u = mine(); for (let k = 2; ; k++) if (!u.includes(b + ' ' + k)) return b + ' ' + k; };
  const unask = () => { pick.hidden = true; go.hidden = false; };
  function askDup(next) { msg.textContent = `เคยส่งชื่อ "${tidy(work.value)}" แล้ว อันนี้เป็นชิ้นใหม่ หรือแก้ชิ้นเดิม`; asNew.textContent = `ส่งเป็นชิ้นใหม่ ชื่อ "${next}"`; asNew.dataset.t = next; go.hidden = true; pick.hidden = false; pick.scrollIntoView({block: 'nearest'}); }
  for (const i of [work, room, no]) i.addEventListener('input', () => { if (!pick.hidden) { unask(); msg.textContent = ''; } });
  box.addEventListener('close', unask);
  asNew.onclick = () => { work.value = asNew.dataset.t; send('new'); }; asOld.onclick = () => send('replace');
  form.onsubmit = e => { e.preventDefault(); if (!data || !pick.hidden) return; const t = tidy(work.value); if (mine().includes(t)) return askDup(nextName(t)); send('ask'); };
  const send = async as => {
    unask(); go.disabled = true; msg.textContent = 'กำลังส่ง รอสักครู่';
    try {
      const code = document.getElementById('code')?.value || '', c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
      const a = await fetch(URL_, {method: 'POST', signal: c.signal, body: JSON.stringify({act: 'work', room: room.value, no: no.value, name: name.value, set, work: work.value, as, code, mm, image: data.split(',')[1]})}).then(r => r.json()); clearTimeout(t);
      if (a.ok) { try { localStorage.setItem('python-student', JSON.stringify({room: a.room, no: a.no, name: a.name})); } catch (x) {} keep(a.title || tidy(work.value)); if (a.title) work.value = a.title; msg.textContent = a.again ? `ส่งใหม่แทนอันเดิมแล้ว (ครั้งที่ ${a.again})` : 'ส่งให้ครูแล้ว เก่งมาก'; ended(true); }
      else if (a.dup) askDup(a.next);
      else msg.textContent = a.msg || 'ส่งไม่ได้ ลองใหม่อีกครั้ง';
    } catch (x) { msg.textContent = 'ส่งไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'; }
    go.disabled = false;
  };
})();
