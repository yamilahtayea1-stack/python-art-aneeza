// ปุ่ม "อธิบายโค้ด" อ่านโค้ดที่อยู่ในช่องตอนนั้น แล้วอธิบายเป็นภาษาง่าย วาดให้ดูทีละขั้น และมีคำถามชวนทาย
(() => {
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k.flat().filter(x => x != null)); return e; };

// ==================== อ่านโครงของโค้ด ====================
function cutNote(l) { let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '#') return [l.slice(0, i).trimEnd(), l.slice(i + 1).trim()]; } return [l.trimEnd(), '']; }
function depth(l) { let q = '', d = 0; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; } return d; }
// แยกด้วยจุลภาคชั้นนอกสุด
function split(s, sep = ',') { const out = []; let q = '', d = 0, a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (!d && s.startsWith(sep, i)) { out.push(s.slice(a, i).trim()); a = i + sep.length; i = a - 1; } } const z = s.slice(a).trim(); if (z) out.push(z); return out; }
// ชื่อคำสั่งกับค่าในวงเล็บ เมื่อทั้งข้อความคือการเรียกครั้งเดียว
function call(s) { const m = s.match(/^([A-Za-z_][\w.]*)\(/); if (!m) return null; let d = 0, q = ''; for (let i = m[0].length - 1; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c) && !--d) return i === s.length - 1 ? {f: m[1], a: split(s.slice(m[0].length, i))} : null; } return null; }

