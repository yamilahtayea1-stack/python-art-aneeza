// เติมคำสั่ง turtle ที่ Skulpt ยังขาด ให้โค้ดทั่วไปรันได้ในทุกหน้า
(() => {
function patch() {
  const files = Sk.builtinFiles.files, T = 'src/lib/turtle.js';
  let s = files[T];
  const swap = (a, b) => { s = s.replace(a, () => b); };
  // สีแบบ 0-255 ใช้ได้เลยแม้ตั้ง colormode ที่จอหรือที่โมดูล
  swap('void 0!==n&&(t=[t,n,s,l]),', 'void 0!==n&&(t=[t,n,s,l]),t.constructor===Array&&(t=t.slice(),255!==e&&t.slice(0,3).some(function(q){return q>1})&&(e=255)),');
  // ขนาดจอกำหนดจากหน้าเว็บ (ดู sizeOf) ภาพจะได้ไม่บิด
  swap('e.$setup=function(e,t,r,n){', 'e.$colormode=function(e){},e.$colormode.minArgs=0,e.$colormode.co_varnames=["cmode"],e.$setup=function(e,t,r,n){return;');
  swap('e.$title=function(e){document.title=e}', 'e.$title=function(e){}');
  swap('e.$bye=function(){return Sk.TurtleGraphics.reset()}', 'e.$bye=function(){}');
  s = s.replace(/e\.\$exitonclick=function\(\)\{.*?\},!1\)\}/, 'e.$exitonclick=function(){}');
  swap('addModuleMethod(Screen,y,"$title",getScreen)', 'addModuleMethod(Screen,y,"$title",getScreen),Screen.prototype.$onkeypress=Screen.prototype.$onkeyrelease=Screen.prototype.$onkey,Screen.prototype.$onscreenclick=Screen.prototype.$onclick,["exitonclick","colormode","bgcolor","setup","onkey","onkeypress","onkeyrelease","listen","ontimer","onscreenclick","setworldcoordinates","register_shape","addshape"].forEach(function(n){Screen.prototype["$"+n]&&addModuleMethod(Screen,y,"$"+n,getScreen)})');
  swap('lineScale=a(s(l.xScale),s(l.yScale))', 'lineScale=1');
  swap('/^\\d+$/.test(l)', '/^[\\d.]+$/.test(l)');
  files[T] = s;
  files['src/lib/colorsys.py'] = `
def hsv_to_rgb(h, s, v):
    if s == 0:
        return (v, v, v)
    i = int(h * 6.0)
    f = h * 6.0 - i
    p = v * (1.0 - s)
    q = v * (1.0 - s * f)
    t = v * (1.0 - s * (1.0 - f))
    return [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)][i % 6]

def rgb_to_hsv(r, g, b):
    hi = max(r, g, b)
    d = hi - min(r, g, b)
    if d == 0:
        return (0.0, 0.0, hi)
    if hi == r:
        h = (g - b) / float(d)
    elif hi == g:
        h = 2.0 + (b - r) / float(d)
    else:
        h = 4.0 + (r - g) / float(d)
    return ((h / 6.0) % 1.0, d / float(hi), hi)

def hls_to_rgb(h, l, s):
    a = s * min(l, 1.0 - l)
    def f(n):
        k = (n + h * 12.0) % 12.0
        return l - a * max(-1.0, min(k - 3.0, 9.0 - k, 1.0))
    return (f(0), f(8), f(4))
`;
}

let done = false;
window.skFix = () => { if (done || typeof Sk === 'undefined' || !Sk.builtinFiles) return; done = true; patch();
  // โค้ดที่วาดทันที (tracer 0) ไม่ต้องหยุดพักทุกรอบของลูป ยังพักทุก 0.1 วินาทีให้หน้าเว็บขยับได้
  const main = Sk.importMainWithBody; let keep = null;
  Sk.importMainWithBody = function (n, dump, src, s) {
    const fast = /tracer\(0, 0\)/.test(src) && Sk.yieldLimit; if (fast) Sk.killableWhile = Sk.killableFor = false;
    // Skulpt หยุดพักกลางคันแล้วบางครั้งข้ามคำสั่งวาดไป ภาพขาดบางชิ้น ลายในเว็บวาดจบเร็วจึงรันรวดเดียว และกันลูปไม่รู้จบด้วยเวลา
    if (fast && /^DESIGNER = /m.test(src)) { Sk.yieldLimit = null; if (Sk.execLimit == null) { Sk.execLimit = 15000; Sk.killableWhile = Sk.killableFor = true; } }
    const run = x => main.call(Sk, n, dump, x, s), cut = fast && s && (window.PY_PAGE || window.PY_FAST) && split(src); if (!cut) return run(src);
    // ป้ายชื่ออยู่ชั้นบนสุดเสมอ ภาพด้านล่างไม่เปลี่ยนก็ใช้ภาพเดิม วาดใหม่แค่ป้าย
    const {target: box, width: w, height: h} = Sk.TurtleGraphics, size = w + 'x' + h, tmp = () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;visibility:hidden'; box.append(d); Sk.TurtleGraphics = {target: d, width: w, height: h}; return d; };
    const flat = d => { const c = document.createElement('canvas'), g = c.getContext('2d'), L = [...d.querySelectorAll('canvas')].sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)); c.width = w; c.height = h; for (const x of L) g.drawImage(x, 0, 0, w, h); d.remove(); return c; };
    const put = src => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;z-index:2`; c.getContext('2d').drawImage(src, 0, 0); box.append(c); };
    const top = () => { put(keep.c); if (!cut.tag) return; const d = tmp(); return Sk.misceval.chain(run(cut.tag), () => { put(flat(d)); }); };
    if (keep && keep.key === cut.key && keep.size === size) return top();
    const d = tmp(); return Sk.misceval.chain(run(cut.base), () => { keep = {key: cut.key, size, c: flat(d)}; return top(); });
  };
  function split(src) {
    if (/bgcolor/.test(src)) return null; const i = src.lastIndexOf('# ===== ป้ายชื่อบนชิ้นงาน'); if (i < 0) return null; const low = src.slice(0, i), tail = src.slice(i);
    if (!/^if DESIGNER and TAG > 0:\n    name_tag\([^\n]*\)\s*turtle\.update\(\)\s*$/m.test(tail) || (tail.match(/^\S/gm) || []).length !== 4) return null;
    const at = low.indexOf('# ===== เตรียมปากกา'), v = low.match(/^TAG = (\d+)/m); if (at < 0 || !v) return null; const on = +v[1] > 0, body = low.slice(at); if (/\bTAG/.test(body.replace(/\bTAG == 0\b/g, ''))) return null;
    const stop = body.slice(1).search(/^(?:def |# =====)/m); if (stop < 0) return null;
    let key = low.replace(/^TAG = \d+/m, 'TAG = ' + +on).replace(/^TAG(COLOR|X|Y|SIZE) = .*$/gm, ''); const c = low.lastIndexOf('# ===== ชื่อผู้ออกแบบ'); if (on && c > at && !/\bDESIGNER\b/.test(low.slice(at, c))) key = key.replace(/^DESIGNER = .*$/m, '');
    return {key, base: low + 'turtle.update()\n', tag: on ? low.slice(0, at) + body.slice(0, stop + 1) + tail : ''};
  }
};
skFix();
})();
