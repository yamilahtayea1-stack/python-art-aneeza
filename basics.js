{
const $ = i => document.getElementById(i), L = window.LEVELS, M = window.MISSIONS, API = (window.BASICS_SHEET || '').trim();
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const mem = {}, get = k => { try { const v = localStorage.getItem(k); return v === null ? mem[k] ?? null : JSON.parse(v); } catch (e) { return mem[k] ?? null; } };
const put = (k, v) => { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- ข้อมูลนักเรียน แยกตามชั้นและเลขที่ ----------
let user = get('basics-user'), st;
const key = () => 'basics-' + (user ? user.room + '-' + user.no : 'guest');
const load = () => { st = get(key()) || {done: {}, tries: {}, peek: {}, code: {}}; };
const keep = () => put(key(), st); load();
const lvDone = l => ['f', 'a', 'b'].filter(x => st.done[`l${l.id}-${x}`]).length;

// ---------- ส่งผลเข้า Google Sheets ถ้าเน็ตหลุดจะเก็บไว้ส่งภายหลัง ----------
let sending = false;
const note = t => { $('sync').textContent = t; };
async function flush() {
  if (!API || sending || !(get('basics-queue') || []).length) return; sending = true; note('กำลังส่งผลให้ครู');
  try {
    let q;
    while ((q = get('basics-queue') || []).length) {
      const r = await fetch(API, {method: 'POST', body: JSON.stringify(q[0])}).then(r => r.json());
      if (!r.ok) throw 0;
      put('basics-queue', (get('basics-queue') || []).slice(1));
    }
    note('ส่งผลให้ครูครบแล้ว');
  } catch (e) { note('ยังส่งผลไม่ได้ ระบบเก็บไว้และจะลองส่งใหม่เอง'); }
  sending = false;
}
function report(item, title, code) {
  if (!API || !user) return;
  put('basics-queue', [...(get('basics-queue') || []), {act: 'basic', ...user, item, title, tries: st.tries[item] || 1, peek: !!st.peek[item], code: code || ''}]); flush();
}
addEventListener('online', flush); setInterval(flush, 60000);
function pass(item, title, code) { const first = !st.done[item]; st.done[item] = 1; keep(); if (first) report(item, title, code); return first; }

// ---------- ตัวรัน Python ----------
const CDN = 'https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/';
let ready = null;
const js = u => new Promise((ok, no) => { const s = el('script', {src: u}); s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s); });
const python = () => ready ||= js(CDN + 'skulpt.min.js').then(() => js(CDN + 'skulpt-stdlib.js')).catch(e => { ready = null; throw e; });
let live = null;
const stopAll = () => { if (live) { live.stop = true; live.cancel?.(); } };
// inputs เป็นลิสต์ = โหมดตรวจ, ask เป็นฟังก์ชัน = ถามผู้เรียน
async function run(src, {inputs, ask, write = () => {}, pic}) {
  try { await python(); } catch (e) { return {out: '', err: {head: 'โหลดตัวรัน Python ไม่ได้', text: 'ตรวจอินเทอร์เน็ต แล้วกดรันอีกครั้ง'}}; }
  stopAll();
  const job = live = {stop: false}; let out = '', lines = 0, spent = 0, t0 = Date.now(), k = 0;
  const HALT = {halt: 1}, LONG = {long: 1}, NEED = {need: 1}, tur = /\bturtle\b/.test(src);
  const box = pic || el('div', {style: 'position:fixed;left:-9999px;top:0;width:300px;height:300px'}); if (tur && !pic) document.body.append(box);
  const guard = () => { if (job.stop) throw HALT; if (spent + Date.now() - t0 > (tur ? 20000 : 6000)) throw LONG; };
  Sk.configure({
    __future__: Sk.python3, inputfunTakesPrompt: true, killableWhile: true, killableFor: true, yieldLimit: 80, execLimit: null,
    output: s => { out += s; lines += s.split('\n').length - 1; if (lines > 400 || out.length > 40000) throw LONG; write(s); },
    read: f => { if (Sk.builtinFiles?.files[f] === undefined) throw new Error('File not found: ' + f); return Sk.builtinFiles.files[f]; },
    inputfun: p => {
      if (inputs) { if (k >= inputs.length) throw NEED; return inputs[k++]; }
      spent += Date.now() - t0;
      return new Promise((ok, no) => { job.cancel = () => no(HALT); ask(String(p || ''), v => { t0 = Date.now(); out += (p || '') + v + '\n'; ok(v); }); });
    }
  });
  (Sk.TurtleGraphics ||= {}).target = box; Sk.TurtleGraphics.width = 300; Sk.TurtleGraphics.height = 300;
  let err = null;
  try { await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, src, true), {'*': guard}); }
  catch (e) { err = say(e, src); }
  if (tur && !pic) box.remove(); if (live === job) live = null;
  return {out, err};
}