function read(src) {
  const raw = src.split('\n'), st = []; let sec = 'start', part = '', lead = '', grp = null;
  for (let i = 0; i < raw.length; i++) {
    const h = raw[i].match(/^# (=====|-{5,}) ?(.*?) ?(?:=====|-{5,})\s*$/);
    if (h) { if (h[1][0] === '=') { sec = /เปลี่ยนตรงนี้/.test(h[2]) ? 'set' : /เตรียมปากกา/.test(h[2]) ? 'pen' : /คำสั่งช่วยวาด/.test(h[2]) ? 'help' : /ป้ายชื่อบนชิ้นงาน/.test(h[2]) ? 'tag' : /ชื่อผู้ออกแบบ/.test(h[2]) ? 'credit' : 'draw'; part = ''; } else part = h[2]; lead = ''; grp = null; continue; }
    if (!raw[i].trim()) { lead = ''; grp = null; continue; }
    const [c, n] = cutNote(raw[i]);
    if (!c.trim()) { lead = n; if (!/^\s/.test(raw[i])) grp = {t: n, n: 0}; continue; }
    let b = i, t = c.trim(), d = depth(c); while (d > 0 && b + 1 < raw.length) { const x = cutNote(raw[++b])[0]; d += depth(x); t += ' ' + x.trim(); }
    { const ind = raw[i].match(/^\s*/)[0].length; if (grp && !ind) grp.n++; st.push({a: i, b, in: ind, t, n, lead, sec, part, grp}); } lead = ''; i = b;
  }
  if (!st.some(s => s.sec === 'draw')) st.forEach(s => { if (s.sec === 'start' && !/^(import|from) /.test(s.t)) s.sec = 'draw'; });
  st.forEach((s, i) => { s.i = i; s.kids = []; for (let j = i + 1; j < st.length && st[j].in > s.in; j++) s.kids.push(st[j]); let j = i; while (j >= 0 && (st[j].in >= s.in)) j--; s.up = j >= 0 && s.in ? st[j] : null; });
  const C = {raw, st, set: {}, num: {}, let: {}, doc: {}, def: {}};
  for (const s of st) {
    let m = s.t.match(/^def (\w+)\((.*)\):/); if (m) { C.def[m[1]] = s; const x = cutNote(raw[s.b + 1] || ''); C.doc[m[1]] = !x[0].trim() && x[1] || ''; continue; }
    m = s.t.match(/^([A-Za-z_]\w*) = (.+)$/); if (!m) continue;
    (C.let[m[1]] ||= []).push({v: m[2], a: s.a});
    if (s.in) continue;
    if (s.sec === 'set') { const r = s.n.match(/\((-?\d+)-(\d+)\)/), o = s.n.match(/\[(.+)\]$/); C.set[m[1]] = {v: m[2], n: s.n.replace(/ *\(-?\d+-\d+\)/, '').replace(/ *\[.+\]$/, ''), r: r && [+r[1], +r[2]], o: o && o[1].split('|'), a: s.a}; }
    const v = num(C, m[2]); if (v !== null && (s.sec !== 'draw' || !(m[1] in C.num))) C.num[m[1]] = v;
  }
  return C;
}
// คิดเลขอย่างง่าย คืน null ถ้าคิดไม่ได้
function num(C, e) { if (e == null) return null; const s = String(e).replace(/len\((\w+)\)/g, (m, n) => { const l = list(C, n); return l ? l.length : m; }).replace(/[A-Za-z_]\w*/g, n => n in C.num ? `(${C.num[n]})` : n); if (!/^[\d\s+\-*/().]+$/.test(s) || /\/\/|\*\*/.test(s)) return null; try { const v = Function('return ' + s)(); return isFinite(v) ? +(+v).toFixed(2) : null; } catch (x) { return null; } }
function list(C, e) { e = e.trim(); if (/^[A-Za-z_]\w*$/.test(e)) { const L = C.let[e]; return L && L.length === 1 && /^[[(]/.test(L[0].v) ? list(C, L[0].v) : null; } const m = e.match(/^\[(.*)\](?: ?\* ?(\d+))?$/); if (!m || / for .* in /.test(e) || depth('[' + m[1] + ']')) return null; const x = split(m[1]); let d = 0; for (const c of m[1]) { if (c === '[') d++; if (c === ']' && --d < 0) return null; } return m[2] ? Array(+m[2]).fill(x).flat() : x; }

// ==================== แปลเป็นภาษาคน ====================
const swatch = c => `⟦${c}⟧`;
function hexName(h) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (l > .97) return 'สีขาว'; if (l < .13) return 'สีดำ'; if (d < .07) return l > .85 ? 'สีขาวหม่น' : l > .6 ? 'สีเทาอ่อน' : l > .3 ? 'สีเทา' : 'สีเทาเข้ม';
  let u = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; u *= 60; const s = d / (1 - Math.abs(2 * l - 1));
  let n = u < 14 || u >= 346 ? 'แดง' : u < 40 ? 'ส้ม' : u < 66 ? 'เหลือง' : u < 168 ? 'เขียว' : u < 208 ? 'ฟ้า' : u < 252 ? 'น้ำเงิน' : u < 300 ? 'ม่วง' : 'ชมพู'; if (n === 'แดง' && l > .68) n = 'ชมพู'; if ((n === 'ส้ม' || n === 'แดง') && l < .42 && (s < .75 || l < .25)) n = 'น้ำตาล'; if ((n === 'ส้ม' || n === 'เหลือง') && l > .84) return 'สีครีม'; if (n === 'น้ำเงิน' && l > .72) n = 'ฟ้า'; if (n === 'ม่วง' && l > .8) return 'สีม่วงอ่อน';
  return 'สี' + n + (l > .8 ? 'อ่อน' : l < .24 && n !== 'น้ำตาล' ? 'เข้ม' : '');
}
const EN = {red: 'แดง', blue: 'น้ำเงิน', green: 'เขียว', yellow: 'เหลือง', orange: 'ส้ม', purple: 'ม่วง', pink: 'ชมพู', black: 'ดำ', white: 'ขาว', gold: 'ทอง', navy: 'กรมท่า', teal: 'เขียวอมฟ้า', brown: 'น้ำตาล', gray: 'เทา', grey: 'เทา', skyblue: 'ฟ้า', lightblue: 'ฟ้าอ่อน', cyan: 'ฟ้าสด', magenta: 'ชมพูเข้ม', violet: 'ม่วง', crimson: 'แดงเข้ม'};
function color(C, e) {
  if (!e) return ''; e = e.trim(); let m = e.match(/^["'](#[0-9a-fA-F]{6})["']$/); if (m) return hexName(m[1]) + ' ' + swatch(m[1]);
  m = e.match(/^["'](\w+)["']$/); if (m) return 'สี' + (EN[m[1].toLowerCase()] || ' ' + m[1]) + ' ' + swatch(m[1]);
  m = e.match(/^([A-Z][A-Z0-9]*)$/); if (m && C.set[m[1]]) { const s = C.set[m[1]], h = s.v.match(/#[0-9a-fA-F]{6}/); return (/^สี/.test(s.n) ? s.n : 'สีจาก' + s.n) + (h ? ' ' + swatch(h[0]) : ''); }
  m = e.match(/^([A-Z][A-Z0-9]*)\[(.+)\]$/); if (m && C.set[m[1]]) { const s = C.set[m[1]], L = s.v.match(/#[0-9a-fA-F]{6}/g) || [], k = num(C, m[2]); if (k !== null && L.length && L.at(k)) return hexName(L.at(k)) + ' ' + swatch(L.at(k)); return L.length ? 'หลายสีสลับกัน ' + L.map(swatch).join('') : 'สีที่เตรียมไว้'; }
  if (/^ink\(/.test(e)) { const s = C.set.COLORS, L = s && s.v.match(/#[0-9a-fA-F]{6}/g); return 'หลายสีสลับกัน' + (L ? ' ' + L.map(swatch).join('') : ''); }
  m = e.match(/^(.+) if (.+) else (.+)$/); if (m && !/[([]/.test(m[2].replace(/\([^()]*\)/g, ''))) return `${color(C, m[1])} หรือ ${color(C, m[3])}`;
  if (/^mix\(|^tint\(|^blend\(/.test(e)) return 'สีที่ผสมจากสองสี';
  m = e.match(/^([a-z_]\w*)$/); if (m && C.let[m[1]]) { const L = C.let[m[1]]; if (L.length === 1 && /^["']#/.test(L[0].v)) return color(C, L[0].v); }
  return 'สีที่เตรียมไว้';
}
const SH = {pill: 'แถบมุมมน', box: 'สี่เหลี่ยม', petal: 'รูปกลีบ', heart: 'รูปหัวใจ', arc: 'ส่วนโค้ง', form: 'ทรงของชิ้นงาน', outline: 'ทรงของแผ่น', bend: 'เส้นโค้ง', tag: 'ทรงของชิ้นงาน', khatim: 'ดาวแปดแฉก', arch: 'ทรงโค้งยอดแหลม', polygon: 'รูปเหลี่ยมด้านเท่า', hexagon: 'หกเหลี่ยม', rect: 'สี่เหลี่ยม', ribbon: 'รูปริบบิ้น', moon: 'พระจันทร์เสี้ยว', orbit: 'วงรีเอียง', slice: 'รูปชิ้น', edge: 'เส้นโค้ง', crown: 'รูปมงกุฎ', pear: 'รูปลูกแพร์', gate: 'ซุ้มยอดแหลม', cap: 'รูปหมวก', rope: 'เส้นเชือก', shape: 'รูปทรง'};
function shape(C, e, at = 1e9, deep = 0) {
  if (!e || deep > 4) return 'รูป'; e = e.trim(); const plus = split(e, ' + '); if (plus.length > 1) { const a = shape(C, plus[0], at, deep + 1); return a; }
  const c = call(e);
  if (c) {
    if (c.f === 'oval') return c.a[2] === c.a[3] ? 'วงกลม' : 'วงรี'; if (c.f === 'star') { const n = num(C, c.a[4]), r1 = num(C, c.a[2]), r2 = num(C, c.a[3]); return n === null ? 'รูปแฉก' : n > 9 || r1 && r2 && r2 / r1 > .84 ? 'รูปขอบหยัก' : `ดาว ${n} แฉก`; }
    if (c.f === 'turn' || c.f === 'list') return shape(C, c.a[0], at, deep + 1); if (SH[c.f]) return SH[c.f]; return 'รูป';
  }
  let m = e.match(/^(\w+)(?:\[.*\])?$/); if (m) { const L = (C.let[m[1]] || []).filter(x => x.a < at); return L.length ? shape(C, L.at(-1).v, L.at(-1).a, deep + 1) : 'รูปที่เตรียมไว้'; }
  m = e.match(/^(.*\))\[.*\]$/); if (m) return shape(C, m[1], at, deep + 1);
  if (e[0] === '[') { if (/ for .* in /.test(e)) return / at\(/.test(' ' + e.slice(1)) && !/sin|cos/.test(e) ? 'ส่วนโค้ง' : 'เส้นโค้งที่คำนวณทีละจุด'; const L = list(C, e); if (L) return L.length === 2 ? 'เส้นตรง' : L.length === 3 ? 'สามเหลี่ยม' : L.length === 4 ? 'สี่เหลี่ยม' : L.length === 1 ? shape(C, L[0], at, deep + 1) : `รูป ${L.length} มุม`; }
  return 'รูป';
}
function words(C, e) {
  e = (e || '').trim(); let m = e.match(/^"([^"]*)"$|^'([^']*)'$/); if (m) m[1] ??= m[2]; else if (m = e.match(/^"([^"]{3,})" \+/)) m[1] = m[1].trim() + ' …'; if (m) return m[1] ? `คำว่า “${m[1].length > 26 ? m[1].slice(0, 25) + '…' : m[1]}”` : 'ข้อความ';
  m = e.match(/^([A-Z][A-Z0-9]*)$/); if (m && C.set[m[1]]) { const s = C.set[m[1]], v = s.v.replace(/^["']|["']$/g, ''), n = s.n.replace(/ ?\(.*?\)/g, '').trim(); return `${/^(โรงเรียน|ห้อง|วิชา)/.test(n) ? 'ชื่อ' : ''}${n}${v ? ` “${v.length > 22 ? v.slice(0, 21) + '…' : v}”` : ''}`; }
  if (/str\(/.test(e)) return 'ตัวเลขหรือข้อความที่คำนวณไว้'; return 'ข้อความ';
}
const place = (C, x, y) => { const a = num(C, x), b = num(C, y); return a !== null && b !== null ? (a === 0 && b === 0 ? 'ตรงกลางภาพ คือจุด (0, 0)' : `ที่จุด (${a}, ${b})`) : ''; };
const W = {
  fill: (C, a, at) => { const s = shape(C, a[0], at).replace(/^เส้นโค้งที่คำนวณทีละจุด$|^ส่วนโค้ง$|^เส้นโค้ง$/, 'รูปโค้ง').replace(/^เส้นตรง$/, 'แถบ'), c = color(C, a[1]); if (s === 'สี่เหลี่ยม' && /^สีพื้น/.test(c)) return 'ปูพื้นด้วย' + c; return `ระบาย${s === 'รูป' || s === 'รูปที่เตรียมไว้' ? 'รูป' : s}ด้วย${c}`; }, paint: (C, a, at) => W.fill(C, a, at), poly: (C, a, at) => W.fill(C, a, at),
  line: (C, a, at) => { const s = shape(C, a[0], at); return `ลากเส้น${/^เส้น/.test(s) ? s.slice(4) || 'ต่อจุด' : 'รอบ' + s}ด้วย${color(C, a[1])}`.replace('ลากเส้นรอบส่วนโค้ง', 'ลากเส้นโค้ง').replace('ลากเส้นรอบรูปด้วย', 'ลากเส้นด้วย').replace('ลากเส้นรอบรูปที่เตรียมไว้', 'ลากเส้นตามจุดที่เตรียมไว้'); }, stroke: (C, a, at) => W.line(C, a, at), closed: (C, a, at) => W.line(C, a, at), pen: (C, a, at) => W.line(C, a, at), ink: (C, a, at) => W.line(C, a, at),
  ring: (C, a, at) => a.length > 3 ? `วาดวงกลมด้วย${color(C, a[3])}` : W.line(C, a, at),
  glow: (C, a, at) => `วาด${shape(C, a[0], at)} มีขอบด้วย${color(C, a[1])}`, dot: (C, a) => `วาดวงกลมด้วย${color(C, a[3])}`, spot: (C, a) => a.length === 4 ? `วาดวงกลมด้วย${color(C, a[3])}` : 'วาดลายเล็ก',
  blob: (C, a) => `ระบาย${a[2] === a[3] ? 'วงกลม' : 'วงรี'}ด้วย${color(C, a[4])}`, text: (C, a) => `เขียน${words(C, a[2])}`, word: (C, a) => `เขียน${words(C, a[2])}`,
  hero: 'วาดตัวการ์ตูน', motif: 'วาดลายเล็กตกแต่งพื้น', pose: 'บอกว่าจะวาดตัวการ์ตูนตรงไหน และใหญ่แค่ไหน', face: 'วาดตา แก้ม และปาก', trim: 'ลากเส้นกรอบ แล้วลบส่วนที่เกินรอยตัด', show: 'วางลายลงในกรอบ โดยย่อขยายให้พอดีเอง', cut: 'วาดขอบขาวและเส้นสำหรับตัด', base: 'วาดขอบขาวรอบตัวและเส้นสำหรับตัด', finish: 'ตัดส่วนที่ล้นออก และลากเส้นสำหรับตัด', say: 'เขียนคำคมกับชื่อผู้ออกแบบด้านหลัง', hole: 'เจาะรูร้อยห่วง', slot: 'เว้นช่องสำหรับใส่รูป', hoop: 'วาดวงแหวนเป็นกรอบ เว้นตรงกลางไว้ให้เห็นรูป', label: 'วาดป้ายชื่อ', paw: 'วาดรอยเท้าแมว',
  side: (C, a) => `เริ่มวาด${/REAR/.test(a[0]) ? 'ด้านหลัง' : 'ด้านหน้า'} ปูพื้นด้วย${color(C, a[1])}`, scene: 'วาดลายพื้นหลังรอบกรอบ', contact: 'เขียนข้อมูลติดต่อ ช่องที่ว่างจะข้ามไป', slot: 'เว้นช่องไว้ใส่รูปของเรา', profile: 'เขียนชื่อเล่น ชื่อเต็ม ชั้น โรงเรียน และความฝัน', score: 'วาดดาว 5 ดวง ระบายตามคะแนนทักษะ', qr: 'วาดคิวอาร์โค้ดเปิดหน้านิทรรศการ', back: 'เขียนคติ ทักษะ ข้อมูลติดต่อ และคิวอาร์โค้ด', paw: 'วาดรอยเท้าแมว', stand: 'วาดตัวละครที่ตั้งขึ้นได้เมื่อพับ', pop: 'วาดกล่องที่เด้งขึ้นมาเมื่อเปิดการ์ด', guides: 'วาดเส้นตัดและเส้นพับ', band: 'วาดแถบรอบวง', pattern: 'วาดลายรอบวง', frame: 'วาดกรอบโลหะไล่สี',
  kru_head: 'วาดศีรษะครูอานีซา มีฮิญาบ ตา แก้ม และปาก', kru_bust: 'วาดครูอานีซาครึ่งตัว', kru_body: 'วาดครูอานีซาเต็มตัว', kru_arm: 'วาดแขนเสื้อลายสก็อต', kru_palm: 'วาดฝ่ามือ', kru_pad: 'วาดแท็บเล็ต',
  cloud: 'วาดเมฆ', shift: 'เลื่อนและย่อขยายส่วนที่จะวาดต่อไป', branch: 'วาดกิ่งไม้กับใบ', info: 'เขียนชื่อทรง พื้นที่ผิว และปริมาตร', net: 'วาดรูปคลี่ขนาดจริง', head: 'เขียนชื่อเกมและกติกา', balloon: 'วาดลูกโป่ง', thread: 'ลากเส้นตรงหลายเส้นจนเห็นเป็นเส้นโค้ง', daisy: 'วาดดอกเดซี่', flower: 'วาดดอกไม้', spin: 'วาดวงลายที่หมุนรอบจุดกลาง', firework: 'วาดพลุ', bloom: 'วาดดอกไม้', dash: 'ลากเส้นประ', hill: 'วาดเนินเขา', pine: 'วาดต้นสน', palm: 'วาดใบปาล์ม', big: 'วาดใบไม้ใหญ่', tier: 'วาดชั้นเค้ก', wave: 'วาดคลื่น', zigzag: 'วาดเส้นซิกแซก', bingo: 'จัดตารางบิงโก', crown: 'วาดแถบมงกุฎ', garland: 'วาดแถบดอกไม้', cloth: 'วาดลายผ้าทอ', board: 'วาดเส้นลายวงจร', rect: 'วาดสี่เหลี่ยม', extra: 'วาดส่วนตกแต่ง', owl: 'วาดนกฮูก', wing: 'วาดปีก', ray: 'วาดแสงรัศมี', citrus: 'วาดผลส้ม', sign: 'วาดป้าย', ear: 'วาดหู', body: 'วาดตัว', bubble: 'วาดกรอบคำพูด', hat: 'วาดหมวก', flap: 'วาดแถบทากาว', snow: 'วาดเกล็ดหิมะ', turn: 'วาดรูปที่หมุนรอบจุดเดียวกัน', rose: 'วาดลายกุหลาบเรขาคณิต', toys: 'วาดรูปทรงรอบขอบ', sea: 'วาดทะเล', seeds: 'วาดเมล็ดทานตะวัน', tiles: 'วาดกระเบื้องดาวแปดแฉก', gem: 'วาดลายสามเหลี่ยมคริสตัล', grid: 'วาดตารางกระเบื้อง', sky: 'วาดท้องฟ้า', moon: 'วาดพระจันทร์เสี้ยว', land: 'วาดพื้นดิน', paper: 'วาดกระดาษกราฟ', plot: 'วาดกราฟตามสูตร', crack: 'วาดรอยแตกแบบผ้าบาติก', badge: 'วาดตราวงกลม', tower: 'วาดหอคอย', dome: 'วาดโดม', stem: 'วาดก้านดอกไม้', fan: 'วาดลายพัด', tulip: 'วาดดอกทิวลิป', pill: 'วาดแท่งปลายมน', shape: 'ระบายรูปปิด', oval: 'วาดวงรี', credit: 'เขียนชื่อผู้ออกแบบ', name_tag: 'ติดป้ายชื่อผู้ออกแบบ', decorate: 'ตกแต่งหน้าของทรง', star: 'วาดดาว', petal: 'วาดกลีบ', box: 'วาดสี่เหลี่ยม', khatim: 'วาดดาวแปดแฉก',
  print: (C, a) => 'พิมพ์ข้อความออกมาให้ดู'
};
const PY = {forward: a => `เดินหน้า ${a[0]} หน่วย`, backward: a => `ถอยหลัง ${a[0]} หน่วย`, left: a => `หันซ้าย ${a[0]} องศา`, right: a => `หันขวา ${a[0]} องศา`, circle: a => a[1] ? `วาดส่วนโค้ง รัศมี ${a[0]} กาง ${a[1]} องศา` : `วาดวงกลม รัศมี ${a[0]}`, goto: a => `ไปที่จุด (${a.slice(0, 2).join(', ')})`, setx: a => `เลื่อนไปที่ x = ${a[0]}`, sety: a => `เลื่อนไปที่ y = ${a[0]}`, setheading: a => `หันไปทาง ${a[0]} องศา`, home: () => 'กลับไปจุดเริ่มต้นกลางภาพ', penup: () => 'ยกปากกา เดินแล้วไม่มีเส้น', pendown: () => 'วางปากกา เดินแล้วมีเส้น', pensize: a => `ตั้งเส้นให้หนา ${a[0]}`, color: (a, C) => a[1] ? `ตั้งสีเส้นเป็น${color(C, a[0])} และสีระบายเป็น${color(C, a[1])}` : `ตั้งสีเป็น${color(C, a[0])}`, pencolor: (a, C) => `ตั้งสีเส้นเป็น${color(C, a[0])}`, fillcolor: (a, C) => `ตั้งสีระบายเป็น${color(C, a[0])}`, begin_fill: () => 'เริ่มจำรูปที่จะระบายสี', end_fill: () => 'ระบายสีรูปที่จำไว้ให้เต็ม', dot: (a, C) => `แต้มจุดกลม ขนาด ${a[0]}${a[1] ? ' ' + color(C, a[1]) : ''}`, write: (a, C) => `เขียน${words(C, a[0])}`, speed: () => 'ตั้งความเร็วของเต่า', hideturtle: () => 'ซ่อนรูปเต่า จะได้เห็นแต่ลาย', showturtle: () => 'แสดงรูปเต่า', shape: () => 'เลือกรูปร่างของเต่า', bgcolor: (a, C) => `ตั้งสีพื้นหลังเป็น${color(C, a[0])}`, tracer: () => 'วาดให้เสร็จทีเดียว ไม่ต้องรอเต่าเดิน', update: () => 'แสดงภาพที่วาดไว้', done: () => 'จบการวาด', mainloop: () => 'จบการวาด', exitonclick: () => 'จบการวาด', setup: () => 'ตั้งขนาดหน้าต่าง', title: () => 'ตั้งชื่อหน้าต่าง', stamp: () => 'ประทับรูปเต่าไว้ตรงนี้', clear: () => 'ลบลายที่วาด', colormode: () => 'เลือกวิธีบอกสีด้วยตัวเลข', seed: () => 'กำหนดเลขสุ่มให้ได้ผลเหมือนเดิมทุกครั้งที่รัน', shuffle: () => 'สลับลำดับในรายการแบบสุ่ม', append: a => 'เพิ่มของชิ้นใหม่ลงในรายการ', sort: () => 'เรียงลำดับในรายการ', add: () => 'จดไว้ในรายการ', listen: () => 'รอรับปุ่มกด', sleep: () => 'หยุดพักครู่หนึ่ง', call: () => 'ตั้งขนาดตัวอักษรให้เท่ากับบนเว็บ', remove: () => 'เอาของออกจากรายการ', pop: () => 'หยิบของออกจากรายการ', extend: () => 'เพิ่มของหลายชิ้นลงในรายการ', setworldcoordinates: () => 'กำหนดช่วงของแกน x และแกน y'};
Object.assign(PY, {fd: PY.forward, bk: PY.backward, back: PY.backward, lt: PY.left, rt: PY.right, pu: PY.penup, up: PY.penup, pd: PY.pendown, down: PY.pendown, setpos: PY.goto, setposition: PY.goto, seth: PY.setheading, width: PY.pensize, ht: PY.hideturtle, st: PY.showturtle});
function act(C, s) { // ประโยคสั้นของคำสั่งหนึ่งบรรทัด
  const many = split(s.t, ';'); if (many.length > 1) return many.map(t => act(C, {...s, t})).filter(x => x && !/^(ยก|วาง)ปากกา/.test(x)).slice(0, 3).join(' แล้ว');
  const c = call(s.t.replace(/^\w+ = (?=net\()/, '')); if (!c) return ''; const f = c.f, own = C.def[f];
  if (f === 'motif' && own && C.doc.motif) return 'วาดลาย: ' + C.doc.motif;
  if (own || !f.includes('.')) { const w = W[f]; if (w && (own || f === 'print')) return typeof w === 'string' ? w : w(C, c.a, s.a); }
  if (own) return C.doc[f] && !/=|\(/.test(C.doc[f]) ? 'วาด' + C.doc[f].replace(/^(วาด|ลาก)/, '') : `ใช้คำสั่ง ${f} ที่สร้างไว้ด้านบน`;
  const p = PY[f.split('.').at(-1)]; return p ? p(c.a, C) : '';
}
function rounds(C, s) {
  const m = s.t.match(/^for (.+?) in (.+):$/); if (!m) return null; const v = m[1], e = m[2], c = call(e); let n = null, how = '', vals = [];
  if (c && c.f === 'range') { const a = c.a.map(x => num(C, x)); if (a.every(x => x !== null)) { const [p, q, k] = a.length === 1 ? [0, a[0], 1] : [a[0], a[1], a[2] || 1]; n = Math.max(0, Math.ceil((q - p) / k)); vals = [0, 1, 2].map(i => +(p + i * k).toFixed(2)); if (n > 1) how = n < 4 ? `${v} เป็น ${Array.from({length: n}, (_, i) => +(p + i * k).toFixed(2)).join(', ')}` : `${v} เป็น ${p}, ${+(p + k).toFixed(2)}, ${+(p + 2 * k).toFixed(2)} ไปจนถึง ${+(p + (n - 1) * k).toFixed(2)}`; } }
  else { const L = list(C, c && c.f === 'enumerate' ? c.a[0] : e); if (L) { n = L.length; if (/^-?[\d.]+$/.test(L[0])) vals = L.slice(0, 3); if (/^-?[\d.]+$/.test(L[0])) how = `${v} เป็น ${L.slice(0, 6).join(', ')}${L.length > 6 ? ' ไปเรื่อย ๆ' : ''}`; else how = c ? 'หยิบของในรายการมาใช้ทีละอย่าง พร้อมเลขลำดับ' : 'หยิบของในรายการมาใช้ทีละอย่าง'; if (L.join() === '-1,1' || L.join() === '1,-1') how = `รอบหนึ่ง ${v} = ${L[0]} อีกรอบ ${v} = ${L[1]} จึงได้ของข้างซ้ายและข้างขวา`; } }
  return {v, n, how, e, vals};
}
function when(C, e) {
  for (const [k, w] of [[' or ', ' หรือ '], [' and ', ' และ ']]) { const L = split(e, k); if (L.length > 1 && !/^DESIGNER/.test(e)) return L.map(x => when(C, x)).join(w); } if (/^\(.*\)$/.test(e) && depth(e.slice(1, -1)) === 0 && !/^\([^()]*\) %/.test(e) && !/^\([^()]*, /.test(e)) { let d = 0, ok = 1; for (let i = 0; i < e.length - 1; i++) { if (e[i] === '(') d++; if (e[i] === ')') d--; if (!d) ok = 0; } if (ok) return when(C, e.slice(1, -1)); }
  let m; const nm = x => C.set[x] ? C.set[x].n : x;
  if (m = e.match(/^\(?(.+?)\)? % 2 == 0$/)) return `${m[1].replace(/[()]/g, '')} เป็นเลขคู่`; if (m = e.match(/^\(?(.+?)\)? % 2(?: == 1)?$/)) return `${m[1].replace(/[()]/g, '')} เป็นเลขคี่`; if (m = e.match(/^\(?([^()]+?)\)? % (\d+) == 0$/)) return `${m[1]} หารด้วย ${m[2]} ลงตัว`; if (m = e.match(/^\(?([^()]+?)\)? % (\d+)$/)) return `${m[1]} หารด้วย ${m[2]} ไม่ลงตัว`;
  if (m = e.match(/^([A-Z][A-Z0-9]*) (==|!=) (\d+)$/)) { const s = C.set[m[1]], o = s && s.o && s.o.find(x => x.startsWith(m[3] + ' ')); return `${nm(m[1])} ${m[2] === '==' ? 'คือ' : 'ไม่ใช่'}${o ? ' “' + o.replace(/^\d+ /, '') + '”' : ' ' + m[3]}`; }
  if (/^[A-Z][A-Z0-9]*$/.test(e) && C.set[e]) return C.set[e].v[0] === '"' ? `มีข้อความในช่อง “${C.set[e].n.replace(/ ?\(.*\)/, '')}”` : `เปิดใช้ “${C.set[e].n}”`;
  if (/^DESIGNER and TAG > 0$/.test(e)) return 'มีชื่อผู้ออกแบบ และเลือกแบบป้ายแล้ว'; if (/^DESIGNER and TAG == 0$/.test(e)) return 'มีชื่อผู้ออกแบบ และไม่ได้เลือกป้าย'; if (m = e.match(/^random\.random\(\) < ([\d.]+)$/)) return `สุ่มได้ (โอกาส ${Math.round(m[1] * 100)}%)`;
  if (m = e.match(/^(\w+) (==|!=|<|>|<=|>=) (-?[\w."]+)$/)) return `${m[1]} ${{'==': 'เท่ากับ', '!=': 'ไม่เท่ากับ', '<': 'น้อยกว่า', '>': 'มากกว่า', '<=': 'ไม่เกิน', '>=': 'ตั้งแต่'}[m[2]]} ${m[3]}${m[2] === '>=' ? ' ขึ้นไป' : ''}`;
  if (m = e.match(/^(-?[\w.]+) (<=|<) (\w+) (<=|<) (-?[\w.]+)$/)) return `${m[3]} อยู่ระหว่าง ${m[1]} ถึง ${m[5]}`; if (m = e.match(/^(.+?) not in (.+)$/)) return `${m[1]} ยังไม่อยู่ใน ${m[2]}`; if (m = e.match(/^(.+?) in (.+)$/)) return `${m[1]} อยู่ใน ${m[2]}`; if (m = e.match(/^not (\w+)$/)) return `${m[1]} ว่างหรือเป็นเท็จ`; if (m = e.match(/^([^<>=!]+?) (==|!=|<=|>=|<|>) ([^<>=!]+)$/)) return `${m[1].replace(/abs\(([^()]+)\)/g, 'ระยะของ $1 จากศูนย์').replace(/math\.hypot\([^()]*(?:\([^()]*\))?[^()]*\)/, 'ระยะห่างจากจุดกลาง')} ${{'==': 'เท่ากับ', '!=': 'ไม่เท่ากับ', '<': 'น้อยกว่า', '>': 'มากกว่า', '<=': 'ไม่เกิน', '>=': 'ไม่น้อยกว่า'}[m[2]]} ${m[3]}`; if (/^\w+$/.test(e)) return `${e} มีค่าอยู่`; return 'เงื่อนไขนี้เป็นจริง';
}
// แทนค่ารอบแรกกับรอบสองให้เห็นตัวเลขจริง
function first2(C, s, e) {
  const L = []; let up = s; while (up = up.up) { const c = up.t.match(/^for (\w+) in (.+):$/); if (c) { const k = call(c[2]), a = k && k.f === 'range' ? k.a.map(x => num(C, x)) : null, q = a ? (a.length === 1 ? [0, 1] : [a[0], a[0] + (a[2] || 1)]) : (list(C, c[2]) || []).slice(0, 2).map(x => num(C, x)); if (q.length === 2 && q.every(x => x !== null)) L.push([c[1], q]); } }
  const u = L.filter(l => new RegExp(`\\b${l[0]}\\b`).test(e)); if (u.length !== 1) return ''; const [v, q] = u[0], r = q.map(x => num({...C, num: {...C.num, [v]: x}}, e.replace(new RegExp(`\\b${v}\\b`, 'g'), `(${x})`))); return r.every(x => x !== null) ? `รอบแรก ${v} = ${q[0]} ได้ ${r[0]} รอบที่สอง ${v} = ${q[1]} ได้ ${r[1]}` : '';
}
// ของเล็ก ๆ ในบรรทัด ที่ช่วยให้เข้าใจคณิต
function hints(C, s) {
  const out = [], t = s.t; let m, up = s; const loops = []; while (up = up.up) { const r = rounds(C, up); if (r) loops.push(r); }
  const add = x => { if (!out.includes(x) && out.length < 3) out.push(x); };
  if (m = t.match(/\b([a-z])\w* \* 360 \/ ([A-Za-z_]\w*|\d+)/)) { const n = num(C, m[2]); if (n) add(`360 ÷ ${n} = ${+(360 / n).toFixed(1)} แต่ละรอบจึงหมุนไปอีก ${+(360 / n).toFixed(1)} องศา`); }
  else if (m = t.match(/\b([a-z]) \* ([\d.]+)(?=[,) +])/)) { const l = loops.find(l => l.v === m[1]); if (l && l.n > 2 && Math.abs(l.n * m[2] - 360) < .5 && /at\(|petal\(|cos|sin|turn/.test(t)) add(`หมุนรอบละ ${m[2]} องศา ทำ ${l.n} รอบ รวมเป็น 360 องศาครบวง`); }
  if (/137\.5/.test(t)) add('137.5 องศาคือมุมทอง เมล็ดทานตะวันจริงก็เรียงด้วยมุมนี้');
  if (loops.some(l => l.v === 's' && l.n === 2 && /-1/.test(l.e)) && /\bs \*/.test(t)) add('คูณด้วย s ทำให้ได้ภาพซ้ายและขวาเหมือนส่องกระจก');
  if (/% 2\b/.test(t) && /\bif\b/.test(t) && !/^(if|elif)/.test(t)) add('% 2 ดูว่าเป็นเลขคู่หรือเลขคี่ ใช้สลับสองแบบ'); if ((m = t.match(/% len\((\w+)\)/))) add('% ทำให้วนกลับมาใช้สีแรก เมื่อใช้ครบทุกสีแล้ว');
  if (/math\.sin\((?!math)/.test(t) && !/radians/.test(t)) add('math.sin ทำให้ค่าขึ้นลงสลับกันเป็นลูกคลื่น');
  const c = call(t); if (c) { const f = c.f, a = c.a; let p = ''; if (['dot', 'blob', 'text', 'word', 'hero', 'motif'].includes(f) && C.def[f]) p = place(C, a[0], a[1]); if (f === 'fill' || f === 'line' || f === 'poly') { const q = call(a[0] || ''); if (q && ['oval', 'pill', 'star', 'petal', 'heart', 'box'].includes(q.f)) p = place(C, q.a[0], q.a[1]); } if (p) add('อยู่' + p); if (f === 'dot' && num(C, a[2])) add(`รัศมี ${num(C, a[2])} หน่วย`); if (/^(FRONT|REAR)$/.test(a[0] || '') && f !== 'side') add(`${a[0]} คือจุดกลางของ${a[0] === 'FRONT' ? 'แผ่นหน้า' : 'แผ่นหลัง'}`); if (/^(line|stroke|pen)$/.test(f) && num(C, a[2])) add(`เส้นหนา ${num(C, a[2])}`); }
  return out;
}
function tell(C, s) { // คำอธิบายหนึ่งบรรทัด
  const t = s.t; let m; const done = (a, ...b) => [a, ...b.filter(Boolean), ...hints(C, s)].slice(0, 4);
  if (s.sec === 'set' && !s.in && (m = t.match(/^(\w+) = /)) && C.set[m[1]]) { const x = C.set[m[1]], v = x.v, h = v.match(/#[0-9a-fA-F]{6}/g); const isT = v[0] === '"' && !h; return [`${m[1]} คือ${/^(สี|ชื่อ|ข้อความ|จำนวน|ขนาด|ความ|มุม)/.test(x.n) ? '' : ' '}${x.n}`, h ? `ตอนนี้ใช้ ${h.map(swatch).join('')} เปลี่ยนเป็นสีที่ชอบได้` : x.o ? `ตอนนี้เลือก “${(x.o.find(o => o.startsWith(v + ' ')) || v).replace(/^\d+ /, '')}” เปลี่ยนเลขเพื่อเลือกแบบอื่น` : x.r ? `ตอนนี้เป็น ${v} เปลี่ยนได้ตั้งแต่ ${x.r[0]} ถึง ${x.r[1]}` : isT ? `ตอนนี้เป็น “${v.slice(1, -1)}” พิมพ์คำใหม่ในเครื่องหมายคำพูดได้` : `ตอนนี้เป็น ${v}`]; }
  if (m = t.match(/^import (.+)|^from (\w+) import/)) { const k = (m[1] || m[2]).split(/[ ,]/)[0]; return ['เรียกเครื่องมือ ' + k + ' มาใช้ ' + ({turtle: 'สำหรับวาดภาพ', math: 'สำหรับคิดเลข เช่น มุมและรากที่สอง', random: 'สำหรับสุ่ม', calendar: 'สำหรับดูปฏิทิน', colorsys: 'สำหรับผสมสี', time: 'สำหรับจับเวลา'}[k] || '')]; }
  const r = rounds(C, s); if (r) return done(r.n !== null ? `ทำบรรทัดที่เยื้องเข้าไปด้านล่างซ้ำ ${r.n} รอบ` : 'ทำบรรทัดที่เยื้องเข้าไปด้านล่างซ้ำ จนครบทุกอย่างในรายการ', r.how);
  if (m = t.match(/^while (.+):$/)) return done(m[1] === 'True' ? 'ทำซ้ำไปเรื่อย ๆ จนกว่าจะเจอคำว่า break' : 'ทำซ้ำไปเรื่อย ๆ ตราบใดที่เงื่อนไขยังเป็นจริง');
  if (m = t.match(/^if (.+):$/)) return done('ถ้า ' + when(C, m[1]) + ' ให้ทำบรรทัดที่เยื้องเข้าไป'); if (m = t.match(/^elif (.+):$/)) return done('ถ้าข้อก่อนหน้าไม่ใช่ แต่ ' + when(C, m[1]) + ' ให้ทำบรรทัดที่เยื้องเข้าไป'); if (/^else:/.test(t)) return ['ถ้าไม่ใช่ข้อด้านบน ให้ทำบรรทัดที่เยื้องเข้าไปแทน'];
  if (m = t.match(/^def (\w+)\((.*)\):/)) { const d = C.doc[m[1]], w = W[m[1]]; return [`สร้างคำสั่งใหม่ชื่อ ${m[1]}${typeof w === 'string' ? ' ไว้' + w : ''}`, d && !/[=/]/.test(d) && typeof w !== 'string' ? d : '', m[2] ? `ในวงเล็บคือค่าที่ต้องบอกตอนเรียกใช้ คือ ${m[2].replace(/=[^,]+/g, '')}` : 'เรียกใช้ได้เลย ไม่ต้องบอกค่าอะไร'].filter(Boolean); }
  if (/^return\b/.test(t)) return done('ส่งผลที่ได้กลับไปให้บรรทัดที่เรียกใช้'); if (t === 'break') return ['หยุดทำซ้ำทันที']; if (t === 'continue') return ['ข้ามไปทำรอบถัดไป']; if (/^global /.test(t)) return ['บอกว่าใช้ค่าเดียวกับด้านนอก']; if (t === 'pass') return ['ไม่ต้องทำอะไร'];
  const c = split(t, ';').length < 2 && call(t); if (c) { const w = act(C, s); if (w) return done(w); return done(`เรียกใช้คำสั่ง ${c.f}`); }
  if (/^half\[\d\] =/.test(t)) return ['ย้ายไปวาดอีกครึ่งหนึ่งของกระดาษ']; if (m = t.match(/^halo\[0\] = (.+)/)) return [m[1] === '0' ? 'ปิดโหมดขอบขาว เริ่มวาดตัวจริง' : 'เปิดโหมดขอบขาว วาดตัวให้พองออกก่อน จะได้เป็นขอบรอบตัว'];
  if (m = t.match(/^([\w[\], .]+?) ([+\-*/])= (.+)$/)) return done(`${{'+': 'เพิ่ม', '-': 'ลด', '*': 'คูณ', '/': 'หาร'}[m[2]]}ค่าของ ${m[1]} ${{'+': 'ขึ้นอีก', '-': 'ลง', '*': 'ด้วย', '/': 'ด้วย'}[m[2]]} ${m[3]}`);
  if (m = t.match(/^([A-Za-z_][\w[\], ()]*?) = (.+)$/)) {
    const n = m[1], e = m[2], names = split(n).join(' และ '), k = call(e); let v;
    if (new RegExp(`^${n.replace(/[[\]()]/g, '\\$&')} [+]`).test(e)) return done(/^\w+ \+ \[/.test(e) || /\bfaces|\btabs/.test(n) ? `เพิ่มของลงใน ${n}` : `เพิ่มค่าของ ${n} ขึ้นอีก`);
    if (k && k.f === 'at') return done(`หาจุดที่ห่างจาก (${k.a[0]}, ${k.a[1]}) เป็นระยะ ${k.a[2]} ในทิศ ${k.a[3]} แล้วจำไว้ในชื่อ ${names}`);
    if (k && (k.f === 'oval' || k.f === 'star' || SH[k.f]) && C.def[k.f]) return done(`เตรียม${shape(C, e)}ไว้ในชื่อ ${names} บรรทัดนี้ยังไม่วาด`);
    if (/random\./.test(e)) return done(`สุ่มค่าแล้วจำไว้ในชื่อ ${names}`); if (k && /Turtle$|^Pen$/.test(k.f)) return [`สร้างเต่าสำหรับวาด ตั้งชื่อว่า ${n}`]; if (k && /Screen$/.test(k.f)) return [`เรียกหน้าจอวาดภาพมาใช้ ตั้งชื่อว่า ${n}`];
    if (/^[A-Z]/.test(n) && s.n) return done(`${n} คือ${s.n}`); if ((v = num(C, e)) !== null) return done(/^-?[\d.]+$/.test(e) ? `ให้ ${n} มีค่า ${e}` : `คิดเลข ${e} ได้ ${v} แล้วจำไว้ในชื่อ ${n}`);
    if (/ if .+ else /.test(e)) return done(`เลือกค่าให้ ${names} ตามเงื่อนไขในบรรทัด`); const L = list(C, e); if (L) return done(L.length ? `จำรายการ ${L.length} อย่างไว้ในชื่อ ${n}` : `เตรียมรายการว่างชื่อ ${n} ไว้เก็บของ`); if (/^["']/.test(e)) return done(/^["']#/.test(e) ? `ให้ ${n} เป็น${color(C, e)}` : `จำข้อความไว้ในชื่อ ${n}`);
    if (/^\{/.test(e)) return done(`จำรายการจับคู่ไว้ในชื่อ ${n}`); if (/ for .+ in /.test(e)) return done(`คำนวณทีละจุดให้ครบ แล้วจำไว้ในชื่อ ${n}`); 
    const pk = e.match(/\]\[([A-Z]\w*) - 1\]$/); if (pk && C.set[pk[1]]) return done(`เลือกชุดตัวเลขให้พอดีกับ${C.set[pk[1]].n} (${pk[1]}) ที่เราเลือก`); const pl = split(e, ' + '); if (pl.length > 1 && call(pl[0]) && (SH[call(pl[0]).f] || /oval|star/.test(call(pl[0]).f))) return done(`เตรียม${shape(C, e)}หลายช่วงมาต่อกัน ไว้ในชื่อ ${n}`);
    const two = first2(C, s, e); if (two) return done(`คิดเลข ${e} แล้วจำไว้ในชื่อ ${n}`, two); const sn = [...e.matchAll(/\b[A-Z][A-Z0-9]*\b/g)].map(x => x[0]).find(x => C.set[x]); return done(`คำนวณแล้วจำผลไว้ในชื่อ ${names} เพื่อใช้ต่อ`, sn ? `ใช้${C.set[sn].n} (${sn}) มาคิดด้วย` : '');
  }
  if (split(t, ';').length > 1) return [act(C, s) || 'เตรียมปากกา', 'หลายคำสั่งอยู่ในบรรทัดเดียว ทำจากซ้ายไปขวา']; return ['บรรทัดนี้เป็นส่วนประกอบของคำสั่งด้านบน'];
}

// ==================== แบ่งเป็นขั้นวาด ====================
const REC = ['pen', 'glow', 'paint', 'spot'];
function plan(C, src) {
  const units = [], st = C.st, first = st.find(s => s.sec === 'draw'); if (!first) return null;
  const top = st.filter(s => !s.in && s.a >= first.a), rec = C.def.show ? REC.filter(n => C.def[n] && C.def[n].kids.some(k => /\.append\(/.test(k.t))) : []; const blocks = top.filter(s => !/^(def|import|from|else|elif)\b/.test(s.t) && s.sec === 'draw' && [s, ...s.kids].some(k => { const c = call(k.t); return c && C.def[c.f]; })), few = blocks.length < 6; const recs = new Set(rec); for (let k = 0; k < 2 && rec.length; k++) for (const n in C.def) if (n !== 'show' && C.def[n].kids.some(x => { const m = x.t.match(/\b(\w+)\(/); const c = call(x.t); return c && recs.has(c.f); })) recs.add(n); let hero = C.def.hero ? 'hero' : few ? ['net', 'bingo', 'crown', 'garland', 'sign', 'bubble', 'hat', 'body', 'badge'].find(n => C.def[n] && top.some(s => call(s.t)?.f === n)) : null;
  const ins = new Map(), put = (line, txt, before) => { const k = line + (before ? 'b' : 'a'); ins.set(k, [...(ins.get(k) || []), txt]); };
  const calls = s => [s, ...s.kids].map(k => call(k.t)).filter(Boolean).map(c => c.f), last = s => s.kids.length ? s.kids.at(-1).b : s.b;
  const add = u => { u.id = units.length; units.push(u); return u.id; };
  for (let i = 0; i < top.length; i++) {
    const s = top[i]; if (/^(def|import|from|else|elif)\b/.test(s.t)) continue;
    let end = last(s), all = [s, ...s.kids]; while (top[i + 1] && /^(else|elif)\b/.test(top[i + 1].t)) { i++; end = last(top[i]); all.push(top[i], ...top[i].kids); }
    if (/^turtle\.(update|done)|^(done|mainloop)\(/.test(s.t)) continue;
    const c = call(s.t);
    if (hero && c && c.f === hero) { const hn = hero, h = C.def[hn]; hero = null; const kids = h.kids.filter(k => k.in === h.in + 4); put(s.a, '_ex.deep(1)', 1);
      for (let j = 0; j < kids.length; j++) { let e = last(kids[j]), al = [kids[j], ...kids[j].kids]; while (kids[j + 1] && /^(else|elif)\b/.test(kids[j + 1].t)) { j++; e = last(kids[j]); al.push(kids[j], ...kids[j].kids); } if (/^pose\(/.test(al[0].t)) continue; const q = hn !== 'hero' && rounds(C, al[0]); if (q && (q.n === null || q.n > 2) && al[0].kids.length) { const w = add({s: al[0], all: al, a: al[0].a, b: e, inner: hn, turn: q}); put(e, ' '.repeat(al[0].kids[0].in) + `_ex.round(${w}, 1)`); } const id = add({s: al[0], all: al, a: al[0].a, b: e, inner: hn, turned: q && al[0].kids.length ? q : null}); put(e, ' '.repeat(h.in + 4) + `_ex.snap(${id}, 1)`); }
      const id = add({s, all, a: s.a, b: end}); put(end, '_ex.deep(0)'); put(end, `_ex.snap(${id}, 0)`); continue; }
    const r = rounds(C, s) || (few && /^while /.test(s.t) ? {v: '', n: 9, how: '', vals: [], e: ''} : null), id0 = r && r.n > 3 && r.n < (few ? 3000 : 41) && (few || !units.some(u => u.turn)) && calls(s).some(f => !recs.has(f) && (C.def[f] || PY[f.split('.').at(-1)])) && (/360|\* (?:15|18|20|22\.5|24|30|36|40|45|60|72|90)\b/.test(all.map(x => x.t).join('\n')) || !C.set.DESIGNER || few) ? 1 : 0;
    if (id0) { const u = add({s, all, a: s.a, b: end, turn: r}); put(end, ' '.repeat(s.kids[0].in) + `_ex.round(${u}, 0)`); }
    const id = add({s, all, a: s.a, b: end, rec: rec.length && calls(s).some(f => recs.has(f)) && !calls(s).includes('show'), turned: id0 ? r : null}); put(end, `_ex.snap(${id}, 0)`);
  }
  const L = C.raw, out = ['import _ex']; L.forEach((l, i) => { (ins.get(i + 'b') || []).forEach(x => out.push(x)); out.push(l); (ins.get(i + 'a') || []).forEach(x => out.push(x)); });
  return {units, src: out.join('\n')};
}
const DRAW = new Set(['fill', 'line', 'dot', 'text', 'blob', 'poly', 'stroke', 'closed', 'ring', 'word']);
function title(C, u) {
  const s = u.s, nice = x => x.replace(/⟦[^⟧]*⟧/g, '').replace(/ด้วยสีที่เตรียมไว้/g, '').replace(/ +/g, ' ').trim();
  if (s.sec === 'credit') return 'เขียนชื่อผู้ออกแบบ'; if (s.sec === 'tag') return 'ติดป้ายชื่อผู้ออกแบบ';
  if (s.lead && s.lead.length < 34 && !/[=/]/.test(s.lead) && (s.in || !s.grp || s.grp.n < 2)) return (/^(วาด|เขียน|ลาก|ตัด|เริ่ม|จัด|แบ่ง|สุ่ม|ต่อ|เปลี่ยน|เลือก|หมุน|เรียง|ฐาน|แต่ละ|หน้า|เตรียม|ช่อง)/.test(s.lead) ? '' : /^(ข้อความ|ชื่อ|เลข|คำ)/.test(s.lead) ? 'เขียน' : 'วาด') + s.lead;
  const acts = []; for (const k of u.all) { const c = call(k.t.replace(/^\w+ = (?=net\()/, '')); if (/;/.test(k.t) && split(k.t, ';').length > 1 || c && (C.def[c.f] || PY[c.f.split('.').at(-1)])) { const w = nice(act(C, k)); if (w && !/^(บอกว่า|จดไว้|เพิ่มของ|กำหนดเลขสุ่ม|ยกปากกา|วางปากกา|เริ่มจำ|สลับลำดับ|เรียงลำดับ|จำ|ตั้ง|หยิบ|เอาของ)/.test(w) && !acts.includes(w)) acts.push(w); } }
  if (!acts.length) return nice(tell(C, s)[0]); return acts.slice(0, 2).join(' แล้ว');
}
const WHY = {base: 'ขอบขาวช่วยให้ตัดง่าย เส้นบาง ๆ บอกแนวตัด', cut: 'ขอบขาวช่วยให้ตัดง่าย เส้นบาง ๆ บอกแนวตัด', scene: 'วาดเฉพาะรอบนอก เพราะตรงกลางจะมีพื้นและลายมาทับ', trim: 'ใช้สีขาวทับส่วนที่ล้นออกไป ขอบจึงเรียบพอดี', finish: 'ใช้สีขาวทับส่วนที่ล้นออกไป ขอบจึงเรียบพอดี', hole: 'ขนาดรูเลือกได้ที่ HOLE', say: 'ข้อความมาจากค่าที่เปลี่ยนได้ด้านบนของโค้ด', contact: 'ช่องไหนไม่ได้กรอก โค้ดจะข้ามให้เอง', guides: 'เส้นทึบคือตัด เส้นประคือพับ', hero: 'คำสั่งนี้รวมทุกชิ้นของตัวการ์ตูนไว้ เรียกใช้ซ้ำได้หลายขนาด', motif: 'ลายเล็กเป็นคำสั่งที่สร้างไว้ครั้งเดียว แล้วเรียกใช้ซ้ำ', net: 'หน้าของทรงต้องกางออกให้อยู่บนกระดาษแผ่นเดียว', info: 'โค้ดคำนวณให้จากความยาวที่เราใส่', kru_head: 'วาดฮิญาบก่อน แล้วค่อยวาดหน้า ตา และปากทับลงไป', kru_arm: 'แขนต่อจากไหล่ ผ่านข้อศอก ไปถึงมือ', kru_bust: 'วาดเสื้อก่อน ศีรษะจะมาวางทับทีหลัง', kru_body: 'วาดเสื้อ กระโปรง และรองเท้าก่อน ศีรษะจะมาวางทับทีหลัง', pattern: 'ลายวางเป็นวงรอบจุดกลาง', frame: 'ใช้หลายสีซ้อนกัน จึงดูเหมือนโลหะ', band: 'แถบนี้คั่นลายด้านนอกกับด้านใน', stand: 'ส่วนที่สูงกว่ากล่องจะตั้งขึ้นเมื่อพับ', pop: 'กล่องนี้จะเด้งขึ้นเมื่อเปิดการ์ด', face: 'ตาและปากอยู่บนสุด จึงวาดเกือบท้าย', head: 'ผู้เล่นอ่านตรงนี้ก่อนเริ่มเล่น', side: 'จุด (0, 0) คือกลางบัตรด้านนี้', shift: 'ทุกชิ้นหลังจากนี้จะเลื่อนตามกัน'};
function steps(C, P, got) { // รวมขั้นที่ภาพไม่เปลี่ยนเข้ากับขั้นถัดไป
  const out = []; let wait = [], rec = [], prev = got.first;
  const lines = us => { const s = new Set(); us.forEach(u => { for (let i = u.a; i <= u.b; i++) s.add(i); }); return [...s].sort((a, b) => a - b); };
  const push = (o, img) => { const area = diff(prev, img); if (area < 12) return false; prev = img; out.push({...o, img, area}); return true; };
  for (const u of P.units) {
    const g = got.snap[u.id]; if (u.turn) { const k = got.turn[u.id] || []; k.forEach((img, i) => push({u, title: `${title(C, u)} รอบที่ ${i + 1}`, say: [i ? 'ทำแบบเดิมอีกครั้งในตำแหน่งใหม่' : 'เริ่มทำซ้ำ', u.turn.vals.length ? `รอบนี้ ${u.turn.v} = ${u.turn.vals[i]}` : '', i ? (u.all.flatMap(k => hints(C, k)).join(' ').match(/หมุนไปอีก [\d.]+ องศา/) || u.all.flatMap(k => hints(C, k)).join(' ').match(/หมุนรอบละ [\d.]+ องศา/) || [''])[0] : ''].filter(Boolean), lines: lines([u])}, img)); continue; }
    if (!g) continue; if (u.rec) { rec.push(u); continue; }
    if (diff(prev, g) < 12) { if (!u.inner) wait.push(u); continue; }
    const pre = [...wait.filter(w => w.b < u.a && u.a - w.b < 14).slice(-3)], sh = rec.length && u.all.some(k => /^show\(/.test(k.t)); wait = [];
    const say = [], t = u.s, r = rounds(C, t);
    if (sh) { say.push('ลายนี้คำนวณเก็บไว้ก่อน แล้วค่อยวางลงในกรอบ'); const q = rounds(C, rec[0].s); if (q && q.n) say.push(`ตอนเตรียมลาย ทำซ้ำ ${q.n} รอบ`); for (const k of rec[0].all) hints(C, k).filter(h => /องศา|กระจก|ลูกคลื่น/.test(h)).forEach(h => { if (!say.includes(h) && say.length < 4) say.push(h); }); }
    else if (r) { say.push(u.turned ? r.n === null ? 'ทำต่อจนครบทุกอย่าง' : `ทำต่อจนครบ ${r.n} รอบ` : r.n !== null ? `ทำซ้ำ ${r.n} รอบ` : 'ทำซ้ำจนครบทุกอย่างในรายการ'); if (/ข้างซ้าย/.test(r.how)) say.push('รอบหนึ่งเป็นข้างซ้าย อีกรอบเป็นข้างขวา'); const q = u.all.slice(1).map(k => rounds(C, k)).find(Boolean); if (q && q.n && r.n && !/ข้างซ้าย/.test(q.how)) say.push(`ข้างในมีการทำซ้ำอีก ${q.n} รอบ รวมเป็น ${r.n} × ${q.n} = ${r.n * q.n} ครั้ง`); for (const k of u.all.slice(1)) hints(C, k).filter(h => /องศา|กระจก|เลขคู่|ลูกคลื่น/.test(h)).forEach(h => { if (!say.includes(h) && say.length < 4) say.push(h); }); }
    else if (/^while /.test(t.t)) say.push('ทำซ้ำไปเรื่อย ๆ จนครบรูป');
    else if (/^if /.test(t.t)) { say.push(tell(C, t)[0].replace(' ให้ทำบรรทัดที่เยื้องเข้าไป', ' จึงวาดส่วนนี้')); }
    else { say.push(...hints(C, t)); }
    if (t.sec === 'credit') { say.length = 0; say.push('ชื่อนี้มาจากค่า DESIGNER เปลี่ยนเป็นชื่อของเราได้'); } else if (t.sec === 'tag') { say.length = 0; say.push('เลือกแบบป้ายได้ที่ TAG'); }
    else { const cs = u.all.map(k => call(k.t)).filter(Boolean), y = cs.map(c => C.def[c.f] && WHY[c.f]).find(Boolean); if (y && !sh && !(cs[0].f === 'motif' && C.doc.motif)) say.push(y); const ids = [...new Set((u.all.map(k => k.t).join(' ').match(/\b[A-Z][A-Z0-9]*\b/g) || []))].filter(n => C.set[n] && /#[0-9a-fA-F]{6}/.test(C.set[n].v)); if (ids.length && say.length < 4) say.push('เปลี่ยนสีได้ที่ ' + ids.slice(0, 3).map(n => n + ' ' + C.set[n].v.match(/#[0-9a-fA-F]{6}/g).slice(0, 4).map(swatch).join('')).join(' ')); }
    if (u.inner === 'hero' && !out.some(o => o.u.inner)) say.push('ตัวการ์ตูนเริ่มจากชิ้นที่อยู่ล่างสุดก่อน');
    if (!say.length) say.push(out.length ? 'ชิ้นนี้วางทับของที่วาดไว้ก่อนหน้า' : 'ชิ้นแรกอยู่ล่างสุด ชิ้นอื่นจะวางทับทีหลัง'); push({u, title: sh ? 'วางลายลงบนชิ้นงาน' : title(C, u), say: say.slice(0, 4), lines: lines([...(sh ? rec.splice(0) : []), ...pre, u]), part: t.part || (!t.in && t.grp && t.grp.n > 1 && t.grp.t.length < 34 && !/[=/]/.test(t.grp.t) ? t.grp.t : '')}, g);
  }
  // ขั้นติดกันที่ชื่อเหมือนกัน หรือตัวการ์ตูนที่ละเอียดเกินไป รวมเป็นขั้นเดียว
  const join = (a, b) => ({...b, title: a.title === b.title ? a.title : a.title.split(' แล้ว')[0] + ' แล้ว' + b.title.split(' แล้ว')[0], say: [...new Set([...a.say, ...b.say])].filter((x, i, a) => !/^(อยู่|รัศมี|เส้นหนา)/.test(x) && !(a.length > 1 && /^ชิ้นนี้วางทับ/.test(x))).slice(0, 4), lines: [...new Set([...a.lines, ...b.lines])].sort((x, y) => x - y), area: a.area + b.area, joined: 1});
  let L = []; for (const s of out) { const p = L.at(-1); if (p && p.title === s.title && !s.u.turn && !p.u.turn) L[L.length - 1] = join(p, s); else L.push(s); }
  while (L.length > 16) { let k = -1, m = 1e9; for (let i = 1; i < L.length; i++) if (!L[i].u.turn && !L[i - 1].u.turn && !!L[i].u.inner === !!L[i - 1].u.inner && L[i].part === L[i - 1].part && !(L[i].joined && L[i - 1].joined)) { const v = L[i].area + L[i - 1].area + (L[i].joined || L[i - 1].joined ? 4000 : 0); if (v < m) { m = v; k = i; } } if (k < 0) break; L.splice(k - 1, 2, join(L[k - 1], L[k])); }
  return L;
}
const S = 480;
function diff(a, b) { const x = a.d ||= a.getContext('2d').getImageData(0, 0, S, S).data, y = b.d ||= b.getContext('2d').getImageData(0, 0, S, S).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24) n++; return n; }

// ==================== คณิตในลาย ====================
function maths(C) {
  const st = C.st.filter(s => s.sec === 'draw'), out = [], T = st.map(s => s.t).join('\n'); let m;
  const add = (h, x, s) => { if (!out.some(o => o.h === h)) out.push({h, x, a: s && s.a}); };
  for (const s of st) for (const h of hints(C, s)) if (/องศา/.test(h) && !/137/.test(h)) { add('มุมหมุน', h + ' ครบรอบคือ 360 องศา'.repeat(/360 ÷/.test(h) ? 1 : 0), s); }
  if (m = st.find(s => /137\.5/.test(s.t))) add('มุมทอง', 'หมุนทีละ 137.5 องศา เหมือนการเรียงเมล็ดของดอกทานตะวัน', m);
  if (m = st.find(s => /^for \w+ in \[-1, 1\]:|^for \w+ in \[1, -1\]:/.test(s.t))) add('สมมาตรซ้ายขวา', 'คำนวณครั้งเดียว แล้วคูณด้วย −1 กับ 1 ได้ทั้งข้างซ้ายและข้างขวา', m);
  for (const s of st) { const r = rounds(C, s), k = s.kids.find(k => k.in === s.in + 4 && rounds(C, k)); if (r && k && r.n > 3) { const q = rounds(C, k); if (q.n > 3 && k.kids.some(x => new RegExp(`\\b${r.v}\\b`).test(x.t) && new RegExp(`\\b${q.v}\\b`).test(x.t)) && !/sin|cos|at\(|360/.test(k.kids.map(x => x.t).join())) { add('แถวกับคอลัมน์', `วนสองชั้น ${r.n} × ${q.n} = ${r.n * q.n} ช่อง เหมือนตาราง`, s); break; } } }
  if (m = st.find(s => /% 2\b/.test(s.t))) add('เลขคู่เลขคี่', 'ใช้ % 2 หาเศษจากการหารด้วย 2 เพื่อวาดสลับสองแบบ', m);
  if (m = st.find(s => /math\.sin\((?!math\.radians)/.test(s.t))) add('คลื่นไซน์', 'math.sin ทำให้เส้นขึ้นลงเป็นลูกคลื่น', m);
  if (m = Object.values(C.def).find(d => d.kids.some(k => call(k.t)?.f === d.t.match(/^def (\w+)/)[1]))) add('รูปซ้อนในรูป', 'คำสั่งนี้เรียกตัวเองซ้ำให้เล็กลงเรื่อย ๆ จึงได้ลายแตกแขนง เรียกว่าแฟร็กทัล', m);
  if (m = st.find(s => /^info\(/.test(s.t))) add('พื้นที่ผิวและปริมาตร', 'โค้ดคำนวณจากความยาวที่เราใส่ แล้วเขียนผลไว้บนกระดาษ', m);
  if (m = st.find(s => /random\.(?!seed)/.test(s.t))) add('การสุ่ม', 'ใช้ random สุ่มตำแหน่งหรือตัวเลข จึงได้ลายหรือโจทย์ที่หลากหลาย', m);
  const H = st.filter(s => !s.in && /^hero\(/.test(s.t)).map(s => num(C, call(s.t)?.a[2])).filter(x => x); if (H.length && H.at(-1) !== 1) add('อัตราส่วน', `ตัวการ์ตูนใช้โค้ดชุดเดิม แต่คูณขนาดด้วย ${H.at(-1)} จึง${H.at(-1) < 1 ? 'เล็กลง' : 'ใหญ่ขึ้น'}โดยรูปไม่เพี้ยน`);
  const L = st.map(s => ({s, r: rounds(C, s)})).filter(x => x.r && x.r.n > 2).sort((a, b) => b.r.n - a.r.n)[0]; if (L) add('การทำซ้ำ', `เขียนโค้ดชุดเดียว แต่ทำ ${L.r.n} รอบ ไม่ต้องเขียนใหม่ทุกครั้ง`, L.s);
  const p = st.find(s => /^(text|dot)\(/.test(s.t) && !s.in && num(C, call(s.t)?.a[0]) !== null && num(C, call(s.t)?.a[1])); if (p) { const c = call(p.t); add('พิกัด (x, y)', `ทุกชิ้นมีตำแหน่ง เช่น บรรทัด ${p.a + 1} อยู่ที่ (${num(C, c.a[0])}, ${num(C, c.a[1])}) ส่วนกลางภาพคือ (0, 0)`, p); } else add('พิกัด (x, y)', 'ทุกชิ้นบอกตำแหน่งด้วย x กับ y กลางภาพคือ (0, 0) x มากไปทางขวา y มากขึ้นด้านบน');
  return out.slice(0, 4);
}

// ==================== คำถามชวนทาย ====================
const swap = (src, n, v) => src.split('\n').map(l => l.startsWith(n + ' = ') ? l.replace(/^(\w+ = )("(?:[^"\\]|\\.)*"|\[[^\]]*\]|[^#]*?)(\s*#.*|\s*)$/, (m, a, b, c) => a + v + c) : l).join('\n');
function quiz(C, src, L) {
  const Q = [], draw = C.st.filter(s => s.sec === 'draw' || s.sec === 'help'), T = draw.map(s => s.t).join('\n'), use = n => new RegExp(`\\b${n}\\b`).test(T);
  const skip = /^(TAG|TAGX|TAGY|TAGSIZE|SIZE|FONT|GUIDE|KEY|HOLE|ZOOM|LOOK|PAGE|SEED|YEAR|MONTH|START|HOUR|MINUTE|NUMBER|PICTURE|LEVEL|EDGES)$/, N = Object.entries(C.set).filter(([n, s]) => s.r && /^\d+$/.test(s.v) && !skip.test(n) && use(n) && (n !== 'WIDTH' || /\b(pen|glow)\(|\bWIDTH\b/.test(C.st.filter(x => x.sec === 'draw').map(x => x.t).join('\n'))) && s.r[1] - s.r[0] > 1).sort((a, b) => (/^จำนวน/.test(b[1].n) - /^จำนวน/.test(a[1].n)));
  if (N.length) {
    const [n, s] = N[0], v = +s.v, [lo, hi] = s.r, rot = new RegExp(`\\b[a-z] \\* 360 / ${n}\\b`).test(T); let w = rot ? [6, 10, 5, 12, 8, 9, 4, 15, 18].filter(x => x >= lo && x <= hi && x !== v && (x >= v * 1.4 || x <= v * .7))[0] : null; if (/เลขคี่/.test(s.n)) w = null; if (w == null) { w = v * 2 <= hi && v ? v * 2 : v > (lo + hi) / 2 ? Math.max(lo, Math.floor(v / 2)) : hi; if (/เลขคี่/.test(s.n)) w += w % 2 ? 0 : w < hi ? 1 : -1; } if (w === v) w = v === lo ? hi : lo;
    const D = x => +(360 / x).toFixed(1) + ' องศา', more = w > v, thing = s.n.replace(/^จำนวน/, '').replace(/ ?\(.*\)/, ''); let o = null, k = 0;
    if (rot) { o = [D(w), D(v), w * 10 + ' องศา'].filter((x, i, a) => a.indexOf(x) === i); } else if (/^จำนวน/.test(s.n)) o = [`${thing}มากขึ้น`, `${thing}น้อยลง`, `${thing}เท่าเดิม`], k = more ? 0 : 1; else if (/ความหนา/.test(s.n)) o = ['หนาขึ้น', 'บางลง', 'เท่าเดิม'], k = more ? 0 : 1;
    const at = C.st.filter(x => x.sec === 'draw' && new RegExp(`\\b${n}\\b`).test(x.t)).slice(0, 2);
    Q.push({kind: 'num', q: `${s.n} (${n}) ตอนนี้เป็น ${v} ถ้าเปลี่ยนเป็น ${w} ${rot ? 'แต่ละรอบจะหมุนกี่องศา' : 'ภาพจะเป็นอย่างไร'}`, o, k, src: swap(src, n, w), set: [n, w], why: [rot ? `${n} บอกว่าให้วาดกี่ครั้งใน 1 รอบ มุมจึงเป็น 360 ÷ ${w} = ${+(360 / w).toFixed(1)} องศา` : `${n} คือ${s.n} โค้ดนำเลขนี้ไปใช้ตอนวาด พอเลขเปลี่ยน ภาพจึงเปลี่ยนตาม`, ...at.map(x => `บรรทัด ${x.a + 1} ใช้ ${n}: ${x.t.length > 60 ? x.t.slice(0, 58) + '…' : x.t}`)]});
  }
  const colors = Object.entries(C.set).filter(([n, s]) => /^"#[0-9a-fA-F]{6}"$/.test(s.v) && !/^TAG/.test(n) && use(n)), cp = colors.find(([n, s]) => /พื้น|กลีบ|ตัว|ป้าย|ใบ/.test(s.n)) || colors[0], cl = Object.entries(C.set).find(([n, s]) => /^\["#/.test(s.v) && use(n));
  const far = h => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return ['#7ae582', '#ff5d8f', '#3a86ff', '#ffbe0b'].sort((x, y) => { const d = z => Math.abs(parseInt(z.slice(1, 3), 16) - r) + Math.abs(parseInt(z.slice(3, 5), 16) - g) + Math.abs(parseInt(z.slice(5, 7), 16) - b); return d(y) - d(x); })[0]; };
  if (cp || cl) { const [n, s] = cp || cl, h = s.v.match(/#[0-9a-fA-F]{6}/)[0], w = far(h), v = cp ? `"${w}"` : s.v.replace(h, w); Q.push({kind: 'color', q: `ถ้าเปลี่ยน${s.n} (${n}) จาก ${swatch(h)} เป็น ${swatch(w)} ส่วนไหนของภาพจะเปลี่ยน`, src: swap(src, n, v), set: [n, v], only: 1, why: [`ส่วนที่ชัดคือส่วนที่เปลี่ยน เพราะทุกบรรทัดที่เขียนว่า ${n} ใช้สีเดียวกัน`, 'เปลี่ยนที่เดียว สีเปลี่ยนตามทุกจุด']}); }
  const ok = L.filter(x => !x.u.inner && !x.u.turn && !x.joined && !x.u.s.kids.length && /^(fill|text|dot|hero|line|say|scene|show|contact)\(/.test(x.u.s.t) && x.lines.length === x.u.b - x.u.a + 1), pick = ok.filter(x => /^(hero|text|say|scene)/.test(x.u.s.t))[0] || ok.sort((a, b) => a.area - b.area)[ok.length >> 1];
  if (pick) { const t = [...new Set(L.filter(x => x !== pick && !x.u.turn && x.title !== pick.title).map(x => x.title))].filter(x => x.length < 60), o = [pick.title]; for (const x of [t[0], t[t.length >> 1], t.at(-1)]) if (x && !o.includes(x) && o.length < 3) o.push(x); const s = src.split('\n'); for (let i = pick.u.a; i <= pick.u.b; i++) s[i] = '# ' + s[i];
    Q.push({kind: 'cut', q: `ถ้าลบบรรทัด ${pick.u.a + 1} ออก ขั้นไหนจะหายไปจากภาพ`, code: C.raw[pick.u.a].trim(), o: o.length > 1 ? o : null, k: 0, src: s.join('\n'), only: 1, why: ['คอมพิวเตอร์วาดเฉพาะสิ่งที่โค้ดสั่ง พอไม่มีบรรทัดนี้ ขั้นนั้นจึงหายไป ส่วนอื่นยังวาดเหมือนเดิม']}); }
  Q.forEach(q => { if (q.o) { const a = q.o[q.k]; if (q.kind !== 'num' || /องศา/.test(a)) q.o = q.o.map((x, i) => [x, (x.length * 7 + i * 5 + src.length) % 11]).sort((x, y) => x[1] - y[1]).map(x => x[0]); q.k = q.o.indexOf(a); } }); return Q;
}
window.PY_EXPLAIN = {read, tell, plan, steps, title, maths, quiz, rounds};

// ==================== ห้องวาดหลังฉาก แยกจากภาพของนักเรียน ====================
const code = document.getElementById('code'), runB = document.getElementById('run'), lab = !!document.getElementById('nums'); const wall = !!window.PY_WALL; if (!wall && (!code || !runB || !(window.PY_PAGE || lab))) return;
let room = null; const size = {w: 1200, h: 1200};
const openRoom = () => room ||= new Promise((ok, no) => {
  const f = el('iframe', {title: 'วาดหลังฉาก', tabIndex: -1}); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-20px;top:0;width:10px;height:10px;border:0;opacity:0;pointer-events:none'; const sk = [...document.scripts].map(s => s.src).filter(s => /skulpt/.test(s));
  f.srcdoc = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="fonts.css"><script src="fonts.js"><\/script>${sk.map(s => `<script src="${s}"><\/script>`).join('')}<script src="fix.js"><\/script><body><script>
window.draw = async (src, w, h, on) => {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0'; document.body.replaceChildren(box);
  const shot = () => { const c = document.createElement('canvas'); c.width = c.height = ${S}; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, ${S}, ${S}); const L = [...box.querySelectorAll('canvas')].sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)); g.imageSmoothingQuality = 'high'; for (const x of L) if (x.width) g.drawImage(x, 0, 0, ${S}, ${S}); return c; };
  const o = {snap: {}, turn: {}, first: shot()}; let deep = 0; const js = Sk.ffi.remapToJs, none = Sk.builtin.none.none$;
  window._hook = {deep: v => { deep = js(v); return none; }, snap: (k, n) => { k = js(k); if (!js(n) || deep) if (!o.snap[k] || !js(n)) o.snap[k] = shot(); return none; }, round: (k, n) => { k = js(k); if (js(n) && !deep) return none; const a = o.turn[k] ||= []; if (a.length < 3) a.push(shot()); return none; }};
  Sk.builtinFiles.files['src/lib/_ex.js'] = 'var $builtinmodule=function(n){var m={},f=function(g){return new Sk.builtin.func(function(){return window._hook[g].apply(null,arguments)})};m.snap=f("snap");m.deep=f("deep");m.round=f("round");return m};';
  await fontReady(src); if (window.skFix) skFix();
  Sk.TurtleGraphics = {target: box, width: w, height: h, animate: false};
  Sk.configure({output: () => {}, __future__: Sk.python3, execLimit: 20000, yieldLimit: 100, killableWhile: true, killableFor: true, inputfun: () => '', read: f => { if (Sk.builtinFiles.files[f] === undefined) throw 'File not found: ' + f; return Sk.builtinFiles.files[f]; }});
  await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, src, true)); o.end = shot(); return o;
};<\/script>`;
  f.onload = () => { const w = f.contentWindow; w.Sk && w.draw ? ok(w) : (room = null, f.remove(), no(new Error('net'))); }; document.body.append(f);
});
let chain = Promise.resolve(); const draw = src => { const go = chain.then(async () => (await openRoom()).draw(src, size.w, size.h)); chain = go.catch(() => {}); return go; };
const small = s => { const m = s.match(/setup\((?:width ?= ?)?(\d+), ?(?:height ?= ?)?(\d+)/); size.w = size.h = /^ZOOM = \d/m.test(s) ? 1200 : Math.min(1400, Math.max(600, m ? Math.max(+m[1], +m[2]) : 800)); return s.replace(/^ZOOM = \d+(?=\s|$)/m, 'ZOOM = 2').replace(/^turtle\.getcanvas\(\).*$/gm, 'pass').replace(/\babs\(\s*((?:\w+\.)?pos(?:ition)?\(\))\s*\)/g, '(lambda p: (p[0] ** 2 + p[1] ** 2) ** 0.5)($1)'); };

// ==================== หน้าต่างอธิบาย ====================
document.head.append(el('style', {textContent: `
#ex{border:0;padding:0;margin:auto;width:min(980px,100vw);max-width:100vw;height:min(860px,100dvh);max-height:100dvh;border-radius:20px;background:#f7faff;color:#12295c;font:17px/1.6 "IBM Plex Sans Thai",Sarabun,sans-serif;overflow:hidden}
#ex[open]{display:grid;grid-template-rows:auto auto minmax(0,1fr)}#ex::backdrop{background:#071a3bcc}
#ex *{box-sizing:border-box;min-width:0}#ex h2,#ex h3{font-family:"Playpen Sans Thai",Mitr,sans-serif;font-weight:500;margin:0;line-height:1.45;color:inherit}#ex h2{font-size:23px}#ex h3{font-size:20px}#ex p{margin:0}
#ex .hd{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:14px 18px;background:#12295c;color:#fff}
#ex button{font:600 16px/1.35 "IBM Plex Sans Thai",Sarabun,sans-serif;min-height:46px;padding:8px 16px;border:2px solid #12295c;border-radius:12px;background:#fff;color:#12295c;cursor:pointer;justify-content:center;text-align:center;display:inline-flex;align-items:center;width:auto}
#ex button:focus-visible{outline:3px solid #cf2e63;outline-offset:2px}#ex button:disabled{opacity:.4;cursor:default}#ex button.go{background:#ffd43b;color:#1c1910;border-color:#ffd43b}
#ex .hd button{border-color:#fff}#ex .tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px 18px 0}#ex .tabs button{padding:6px 4px;border-radius:99px}#ex .tabs button[aria-selected=true]{background:#12295c;color:#fff}
#ex .bd{overflow:auto;padding:16px 18px 22px;overscroll-behavior:contain}#ex .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
#ex .pic{background:#fff;border-radius:16px;padding:10px;box-shadow:0 2px 10px #12295c22;display:grid;place-items:center;position:relative}#ex .pic canvas{display:block;max-width:100%;max-height:min(480px,52dvh);width:auto;height:auto;border-radius:8px}
#ex .stack{display:grid;gap:14px}#ex .big{font-size:18px}#ex .soft{color:#48618f;font-size:16px}#ex ul{margin:0;padding:0;list-style:none;display:grid;gap:10px}
#ex .m li{background:#fff;border-radius:14px;padding:10px 14px}#ex .m b{display:block;font-weight:600;color:#b3214f}
#ex .cd{background:#12295c;color:#eef4ff;border-radius:12px;padding:10px 0;font:14.5px/1.65 "JetBrains Mono","IBM Plex Sans Thai",monospace;max-height:210px;overflow:auto}#ex .cd div{display:grid;grid-template-columns:44px minmax(0,1fr);padding:0 12px 0 0}#ex .cd i{font-style:normal;text-align:right;padding-right:10px;color:#9db3dd}#ex .cd span{white-space:pre-wrap;overflow-wrap:anywhere}
#ex .nav{display:grid;grid-template-columns:1fr 1.4fr;gap:10px}#ex .pg{height:8px;border-radius:9px;background:#d5e1f7;overflow:hidden}#ex .pg div{height:100%;background:#cf2e63;transition:width .25s}
#ex .sw{display:inline-block;width:20px;height:20px;border-radius:6px;border:1px solid #12295c66;vertical-align:-4px;margin:0 2px}
#ex .sec{background:#fff;border-radius:16px;overflow:hidden}#ex .sec>summary{list-style:none;cursor:pointer;padding:12px 16px;font-weight:600;min-height:48px;display:flex;justify-content:space-between;gap:10px;align-items:center}#ex .sec>summary::-webkit-details-marker{display:none}#ex .sec>summary::after{content:"เปิด";font-size:15px;color:#cf2e63}#ex .sec[open]>summary::after{content:"ปิด"}#ex .sec>summary:focus-visible{outline:3px solid #cf2e63;outline-offset:-3px}#ex .sec>p{padding:0 16px 10px}
#ex .ln{display:grid;grid-template-columns:46px minmax(0,1fr);width:100%;border:0;border-top:1px solid #e3ebfa;border-radius:0;min-height:40px;padding:7px 14px 7px 0;font:14.5px/1.6 "JetBrains Mono","IBM Plex Sans Thai",monospace;font-weight:400;text-align:left;align-items:start}#ex .ln i{font-style:normal;color:#48618f;text-align:right;padding-right:10px}#ex .ln span{white-space:pre-wrap;overflow-wrap:anywhere}#ex .ln:hover{background:#eef4ff}#ex .ln[aria-expanded=true]{background:#fff3c4}
#ex .tip{background:#fff9e0;padding:8px 16px 14px 46px;display:grid;gap:6px;justify-items:start}#ex .tip p:first-child{font-weight:600}
#ex .hp{display:grid;grid-template-columns:minmax(80px,auto) minmax(0,1fr);gap:4px 14px;padding:4px 16px 16px}#ex .hp code{font:15px/1.6 "JetBrains Mono",monospace;color:#b3214f}
#ex .q{background:#fff;border-radius:16px;padding:16px;display:grid;gap:12px}#ex .op{display:grid;gap:8px}#ex .op button:not(.go){justify-content:flex-start;text-align:left}#ex .op .yes{background:#d7f5df;border-color:#1c7c43}#ex .op .no{background:#ffe1e6;border-color:#b3214f}
#ex .ab{display:grid;grid-template-columns:1fr 1fr;gap:12px}#ex figure{margin:0;text-align:center}#ex figcaption{font-weight:600;margin-top:6px}#ex .wait{padding:40px 10px;text-align:center}
#exBtn{background:#ffd43b;color:#1c1910;border-color:#ffd43b}
#ex .snds{display:grid;grid-template-columns:1fr 1.3fr;gap:10px}#ex .snd[aria-pressed=true]{background:#12295c;color:#fff}#ex.mute .hear{display:none}#ex.mute .snds{grid-template-columns:1fr}#ex .now{background:#ffe88a;box-shadow:0 0 0 5px #ffe88a;border-radius:4px}#ex li.now{box-shadow:none;border-radius:14px}
@media(max-width:720px){#ex{border-radius:0;height:100dvh;font-size:16px}#ex .two{grid-template-columns:minmax(0,1fr);gap:14px}#ex .hd,#ex .tabs,#ex .bd{padding-left:12px;padding-right:12px}#ex .tabs{gap:6px}#ex .tabs button{font-size:15px;padding:6px 2px}#ex h2{font-size:20px}#ex .pic canvas{max-height:38dvh}#ex .q{padding:14px 12px}#ex .cd{max-height:170px}}
@media(prefers-reduced-motion:reduce){#ex .pg div{transition:none}}`}));
const rich = s => { const p = []; String(s).split(/(⟦[^⟧]*⟧)/).forEach(x => { if (x[0] === '⟦') { const i = el('span', {className: 'sw'}); i.style.background = x.slice(1, -1); p.push(i); } else if (x) p.push(x); }); return p; }, P = (s, c = '') => el('p', {className: c}, rich(s));
const bd = el('div', {className: 'bd', tabIndex: -1}), hName = el('h2'), shut = el('button', {type: 'button', textContent: 'ปิด'}), tabs = el('div', {className: 'tabs'}), box = el('dialog', {id: 'ex'}, el('div', {className: 'hd'}, hName, shut), tabs, bd); tabs.setAttribute('role', 'tablist'); box.setAttribute('aria-label', 'อธิบายโค้ด'); document.body.append(box); shut.onclick = () => box.close();
let D = null, crop = null, tick = 0, play = 0, ghost = 0; const stopPlay = () => { clearTimeout(play); play = 0; }; box.addEventListener('close', () => { stopPlay(); hush(); clearTimeout(ghost); tick++; });
const TABS = [['sum', 'สรุปลาย'], ['step', 'วาดทีละขั้น'], ['code', 'อ่านโค้ด'], ['quiz', 'ลองทาย']]; TABS.forEach(([k, t]) => { const b = el('button', {type: 'button', textContent: t, onclick: () => go(k)}); b.dataset.t = k; b.setAttribute('role', 'tab'); tabs.append(b); });
function bounds(c) { const d = c.d ||= c.getContext('2d').getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 750) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } if (x1 <= x0) return {x: 0, y: 0, w: S, h: S}; const p = 10; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); return {x: x0, y: y0, w: Math.min(S, x1 + p) - x0, h: Math.min(S, y1 + p) - y0}; }
const show = (img, B = crop) => { const c = el('canvas', {width: B.w, height: B.h}); c.getContext('2d').drawImage(img, -B.x, -B.y); return c; };
function focus(a, b, B = crop) { // จางส่วนเดิม เห็นเฉพาะส่วนที่เปลี่ยน
  const x = a.d ||= a.getContext('2d').getImageData(0, 0, S, S).data, y = b.d ||= b.getContext('2d').getImageData(0, 0, S, S).data, c = el('canvas', {width: S, height: S}), g = c.getContext('2d'), o = g.createImageData(S, S); for (let i = 0; i < x.length; i += 4) { const k = Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24 ? 1 : .22; for (let j = 0; j < 3; j++) o.data[i + j] = 255 - (255 - y[i + j]) * k; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); return show(c, B); }
const snippet = L => { const d = el('div', {className: 'cd', tabIndex: 0}); let p = -1; for (const i of L.slice(0, 40)) { if (p >= 0 && i > p + 1) d.append(el('div', {}, el('i', {textContent: '⋮'}), el('span'))); d.append(el('div', {}, el('i', {textContent: i + 1}), el('span', {textContent: D.C.raw[i]}))); p = i; } return d; };
// ==================== เสียงอ่านคำอธิบาย (เสียงไทยในเครื่อง) และเสียงติ๊งตามขั้น ====================
const SP = window.speechSynthesis; let thai = null, talk = 0, talkBtn = null, AC = null, sound = (() => { try { return localStorage.getItem('python-explain-sound') === 'on'; } catch (e) { return false; } })();
const findVoice = () => { try { const V = SP.getVoices().filter(v => /^th\b|^th[-_]/i.test(v.lang)); thai = V.find(v => /premwadee|kanya|narisa|google/i.test(v.name)) || V[0] || null; } catch (e) { thai = null; } box.classList.toggle('mute', !thai); };
const ABC = Object.fromEntries('เอ บี ซี ดี อี เอฟ จี เอช ไอ เจ เค แอล เอ็ม เอ็น โอ พี คิว อาร์ เอส ที ยู วี ดับเบิลยู เอ็กซ์ วาย แซด'.split(' ').map((w, i) => ['abcdefghijklmnopqrstuvwxyz'[i], w]));
const spoken = x => String(x).replace(/⟦[^⟧]*⟧/g, ' ').replace(/เปลี่ยนสีได้ที่.*$/, '').replace(/^บรรทัด (\d+) ใช้ .*$/, '').replace(/math\.sin/g, 'ไซน์').replace(/random/g, 'แรนดอม').replace(/% 2/g, 'การหารด้วย 2').replace(/\((-?[\d.]+), (-?[\d.]+)\)/g, ' $1 กับ $2 ').replace(/\(x, y\)/g, ' เอ็กซ์ กับ วาย ').replace(/ \([A-Z][A-Z0-9]*\)/g, '').replace(/\bDESIGNER\b/g, 'ดีไซเนอร์').replace(/÷/g, ' หารด้วย ').replace(/×/g, ' คูณ ').replace(/ = /g, ' เท่ากับ ').replace(/[-−](?=\d)/g, 'ลบ ').replace(/²/g, ' ยกกำลังสอง').replace(/[“”"'…()]/g, ' ').replace(/ \* /g, ' คูณ ').replace(/ \+ /g, ' บวก ').replace(/ \/\/? /g, ' หาร ').replace(/ - /g, ' ลบ ').replace(/ % /g, ' หารเอาเศษ ').replace(/[[\]]/g, ' ').replace(/\bFRONT\b/g, 'ฟรอนต์').replace(/\bREAR\b/g, 'เรียร์').replace(/(^|[^A-Za-z0-9_.])([A-Za-z])(?![A-Za-z0-9_.])/g, (m, a, c) => a + ABC[c.toLowerCase()]).replace(/ +/g, ' ').trim();
function hush() { talk++; if (SP) try { SP.cancel(); } catch (e) {} if (window.Music && Music.duck) Music.duck(false); box.querySelectorAll('.now').forEach(x => x.classList.remove('now')); if (talkBtn) { talkBtn.textContent = 'ฟังคำอธิบาย'; talkBtn = null; } }
function read2(items, btn, done) { // items = [ข้อความ, กล่องข้อความที่จะเน้น]
  hush(); if (!thai) { done && done(); return; } const me = talk; items = items.map(([x, e]) => [spoken(x), e]).filter(x => x[0]); if (btn) { talkBtn = btn; btn.textContent = 'หยุดฟัง'; } if (window.Music && Music.duck) Music.duck(true);
  const one = i => { if (me !== talk) return; if (i >= items.length) { hush(); done && done(); return; } const [x, e] = items[i], u = new SpeechSynthesisUtterance(x); let gone = 0, dog; const fin = () => { if (gone) return; gone = 1; clearTimeout(dog); if (me !== talk) return; if (e) e.classList.remove('now'); one(i + 1); }; u.voice = thai; u.lang = thai.lang; u.rate = .95; u.onend = u.onerror = fin; dog = setTimeout(fin, 3500 + x.length * 160); box._u = u; if (e) e.classList.add('now'); SP.speak(u); }; setTimeout(() => one(0), 60);
}
const listen = get => { const b = el('button', {type: 'button', className: 'hear', textContent: 'ฟังคำอธิบาย'}); b.onclick = () => talkBtn === b ? hush() : read2(get(), b); return b; };
const texts = r => [...r.querySelectorAll('p,li')].map(e => [e.textContent, e]);
function ding(n, last) { // ไล่เสียงสูงขึ้นทีละขั้น ขั้นสุดท้ายเป็นคอร์ดจบ
  if (!sound) return; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); const scale = [60, 62, 64, 67, 69], hit = (m, d, v) => { for (const [k, w] of [[0, 1], [12, .25]]) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + d; o.frequency.value = 440 * 2 ** ((m + k - 69) / 12); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * w, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .8); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .85); } }; if (last) [72, 76, 79, 84].forEach((m, i) => hit(m, i * .09, .13)); else hit(scale[n % 5] + 12 * Math.min(2, n / 5 | 0), 0, .15); } catch (e) {}
}
if (SP) { findVoice(); SP.addEventListener && SP.addEventListener('voiceschanged', findVoice); } else box.classList.add('mute');
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopPlay(); hush(); } });
const wait = t => el('p', {className: 'wait', textContent: t}), oops = e => el('div', {className: 'stack'}, P(/turtleonly/.test(e) ? 'โค้ดนี้ใช้เครื่องมืออื่นนอกจาก turtle จึงดูทีละขั้นไม่ได้' : /net/.test(e) ? 'โหลดไม่สำเร็จ เช็กอินเทอร์เน็ต แล้วเปิดใหม่อีกครั้ง' : 'ตอนนี้โค้ดยังรันไม่ผ่าน จึงวาดให้ดูทีละขั้นไม่ได้ แก้โค้ดให้รันได้ก่อน แล้วเปิดใหม่อีกครั้ง', 'big'), P('ระหว่างนี้ยังแตะดูคำอธิบายทีละบรรทัดได้ในหน้า “อ่านโค้ด”', 'soft'));
async function load() { if (D.L) return D.L; if (/^[ \t]*(?:from|import)[ \t]+[^#\n]*\b(numpy|matplotlib|pylab|PIL|pandas|sympy|scipy|networkx)\b/m.test(D.src) || !/\bturtle\b/.test(D.src)) throw new Error('turtleonly'); if (!D.P) throw new Error('none'); return D.job ||= draw(small(D.P.src)).then(g => { D.got = g; crop = bounds(g.end); D.L = steps(D.C, D.P, g); [g.first, g.end, ...Object.values(g.snap), ...Object.values(g.turn).flat()].forEach(c => { c.d = null; }); g.snap = g.turn = null; if (!D.L.length) throw new Error('none'); return D.L; }); }
async function go(k, x) {
  stopPlay(); hush(); clearTimeout(ghost); const me = ++tick; D.tab = k; [...tabs.children].forEach(b => b.setAttribute('aria-selected', b.dataset.t === k)); bd.scrollTop = 0;
  if (k === 'code') return codeTab(x); bd.replaceChildren(wait('กำลังเตรียมภาพ รอสักครู่')); await new Promise(r => setTimeout(r, 40));
  try { await load(); } catch (e) { if (me === tick) bd.replaceChildren(oops(String(e))); return; } if (me !== tick) return; ({sum, step, quiz: quizTab})[k](x);
}
function sum() {
  let mList;
  const C = D.C, all = C.st, n = s => all.filter(x => x.sec === s), rows = [], span = s => { const a = n(s); return a.length ? `บรรทัด ${a[0].a + 1} ถึง ${a.at(-1).b + 1}` : ''; }; if (n('set').length) rows.push(['ค่าที่เปลี่ยนได้', 'ชื่อ ข้อความ สี และตัวเลข แก้ส่วนนี้ก่อนได้เลย', span('set')]); if (n('help').length) rows.push(['คำสั่งช่วยวาด', 'คำสั่งที่สร้างไว้ใช้ซ้ำ ไม่ต้องแก้', span('help')]); rows.push(['วาดลาย', `วาดทีละชั้นจากล่างขึ้นบน ${D.L.length} ขั้น ของที่วาดทีหลังจะอยู่ด้านบน`, span('draw')]);
  bd.replaceChildren(el('div', {className: 'two'}, el('div', {className: 'stack'}, el('div', {className: 'pic'}, show(D.got.end)), el('button', {type: 'button', className: 'go', textContent: 'ดูว่าวาดทีละขั้นอย่างไร', onclick: () => go('step')})),
    el('div', {className: 'stack'}, el('h3', {textContent: 'คณิตที่ซ่อนอยู่ในลายนี้'}), el('ul', {className: 'm'}, mList = maths(C).map(m => el('li', {}, el('b', {textContent: m.h + ' '}), ...rich(m.x)))), listen(() => mList.map(e => [e.textContent, e])), el('h3', {textContent: 'โค้ดแบ่งเป็นส่วน ๆ'}), el('ul', {className: 'm'}, rows.map(r => el('li', {}, el('b', {textContent: r[0]}), r[1], el('span', {className: 'soft', textContent: ' ' + r[2]})))))));
}
function step(i = 0) {
  const L = D.L, pic = el('div', {className: 'pic'}), t = el('h3'), say = el('div', {className: 'stack'}), cd = el('div'), where = el('p', {className: 'soft'}), fillB = el('div'), prev = el('button', {type: 'button', textContent: 'ย้อนกลับ'}), next = el('button', {type: 'button', className: 'go'}), auto = el('button', {type: 'button'}), hear = listen(() => all()), snd = el('button', {type: 'button', className: 'snd'}), no = el('p', {className: 'soft novoice', textContent: 'เครื่องนี้ไม่มีเสียงอ่านภาษาไทย จึงมีแต่เสียงติ๊งตามขั้น'}), all = () => [[t.textContent, t], ...texts(say)]; say.style.gap = '6px'; where.setAttribute('role', 'status'); let at = i;
  const label = () => { snd.textContent = sound ? 'ปิดเสียง' : 'เปิดเสียง'; snd.setAttribute('aria-pressed', sound); no.hidden = !sound || !!thai; };
  // เปิดเสียงไว้: อ่านทุกขั้นเอง และถ้าเล่นต่อเนื่องจะรอให้อ่านจบก่อนไปขั้นถัดไป
  const voice = () => { const n = at, step1 = () => { if (!play || at !== n) return; if (n >= L.length - 1) { stopPlay(); auto.textContent = 'เล่นต่อเนื่อง'; } else put(n + 1); }, soon = ms => { clearTimeout(play); if (play) play = setTimeout(step1, ms); }; ding(n, n === L.length - 1); if (sound && thai) { clearTimeout(play); setTimeout(() => { if (at === n && sound && box.open && D.tab === 'step') read2(all(), hear, () => soon(500)); }, 380); } else { hush(); soon(2600); } };
  snd.onclick = () => { sound = !sound; try { localStorage.setItem('python-explain-sound', sound ? 'on' : 'off'); } catch (e) {} label(); hush(); voice(); };
  const put = n => { hush(); at = n; const s = L[n], was = n ? L[n - 1].img : D.got.first; clearTimeout(ghost); pic.replaceChildren(focus(was, s.img)); ghost = setTimeout(() => pic.replaceChildren(show(s.img)), 1300); where.textContent = `ขั้นที่ ${n + 1} จาก ${L.length}${s.u.inner === 'hero' ? ' ตัวการ์ตูน' : s.part ? ' ' + s.part : ''}`; fillB.style.width = (n + 1) / L.length * 100 + '%'; t.replaceChildren(...rich(s.title)); say.replaceChildren(...s.say.map(x => P(x))); cd.replaceChildren(snippet(s.lines)); prev.disabled = !n; next.textContent = n === L.length - 1 ? 'เสร็จแล้ว ไปลองทาย' : 'ขั้นต่อไป'; auto.textContent = play ? 'หยุดเล่น' : 'เล่นต่อเนื่อง'; label(); voice(); };
  hear.addEventListener('click', () => { stopPlay(); auto.textContent = 'เล่นต่อเนื่อง'; });
  prev.onclick = () => { stopPlay(); put(at - 1); }; next.onclick = () => { stopPlay(); at === L.length - 1 ? go('quiz') : put(at + 1); }; auto.onclick = () => { if (play) { stopPlay(); hush(); auto.textContent = 'เล่นต่อเนื่อง'; return; } play = setTimeout(() => {}, 0); put(at === L.length - 1 ? 0 : at); };
  bd.replaceChildren(el('div', {className: 'two'}, el('div', {className: 'stack'}, pic, el('div', {className: 'pg'}, fillB), el('div', {className: 'nav'}, prev, next)), el('div', {className: 'stack'}, where, t, say, el('div', {className: 'snds'}, snd, hear), no, P('โค้ดของขั้นนี้', 'soft'), cd, auto))); put(at);
}
function codeTab(open) {
  const C = D.C, out = el('div', {className: 'stack'}), names = {start: 'เรียกเครื่องมือ', set: 'ค่าที่เปลี่ยนได้', pen: 'เตรียมปากกา', draw: 'วาดลาย', credit: 'ชื่อผู้ออกแบบ', tag: 'ป้ายชื่อ'}; let target = null;
  out.append(P('แตะบรรทัดที่อยากรู้ คำอธิบายจะขึ้นใต้บรรทัดนั้น', 'big'));
  const rows = L => L.flatMap(s => { const b = el('button', {type: 'button', className: 'ln'}, el('i', {textContent: s.a + 1}), el('span', {textContent: C.raw.slice(s.a, s.b + 1).join('\n')})), tip = el('div', {className: 'tip', hidden: true}); b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const on = tip.hidden; tip.hidden = !on; b.setAttribute('aria-expanded', on); if (on && !tip.childNodes.length) { tip.append(...tell(C, s).map(x => P(x)), listen(() => texts(tip))); if (s.n && s.sec !== 'set' && !/^[A-Z]/.test(s.t)) tip.append(P('หมายเหตุในโค้ด: ' + s.n, 'soft')); const k = D.L ? D.L.findIndex(x => x.lines.includes(s.a)) : -1; if (k >= 0) tip.append(el('button', {type: 'button', textContent: 'ดูภาพของบรรทัดนี้', onclick: () => go('step', k)})); } }; if (s.a === open) target = b; return [b, tip]; });
  for (const k of ['draw', 'set', 'start', 'pen', 'help', 'credit', 'tag']) {
    const L = C.st.filter(s => s.sec === k); if (!L.length) continue; const d = el('details', {className: 'sec', open: k === 'draw' || open !== undefined && L.some(s => s.a === open)});
    if (k === 'help' || k === 'tag' && L.length > 30) { const F = Object.keys(C.def).filter(n => C.def[n].sec === k && !C.def[n].in); if (k === 'help') { d.append(el('summary', {textContent: `คำสั่งช่วยวาด ${F.length} คำสั่ง`}), P('เป็นเครื่องมือที่สร้างไว้ให้ส่วน “วาดลาย” เรียกใช้ ไม่ต้องแก้ รู้แค่ว่าแต่ละคำสั่งทำอะไรก็พอ', 'soft'), el('div', {className: 'hp'}, F.flatMap(n => [el('code', {textContent: n}), el('span', {textContent: HELP[n] || (typeof W[n] === 'string' ? W[n] : '') || C.doc[n] || 'คำสั่งช่วยคำนวณ'})]))); } else d.append(el('summary', {textContent: names[k]}), P('ส่วนนี้วาดป้ายชื่อผู้ออกแบบ เลือกแบบป้ายได้ที่ TAG ในค่าที่เปลี่ยนได้ ไม่ต้องแก้โค้ดส่วนนี้')); }
    else { const s = el('summary', {textContent: `${names[k]} ${L.length} บรรทัด`}); d.append(s, ...rows(L)); }
    out.append(d);
  }
  bd.replaceChildren(out); if (target) { target.click(); target.scrollIntoView({block: 'center'}); }
}
const HELP = {fill: 'ระบายสีเต็มรูป', line: 'ลากเส้นต่อจุด', text: 'เขียนข้อความ ถ้ายาวไปจะย่อตัวอักษรให้เอง', dot: 'วาดวงกลมทึบ', at: 'หาจุดจากระยะและมุม', oval: 'หาจุดรอบวงรีหรือวงกลม', pill: 'หาจุดของสี่เหลี่ยมมุมมน', star: 'หาจุดของดาว', petal: 'หาจุดของกลีบดอก', heart: 'หาจุดของรูปหัวใจ', box: 'หาจุดของสี่เหลี่ยม', arc: 'หาจุดบนส่วนโค้ง', bend: 'หาจุดของเส้นโค้ง', poly: 'วาดชิ้นส่วนการ์ตูน มีเส้นขอบ', blob: 'วาดวงรีของตัวการ์ตูน', stroke: 'ลากเส้นของตัวการ์ตูน', pose: 'บอกตำแหน่งและขนาดของตัวการ์ตูน', ink: 'เลือกสีลาย วนใช้ไปเรื่อย ๆ', mix: 'ผสมสองสี', pen: 'จดเส้นของลายไว้ก่อน ยังไม่วาด', glow: 'จดรูปที่มีขอบสีไว้ก่อน ยังไม่วาด', paint: 'จดรูปที่ระบายสีไว้ก่อน ยังไม่วาด', spot: 'จดจุดของลายไว้ก่อน ยังไม่วาด', show: 'วางลายที่จดไว้ลงในกรอบ', form: 'เลือกทรงของชิ้นงาน', outline: 'หาเส้นขอบของแผ่น', loop: 'คำนวณขนาดหูห้อย', tag: 'ทรงของชิ้นงาน', word: 'เขียนข้อความบนตัวการ์ตูน', turn: 'หมุนรูปรอบจุดกลาง', closed: 'ลากเส้นรอบรูปให้ปิด', ring: 'ลากเส้นรอบรูปให้ปิด', polygon: 'หาจุดของรูปเหลี่ยมด้านเท่า', grow: 'สร้างหน้าใหม่ต่อจากด้านเดิม', dash: 'ลากเส้นประ', flap: 'วาดลิ้นสำหรับทากาว'};
function quizTab() {
  const Q = D.Q ||= quiz(D.C, D.src, D.L), out = el('div', {className: 'stack'}, P('ทายก่อน แล้วค่อยกดดูเฉลย เฉลยเป็นภาพที่รันจากโค้ดจริง', 'big')), mine = D, me = tick;
  Q.forEach((q, i) => {
    const ans = el('div', {className: 'stack', hidden: true}), op = el('div', {className: 'op'}), card = el('div', {className: 'q'}, el('h3', {}, `ข้อ ${i + 1} `, ...rich(q.q))); ans.setAttribute('role', 'status'); if (q.code) card.append(el('div', {className: 'cd'}, el('div', {}, el('i', {textContent: q.q.match(/\d+/)[0]}), el('span', {textContent: q.code}))));
    const reveal = async k => {
      if (!ans.hidden) return; ans.hidden = false; const B = [...op.children]; if (q.o) { B.forEach((b, j) => { b.disabled = true; b.style.opacity = 1; if (j === q.k) b.classList.add('yes'); else if (j === k) b.classList.add('no'); }); } else op.remove(); ans.replaceChildren(wait('กำลังรันโค้ดที่เปลี่ยนแล้ว'));
      let r; try { r = q.res ||= (await draw(small(q.src))).end; } catch (e) { ans.replaceChildren(P('รันเฉลยไม่สำเร็จ ลองเปิดใหม่อีกครั้ง')); return; } if (mine !== D) return;
      const b = bounds(r), x = Math.min(b.x, crop.x), y = Math.min(b.y, crop.y), B2 = {x, y, w: Math.max(b.x + b.w, crop.x + crop.w) - x, h: Math.max(b.y + b.h, crop.y + crop.h) - y}, end = D.got.end;
      ans.replaceChildren(q.o && k !== undefined ? P(k === q.k ? 'ทายถูกแล้ว' : `คำตอบคือ ${q.o[q.k]}`, 'big') : '', el('div', {className: 'ab'}, el('figure', {}, el('div', {className: 'pic'}, show(end, B2)), el('figcaption', {textContent: 'เดิม'})), el('figure', {}, el('div', {className: 'pic'}, q.only && q.kind === 'color' ? focus(end, r, B2) : show(r, B2)), el('figcaption', {textContent: q.kind === 'cut' ? 'เมื่อลบบรรทัดนั้น' : 'เปลี่ยนแล้ว'}))), ...q.why.map(w => P(w)), listen(() => texts(ans)));
      if (q.set && !wall) ans.append(el('button', {type: 'button', textContent: 'ใช้ค่านี้ในงานของเรา', onclick: () => { code.value = swap(code.value, q.set[0], q.set[1]); code.dispatchEvent(new Event('input', {bubbles: true})); box.close(); runB.click(); }}));
    };
    if (q.o) q.o.forEach((o, j) => op.append(el('button', {type: 'button', textContent: o, onclick: () => reveal(j)}))); else op.append(el('button', {type: 'button', className: 'go', textContent: 'ทายแล้ว ดูเฉลย', onclick: () => reveal()})); card.append(op, ans); out.append(card);
  });
  if (!Q.length) out.append(P('ลองเปลี่ยนตัวเลขหรือสีในโค้ด ทายว่าภาพจะเป็นอย่างไร แล้วกดรันดู')); out.append(el('div', {className: 'q'}, P(wall ? 'ชอบลายนี้ ลองเอาโค้ดไปเปลี่ยนเป็นแบบของเราได้' : 'ปิดหน้านี้ แล้วลองเปลี่ยนค่าในงานของเราเองได้เลย'), el('button', {type: 'button', className: 'go', textContent: wall ? 'ลองแก้ในห้องทดลอง' : 'ไปแก้งานของเรา', onclick: () => { box.close(); if (wall) document.getElementById('lab').click(); }}))); bd.replaceChildren(out);
}
function start(e, given, name) {
  const src = (given ?? code.value).replace(/\r/g, ''); if (!src.trim()) return; if (!D || D.src !== src) { const C = read(src); D = {src, C, P: plan(C, src)}; }
  hName.textContent = 'อธิบายโค้ด ' + (name || window.PY_PAGE && PY_PAGE.now ? name || PY_PAGE.now.name : name || ''); box.showModal(); go('sum');
}
window.PY_EXPLAIN.make = async src => { const C = read(src); D = {src, C, P: plan(C, src)}; await load(); D.Q = quiz(C, src, D.L); return D; }; window.PY_EXPLAIN.draw = s => draw(small(s)); window.PY_EXPLAIN.diff = diff; window.PY_EXPLAIN.spoken = spoken;
// ปุ่มเปิด: ใต้ภาพ และข้างปุ่มรันโค้ด
const mk = id => el('button', {type: 'button', id, className: 'exOpen', textContent: 'อธิบายโค้ด', onclick: start}), save = document.getElementById('save'); document.head.append(el('style', {textContent: 'button.exOpen{background:#ffd43b;color:#1c1910;border-color:#ffd43b}body #one .row:has(>#exBtn)>:last-child:nth-child(even){grid-column:1/-1}'}));
window.PY_EXPLAIN.show = (src, name) => start(null, src, name);
if (wall) return;
if (lab) runB.parentNode.append(mk('exBtn')); else { const r = save && save.closest('.row'); if (r) save.after(mk('exBtn')); runB.after(mk('exBtn2')); }
})();
