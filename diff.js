// เทียบโค้ดของนักเรียนกับโค้ดต้นแบบ แล้วบอกว่าแก้บรรทัดไหน
(() => {
  const split = s => s.replace(/"Mitr, Kanit, Arial"/g, '"Playpen Sans Thai, Mitr, Arial"').replace(/\r/g, '').replace(/\s+$/, '').split('\n').map(x => x.replace(/\s+$/, '')), key = s => (s.match(/^\s*([A-Za-z_]\w*)\s*=/) || [])[1];
  // คืนอาร์เรย์ตามบรรทัดของ b : undefined = เหมือนเดิม, null = เพิ่มใหม่, ข้อความ = ของเดิม
  window.pyDiff = (a, b) => {
    a = split(a); b = split(b); const out = new Array(b.length); let s = 0, x = a.length, y = b.length;
    while (s < x && s < y && a[s] === b[s]) s++; while (x > s && y > s && a[x - 1] === b[y - 1]) { x--; y--; }
    const A = a.slice(s, x), B = b.slice(s, y), n = A.length, m = B.length; if (n * m > 4e6) { for (let j = 0; j < m; j++) out[s + j] = null; return out; }
    const T = Array.from({length: n + 1}, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    let i = 0, j = 0, old = [], neu = []; const flush = () => { for (const k of neu) { const v = key(B[k]); let q = v ? old.findIndex(o => key(o) === v) : -1; if (q < 0 && !v) q = old.findIndex(o => !key(o) && o.trim()); out[s + k] = q < 0 ? null : old.splice(q, 1)[0]; if (!B[k].trim()) out[s + k] = undefined; } old = []; neu = []; };
    while (i < n || j < m) if (i < n && j < m && A[i] === B[j]) { flush(); i++; j++; } else if (j < m && (i === n || T[i][j + 1] >= T[i + 1][j])) neu.push(j++); else old.push(A[i++]);
    flush(); return out;
  };
  // หาต้นแบบ: ชื่อผลงานตรงกันก่อน ไม่ตรงก็เลือกแบบที่มีบรรทัดเหมือนกันมากที่สุดในชุดเดียวกัน
  let load; const get = () => load ||= new Promise(r => { const s = document.createElement('script'); s.src = 'orig.js'; s.onload = () => r(window.PY_ORIG); s.onerror = () => { load = null; r(null); }; document.head.append(s); });
  window.pyOriginal = async (set, title, code) => {
    const O = await get(), L = O && O.sets[set]; if (!L) return null; const have = new Set(split(code).filter(x => x.trim())); let best = null, top = 0;
    for (const [name, ids] of L) { const u = new Set(ids.map(i => O.lines[i]).filter(x => x.trim())); let n = 0; for (const x of u) if (have.has(x)) n++; const v = n / u.size + (name === title ? .02 : 0); if (v > top) { top = v; best = {name, code: ids.map(i => O.lines[i]).join('\n')}; } }
    return top > .45 ? best : null;
  };
  // ใส่สีบรรทัดที่แก้ในกล่องโค้ด แล้วคืนจำนวนจุดที่แก้
  window.pyMark = (rows, d) => { const hit = []; rows.forEach((e, i) => { if (d[i] === undefined || /^DESIGNER\s*=/.test(e.textContent)) return; e.classList.add('ed'); hit.push(e); if (d[i]) { const v = key(d[i]), t = v ? d[i].replace(/^\s*\w+\s*=\s*/, '').replace(/\s+#\s.*$/, '') : d[i].trim(); const o = document.createElement('i'); o.className = 'was'; o.textContent = 'เดิม ' + t; const h = t.match(/^"(#[0-9a-f]{6})"/i); if (h) o.style.borderColor = h[1]; e.append(o); } }); return hit; };
  const css = document.createElement('style'); css.textContent = `.py .ed{background:#63264a!important;box-shadow:inset 5px 0 #ff8fb1}.py .ed .was{font-style:normal;margin-left:18px;padding:0 9px;border-radius:7px;background:#0006;color:#f2dbe5;border-left:5px solid #ff8fb1;font-size:.92em;user-select:none}.py .ed.on{background:#ffd43b!important}.py .ed.on .was{background:#1c1910;color:#fff}.pyw mark{background:#ffffffb8;box-shadow:-6px 0 #e0457b;color:inherit;font-weight:inherit}.pyw .py:not(.lt) mark{background:#63264a}`; document.head.append(css);
})();
