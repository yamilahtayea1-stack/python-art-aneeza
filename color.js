// ใส่สีให้โค้ด Python ใช้ได้ทั้งกล่องแสดงโค้ดและช่องพิมพ์โค้ด
(() => {
  const RE = /("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#[^\n]*)|\b(def|for|while|if|elif|else|in|not|and|or|return|import|from|as|class|break|continue|pass|global|True|False|None|try|except|finally|with|lambda|is)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  window.colorPython = s => { let o = '', i = 0; s.replace(RE, (m, str, com, key, num, fn, at) => { o += esc(s.slice(i, at)); const h = str && /^["']#[0-9a-f]{6}["']$/i.test(str); o += `<b class="${str ? 'cs' : com ? 'cc' : key ? 'ck' : num ? 'cn' : 'cf'}"${h ? ` style="text-decoration:underline 4px ${str.slice(1, 8)};text-underline-offset:3px"` : ''}>${esc(m)}</b>`; i = at + m.length; return m; }); return o + esc(s.slice(i)); };
  const css = document.createElement('style');
  css.textContent = `.py b{font-weight:inherit!important;font-family:inherit!important;font-size:inherit!important;line-height:inherit!important;display:inline!important;margin:0!important}.py .cs{color:#ffd866}.py .cc{color:#a9b39c}.py .ck{color:#ff8fb1}.py .cn{color:#8fd0ff}.py .cf{color:#7fe3bf}
.py.lt .cs{color:#7a3d00}.py.lt .cc{color:#4c585c}.py.lt .ck{color:#a30f4c}.py.lt .cn{color:#0a4aa6}.py.lt .cf{color:#5a259c}
.pyw{position:relative}.pyw>textarea{position:relative;z-index:1;background:none!important;color:transparent!important}.pyw>pre{position:absolute!important;z-index:0;overflow:hidden!important;margin:0!important;pointer-events:none}`;
  document.head.append(css);
  const t = document.querySelector('textarea#code'); if (!t) return;
  const p = document.createElement('pre'), w = document.createElement('div'); p.className = 'py'; p.setAttribute('aria-hidden', 'true');
  const orig = getComputedStyle(t), bg0 = () => { t.style.setProperty('background', '', ''); w.classList.remove('pyw'); const c = getComputedStyle(t), o = [c.backgroundColor, c.color]; w.classList.add('pyw'); return o; };
  const cs = getComputedStyle(t); w.style.cssText = `flex:${cs.flex};grid-area:${cs.gridArea};min-width:0;display:grid`; if (cs.position === 'absolute') w.style.cssText += ';position:absolute;inset:0'; t.before(w); w.append(p, t);
  function fit() {
    const [bg, ink] = bg0(), c = getComputedStyle(t);
    for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak', 'paddingTop', 'paddingLeft', 'paddingBottom', 'textAlign', 'fontVariantLigatures', 'borderTopWidth', 'borderLeftWidth']) p.style[k] = c[k];
    p.style.borderStyle = 'solid'; p.style.borderColor = 'transparent'; p.style.boxSizing = 'border-box'; p.style.borderRadius = c.borderRadius; p.style.background = bg; p.style.color = ink; t.style.caretColor = ink;
    p.style.left = t.offsetLeft + 'px'; p.style.top = t.offsetTop + 'px'; p.style.width = t.offsetWidth + 'px'; p.style.height = t.offsetHeight + 'px'; p.style.paddingRight = parseFloat(c.paddingRight) + (t.offsetWidth - t.clientWidth - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth)) + 'px';
    const n = (bg.match(/[\d.]+/g) || [255, 255, 255]).map(Number), srgb = /srgb/.test(bg) ? 255 : 1; p.classList.toggle('lt', n[3] === 0 || (n[0] * .3 + n[1] * .59 + n[2] * .11) * srgb > 130);
  }
  const ORIG = {}; try { const e = document.getElementById('data'); if (!/missions/.test(location.pathname)) for (const d of JSON.parse(e.textContent)) if (d.code) ORIG[d.id] = d.code; } catch (e) {}
  let last = null; const roll = () => { p.scrollTop = t.scrollTop; p.scrollLeft = t.scrollLeft; }, paint = e => { if (t.value !== last) { if (!e) { const r = t.getBoundingClientRect(); if (!r.height || r.top > innerHeight + 300 || r.bottom < -300) return; } last = t.value; const o = window.pyDiff && ORIG[location.hash.slice(1)]; if (o) { const d = pyDiff(o, last); p.innerHTML = last.split('\n').map((x, i) => d[i] === undefined || /^DESIGNER\s*=/.test(x) ? colorPython(x) : `<mark>${colorPython(x)}</mark>`).join('\n') + '\n '; } else p.innerHTML = colorPython(last) + '\n '; roll(); } };
  t.addEventListener('input', paint); t.addEventListener('scroll', roll); new ResizeObserver(() => { fit(); roll(); }).observe(t);
  // หน้าออกแบบเปลี่ยนค่าในช่องด้วยโปรแกรม จึงดูค่าเป็นระยะด้วย
  setInterval(() => paint(), 150); fit(); paint(1); document.fonts?.ready.then(fit); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', fit);
})();
