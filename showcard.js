// การ์ดโชว์: เลือกผลงานนักเรียน แล้วจัดการ์ดใส่ถุง 8x10 หรือป้ายตั้งข้างของ ให้เต็ม A4
window.ShowCard = (() => {
  const g = i => document.getElementById(i), mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const sel = new Set(), own = new Map(), info = new Map(), libs = new Map(), pic0 = new Map(); let sheet = false, seen = [];
  const PIN = 'เข็มกลัด', SKIP = /^(TEL|MAIL|CHAT|ADDRESS1|ADDRESS2|QRROWS|DESIGNER|FONTNAME|FONTS|ZOOM|GUIDE|SIZES|FRONT|REAR|TALL|SEED|TAGX|KEY|PAGE)$/;

  // ---------- อ่านค่าที่แก้ได้ในโค้ด ----------
  const consts = code => { const o = new Map(); for (const l of code.replace(/\r/g, '').split('\n')) { const m = l.match(/^([A-Z][A-Z0-9_]*) = (.*?)(?:\s+#\s(.*))?$/); if (m && !o.has(m[1])) o.set(m[1], {v: m[2].trim(), c: (m[3] || '').trim()}); } return o; };
  const label = c => c.replace(/\s*[[(].*$/, '').replace(/\s*เว้นว่างได้.*$/, '').trim(), choice = (v, c) => { const m = c.match(/\[(.*)\]/); if (!m) return null; const h = m[1].split('|').map(x => x.trim()).find(x => x.split(' ')[0] === v); return h ? h.slice(v.length).trim() || null : null; };
  const rank = (k, v) => /^TAG/.test(k) ? (k === 'TAG' ? 5 : 8) : /^"#|^\["#/.test(v) ? (/BACK|FUR|PAPER|WALL|LINES|COLORS|MAIN/.test(k) ? 2 : 3) : /^"/.test(v) ? 1 : k === 'FONT' ? 6 : 4;
  const body = s => { const i = s.indexOf('# ===== วาด'); return i < 0 ? '' : s.slice(i); };
  const edits = (a, b) => {
    const A = consts(a), B = consts(b), out = []; let n = 0;
    for (const [k, x] of B) { const y = A.get(k); if (SKIP.test(k) && k !== 'TAGX' || !y || y.v === x.v) continue; n++; if (k === 'TAGX' || x.v === '""') continue; out.push({k, v: x.v, was: y.v, c: y.c || x.c, r: rank(k, x.v)}); }
    const p = body(a), q = body(b); if (p && q && p.trim() !== q.trim() && window.pyDiff) pyDiff(p, q).forEach((d, i) => { if (d === undefined) return; n++; const t = q.split('\n')[i].trim(); if (t && !t.startsWith('#')) out.push({raw: t, was: d ? d.trim() : null, r: 7}); });
    return {n, list: out.sort((x, y) => x.r - y.r)};
  };
  const near = (code, src) => { const f = s => new Set(fontSame(s).replace(/\r/g, '').split('\n').map(x => x.trimEnd()).filter(x => x.trim())), h = f(code), u = f(src); let n = 0; for (const x of u) if (h.has(x)) n++; return u.size ? n / u.size : 0; };
  async function origin(w, code) {
    const a = window.pyOriginal ? await pyOriginal(w.set, w.title, code) : null; if (!libs.has(w.set)) { const r = await ask({act: 'lib', set: w.set}); if (r.ok) libs.set(w.set, r.lib || []); }
    let best = a, top = a ? near(code, a.code) : .45; for (const x of libs.get(w.set) || []) { const v = near(code, x.code); if (v > top + .001) { top = v; best = {name: x.name, code: x.code}; } } return best;
  }

  // ---------- ภาพและสี ----------
  const face = (im, W, H, r) => { const c = document.createElement('canvas'), d = c.width = c.height = 700, z = r * 2; c.getContext('2d').drawImage(im, W / 2 - r, H / 2 - r, z, z, 0, 0, d, d); return c.toDataURL('image/png'); };
  // ลอกพื้นขาวที่ต่อจากขอบภาพ แล้วตัดให้พอดีชิ้นงาน
  const peel = im => {
    const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), W = c.width = Math.round(im.naturalWidth * k), H = c.height = Math.round(im.naturalHeight * k), x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0, W, H); const D = x.getImageData(0, 0, W, H), d = D.data, w = p => d[p * 4] > 238 && d[p * 4 + 1] > 238 && d[p * 4 + 2] > 238, S = new Uint8Array(W * H), q = [], go = p => { if (!S[p] && w(p)) { S[p] = 1; q.push(p); } };
    for (let i = 0; i < W; i++) { go(i); go(W * H - W + i); } for (let i = 0; i < H; i++) { go(i * W); go(i * W + W - 1); } while (q.length) { const p = q.pop(), a = p % W; d[p * 4 + 3] = 0; if (a) go(p - 1); if (a < W - 1) go(p + 1); if (p >= W) go(p - W); if (p < W * H - W) go(p + W); } x.putImageData(D, 0, 0); return trim(c);
  };
  const trim = c => { const W = c.width, H = c.height, d = c.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; const R = new Uint16Array(H), C = new Uint16Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { R[y]++; C[x]++; } R.forEach((n, y) => { if (n > 1) { y0 = Math.min(y0, y); y1 = y; } }); C.forEach((n, x) => { if (n > 1) { x0 = Math.min(x0, x); x1 = x; } }); if (x1 <= x0 || y1 <= y0) return ''; const f = Math.min(1, 620 / Math.max(x1 - x0, y1 - y0)), z = document.createElement('canvas'); z.width = Math.max(1, (x1 - x0 + 1) * f); z.height = Math.max(1, (y1 - y0 + 1) * f); const g = z.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, z.width, z.height); return z.toDataURL('image/png'); };
  const load = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
  const tone = im => {
    const c = document.createElement('canvas'), n = c.width = c.height = 48, x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, H = new Float32Array(24);
    for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), k = M - m; if (k < .12) continue; const h = M === r ? (g - b) / k + 6 : M === g ? (b - r) / k + 2 : (r - g) / k + 4; H[Math.floor(h % 6 * 4) % 24] += k; }
    const t = H.indexOf(Math.max(...H)), h = H[t] ? t * 15 + 7 : 222; return [`hsl(${h} 82% 94%)`, `hsl(${h} 72% ${h > 40 && h < 190 ? 24 : 34}%)`];
  };
  async function basePic(set, o) {
    const k = set + '|' + o.name; if (pic0.has(k)) return pic0.get(k); let s = '';
    try { const c = await Real.pic(set, o.code); if (set === PIN) s = face(c, c.width, c.height, c.width * .4); else s = trim(c); } catch (e) {}
    pic0.set(k, s); return s;
  }
  async function ready(w) {
    if (info.has(w.id)) return info.get(w.id); const p = pics.get(w.id), code = p.code || '', o = code ? await origin(w, code) : null, im = p.src ? await load(p.src) : null, q = {code, o, img: p.src, cut: false, tone: im ? tone(im) : ['#e6edff', '#16336f'], base: '', ed: null};
    if (im && w.set === PIN && Math.abs(p.w / p.h - 1) < .03) { q.img = face(im, p.w, p.h, p.w * 240 / 580); q.cut = true; } else if (im) q.img = peel(im) || p.src; if (o) { q.ed = edits(o.code, code); q.base = await basePic(w.set, o); } info.set(w.id, q); return q;
  }
  const mine = (w, q) => own.has(w.id) ? own.get(w.id) : !q.o;

  // ---------- ชิ้นส่วนการ์ด ----------
  const first = n => g('exFull').value ? n : n.trim().replace(/^(เด็กชาย|เด็กหญิง|ด\.?ช\.?|ด\.?ญ\.?|นางสาว|น\.?ส\.|นาย|นาง)\s*/, '').split(/\s+/)[0], room = r => /^\d/.test(r) ? 'ม.' + r : r;
  const link = u => new URL(u, location.href).href, qr = (u, c) => { const q = qrcode(0, 'M'); q.addData(link(u)); q.make(); return `<div class="cqr">${q.createSvgTag({cellSize: 4, margin: 0, scalable: true}).replace(/fill="black"/g, `fill="${c}"`)}</div>`; };
  const spiro = (() => { let s = ''; for (let i = 0; i < 36; i++) s += `<circle cx="${(50 * Math.cos(i * Math.PI / 18)).toFixed(1)}" cy="${(50 * Math.sin(i * Math.PI / 18)).toFixed(1)}" r="50"/>`; return `<svg class="csp" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" stroke-width=".35">${s}</svg>`; })();
  const badge = (() => { let p = ''; for (let i = 0; i < 36; i++) { const r = i % 2 ? 49 : 43; p += `${(50 + r * Math.cos(Math.PI * i / 18)).toFixed(1)},${(50 + r * Math.sin(Math.PI * i / 18)).toFixed(1)} `; } return `<svg viewBox="0 0 100 100"><polygon points="${p}" fill="#e3a928"/><circle cx="50" cy="50" r="37" fill="#fff7da" stroke="#b87a08" stroke-width="1.5"/><g text-anchor="middle" fill="#7a4d00" font-family="Mitr"><text x="50" y="36" font-size="15" font-family="monospace" font-weight="700">&lt;/&gt;</text><text x="50" y="57" font-size="14.5">เขียน</text><text x="50" y="74" font-size="14.5">โค้ดเอง</text></g></svg>`; })();
  const chip = v => { const h = v.match(/#[0-9a-f]{6}/gi); return h ? h.slice(0, 5).map(c => `<i style="background:${c}"></i>`).join('') : null; }, plain = v => v.replace(/^"|"$/g, '');
  const ink = s => esc(s).replace(/(&quot;.*?&quot;)|\b(from|import|for|in|def|while|if|else|return)\b|\b(\d+(?:\.\d+)?)\b/g, (m, a, b, c) => a ? `<q>${a}</q>` : b ? `<u>${b}</u>` : `<b>${c}</b>`);
  function panel(w, q, max) {
    const code = q.code.replace(/\r/g, '').split('\n').map(x => x.trimEnd()); let rows = '', head, src = false;
    if (mine(w, q) || !q.ed) {
      const L = code.filter(x => x.trim() && !x.trim().startsWith('#')).map(x => x.replace(/\s+#\s.*$/, '')), most = max === 4 ? 11 : 7; let a = L.findIndex(x => /^(for|while)\b/.test(x)); if (a < 0) a = L.findIndex(x => /^\s*(for|while)\b/.test(x)); let from = 0, view = L; head = 'โค้ดที่เขียนเอง'; src = true;
      if (L.length > most) { from = a < 0 ? 0 : Math.max(0, Math.min(a - 1, L.length - most)); view = L.slice(from, from + most); head = 'ท่อนสำคัญของโค้ด'; }
      const dep = a < 0 ? -1 : L[a].search(/\S/); let z = a; if (a >= 0) { z = a + 1; while (z < L.length && L[z].search(/\S/) > dep) z++; }
      rows = view.map((x, i) => `<div class="${a >= 0 && i + from >= a && i + from < z ? 'L' : ''}">${ink(x)}</div>`).join('');
    } else {
      let l = q.ed.list.slice(0, max); head = 'โค้ดที่แก้'; if (!l.length) { head = 'ค่าในโค้ด'; l = [...consts(q.code)].filter(([k, x]) => !SKIP.test(k) && !/^TAG|^FONT/.test(k) && x.v !== '""' && x.v.length < 40).slice(0, max).map(([k, x]) => ({k, v: x.v, c: x.c})); }
      rows = l.map(x => { if (x.raw) return `<div class="e"><code>${ink(x.raw)}</code><small>${x.was ? 'เดิม ' + esc(x.was.slice(0, 40)) : 'เพิ่มใหม่'}</small></div>`; const c = chip(x.v), o = x.was == null ? '' : chip(x.was) || esc((choice(x.was, x.c) || plain(x.was) || 'ว่าง').slice(0, 34)), now = choice(x.v, x.c); return `<div class="e"><code>${esc(x.k)} = ${ink(x.v)}${c && x.v[0] === '"' ? c : ''}</code><small><em>${esc(label(x.c))}</em>${c && x.v[0] === '[' ? ` ใหม่ ${c}` : now ? ` ${esc(now)}` : ''}${o ? ` <s>เดิม ${o}</s>` : ''}</small></div>`; }).join('');
    }
    return `<div class="ck2${src ? ' src' : ''}"><div class="cbar"><i></i><i></i><i></i><span>${head}</span></div><div class="cl">${rows}</div></div>`;
  }
  const lines = q => q.code.trimEnd().split('\n').length, tally = (w, q) => { const m = mine(w, q) || !q.ed; if (!m) return q.ed.n ? `${esc(first(w.name))}แก้ ${q.ed.n} จุด<br>จาก ${lines(q)} บรรทัด` : `ใช้โค้ดตามต้นแบบ<br>${lines(q)} บรรทัด`; const r = q.code.match(/^\s*for \w+ in range\((\d+)\):/m); return `เขียนเอง ${lines(q)} บรรทัด${r ? `<br>วน ${r[1]} รอบ` : ''}`; };
  const from = (w, q) => mine(w, q) || !q.o ? `ชุด<b>${esc(w.set)}</b>` : `เริ่มจากลาย <b>${esc(q.o.name)}</b>`;
  const was = (w, q) => mine(w, q) ? badge : q.base ? `<img src="${q.base}" alt="" class="${w.set === PIN ? 'rd' : ''}">` : '';
  const face1 = (w, q, f) => { const d = f + 6, b = f >= 54 ? 20 : f >= 44 ? 26 : 31; return `<div class="cc" style="--bg:${q.tone[0]};--ink:${q.tone[1]};--f:${f}mm;--d:${d}mm;--o:${b}mm">${spiro}<div class="cp${q.cut ? '' : ' free'}">${q.img ? `<img src="${q.img}" alt="">` : ''}</div><div class="co">${was(w, q)}</div><div class="ct"><h3>${esc(w.title)}</h3><p>${esc(first(w.name))} ${esc(room(w.room))}</p><p class="fr">${from(w, q)}</p><span>พลิกดูโค้ดด้านหลัง</span></div></div>`; };
  const back1 = (w, q) => `<div class="cc" style="--bg:${q.tone[0]};--ink:${q.tone[1]}">${panel(w, q, 4)}<div class="cb">${qr('gallery.html#w=' + w.id, '#111')}<p><strong>สแกนดูโค้ดเต็ม</strong>${tally(w, q)}</p></div></div>`;
  // การ์ดใส่ถุงแบบเว้นที่ด้านซ้ายไว้วางชิ้นงานจริง ชื่ออยู่ขวาบน ไม่โดนบัง
  const hold1 = (w, q) => { const h = (q.tone[0].match(/\d+/) || [222])[0]; return `<div class="cc hold" style="--bg:hsl(${h} 72% 80%);--ink:hsl(${h} 75% 18%)">${spiro}<div class="hd"><h3>${esc(w.title)}</h3><p>${esc(first(w.name))}</p><p>${esc(room(w.room))}</p></div><span>พลิกดูโค้ด</span></div>`; };
  const tryF = () => `<div class="cc try" style="--bg:#ffd43b;--ink:#14265c">${spiro}<h3>ลองทำ<br>ของตัวเอง</h3><img src="aneesa-point-still.webp" alt="">${qr('index.html', '#14265c')}<p>สแกน แก้โค้ด ได้เลย</p></div>`, tryB = () => `<div class="cc see" style="--bg:#d4305f;--ink:#fff"><h3>ดูนิทรรศการ</h3>${qr('gallery.html', '#111')}<p>ผลงานของเพื่อนทุกคน</p></div>`;
  const stand = (w, q) => `<div class="tt" style="--bg:${q.tone[0]};--ink:${q.tone[1]}"><div class="tb"><div class="ti">${mine(w, q) || !q.base ? `<figure class="bd">${badge}</figure>` : `<figure><img src="${q.base}" alt="" class="${w.set === PIN ? 'rd' : ''}"><figcaption>ต้นแบบ</figcaption></figure><b></b>`}<figure>${q.img ? `<img src="${q.img}" alt="" class="${q.cut ? 'rd' : ''}">` : ''}<figcaption>${mine(w, q) ? 'ผลงาน' : `ของ${esc(first(w.name))}`}</figcaption></figure></div><p class="fr">${from(w, q)}</p></div><div class="tf"><div class="th"><h3>${esc(w.title)}</h3><p>${esc(first(w.name))} ${esc(room(w.room))} &nbsp;${esc(w.set)}</p></div><div class="tm">${panel(w, q, 3)}<div class="tq">${qr('gallery.html#w=' + w.id, '#111')}<p>${tally(w, q)}</p></div></div></div><div class="tg2">พับเข้าด้านใน ทากาวติดกับแผ่นหลัง</div></div>`;

  // ---------- จัดลงกระดาษ ----------
  const per = {bag: 6, tent: 4}, kinds = w => { const v = g('cdKind').value, pin = w.set === PIN; return v === 'tent' ? ['tent'] : v === 'bag' ? ['bag'] : v === 'hold' ? [pin ? 'bag' : 'hold'] : v === 'two' ? ['tent', pin ? 'bag' : 'hold'] : [pin ? 'bag' : 'tent']; };
  const chosen = () => works.filter(w => sel.has(w.id)), plan = () => { const n = +g('cdCopy').value, l = chosen().flatMap(w => Array(n).fill(w)), b = l.flatMap(w => kinds(w).filter(k => k !== 'tent').map(k => ({w, k}))), t = l.filter(w => kinds(w).includes('tent')); return {b, t, bs: Math.ceil(b.length / 6), ts: Math.ceil(t.length / 4), spare: (6 - b.length % 6) % 6, left: (4 - t.length % 4) % 4}; };
  function say() {
    const p = plan(), n = chosen().length, off = chosen().filter(w => !expo.has(w.id)).length, a = []; if (p.b.length) a.push(`การ์ดใส่ถุง ${p.b.length} ใบ ได้แผ่นละ 6 ใช้ A4 ${p.bs} แผ่น${p.spare ? ` ว่าง ${p.spare} ช่อง` : ' เต็มพอดี'}`); if (p.t.length) a.push(`ป้ายตั้ง ${p.t.length} ใบ ได้แผ่นละ 4 ใช้ A4 ${p.ts} แผ่น${p.left ? ` ว่าง ${p.left} ช่อง` : ' เต็มพอดี'}`);
    g('state').textContent = n ? `เลือก ${n} ชิ้น  ${a.join('  ')}` : 'แตะผลงานที่จะทำการ์ด'; g('cdGo').disabled = !n; g('cdExpo').hidden = !off || !n; g('cdExpo').textContent = `อีก ${off} ชิ้นยังไม่ขึ้นนิทรรศการ QR จะเปิดไม่เจอ กดเพื่อนำขึ้น`;
  }
  function pickList(all) {
    seen = all; const box = g('pick'); for (const w of all) { const p = mk('button', 'pic'); p.type = 'button'; p.title = 'เลือกหรือเอาออก'; p.dataset.id = w.id; p.dataset.alt = `${w.title} ของ ${w.name}`; p.append(mk('i', '', 'กำลังโหลด')); paint(p, w.id); const b = mk('button', 'tg'), c = mk('div', 'it'); b.type = 'button'; c.dataset.cd = w.id; const flip = () => { sel.has(w.id) ? sel.delete(w.id) : sel.add(w.id); mark(); }; p.onclick = b.onclick = flip; c.append(p, mk('b', '', w.title), mk('span', '', `${w.name} ${w.room} เลขที่ ${w.no}`), mk('span', '', w.set), b); box.append(c); }
    mark();
  }
  const mark = () => { document.querySelectorAll('[data-cd]').forEach(c => { const y = sel.has(c.dataset.cd), b = c.lastChild; c.classList.toggle('on', y); b.textContent = y ? 'เลือกแล้ว' : 'เลือก'; b.setAttribute('aria-pressed', y); }); say(); };
  // ชื่อยาวย่อให้อยู่บรรทัดเดียวก่อน ยังไม่พอจึงขึ้นบรรทัดใหม่
  const fitHold = box => { for (const e of box.querySelectorAll('.hd h3,.hd p')) { const w = e.parentElement.clientWidth, mm = w / 29, big = e.tagName === 'H3'; let z = parseFloat(getComputedStyle(e).fontSize); const low = (big ? 3.9 : 2.8) * mm; e.style.whiteSpace = 'nowrap'; while (e.scrollWidth > w && z > low) { z -= .3; e.style.fontSize = z + 'px'; } if (e.scrollWidth <= w) continue; if (big) { e.style.fontSize = 4.4 * mm + 'px'; e.style.whiteSpace = 'normal'; } else e.style.overflow = 'hidden'; } };
  const fitText = box => { fitHold(box); for (const e of box.querySelectorAll('.cc h3,.cc .fr,.cc p,.tt h3,.tt p.fr,.tt .th p,.e code,.cl small,.src .cl>div')) { if (e.closest('.try,.see,.hold') || e.closest('.cb,.tq')) continue; const w = e.parentElement.clientWidth - parseFloat(getComputedStyle(e.parentElement).paddingLeft) - parseFloat(getComputedStyle(e.parentElement).paddingRight); e.style.whiteSpace = 'pre'; e.style.width = 'max-content'; let z = parseFloat(getComputedStyle(e).fontSize); const low = z * .5; while (e.offsetWidth > w && z > low) { z -= .4; e.style.fontSize = z + 'px'; } if (e.offsetWidth > w) { e.style.width = w + 'px'; e.style.overflow = 'hidden'; } } for (const s of box.querySelectorAll('.src .cl')) { const z = Math.min(...[...s.children].map(c => parseFloat(getComputedStyle(c).fontSize))); let y = z; const set = () => { for (const c of s.children) c.style.fontSize = y + 'px'; }; set(); while (s.scrollHeight > s.clientHeight && y > z * .6) { y -= .3; set(); } for (const c of s.children) { if (c.classList.contains('L')) c.style.width = '100%'; } } };
  async function build(me) {
    const p = plan(), box = g('sheets'), uniq = chosen(), side = g('cdSide').value, f = +g('cdPin').value; g('state').textContent = 'กำลังโหลดภาพ'; if (!await fetchPics(uniq, me) || me !== run) return;
    let k = 0; for (const w of uniq) { g('state').textContent = `กำลังทำการ์ด ${++k} จาก ${uniq.length}`; await new Promise(r => setTimeout(r)); try { await ready(w); } catch (e) {} if (me !== run) return; }
    const add = (h, c) => { const s = mk('section', 'sheet ' + c); s.innerHTML = h; box.append(s); }, at = (h, i, b) => { const x = b ? 1 - i % 2 : i % 2; return h.replace('style="', `style="left:${29 + x * 78}mm;top:${5.5 + (i >> 1) * 96}mm;`); }, fill = g('cdFill').checked;
    for (let i = 0; i < p.b.length; i += 6) { const l = p.b.slice(i, i + 6), F = l.map(({w, k}) => k === 'hold' ? hold1(w, info.get(w.id)) : face1(w, info.get(w.id), f)), B = l.map(({w}) => back1(w, info.get(w.id))); if (fill) while (F.length < 6) { F.push(tryF()); B.push(tryB()); } if (side !== 'back') add(F.map((h, j) => at(h, j)).join(''), 'cards'); if (side !== 'front') add(B.map((h, j) => at(h, j, 1)).join(''), 'cards'); }
    if (side !== 'back') for (let i = 0; i < p.t.length; i += 4) add(p.t.slice(i, i + 4).map((w, j) => stand(w, info.get(w.id)).replace('style="', `style="left:${6 + j % 2 * 100}mm;top:${5 + (j >> 1) * 144}mm;`)).join(''), 'cards');
    try { await document.fonts.ready; await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); } catch (e) {} fitText(box); fit(); if (me !== run) return;
    const paper = p.bs + p.ts; g('state').textContent = `ใช้กระดาษ A4 ${paper} แผ่น${p.bs ? (side === 'both' ? '  การ์ดใส่ถุงพิมพ์ 2 หน้า พลิกด้านยาว' : side === 'front' ? '  นี่คือด้านหน้า' : '  นี่คือด้านหลัง ใส่กระดาษแผ่นเดิมกลับด้าน') : ''}  ตั้งพิมพ์ที่ขนาดจริง 100%`; g('print').disabled = !box.children.length; if (!box.children.length) g('state').textContent = 'ป้ายตั้งพิมพ์หน้าเดียว ไม่มีด้านหลัง';
    toggles(uniq);
  }
  // ให้ครูเปลี่ยนได้ว่าชิ้นไหนเด็กเขียนเอง
  function toggles(l) { const b = g('cdOwn'); b.replaceChildren(...l.map(w => { const q = info.get(w.id), c = mk('button', '', `${w.title} ${first(w.name)}: ${mine(w, q) ? 'เขียนเอง' : 'แก้จากต้นแบบ'}`); c.type = 'button'; c.setAttribute('aria-pressed', mine(w, q)); c.disabled = !q.o; c.title = q.o ? 'กดเพื่อสลับ' : 'ไม่พบต้นแบบในเว็บ'; c.onclick = () => { own.set(w.id, !mine(w, q)); draw(); }; return c; })); b.parentElement.hidden = !l.length; }

  function show(all, none, me) {
    g('cdBack').hidden = !sheet; g('cdGo').hidden = sheet; g('cdAll').hidden = g('cdNone').hidden = sheet; g('cdOwn').parentElement.hidden = true; g('cdExpo').hidden = true; g('print').hidden = !sheet; g('pick').hidden = sheet; for (const e of document.querySelectorAll('.z,.w')) e.hidden = sheet;
    if (sheet && !chosen().length) sheet = false; if (sheet) return build(me); if (!all.length) return none('ยังไม่มีผลงานตรงกับที่เลือก'); pickList(all); fetchPics(all, me).then(() => me === run && say());
  }
  function bind() {
    for (const i of ['cdKind', 'cdPin', 'cdCopy', 'cdSide']) { const v = mem.get(localStorage, 'python-card-' + i); if (v && [...g(i).options].some(o => o.value === v)) g(i).value = v; g(i).onchange = () => { mem.set(localStorage, 'python-card-' + i, g(i).value); sheet ? draw() : say(); }; }
    g('cdFill').onchange = () => sheet && draw(); g('cdGo').onclick = () => { sheet = true; draw(); scrollTo(0, 0); }; g('cdBack').onclick = () => { sheet = false; draw(); };
    g('cdAll').onclick = () => { seen.forEach(w => sel.add(w.id)); mark(); }; g('cdNone').onclick = () => { sel.clear(); mark(); };
    g('cdExpo').onclick = async () => { const l = chosen().filter(w => !expo.has(w.id)); g('cdExpo').disabled = true; await fetchPics(l, run); await expoSet(l, true); g('cdExpo').disabled = false; say(); };
  }
  return {show, bind, reset() { info.clear(); libs.clear(); sheet = false; }, edits, origin};
})();
