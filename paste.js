// วางโค้ดของเรา: ช่องสำหรับเอาโค้ดที่คัดลอกมาวาง แล้วรัน แก้ และส่งให้ครู
(() => {
  const P = window.PY_PAGE, all = document.getElementById('all'), one = document.getElementById('one'), code = document.getElementById('code'), run = document.getElementById('run'); if (window.PY_EDIT || !P || !all || !one || !code || !run) return;
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, $ = i => document.getElementById(i), on = () => location.hash === '#paste', has = /^(magnets|keychains|bookmarks)$/.test(location.pathname.split('/').pop().replace(/\.html$/, ''));
  P.cards.push({id: 'paste', name: 'วางโค้ดของเรา', cat: '', code: 'import turtle\n\n# ลบโค้ดนี้ทั้งหมด แล้ววางโค้ดที่คัดลอกมา\nt = turtle.Turtle()\nt.hideturtle()\nt.penup()\nt.color("#123a78")\nt.goto(0, 0)\nt.write("รอโค้ดของเรา", align="center", font=("Mitr, Arial", 60, "normal"))\n'});
  document.head.append(el('style', {textContent: '#pasteGo,#pasteBox{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;background:#ffd43b;color:#1c1910;border:2px solid #1c1910;border-radius:14px;padding:12px 16px;margin:0 0 16px;text-decoration:none}#pasteBox[hidden]{display:none}#pasteGo b,#pasteBox b{font-size:19px}#pasteGo span{flex:1 1 220px}#pasteGo i,#pasteBox button{font:inherit;font-style:normal;font-weight:600;background:#1c1910;color:#fff;border:0;border-radius:10px;padding:10px 18px;min-height:46px;cursor:pointer}#pasteBox p{flex:1 1 260px;margin:0}#pasteBox a{color:inherit}'}));
  const go = el('a', {id: 'pasteGo', href: '#paste'}, el('span', {}, el('b', {textContent: 'มีโค้ดมาแล้ว '}), 'วางตรงนี้ แล้วแก้เป็นของเรา'), el('i', {textContent: 'วางโค้ด'})); ($('cats') || all.querySelector('.grid')).before(go);
  const say = el('p', {textContent: 'คัดลอกโค้ดมาก่อน แล้วกดวางโค้ด'}), put = el('button', {type: 'button', textContent: 'วางโค้ด'}), box = el('div', {id: 'pasteBox', hidden: true}, say, put); say.setAttribute('role', 'status'); if (has) box.append(el('a', {href: 'codes.html#' + location.pathname.split('/').pop().replace(/\.html$/, ''), textContent: 'ไปเลือกโค้ด'}));
  one.querySelector('.work').before(box);
  const use = s => { code.value = s.replace(/\r/g, ''); run.click(); say.textContent = 'วางแล้ว เปลี่ยน ออกแบบโดย เป็นชื่อเรา แก้คำและสี แล้วกดส่งผลงานให้ครู'; scrollTo({top: 0, behavior: 'smooth'}); };
  const hand = () => { code.value = ''; code.scrollIntoView({block: 'center'}); code.focus(); say.textContent = 'แตะค้างในช่องโค้ดด้านล่าง เลือกวาง'; };
  put.onclick = async () => { let s = ''; try { s = await navigator.clipboard.readText(); } catch (e) { return hand(); } if (/turtle/.test(s)) use(s); else say.textContent = s.trim() ? 'ที่คัดลอกมายังไม่ใช่โค้ด กลับไปกดคัดลอกโค้ดก่อน' : 'ยังไม่ได้คัดลอกโค้ด'; };
  code.addEventListener('paste', () => { if (on()) setTimeout(() => { if (/turtle/.test(code.value)) use(code.value); }, 0); });
  const look = () => { box.hidden = !on(); for (const i of ['prev', 'next']) if ($(i)) $(i).style.display = on() ? 'none' : ''; };
  addEventListener('hashchange', look); look(); if (on()) P.route();
})();