// ---------- แปลข้อผิดพลาดเป็นภาษาไทย ----------
const strip = s => s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""').replace(/#.*/, '');
function syntax(src, line) {
  const A = src.split('\n');
  for (let i = 0; i < A.length; i++) {
    const raw = A[i], s = strip(raw), n = `บรรทัดที่ ${i + 1} `;
    const ind = x => x.match(/^ */)[0].length, pv = A.slice(0, i).filter(x => strip(x).trim()).pop();
    if (s.trim() && pv !== undefined && ind(raw) > ind(pv) && !/[:,([]\s*$/.test(strip(pv)) && i + 1 <= line) return [i + 1, n + 'เยื้องเข้ามาเกิน ลบช่องว่างหน้าบรรทัดออก'];
    if (/[“”‘’]/.test(s)) return [i + 1, n + 'ใช้เครื่องหมายคำพูดแบบโค้ง เปลี่ยนเป็นแบบตรง " "'];
    if (/["']/.test(s.replace(/""/g, ''))) return [i + 1, n + 'เปิดเครื่องหมายคำพูดแล้วยังไม่ปิด'];
    if (/^\s*(if|elif|else|for|while|def)\b/.test(s) && !/:/.test(s.replace(/\[[^\]]*\]/g, ''))) return [i + 1, n + 'ขาดเครื่องหมาย : ท้ายบรรทัด'];
    if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=(?!=)/.test(s)) return [i + 1, n + 'ถ้าจะถามว่าเท่ากันไหม ใช้ == สองขีด'];
    const o = (s.match(/[([]/g) || []).length, c = (s.match(/[)\]]/g) || []).length;
    if (o > c && !/[,([]\s*$/.test(s)) return [i + 1, n + 'วงเล็บเปิดมากกว่าวงเล็บปิด เติม ) หรือ ]'];
    if (c > o && !A.slice(0, i).some(x => /[,([]\s*$/.test(strip(x)))) return [i + 1, n + 'มีวงเล็บปิดเกินมา'];
    if (/""\s+[\w(]|[\w)]\s*""/.test(s) && !/\b(in|and|or|not|return|if|else|elif|while|print)\s*""/.test(s) && !/""\s+(in|and|or|if|else|not|for)\b/.test(s)) return [i + 1, n + 'ข้อความกับค่าอื่นติดกัน ใส่ , คั่น'];
    if (/[\u0E00-\u0E7F]/.test(s)) return [i + 1, n + 'มีภาษาไทยอยู่นอกเครื่องหมายคำพูด ใส่ " " ครอบ'];
    if (/^\s*(if|elif|else|for|while|def)\b.*:\s*$/.test(s)) { let j = i + 1; while (j < A.length && !strip(A[j]).trim()) j++; const w = x => x.match(/^\s*/)[0].length; if (j >= A.length || w(A[j]) <= w(raw)) return [i + 1, `ใต้บรรทัดที่ ${i + 1} ต้องมีคำสั่งที่เยื้องเข้าไป 4 ช่อง`]; }
  }
  return [line, `ดูรูปแบบคำสั่งบรรทัดที่ ${line || '?'} และบรรทัดก่อนหน้า`];
}
function say(e, src) {
  if (e?.nativeError?.halt || e?.nativeError?.long || e?.nativeError?.need) e = e.nativeError;
  if (e?.halt) return {head: 'หยุดแล้ว', text: 'กดรันเพื่อเริ่มใหม่', soft: 1};
  if (e?.long) return {head: 'โค้ดทำงานไม่จบ ระบบจึงหยุดให้', text: 'ดูลูป while ว่ามีบรรทัดที่พาไปสู่จุดหยุดหรือยัง'};
  if (e?.need) return {head: 'โค้ดขอรับค่ามากกว่าที่โจทย์ป้อนให้', text: 'นับจำนวน input() ให้ตรงกับโจทย์'};
  const raw = String(e?.toString?.() || e), ty = (raw.match(/^\w+(?=:)/) || ['Error'])[0]; let ln = e?.traceback?.[0]?.lineno || +(raw.match(/on line (\d+)/) || [])[1] || 0, m, t;
  const total = src.split('\n').length; if (ln > total) ln = total;
  if (/^(SyntaxError|IndentationError|TokenError|ParseError)/.test(ty) || /bad (input|token)|EOF/.test(raw)) { [ln, t] = syntax(src, ln); if (/Indentation|unindent/i.test(raw) && /^ดูรูปแบบ/.test(t)) t = `ช่องว่างหน้าบรรทัดที่ ${ln} ไม่ตรงกับกลุ่มเดียวกัน`; }
  else if (ty === 'NameError') { m = raw.match(/name '([^']+)'/); t = `ไม่รู้จักชื่อ ${m ? m[1] : ''} ตรวจตัวสะกด ตัวพิมพ์ใหญ่เล็ก หรือสร้างตัวแปรก่อนใช้`; }
  else if (ty === 'UnboundLocalError') t = 'ใช้ตัวแปรในฟังก์ชันก่อนให้ค่า';
  else if (ty === 'TypeError') t = /argument/.test(raw) ? 'จำนวนค่าที่ส่งให้ฟังก์ชันไม่ตรงกับที่ฟังก์ชันรอรับ' : /None/.test(raw) ? 'กำลังคำนวณกับ None ตรวจว่าฟังก์ชันมี return แล้วหรือยัง' : 'ใช้ข้อมูลคนละชนิดด้วยกัน เช่น ข้อความกับตัวเลข ลองแปลงด้วย int() หรือ str()';
  else if (ty === 'ValueError') t = 'แปลงค่าเป็นตัวเลขไม่ได้ ตรวจค่าที่ป้อน ถ้ามีทศนิยมใช้ float()';
  else if (ty === 'IndexError') t = 'เรียกตำแหน่งเกินขอบ ตำแหน่งแรกคือ 0 ตำแหน่งสุดท้ายคือจำนวนสมาชิกลบ 1';
  else if (ty === 'ZeroDivisionError') t = 'หารด้วย 0 ไม่ได้';
  else if (ty === 'AttributeError') t = 'ข้อมูลชนิดนี้ไม่มีคำสั่งที่เรียก ตรวจตัวสะกดหลังจุด';
  else if (/Import|ModuleNotFound/.test(ty)) t = 'หน้านี้ไม่มีโมดูลที่เรียก ใช้ได้เช่น math, random, turtle';
  else t = 'อ่านข้อความด้านล่างแล้วตรวจบรรทัดที่ระบุ';
  return {head: ln ? `ติดที่บรรทัด ${ln}` : 'มีข้อผิดพลาด', text: t, raw};
}

// ---------- ตรวจคำตอบ ----------
const tidy = s => s.replace(/\r/g, '').split('\n').map(x => x.trim().replace(/\s+/g, ' ')).join('\n').trim();
function same(a, b) {
  a = tidy(a); b = tidy(b); if (a === b) return true;
  const A = a.split('\n'), B = b.split('\n'); if (A.length !== B.length) return false;
  return A.every((x, i) => { const p = x.split(' '), q = B[i].split(' '); return p.length === q.length && p.every((u, j) => { const v = q[j]; if (u === v) return true; const n = /^-?\d+(\.\d+)?$/; return n.test(u) && n.test(v) && Math.abs(u - v) < (/\.\d*[1-9]/.test(v) ? .006 : 1e-9); }); });
}
const CHK = {
  outfit: o => { const a = tidy(o).split('\n'), c = a.pop(); return c === '12' && a.length === 12 && new Set(a).size === 12 && a.every(x => x.split(' ').length === 3); },
  dice: o => { const n = +(tidy(o).split('\n').pop().match(/([\d.]+)$/) || [])[1]; return n > .105 && n < .23; }
};
async function check(q, code) {
  const bare = code.split('\n').map(s => s.replace(/^((?:[^#"']|"[^"]*"|'[^']*')*)#.*/, '$1')).join('\n');
  for (const [r, t] of q.must || []) if (!new RegExp(r, 'm').test(bare)) return {ok: false, why: t};
  for (const [r, t] of q.ban || []) if (new RegExp(r).test(bare)) return {ok: false, why: t};
  for (const T of q.tests || [{}]) {
    const r = await run(code + (T.add ? '\nprint("@@")\n' + T.add : ''), {inputs: T.in || []});
    if (r.err) return {ok: false, err: r.err, T};
    const o = T.add ? r.out.split('@@\n').pop() : r.out;
    if (q.chk ? !CHK[q.chk](o) : !same(o, T.out)) return {ok: false, T, got: tidy(o)};
  }
  return {ok: true};
}

// ---------- หน้าต่างเขียนโค้ด ----------
const paint = s => esc(s).replace(/(&quot;.*?&quot;|&#39;.*?&#39;)|(#.*)|\b(if|elif|else|for|while|in|def|return|import|from|and|or|not|break|continue|True|False|None)\b|\b(print|input|int|float|str|len|range|sum|max|min|sorted|round)\b(?=\()|\b(\d+(?:\.\d+)?)\b/gm, (x, s, c, k, b, m) => s ? `<span class="s">${s}</span>` : c ? `<span class="c">${c}</span>` : k ? `<span class="k">${k}</span>` : b ? `<span class="b">${b}</span>` : `<span class="m">${m}</span>`);
function editor(id, start, {onCheck, onRun, checkText = 'ตรวจคำตอบ', onSend} = {}) {
  const ta = el('textarea', {id: 'code', spellcheck: false, autocapitalize: 'off', autocomplete: 'off', value: st.code[id] ?? start}); ta.setAttribute('aria-label', 'เขียนโค้ด Python'); ta.setAttribute('autocorrect', 'off');
  const pre = el('pre'); pre.setAttribute('aria-hidden', 'true');
  const ed = el('div', {className: 'ed'}, pre, ta), out = el('div', {className: 'out'}), keys = el('div', {className: 'keys'}), acts = el('div', {className: 'acts'});
  // แต่ละบรรทัดตัดขึ้นบรรทัดใหม่เองเมื่อจอแคบ เลขบรรทัดจึงยังตรง
  const draw = () => { pre.innerHTML = ta.value.split('\n').map(x => `<div>${paint(x) || ' '}</div>`).join(''); };
  const ins = (t, back = 0) => { ta.focus({preventScroll: true}); ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); if (back) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - back; ta.dispatchEvent(new Event('input')); };
  ta.oninput = () => { st.code[id] = ta.value; keep(); draw(); };
  ta.onkeydown = e => {
    if (e.isComposing) return; const a = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', a - 1) + 1, a);
    if (e.key === 'Tab' && !e.shiftKey && !ta.dataset.esc) { e.preventDefault(); ins('    '); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go.click(); }
    else if (e.key === 'Enter') { e.preventDefault(); ins('\n' + line.match(/^ */)[0] + (/:\s*$/.test(line) ? '    ' : '')); }
    else if (e.key === 'Backspace' && a === ta.selectionEnd && /^( {4})+$/.test(line)) { e.preventDefault(); ta.setSelectionRange(a - 4, a); ins(''); }
    if (e.key === 'Escape') ta.dataset.esc = 1; else if (e.key !== 'Tab') delete ta.dataset.esc;
  };
  for (const [t, v, b, l] of [['เยื้อง', '    '], ['( )', '()', 1], ['" "', '""', 1], [':'], ['='], ['=='], [','], ['+'], ['-'], ['*'], ['/'], ['%'], ['<'], ['>'], ['[ ]', '[]', 1], ['_'], ['#']]) { const k = el('button', {type: 'button', textContent: t}); k.onpointerdown = e => e.preventDefault(); k.onclick = () => ins(v || t, b); keys.append(k); }
  const go = el('button', {className: 'go', textContent: 'รัน'}), stop = el('button', {textContent: 'หยุด', hidden: true}), redo = el('button', {textContent: 'เริ่มใหม่'}), ck = onCheck && el('button', {className: 'go', textContent: checkText});
  const busy = b => { stop.hidden = !b; go.disabled = b; if (ck) ck.disabled = b; };
  const idle = () => out.replaceChildren(el('span', {className: 'h', textContent: 'กดรันแล้วดูผลตรงนี้'}));
  const problem = (e, to) => { to.append(el('p', {style: 'color:#ffb3c6;margin:8px 0 0'}, el('b', {textContent: e.head}), el('br'), e.text)); if (e.raw) to.append(el('small', {textContent: e.raw, style: 'color:#b9c5f2'})); };
  go.onclick = async () => {
    busy(true); const h = el('span', {className: 'h', textContent: window.Sk ? 'ผลลัพธ์' : 'กำลังโหลดตัวรัน Python ครั้งแรกอาจรอสักครู่'}), p = el('pre'); out.replaceChildren(h, p);
    let pic = null; if (/\bturtle\b/.test(ta.value)) { pic = el('div', {className: 'turtle'}); out.append(pic); }
    const code = ta.value;
    const r = await run(code, {pic, write: s => { h.textContent = 'ผลลัพธ์'; p.append(s); out.scrollTop = 1e6; }, ask: (q, ok) => {
      h.textContent = 'ผลลัพธ์'; p.append(q); const i = el('input', {id: 'stdin', autocomplete: 'off'}), f = el('form', {}, i, el('button', {textContent: 'ส่งค่า'})); i.setAttribute('aria-label', 'พิมพ์ค่าให้โปรแกรม'); i.placeholder = 'พิมพ์ค่าแล้วกด Enter';
      p.after(f); i.focus({preventScroll: true}); f.onsubmit = e => { e.preventDefault(); f.remove(); p.append(i.value + '\n'); ok(i.value); }; }});
    out.querySelector('form')?.remove(); h.textContent = 'ผลลัพธ์'; if (r.err) problem(r.err, out); else if (!r.out && !pic) h.textContent = 'รันจบแล้ว แต่ไม่มีคำสั่งแสดงผล ลองใช้ print()';
    busy(false); onRun?.(r, code);
  };
  stop.onclick = stopAll;
  redo.onclick = () => { stopAll(); ta.value = start; ta.oninput(); idle(); };
  if (ck) ck.onclick = async () => { busy(true); await onCheck(ta.value, window.Sk ? null : 0); busy(false); };
  acts.append(go, ...(ck ? [ck] : []), stop, redo); if (onSend) { const c = el('button', {textContent: 'คัดลอกโค้ด'}); c.onclick = async () => { try { await navigator.clipboard.writeText(ta.value); c.textContent = 'คัดลอกแล้ว'; } catch (e) { ta.select(); c.textContent = 'กดคัดลอกจากเมนูเครื่อง'; } }; acts.append(c); if (API) { const s = el('button', {textContent: 'ส่งโค้ดให้ครู'}); s.onclick = () => onSend(ta.value, s); acts.append(s); } }
  idle(); draw(); return el('div', {className: 'win'}, el('div', {className: 'bar', textContent: 'โค้ดของฉัน.py'}), ed, keys, acts, out);
}

function party() {
  if (calm) return; const box = el('div', {className: 'party'}), C = ['#f0386b', '#ff8a00', '#0ca678', '#1c7ed6', '#7a4fd0', '#ffd43b'];
  for (let i = 0; i < 46; i++) { const p = el('i'); p.style.cssText = `left:${Math.random() * 100}%;background:${C[i % 6]};animation-delay:${Math.random() * .5}s;--x:${Math.random() * 120 - 60}px;border-radius:${i % 3 ? 3 : 50}px`; box.append(p); }
  document.body.append(box); setTimeout(() => box.remove(), 3200);
}
// ---------- โจทย์ที่ตรวจได้ ใช้ร่วมกันทุกด่านและภารกิจ ----------
function task(item, title, q, after) {
  const msg = el('div', {className: 'msg', hidden: true}); msg.setAttribute('role', 'status');
  const goal = q.goal || (q.tests[0].add ? q.tests.map(t => `${t.add.replace(/^print\((.*)\)$/, '$1')} → ${t.out}`).join('\n') : q.tests[0].in ? q.tests.map(t => `ป้อน ${t.in.join(', ')} → ${t.out}`).join('\n') : q.tests[0].out);
  const hint = el('button', {textContent: 'ขอคำใบ้'}), sol = el('button', {textContent: 'ดูเฉลย', hidden: (st.tries[item] || 0) < 3 && !st.done[item]}), help = el('div');
  hint.onclick = () => { help.replaceChildren(el('p', {className: 'goal', textContent: 'คำใบ้: ' + q.hint})); };
  sol.onclick = () => { if (!st.done[item]) { st.peek[item] = 1; keep(); } help.replaceChildren(el('p', {className: 'lbl', textContent: 'เฉลยแบบหนึ่ง ลองอ่านให้เข้าใจแล้วพิมพ์เอง'}), el('pre', {className: 'code', innerHTML: paint(q.sol)})); };
  const left = el('div', {className: 'tell'}, el('p', {textContent: q.say}), el('p', {className: 'lbl', textContent: 'เป้าหมาย'}), el('div', {className: 'goal mono', textContent: goal}), el('div', {className: 'next'}, hint, sol), help);
  const ed = editor(item, q.code, {onCheck: async code => {
    msg.hidden = false; msg.className = 'msg'; msg.textContent = 'กำลังตรวจ';
    if (!code.trim()) { msg.textContent = 'ยังไม่มีโค้ด เริ่มเขียนก่อนนะ'; return; }
    const r = await check(q, code); if (r.err?.head?.startsWith('โหลด') || r.err?.soft) { msg.textContent = r.err.head + ' ' + r.err.text; return; }
    if (!st.done[item]) st.tries[item] = (st.tries[item] || 0) + 1; keep();
    if (r.ok) { pass(item, title, code); msg.className = 'msg good'; msg.replaceChildren(el('b', {textContent: 'ถูกต้อง ผ่านแล้ว!'}), el('p', {textContent: 'ถ้าเพื่อนถาม ลองอธิบายว่าแต่ละบรรทัดทำอะไร'})); sol.hidden = false; party(); after?.(msg); return; }
    msg.className = 'msg bad';
    msg.replaceChildren(el('b', {textContent: r.err ? r.err.head : r.why ? 'อีกนิดเดียว' : 'ผลยังไม่ตรงเป้าหมาย'}), el('p', {textContent: r.err ? r.err.text : r.why || (q.chk ? 'เทียบผลของเรากับเป้าหมายอีกครั้ง: ' + q.goal : r.T.in ? `เมื่อป้อน ${r.T.in.join(', ')}` : r.T.add ? `เมื่อเรียก ${r.T.add}` : 'เทียบทีละบรรทัด')}));
    if (r.err && r.T?.in && !/^SyntaxError/.test(r.err.raw)) msg.append(el('p', {textContent: `ตอนทดสอบด้วยค่า ${r.T.in.join(', ')}`}));
    if (!r.err && !r.why && !q.chk) msg.append(el('div', {className: 'cmp'}, el('div', {}, 'ควรได้', el('pre', {textContent: r.T.out})), el('div', {}, 'ของเราได้', el('pre', {textContent: r.got || '(ไม่มีผล)'}))));
    if (st.tries[item] >= 3) sol.hidden = false;
  }});
  return el('div', {className: 'two'}, left, el('div', {}, ed, msg));
}

// ---------- หน้าด่าน ----------
const W = $('work'), STEP = [['see', 'ดู'], ['g', 'ทาย'], ['t', 'ลอง'], ['f', 'ซ่อม'], ['a', 'ทำเอง 1'], ['b', 'ทำเอง 2']];
const to = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
const goBtn = (t, h, c = 'go') => { const b = el('button', {className: c, textContent: t}); b.onclick = () => to(h); return b; };
const talk = (t, img = 'aneesa-point-still.webp') => el('div', {className: 'talk'}, el('img', {src: img, alt: 'ครูอานีซา'}), el('p', {textContent: t}));
function level(l, s) {
  const id = x => `l${l.id}-${x}`, i = STEP.findIndex(x => x[0] === s), nx = STEP[i + 1], name = `ด่าน ${l.id} ${l.t}`;
  const next = () => el('div', {className: 'next'}, nx ? goBtn(`ต่อไป: ${nx[1]}`, `l${l.id}-${nx[0]}`) : l.id < 10 ? goBtn(`ไปด่าน ${l.id + 1}`, `l${l.id + 1}`) : goBtn('ไปทำโครงงาน', 'project'), ...(!nx && l.id >= 6 ? [goBtn('ไปห้องภารกิจ', 'missions', '')] : []));
  const nav = el('nav', {className: 'steps'}); nav.setAttribute('aria-label', 'ขั้นตอนในด่าน');
  for (const [k, t] of STEP) { const b = goBtn(t, `l${l.id}-${k}`, st.done[id(k)] ? 'd' : ''); if (k === s) b.setAttribute('aria-current', 'step'); nav.append(b); }
  let body;
  if (s === 'see') { st.done[id('see')] = 1; keep(); const x = editor(id('see'), l.code); body = el('div', {}, el('div', {className: 'two'}, el('div', {className: 'tell'}, talk(l.story), el('p', {className: 'lbl', textContent: 'จำให้ได้'}), el('ul', {}, ...l.pts.map(p => el('li', {textContent: p})))), x), next()); }
  if (s === 'g') {
    const g = l.guess, box = el('div', {className: 'opts'}), msg = el('div', {className: 'msg', hidden: true}); msg.setAttribute('role', 'status'); const tail = el('div');
    g.opts.forEach((o, n) => { const b = el('button', {textContent: o}); b.onclick = () => { [...box.children].forEach((c, j) => { c.disabled = true; if (j === g.ans) c.classList.add('yes'); }); if (n !== g.ans) b.classList.add('nope'); st.tries[id('g')] = (st.tries[id('g')] || 0) + 1; pass(id('g'), name + ' ทาย'); msg.hidden = false; msg.className = 'msg ' + (n === g.ans ? 'good' : 'bad'); msg.replaceChildren(el('b', {textContent: n === g.ans ? 'ทายถูก!' : 'ยังไม่ใช่ คำตอบคือกรอบเส้นทึบ'}), el('p', {textContent: g.why})); tail.replaceChildren(next()); }; box.append(b); });
    body = el('div', {className: 'two'}, el('div', {}, el('p', {textContent: 'อ่านโค้ดในหัวก่อน อย่าเพิ่งรัน' + (g.in ? ` สมมติเราป้อน ${g.in.join(' แล้ว ')}` : '')}), el('pre', {className: 'code', innerHTML: paint(g.code)})), el('div', {}, el('p', {className: 'lbl', textContent: 'หน้าจอจะแสดงอะไร'}), box, msg, tail));
  }
  if (s === 't') { const tail = el('div'), say = el('p', {textContent: '', role: 'status'}); if (st.done[id('t')]) tail.append(next()); body = el('div', {className: 'two'}, el('div', {className: 'tell'}, talk(l.play.say, 'aneesa-hi-still.webp'), say), el('div', {}, editor(id('t'), l.play.code, {onRun: (r, code) => { if (r.err) return; if (code.trim() === l.play.code.trim() && !st.done[id('t')]) { say.textContent = 'รันได้แล้ว ลองแก้โค้ดสักจุดแล้วรันอีกครั้ง'; return; } say.textContent = 'เยี่ยม แก้แล้วรันได้ ผลเปลี่ยนตามที่คิดไหม'; pass(id('t'), name + ' ลอง', code); tail.replaceChildren(next()); }}), tail)); }
  const q = {f: l.fix, a: l.make[0], b: l.make[1]}[s];
  if (q) body = task(id(s), `${name} ${STEP[i][1]}`, q, m => { nav.children[i].classList.add('d'); m.append(next()); });
  W.style.setProperty('--c', `color-mix(in srgb,${HUE[l.id - 1]} 42%,#fff)`); W.className = 'band tint';
  W.replaceChildren(head(name, l.sub, isle(l.sign, HUE[l.id - 1], lvDone(l) === 3)), nav, body);
}
function mission(m) {
  const item = 'm-' + m.id, L2 = M.filter(x => x.g === m.g), nx = L2[L2.indexOf(m) + 1], [color, draw] = window.ART[m.id]; let k = 0, n = 0;
  const pic = el('span'), cap = el('span', {className: 'cap'}), play = el('button', {type: 'button', className: 'play'}, pic, cap);
  const show = () => { const [g, t] = draw(k); pic.innerHTML = `<svg viewBox="0 0 240 180" aria-hidden="true">${g}</svg>`; cap.textContent = t; pic.className = ''; void pic.offsetWidth; pic.className = k ? 'pop' : ''; }; play.onclick = () => { k++; show(); }; show();
  const way = el('ol', {className: 'way'}, ...['คิดด้วยมือ', 'เขียนโค้ด', 'ผ่านภารกิจ'].map(t => el('li', {textContent: t}))), mark = i => [...way.children].forEach((x, j) => x.classList.toggle('on', j < i));
  const a = el('input', {id: 'hand', inputMode: 'text', autocomplete: 'off', placeholder: 'คำตอบ'}), r = el('p', {className: 'ans'}), f = el('form', {className: 'hand'}, a, el('button', {textContent: 'ตรวจ'})), more = el('div', {className: 'lab', hidden: !st.done[item]}); r.setAttribute('role', 'status');
  a.setAttribute('aria-label', 'คำตอบที่คิดด้วยมือ'); mark(st.done[item] ? 3 : 0);
  f.onsubmit = e => { e.preventDefault(); const v = parseFloat(a.value.replace(/,/g, '').replace('−', '-')); if (Number.isNaN(v)) { r.textContent = 'พิมพ์คำตอบเป็นตัวเลขก่อนนะ'; return; } n++; const ok = Math.abs(v - m.hand.a) < 1e-6; r.textContent = ok ? 'ถูกต้อง ' + m.hand.how : n < 2 ? 'ยังไม่ใช่ ลองคิดอีกครั้ง' : 'เฉลย ' + m.hand.how; r.className = 'ans ' + (ok ? 'y' : 'n'); if (ok || n > 1) { more.hidden = false; if (!st.done[item]) mark(1); } };
  more.append(el('h3', {textContent: 'ให้โค้ดช่วยตรวจ'}), task(item, `ภารกิจ ${m.g} ${m.t}`, m, x => { mark(3); x.append(el('div', {className: 'next'}, nx ? goBtn('ภารกิจถัดไป: ' + nx.t, 'm-' + nx.id) : goBtn('กลับห้องภารกิจ', 'missions'))); }));
  W.style.setProperty('--c', color); W.className = 'band tint';
  W.replaceChildren(
    el('header', {className: 'mh'}, el('div', {className: 'mt'}, goBtn('‹ ห้องภารกิจ', 'missions', 'back'), el('h2', {textContent: m.t}), el('p', {textContent: m.topic}), el('div', {className: 'chips'}, el('span', {textContent: m.g}), ...m.use.map(u => { const c = goBtn('ด่าน ' + u, 'l' + u, 'chip'); c.style.setProperty('--h', HUE[u - 1]); return c; }))), play), way,
    el('div', {className: 'ask'}, el('div', {className: 'bub'}, el('img', {src: 'aneesa-point-still.webp', alt: 'ครูอานีซา'}), el('p', {textContent: m.story})), el('div', {className: 'ticket'}, el('b', {textContent: 'คิดด้วยมือก่อน'}), el('p', {textContent: m.hand.q}), f, r)), more);
}
const head = (t, sub, svg) => el('header', {className: 'mh lv'}, el('div', {className: 'mt'}, goBtn('‹ แผนที่', 'home', 'back'), el('h2', {textContent: t}), el('p', {textContent: sub})), el('span', {className: 'pic', innerHTML: svg}));
function project() {
  W.style.setProperty('--c', '#ffcf66'); W.className = 'band tint';
  W.replaceChildren(head('โครงงานเกมคณิตของฉัน', 'รวมทุกอย่างที่เรียนมาเป็นเกมเดียว', isle('', '', st.done.project, true)), el('div', {className: 'two'}, el('div', {className: 'tell'}, talk('นี่คือเกมคูณเลข 5 ข้อที่เล่นได้แล้ว เปลี่ยนให้เป็นเกมของตัวเองนะ', 'aneesa-clap-still.webp'), el('p', {className: 'lbl', textContent: 'ลองเพิ่มอย่างน้อย 2 อย่าง'}), el('ul', {}, ...['เปลี่ยนชื่อเกมและคำทักทาย', 'เปลี่ยนชนิดโจทย์เป็นเรื่องที่เรียนอยู่', 'ให้คำชมต่างกันตามคะแนน', 'เพิ่มระดับง่าย กลาง ยาก', 'ให้โอกาสตอบสองครั้งต่อข้อ', 'แยกการตั้งโจทย์เป็นฟังก์ชัน'].map(t => el('li', {textContent: t}))), el('p', {className: 'lbl', textContent: 'เสร็จแล้ว'}), el('p', {textContent: 'ให้เพื่อนลองเล่น แล้วจดว่าจะปรับอะไรต่อ'})), editor('project', window.PROJECT, {onRun: (r, c) => { if (!r.err && c.trim() !== window.PROJECT.trim()) { st.done.project = 1; keep(); } }, onSend: (c, b) => { if (!user) { login(); return; } st.done.project = 1; keep(); report('project', 'โครงงานเกมคณิต', c); b.textContent = 'ส่งแล้ว ส่งซ้ำได้'; }})));
}

// ---------- แผนที่ ----------
const HUE = ['#f0386b', '#ff8a00', '#0ca678', '#1c7ed6', '#7a4fd0', '#d6336c', '#e8650a', '#0b8f8a', '#3b5bdb', '#9c36b5'];
const isle = (sign, c, done, end) => `<svg viewBox="0 0 170 128" aria-hidden="true"><ellipse cx="85" cy="100" rx="82" ry="24" fill="#fff" opacity=".45"/><path d="M12 96q4-24 34-26 38-14 78 0 34 2 36 26-20 22-74 22T12 96z" fill="#f6d28b"/><path d="M22 88q6-20 32-20 34-12 66 2 26 0 28 18-20 14-62 14T22 88z" fill="#7ecb74"/><path d="M22 88q20 13 64 13t62-13q-1 10-20 15-20 5-44 5-52 0-62-20z" fill="#57ab56"/><path d="M34 82V48" stroke="#8a5a34" stroke-width="6" stroke-linecap="round"/><path d="M34 48q-20-9-24 6 12-3 24-6 2-19 19-17-5 11-19 17 20-3 21 12-9-8-21-12-10 7-9 20-8-10 9-20" fill="#2f9e58"/>${end ? '<path d="M70 62h56v28H70z" fill="#a8622c"/><path d="M70 62q0-20 28-20t28 20z" fill="#c47a3a"/><path d="M70 62h56v6H70z" fill="#ffd43b"/><path d="M92 58h12v18H92z" fill="#ffd43b"/><circle cx="98" cy="67" r="3" fill="#7a3f12"/>' : `<path d="M98 88V50" stroke="#8a5a34" stroke-width="7"/><rect x="54" y="22" width="90" height="42" rx="9" fill="${c}"/><rect x="54" y="55" width="90" height="9" rx="4.5" fill="#0002"/><text x="99" y="49" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="19" fill="#fff">${esc(sign)}</text>`}${done ? '<path d="M150 88V34" stroke="#fff" stroke-width="4"/><path d="M150 34l19 8-19 9z" fill="#ffd43b" stroke="#16264f" stroke-width="2"/>' : ''}</svg>`;
let cols = 0; const isles = $('isles');
function home() {
  const n = L.filter(l => lvDone(l) === 3).length, nx = L.find(l => lvDone(l) < 3);
  $('say').textContent = n ? `ผ่านแล้ว ${n} จาก 10 ด่าน ${nx ? `ต่อไปคือด่าน ${nx.id} ${nx.t}` : 'ไปเปิดหีบโครงงานได้เลย'}` : 'เขียนโค้ดเป็นใน 10 ด่าน กดเกาะแรกแล้วออกเดินทางกัน';
  const me = el('div', {className: 'me'}, el('img', {src: 'aneesa-point-still.webp', alt: 'ครูอานีซาผายมือชวนเริ่มด่านแรก', style: 'transform:scaleX(-1)'}));
  const list = L.map((l, i) => { const b = el('button', {className: 'isle', innerHTML: isle(l.sign, HUE[i], lvDone(l) === 3) + `<b>${l.id}. ${esc(l.t)}</b><span>${esc(l.sub)}</span>`}); b.onclick = () => to('l' + l.id); if (l === nx) b.setAttribute('aria-current', 'step'); return b; });
  const end = el('button', {className: 'isle', innerHTML: isle('', '', st.done.project, true) + '<b>โครงงาน</b><span>สร้างเกมคณิต</span>'}); end.onclick = () => to('project');
  isles.innerHTML = '<svg id="road" aria-hidden="true"><path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 14"/></svg>'; isles.append(me, ...list, end); cols = 0; lay();
  const G = [...new Set(M.map(m => m.g))];
  $('grades').replaceChildren(...G.map((g, i) => { const Q = M.filter(m => m.g === g), n = Q.filter(m => st.done['m-' + m.id]).length;
    return el('div', {className: 'grade g' + i}, el('div', {className: 'gh'}, el('h3', {textContent: g}), el('span', {className: 'stars', role: 'img', ariaLabel: `ผ่าน ${n} จาก ${Q.length} ภารกิจ`, innerHTML: Q.map((_, j) => `<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.100L12 17.6l-6.3 3.6 1.5-7.100L1.800 9.200 9 8.400z" fill="${j < n ? '#ffd43b' : '#ffffff90'}" stroke="#16264f" stroke-width="1.6" stroke-linejoin="round"/></svg>`).join('')})),
      el('div', {className: 'ms'}, ...Q.map(m => { const b = el('button', {}, el('span', {className: 'art', innerHTML: window.artSvg(m.id, {growth: 4, series: 4, compound: 4, ship: 4}[m.id] || 0)}), el('span', {className: 'tx'}, el('b', {textContent: m.t}), el('span', {textContent: m.topic}), st.done['m-' + m.id] ? el('i', {textContent: '✓ ผ่านแล้ว'}) : el('span', {className: 'use', textContent: 'ใช้ด่าน ' + m.use.join(', ')}))); b.style.setProperty('--c', window.ART[m.id][0]); b.onclick = () => to('m-' + m.id); return b; }))); }));
}
function lay() {
  const w = isles.clientWidth; if (!w) return; const c = getComputedStyle(isles).gridTemplateColumns.split(' ').length, K = [...isles.children].slice(1);
  if (c !== cols) { cols = c; K.forEach((k, i) => { const r = i / c | 0, x = i % c; k.style.gridArea = `${r + 1} / ${(r % 2 ? c - 1 - x : x) + 1}`; }); }
  const o = isles.getBoundingClientRect(), P = K.map(k => { const b = (k.querySelector('svg,img')).getBoundingClientRect(); return [b.x - o.x + b.width / 2, b.y - o.y + b.height * .74]; });
  const s = isles.firstChild; s.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); s.firstChild.setAttribute('d', P.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1]; return Math.abs(x - a) > 30 ? `Q${(a + x) / 2} ${Math.max(b, y) + 8} ${x} ${y}` : `C${x + (x > o.width / 2 ? 1 : -1) * (o.width / c * .62)} ${b + 20} ${x + (x > o.width / 2 ? 1 : -1) * (o.width / c * .62)} ${y - 20} ${x} ${y}`; }).join(''));
}
const ro = new ResizeObserver(lay); ro.observe(isles); isles.addEventListener('load', lay, true); document.fonts?.ready.then(lay);

// ---------- ชื่อนักเรียน ----------
function showUser() { $('who').textContent = user ? `${user.name} ${user.room} เลขที่ ${user.no}` : ''; $('login').textContent = user ? 'เปลี่ยนคน' : 'ใส่ชื่อนักเรียน'; }
function login() { $('dn').textContent = API ? 'ผลจะส่งให้ครูทุกครั้งที่ผ่าน' : 'ผลจะเก็บไว้ในเครื่องนี้'; $('lf').reset(); $('dlg').showModal(); }
$('login').onclick = login; $('dx').onclick = () => $('dlg').close();
$('lf').onsubmit = e => {
  e.preventDefault(); const room = $('fRoom').value.replace(/^\s*ม\.?/, '').replace(/\s/g, ''), no = String(+$('fNo').value), name = $('fName').value.trim().replace(/\s+/g, ' '), was = user, old = st;
  user = {room, no, name}; put('basics-user', user); load();
  // ทำไว้ก่อนใส่ชื่อ ให้ย้ายมาเป็นของคนนี้
  if (!was && !Object.keys(st.done).length && Object.keys(old.done).length) { st = old; keep(); put('basics-guest', null); for (const k in st.done) if (!/see$/.test(k)) { const l = L.find(l => k.startsWith(`l${l.id}-`)), m = M.find(m => 'm-' + m.id === k); report(k, l ? `ด่าน ${l.id} ${l.t} ${STEP.find(s => k.endsWith('-' + s[0]))?.[1] || ''}` : m ? `ภารกิจ ${m.g} ${m.t}` : k, st.code[k]); } }
  $('dlg').close(); showUser(); route();
};

function route() {
  stopAll(); const h = location.hash.slice(1), a = h.match(/^l(\d+)(?:-(see|g|t|f|a|b))?$/), l = a && L[a[1] - 1], m = h.startsWith('m-') && M.find(x => 'm-' + x.id === h);
  const inner = l || m || h === 'project'; $('home').hidden = !!inner; W.hidden = !inner;
  if (l) level(l, a[2] || 'see'); else if (m) mission(m); else if (h === 'project') project(); else home();
  if (h === 'missions') $('rooms').scrollIntoView(); else scrollTo(0, 0);
  if (inner) python().catch(() => {});
}
// ---------- คำคมท้ายหน้า สุ่มไม่ซ้ำจนกว่าจะครบ ----------
let bag = [], cur = '';
const quote = () => { if (!bag.length) { bag = [...window.QUOTES].sort(() => Math.random() - .5); if (bag.at(-1) === cur) bag.unshift(bag.pop()); } cur = bag.pop(); const q = $('quote'); q.replaceChildren(...cur.replace(/ (ๆ)/g, '\u00a0$1').split(' ').flatMap((w, i) => [i ? ' ' : '', el('span', {textContent: w})])); if (!calm) { q.classList.remove('new'); void q.offsetWidth; q.classList.add('new'); } };
quote(); $('again').onclick = quote; setInterval(() => { if (!document.hidden) quote(); }, 7000);
addEventListener('hashchange', route); showUser(); route(); if (API) { flush(); if (!user) login(); }
}
