// ลายที่ครูเพิ่มเองจากหน้าครู ดึงจากชีทมาต่อในหน้านี้ และปุ่มเลือกหมวด
(() => {
  if (window.skFix) skFix();
  if (window.PY_EDIT) return;
  const API = (window.PYTHON_SHEET || '').trim(), P = window.PY_PAGE, all = document.getElementById('all'), grid = all && all.querySelector('.grid'); if (!P || !grid) return;
  const set = document.querySelector('h1').textContent.replace(/ ?Python.*$/, '').trim(), KEY = 'python-lib-' + set, OLD = 'แบบเดิม', N = P.cards.length, M = P.cards.filter(c => c.id !== 'paste').length; let last = '';
  const chip = (t, c) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.textContent = t; b.setAttribute('aria-pressed', c === ''); return b; };
  function bar() {
    let b = document.getElementById('cats');
    if (!b) {
      b = document.createElement('div'); b.id = 'cats'; b.className = 'pick'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'หมวดลาย'); b.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:0 0 18px'; b.append(chip('ทั้งหมด', ''), chip(OLD, OLD)); grid.before(b);
      const s = document.createElement('style'); s.textContent = '#cats button{border-radius:22px;padding:6px 16px;min-height:44px}#cats button[aria-pressed=true]{background:var(--ink);color:var(--bg)}'; document.head.append(s);
      grid.querySelectorAll('.card').forEach(c => c.dataset.c ||= OLD);
      b.onclick = e => { const t = e.target.closest('button'); if (!t) return; for (const x of b.children) x.setAttribute('aria-pressed', x === t); grid.querySelectorAll('.card').forEach(c => c.hidden = !!t.dataset.c && c.dataset.c !== t.dataset.c); grid.querySelectorAll('h2').forEach(h => h.hidden = !!t.dataset.c && t.dataset.c !== OLD); };
      const h = document.createElement('style'); h.textContent = '[hidden]{display:none!important}'; document.head.append(h);
    }
    return b;
  }
  function put(list) {
    const sig = JSON.stringify(list.map(x => [x.id, x.time, x.name, x.cat])); if (sig === last) return; last = sig;
    P.cards.splice(N); grid.querySelectorAll('.mine').forEach(e => e.remove()); const lost = P.now && /^t-/.test(P.now.id) && !list.some(x => x.id === P.now.id); if (!list.length) { document.querySelectorAll('#cats .new').forEach(e => e.remove()); if (lost) P.route(); return; }
    const b = bar(), on = (b.querySelector('[aria-pressed=true]') || {dataset: {c: ''}}).dataset.c; b.querySelectorAll('.new').forEach(e => e.remove());
    list.forEach((x, i) => {
      P.cards.push({id: x.id, name: x.name, code: x.code, cat: x.cat});
      const a = document.createElement('a'), m = document.createElement('img'), s = document.createElement('span'); a.className = 'card mine'; a.dataset.c = x.cat; a.href = '#' + x.id; m.alt = ''; m.src = x.thumb; m.loading = 'lazy'; m.style.cssText = 'object-fit:contain;aspect-ratio:var(--r)'; s.textContent = `${M + i + 1}. ${x.name}`; a.append(m, s);
      const f = grid.querySelector('.card:not(.mine) img'); m.style.setProperty('--r', f && f.width ? `${f.getAttribute('width') || 1}/${f.getAttribute('height') || 1}` : '1'); grid.append(a);
      if (![...b.children].some(c => c.dataset.c === x.cat)) { const c = chip(x.cat, x.cat); c.classList.add('new'); b.children[0].after(c); }
    });
    const t = [...b.children].find(c => c.dataset.c === on) || b.children[0]; t.click(); const h = location.hash.slice(1); if (lost || list.some(x => x.id === h) && (!P.now || P.now.id !== h)) P.route();
  }
  try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(c)) put(c); } catch (e) {}
  if (!API) return;
  (async () => { for (let k = 0; k < 2; k++) try {
    const a = await fetch(API, {method: 'POST', body: JSON.stringify({act: 'lib', set})}).then(r => r.json()); if (!a.ok || !Array.isArray(a.lib)) return; put(a.lib); try { localStorage.setItem(KEY, JSON.stringify(a.lib)); } catch (e) { try { localStorage.removeItem(KEY); } catch (x) {} } return;
  } catch (e) { await new Promise(r => setTimeout(r, 2500)); } })();
})();
